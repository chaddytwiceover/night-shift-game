import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { CuboidCollider, RigidBody, type RapierRigidBody } from '@react-three/rapier';
import type { InteractableUserData } from '../FirstPersonController';
import {
  DOOR_CLEAR_HEIGHT,
  DOOR_CLEAR_WIDTH,
  PARTITION_THICKNESS,
  type ArchitectureKit,
} from './constants';
import { DoorFrameModule } from './DoorFrameModule';

export type DoorVariant = 'wood-vision' | 'wood-solid' | 'steel-fire';

export interface FunctionalDoorModuleProps {
  kit: ArchitectureKit;
  id: string;
  label: string;
  /** Bottom-center anchor of doorway opening at y=0 */
  position: [number, number, number];
  /** Orientation of doorway wall in radians around Y */
  rotationY?: number;
  clearWidth?: number;
  clearHeight?: number;
  wallThickness?: number;
  variant?: DoorVariant;
  /** Side of opening holding hinges in doorway local X ('left' = -X, 'right' = +X) */
  hingeSide?: 'left' | 'right';
  /** Swing direction sign around Y (+1 or -1) */
  swingDirection?: 1 | -1;
  /** Maximum open swing angle in radians (default 1.52 ~ 87 deg) */
  openAngle?: number;
  isOpen: boolean;
  isLocked?: boolean;
  lockedActionText?: string;
  withThreshold?: boolean;
  onToggle: () => void;
  onLockedAttempt?: () => void;
}

const _quat = new THREE.Quaternion();
const _yAxis = new THREE.Vector3(0, 1, 0);

/**
 * Reusable functional corporate hinged door combining DoorFrameModule
 * with a composite multi-part rotating leaf (panel, kickplates, 3 steel hinge knuckles,
 * mortise lock plate, optional wired-glass vision lite, lever handles or crash bar)
 * and a world-space synchronized kinematic Rapier RigidBody collider.
 */
export function FunctionalDoorModule({
  kit,
  id,
  label,
  position,
  rotationY = 0,
  clearWidth = DOOR_CLEAR_WIDTH,
  clearHeight = DOOR_CLEAR_HEIGHT,
  wallThickness = PARTITION_THICKNESS,
  variant = 'wood-vision',
  hingeSide = 'left',
  swingDirection = -1,
  openAngle = 1.52,
  isOpen,
  isLocked = false,
  lockedActionText = 'Test Latch (Locked)',
  withThreshold = true,
  onToggle,
  onLockedAttempt,
}: FunctionalDoorModuleProps) {
  const doorBodyRef = useRef<RapierRigidBody | null>(null);
  const targetOpenAngle = isOpen && !isLocked ? swingDirection * openAngle : 0;
  const angleRef = useRef(targetOpenAngle);

  const leafWidth = Math.max(0.7, clearWidth - 0.08);
  const leafHeight = Math.max(1.9, clearHeight - 0.06);
  const leafThickness = 0.058;

  // Hinge offset in doorway local X, transformed to world space so kinematic RigidBody sits un-nested
  const localHingeX = hingeSide === 'left' ? -leafWidth / 2 : leafWidth / 2;
  const worldHingePos = useMemo<[number, number, number]>(
    () => [
      position[0] + Math.cos(rotationY) * localHingeX,
      position[1],
      position[2] - Math.sin(rotationY) * localHingeX,
    ],
    [position, rotationY, localHingeX],
  );

  // Leaf center relative to hinge pivot along local X
  const leafCenterX = hingeSide === 'left' ? leafWidth / 2 : -leafWidth / 2;
  const handleX = hingeSide === 'left' ? leafWidth - 0.12 : -(leafWidth - 0.12);
  const visionX = hingeSide === 'left' ? leafWidth * 0.56 : -leafWidth * 0.56;
  const strikeX = hingeSide === 'left' ? leafWidth - 0.002 : -(leafWidth - 0.002);

  // Ensure kinematic rotation is immediately aligned on mount
  useEffect(() => {
    const body = doorBodyRef.current;
    if (!body) return;
    _quat.setFromAxisAngle(_yAxis, rotationY + angleRef.current);
    body.setNextKinematicRotation({
      x: _quat.x,
      y: _quat.y,
      z: _quat.z,
      w: _quat.w,
    });
  }, [rotationY]);

  const interactable = useMemo<InteractableUserData>(
    () => ({
      id,
      getPrompt: () => ({
        id,
        label,
        actionText: isLocked ? lockedActionText : isOpen ? 'Close Door' : 'Open Door',
      }),
      onInteract: () => {
        if (isLocked) {
          onLockedAttempt?.();
        } else {
          onToggle();
        }
      },
    }),
    [id, label, isLocked, lockedActionText, isOpen, onToggle, onLockedAttempt],
  );

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const goal = isOpen && !isLocked ? swingDirection * openAngle : 0;
    angleRef.current = THREE.MathUtils.damp(angleRef.current, goal, 6.5, dt);

    const body = doorBodyRef.current;
    if (body) {
      _quat.setFromAxisAngle(_yAxis, rotationY + angleRef.current);
      body.setNextKinematicRotation({
        x: _quat.x,
        y: _quat.y,
        z: _quat.z,
        w: _quat.w,
      });
    }
  });

  const panelMaterial =
    variant === 'steel-fire' ? kit.materials.darkLaminate : kit.materials.woodVeneer;
  const hasVisionGlass = variant === 'wood-vision' || variant === 'steel-fire';

  return (
    <group>
      {/* Static steel door frame */}
      <DoorFrameModule
        kit={kit}
        position={position}
        rotationY={rotationY}
        clearWidth={clearWidth}
        clearHeight={clearHeight}
        wallThickness={wallThickness}
        withThreshold={withThreshold}
      />

      {/* World-space kinematic RigidBody hinged leaf */}
      <RigidBody
        ref={doorBodyRef}
        type="kinematicPosition"
        colliders={false}
        position={worldHingePos}
        rotation={[0, rotationY + targetOpenAngle, 0]}
      >
        <CuboidCollider
          args={[leafWidth / 2, leafHeight / 2, leafThickness / 2 + 0.012]}
          position={[leafCenterX, leafHeight / 2 + 0.01, 0]}
        />

        <group userData={{ interactable }}>
          {/* Primary door slab */}
          <mesh
            position={[leafCenterX, leafHeight / 2 + 0.01, 0]}
            scale={[leafWidth, leafHeight, leafThickness]}
            geometry={kit.geo.unitBox}
            material={panelMaterial}
            castShadow
            receiveShadow
          />

          {/* Three steel barrel hinge knuckles along hinge edge */}
          {[0.34, 1.08, 1.84].map((hy, idx) => (
            <mesh
              key={`hinge-${idx}`}
              position={[0, hy, 0.032]}
              scale={[0.022, 0.095, 0.022]}
              geometry={kit.geo.unitCylinder}
              material={kit.materials.brushedAluminum}
            />
          ))}

          {/* Mortise latch faceplate on strike edge */}
          <mesh
            position={[strikeX, 0.98, 0]}
            scale={[0.008, 0.14, 0.032]}
            geometry={kit.geo.unitBox}
            material={kit.materials.brushedAluminum}
          />

          {/* Brushed aluminum bottom kickplates (both faces) */}
          {[-1, 1].map((sideZ) => (
            <mesh
              key={`kick-${sideZ}`}
              position={[leafCenterX, 0.16, sideZ * (leafThickness / 2 + 0.004)]}
              scale={[leafWidth - 0.06, 0.28, 0.008]}
              geometry={kit.geo.unitBox}
              material={kit.materials.brushedAluminum}
            />
          ))}

          {/* Optional recessed security vision-glass window */}
          {hasVisionGlass && (
            <group position={[visionX, 1.56, 0]}>
              <mesh
                scale={[0.26, 0.54, leafThickness + 0.012]}
                geometry={kit.geo.unitBox}
                material={kit.materials.darkSteel}
              />
              <mesh
                scale={[0.18, 0.46, leafThickness + 0.016]}
                geometry={kit.geo.unitBox}
                material={kit.materials.observationGlass}
                renderOrder={2}
              />
            </group>
          )}

          {/* Dual-side hardware: ergonomic lever handles (or crash bar on steel fire doors) */}
          {variant === 'steel-fire' ? (
            [-1, 1].map((sideZ) => (
              <mesh
                key={`bar-${sideZ}`}
                position={[leafCenterX, 0.98, sideZ * (leafThickness / 2 + 0.032)]}
                scale={[leafWidth * 0.72, 0.056, 0.04]}
                geometry={kit.geo.unitBox}
                material={kit.materials.brushedAluminum}
              />
            ))
          ) : (
            [-1, 1].map((sideZ) => (
              <group
                key={`lev-${sideZ}`}
                position={[handleX, 0.98, sideZ * (leafThickness / 2 + 0.018)]}
              >
                <mesh
                  rotation={[Math.PI / 2, 0, 0]}
                  scale={[0.052, 0.024, 0.052]}
                  geometry={kit.geo.unitCylinder}
                  material={kit.materials.brushedAluminum}
                />
                <mesh
                  position={[
                    hingeSide === 'left' ? -0.048 : 0.048,
                    0,
                    sideZ * 0.024,
                  ]}
                  scale={[0.12, 0.022, 0.018]}
                  geometry={kit.geo.unitBox}
                  material={kit.materials.brushedAluminum}
                />
              </group>
            ))
          )}
        </group>
      </RigidBody>
    </group>
  );
}

export interface DoubleFireDoorModuleProps {
  kit: ArchitectureKit;
  id: string;
  label: string;
  position: [number, number, number];
  rotationY?: number;
  clearWidth?: number;
  clearHeight?: number;
  wallThickness?: number;
  actionText?: string;
  onInteract: () => void;
}

/**
 * Heavy institutional double steel fire bulkhead doors (elevator/stairwell/wing barriers)
 * with heavy hollow-metal frame, twin vision lites, crash push bars, center astragal,
 * and a static Rapier collider.
 */
export function DoubleFireDoorModule({
  kit,
  id,
  label,
  position,
  rotationY = 0,
  clearWidth = 2.08,
  clearHeight = 2.26,
  wallThickness = 0.16,
  actionText = 'Test Latch (Locked)',
  onInteract,
}: DoubleFireDoorModuleProps) {
  const leafWidth = (clearWidth - 0.12) / 2;
  const leafHeight = clearHeight - 0.06;

  const interactable = useMemo<InteractableUserData>(
    () => ({
      id,
      getPrompt: () => ({ id, label, actionText }),
      onInteract,
    }),
    [id, label, actionText, onInteract],
  );

  return (
    <group>
      <DoorFrameModule
        kit={kit}
        position={position}
        rotationY={rotationY}
        clearWidth={clearWidth}
        clearHeight={clearHeight}
        wallThickness={wallThickness}
        withThreshold
      />

      <RigidBody type="fixed" colliders={false} position={position} rotation={[0, rotationY, 0]}>
        <CuboidCollider
          args={[clearWidth / 2, clearHeight / 2, 0.06]}
          position={[0, clearHeight / 2, 0]}
        />
        <group userData={{ interactable }}>
          {[-1, 1].map((sideX) => (
            <group key={`df-${sideX}`} position={[sideX * (leafWidth / 2 + 0.01), leafHeight / 2 + 0.01, 0]}>
              {/* Steel fire leaf */}
              <mesh
                scale={[leafWidth, leafHeight, 0.06]}
                geometry={kit.geo.unitBox}
                material={kit.materials.darkLaminate}
                castShadow
                receiveShadow
              />
              {/* Bottom steel kickplate */}
              {[-1, 1].map((sz) => (
                <mesh
                  key={`dk-${sz}`}
                  position={[0, -leafHeight / 2 + 0.16, sz * 0.034]}
                  scale={[leafWidth - 0.06, 0.28, 0.008]}
                  geometry={kit.geo.unitBox}
                  material={kit.materials.brushedAluminum}
                />
              ))}
              {/* Twin crash push bars */}
              {[-1, 1].map((sz) => (
                <mesh
                  key={`db-${sz}`}
                  position={[0, -0.14, sz * 0.052]}
                  scale={[leafWidth * 0.74, 0.058, 0.04]}
                  geometry={kit.geo.unitBox}
                  material={kit.materials.brushedAluminum}
                />
              ))}
              {/* Narrow wired fire vision lite */}
              <mesh
                position={[0, 0.44, 0]}
                scale={[0.24, 0.48, 0.07]}
                geometry={kit.geo.unitBox}
                material={kit.materials.darkSteel}
              />
              <mesh
                position={[0, 0.44, 0]}
                scale={[0.18, 0.42, 0.074]}
                geometry={kit.geo.unitBox}
                material={kit.materials.observationGlass}
                renderOrder={2}
              />
            </group>
          ))}
          {/* Center meeting astragal strip */}
          <mesh
            position={[0, leafHeight / 2 + 0.01, 0]}
            scale={[0.028, leafHeight, 0.076]}
            geometry={kit.geo.unitBox}
            material={kit.materials.darkSteel}
          />
        </group>
      </RigidBody>
    </group>
  );
}

export interface FunctionalDoubleFireDoorModuleProps {
  kit: ArchitectureKit;
  id: string;
  label: string;
  /** Bottom-center anchor of double doorway opening at y=0 */
  position: [number, number, number];
  /** Orientation of doorway wall in radians around Y */
  rotationY?: number;
  clearWidth?: number;
  clearHeight?: number;
  wallThickness?: number;
  /** +1 swings both leaves toward local +Z; -1 swings both toward local -Z */
  swingOutward?: 1 | -1;
  openAngle?: number;
  isOpen: boolean;
  onToggle: () => void;
}

/**
 * Interactive twin swinging steel fire bulkhead doors combining DoorFrameModule with
 * two synchronized world-space kinematicPosition Rapier RigidBody leaves (crash push bars,
 * wired-glass vision lites, brushed kickplates, barrel hinges, and center astragal).
 */
export function FunctionalDoubleFireDoorModule({
  kit,
  id,
  label,
  position,
  rotationY = 0,
  clearWidth = 2.08,
  clearHeight = 2.26,
  wallThickness = 0.2,
  swingOutward = 1,
  openAngle = 1.48,
  isOpen,
  onToggle,
}: FunctionalDoubleFireDoorModuleProps) {
  const leftBodyRef = useRef<RapierRigidBody | null>(null);
  const rightBodyRef = useRef<RapierRigidBody | null>(null);

  const initialLeft = isOpen ? -swingOutward * openAngle : 0;
  const initialRight = isOpen ? swingOutward * openAngle : 0;
  const leftAngleRef = useRef(initialLeft);
  const rightAngleRef = useRef(initialRight);

  const leafWidth = (clearWidth - 0.1) / 2;
  const leafHeight = clearHeight - 0.06;
  const leafThickness = 0.062;
  const halfInner = (clearWidth - 0.08) / 2;

  const leftHingePos = useMemo<[number, number, number]>(
    () => [
      position[0] + Math.cos(rotationY) * -halfInner,
      position[1],
      position[2] - Math.sin(rotationY) * -halfInner,
    ],
    [position, rotationY, halfInner],
  );

  const rightHingePos = useMemo<[number, number, number]>(
    () => [
      position[0] + Math.cos(rotationY) * halfInner,
      position[1],
      position[2] - Math.sin(rotationY) * halfInner,
    ],
    [position, rotationY, halfInner],
  );

  useEffect(() => {
    const lb = leftBodyRef.current;
    if (lb) {
      _quat.setFromAxisAngle(_yAxis, rotationY + leftAngleRef.current);
      lb.setNextKinematicRotation({ x: _quat.x, y: _quat.y, z: _quat.z, w: _quat.w });
    }
    const rb = rightBodyRef.current;
    if (rb) {
      _quat.setFromAxisAngle(_yAxis, rotationY + rightAngleRef.current);
      rb.setNextKinematicRotation({ x: _quat.x, y: _quat.y, z: _quat.z, w: _quat.w });
    }
  }, [rotationY]);

  const interactable = useMemo<InteractableUserData>(
    () => ({
      id,
      getPrompt: () => ({
        id,
        label,
        actionText: isOpen ? 'Close Fire Bulkhead' : 'Push Open Bulkhead',
      }),
      onInteract: onToggle,
    }),
    [id, label, isOpen, onToggle],
  );

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const goalLeft = isOpen ? -swingOutward * openAngle : 0;
    const goalRight = isOpen ? swingOutward * openAngle : 0;

    leftAngleRef.current = THREE.MathUtils.damp(leftAngleRef.current, goalLeft, 5.4, dt);
    rightAngleRef.current = THREE.MathUtils.damp(rightAngleRef.current, goalRight, 5.4, dt);

    const lb = leftBodyRef.current;
    if (lb) {
      _quat.setFromAxisAngle(_yAxis, rotationY + leftAngleRef.current);
      lb.setNextKinematicRotation({ x: _quat.x, y: _quat.y, z: _quat.z, w: _quat.w });
    }
    const rb = rightBodyRef.current;
    if (rb) {
      _quat.setFromAxisAngle(_yAxis, rotationY + rightAngleRef.current);
      rb.setNextKinematicRotation({ x: _quat.x, y: _quat.y, z: _quat.z, w: _quat.w });
    }
  });

  const renderLeafMeshes = (side: 'left' | 'right') => {
    const cx = side === 'left' ? leafWidth / 2 : -leafWidth / 2;
    const astragalX = side === 'left' ? leafWidth : -leafWidth;
    return (
      <group userData={{ interactable }}>
        {/* Heavy steel fire leaf */}
        <mesh
          position={[cx, leafHeight / 2 + 0.01, 0]}
          scale={[leafWidth, leafHeight, leafThickness]}
          geometry={kit.geo.unitBox}
          material={kit.materials.darkLaminate}
          castShadow
          receiveShadow
        />
        {/* Three steel barrel hinges */}
        {[0.34, 1.12, 1.88].map((hy, idx) => (
          <mesh
            key={`h-${idx}`}
            position={[0, hy, 0.036]}
            scale={[0.024, 0.095, 0.024]}
            geometry={kit.geo.unitCylinder}
            material={kit.materials.brushedAluminum}
          />
        ))}
        {/* Brushed aluminum kickplates (both faces) */}
        {[-1, 1].map((sz) => (
          <mesh
            key={`k-${sz}`}
            position={[cx, 0.16, sz * (leafThickness / 2 + 0.004)]}
            scale={[leafWidth - 0.06, 0.28, 0.008]}
            geometry={kit.geo.unitBox}
            material={kit.materials.brushedAluminum}
          />
        ))}
        {/* Dual crash push bars */}
        {[-1, 1].map((sz) => (
          <mesh
            key={`b-${sz}`}
            position={[cx, 0.98, sz * (leafThickness / 2 + 0.032)]}
            scale={[leafWidth * 0.74, 0.058, 0.04]}
            geometry={kit.geo.unitBox}
            material={kit.materials.brushedAluminum}
          />
        ))}
        {/* Narrow wired fire vision lite */}
        <mesh
          position={[cx, 1.56, 0]}
          scale={[0.24, 0.48, leafThickness + 0.01]}
          geometry={kit.geo.unitBox}
          material={kit.materials.darkSteel}
        />
        <mesh
          position={[cx, 1.56, 0]}
          scale={[0.18, 0.42, leafThickness + 0.014]}
          geometry={kit.geo.unitBox}
          material={kit.materials.observationGlass}
          renderOrder={2}
        />
        {/* Meeting astragal flange on left leaf */}
        {side === 'left' && (
          <mesh
            position={[astragalX, leafHeight / 2 + 0.01, 0]}
            scale={[0.026, leafHeight, leafThickness + 0.014]}
            geometry={kit.geo.unitBox}
            material={kit.materials.darkSteel}
          />
        )}
      </group>
    );
  };

  return (
    <group>
      <DoorFrameModule
        kit={kit}
        position={position}
        rotationY={rotationY}
        clearWidth={clearWidth}
        clearHeight={clearHeight}
        wallThickness={wallThickness}
        withThreshold
      />

      {/* Left hinged kinematic leaf */}
      <RigidBody
        ref={leftBodyRef}
        type="kinematicPosition"
        colliders={false}
        position={leftHingePos}
        rotation={[0, rotationY + initialLeft, 0]}
      >
        <CuboidCollider
          args={[leafWidth / 2, leafHeight / 2, leafThickness / 2 + 0.012]}
          position={[leafWidth / 2, leafHeight / 2 + 0.01, 0]}
        />
        {renderLeafMeshes('left')}
      </RigidBody>

      {/* Right hinged kinematic leaf */}
      <RigidBody
        ref={rightBodyRef}
        type="kinematicPosition"
        colliders={false}
        position={rightHingePos}
        rotation={[0, rotationY + initialRight, 0]}
      >
        <CuboidCollider
          args={[leafWidth / 2, leafHeight / 2, leafThickness / 2 + 0.012]}
          position={[-leafWidth / 2, leafHeight / 2 + 0.01, 0]}
        />
        {renderLeafMeshes('right')}
      </RigidBody>
    </group>
  );
}

