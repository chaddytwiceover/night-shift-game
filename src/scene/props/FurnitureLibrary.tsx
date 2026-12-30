import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import type { MaterialLibrary } from '../../three/materials';
import {
  SHARED_BOX,
  SHARED_CYL_12,
  SHARED_CYL_16,
  SHARED_PLANE,
  noopRaycast,
} from '../../three/sharedPropAssets';
import { CustomGlbModelRenderer, useCustomSlotModel } from './CustomGlbModels';

const _rackDummy = new THREE.Object3D();
const _rackColor = new THREE.Color();

const COOLER_COLLAR_GEO = new THREE.CylinderGeometry(0.115, 0.13, 0.045, 18);
const COOLER_NECK_GEO = new THREE.CylinderGeometry(0.11, 0.132, 0.05, 18);
const COOLER_COLD_TAP_MAT = new THREE.MeshStandardMaterial({
  color: '#3c6e91',
  roughness: 0.35,
  metalness: 0.1,
});
const COOLER_WATER_MAT = new THREE.MeshStandardMaterial({
  color: '#6fa6bf',
  transparent: true,
  opacity: 0.35,
  roughness: 0.15,
  metalness: 0.05,
  depthWrite: false,
});

export interface FurnitureBaseProps {
  materials: MaterialLibrary;
  position?: [number, number, number];
  rotation?: [number, number, number];
  withCollider?: boolean;
}

function seededRand(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface CubiclePartitionProps extends FurnitureBaseProps {
  width?: number;
  depth?: number;
  panelHeight?: number;
  includeOverheadBin?: boolean;
  includePedestal?: boolean;
}

/**
 * Modular early-2000s acoustic cubicle workstation bay pivoted bottom-center (y = 0).
 * Open front faces +Z. Built with acoustic fabric panels, anodized aluminum trim posts,
 * base cable raceway, oak work surface, overhead flipper storage bin, and rolling pedestal.
 */
export function CubiclePartitionModule({
  materials,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  width = 1.85,
  depth = 1.55,
  panelHeight = 1.42,
  includeOverheadBin = true,
  includePedestal = true,
  withCollider = true,
}: CubiclePartitionProps) {
  const wallT = 0.065;
  const halfW = width / 2;
  const halfD = depth / 2;
  const deskY = 0.74;
  const deskDepth = 0.66;

  return (
    <group position={position} rotation={rotation}>
      {/* Back acoustic partition wall (z = -halfD) */}
      <mesh
        position={[0, panelHeight / 2, -halfD]}
        scale={[width - 0.06, panelHeight - 0.14, wallT]}
        geometry={SHARED_BOX}
        material={materials.cubicleFabric}
        castShadow
        receiveShadow
      />
      {/* Back top aluminum cap rail + bottom dark cable raceway */}
      <mesh
        position={[0, panelHeight - 0.025, -halfD]}
        scale={[width + 0.02, 0.05, wallT + 0.012]}
        geometry={SHARED_BOX}
        material={materials.brushedAluminum}
        raycast={noopRaycast}
      />
      <mesh
        position={[0, 0.06, -halfD]}
        scale={[width, 0.12, wallT + 0.012]}
        geometry={SHARED_BOX}
        material={materials.baseboard}
        raycast={noopRaycast}
      />

      {/* Left & Right acoustic wing panels */}
      {([-1, 1] as const).map((side) => {
        const px = side * halfW;
        return (
          <group key={side}>
            <mesh
              position={[px, panelHeight / 2, 0]}
              scale={[wallT, panelHeight - 0.14, depth - 0.06]}
              geometry={SHARED_BOX}
              material={materials.cubicleFabric}
              castShadow
              receiveShadow
            />
            <mesh
              position={[px, panelHeight - 0.025, 0]}
              scale={[wallT + 0.012, 0.05, depth + 0.02]}
              geometry={SHARED_BOX}
              material={materials.brushedAluminum}
              raycast={noopRaycast}
            />
            <mesh
              position={[px, 0.06, 0]}
              scale={[wallT + 0.012, 0.12, depth]}
              geometry={SHARED_BOX}
              material={materials.baseboard}
              raycast={noopRaycast}
            />
            {/* Front & rear vertical anodized aluminum corner posts */}
            <mesh
              position={[px, panelHeight / 2, -halfD]}
              scale={[wallT + 0.016, panelHeight, wallT + 0.016]}
              geometry={SHARED_BOX}
              material={materials.brushedAluminum}
              raycast={noopRaycast}
            />
            <mesh
              position={[px, panelHeight / 2, halfD]}
              scale={[wallT + 0.016, panelHeight, wallT + 0.016]}
              geometry={SHARED_BOX}
              material={materials.brushedAluminum}
              raycast={noopRaycast}
            />
          </group>
        );
      })}

      {/* Main oak laminate work surface */}
      <mesh
        position={[0, deskY, -halfD + deskDepth / 2 + wallT / 2]}
        scale={[width - wallT, 0.042, deskDepth]}
        geometry={SHARED_BOX}
        material={materials.woodVeneer}
        castShadow
        receiveShadow
      />
      {/* Front aluminum edge strip + cable grommet */}
      <mesh
        position={[0, deskY, -halfD + deskDepth + wallT / 2 + 0.005]}
        scale={[width - wallT, 0.038, 0.01]}
        geometry={SHARED_BOX}
        material={materials.brushedAluminum}
        raycast={noopRaycast}
      />
      <mesh
        position={[halfW - 0.28, deskY + 0.024, -halfD + 0.16]}
        scale={[0.032, 0.008, 0.032]}
        geometry={SHARED_CYL_12}
        material={materials.baseboard}
        raycast={noopRaycast}
      />

      {/* Side return wing desk (left side) */}
      <mesh
        position={[-halfW + 0.31, deskY, 0.18]}
        scale={[0.56, 0.042, depth - deskDepth - 0.14]}
        geometry={SHARED_BOX}
        material={materials.woodVeneer}
        castShadow
        receiveShadow
      />
      {/* Support leg under return wing */}
      <mesh
        position={[-halfW + 0.54, deskY / 2, halfD - 0.12]}
        scale={[0.045, deskY, 0.045]}
        geometry={SHARED_BOX}
        material={materials.darkSteel}
        raycast={noopRaycast}
      />

      {/* Overhead flipper storage bin with task light hood */}
      {includeOverheadBin && (
        <group position={[0, panelHeight - 0.18, -halfD + 0.22]}>
          <mesh
            scale={[width - 0.14, 0.34, 0.34]}
            geometry={SHARED_BOX}
            material={materials.darkSteel}
            raycast={noopRaycast}
            castShadow
          />
          {/* Flipper door front with horizontal pull recess */}
          <mesh
            position={[0, 0, 0.175]}
            scale={[width - 0.18, 0.3, 0.016]}
            geometry={SHARED_BOX}
            material={materials.darkLaminate}
            raycast={noopRaycast}
          />
          <mesh
            position={[0, -0.11, 0.186]}
            scale={[width - 0.32, 0.018, 0.012]}
            geometry={SHARED_BOX}
            material={materials.brushedAluminum}
            raycast={noopRaycast}
          />
          {/* Under-cabinet fluorescent task bar (unlit/subtle diffuser) */}
          <mesh
            position={[0, -0.182, -0.05]}
            scale={[width * 0.55, 0.02, 0.06]}
            geometry={SHARED_BOX}
            material={materials.switchPlastic}
            raycast={noopRaycast}
          />
        </group>
      )}

      {/* Under-desk 3-drawer rolling steel pedestal */}
      {includePedestal && (
        <group position={[halfW - 0.28, 0, -halfD + 0.36]}>
          <mesh
            position={[0, 0.33, 0]}
            scale={[0.42, 0.66, 0.54]}
            geometry={SHARED_BOX}
            material={materials.darkSteel}
            raycast={noopRaycast}
            castShadow
            receiveShadow
          />
          {[0.14, 0.34, 0.54].map((dy, idx) => (
            <group key={idx}>
              <mesh
                position={[0, dy, 0.276]}
                scale={[0.37, 0.17, 0.014]}
                geometry={SHARED_BOX}
                material={materials.darkLaminate}
                raycast={noopRaycast}
              />
              <mesh
                position={[0, dy + 0.02, 0.288]}
                scale={[0.12, 0.014, 0.014]}
                geometry={SHARED_BOX}
                material={materials.brushedAluminum}
                raycast={noopRaycast}
              />
            </group>
          ))}
        </group>
      )}

      {withCollider && (
        <RigidBody type="fixed" colliders={false}>
          {/* Back wall + desk core */}
          <CuboidCollider
            args={[width / 2, panelHeight / 2, wallT / 2 + 0.02]}
            position={[0, panelHeight / 2, -halfD]}
          />
          <CuboidCollider
            args={[width / 2 - 0.04, deskY / 2, deskDepth / 2]}
            position={[0, deskY / 2, -halfD + deskDepth / 2 + wallT / 2]}
          />
          {/* Left & right wing walls */}
          <CuboidCollider
            args={[wallT / 2 + 0.02, panelHeight / 2, depth / 2]}
            position={[-halfW, panelHeight / 2, 0]}
          />
          <CuboidCollider
            args={[wallT / 2 + 0.02, panelHeight / 2, depth / 2]}
            position={[halfW, panelHeight / 2, 0]}
          />
        </RigidBody>
      )}
    </group>
  );
}

export interface ConferenceTableProps extends FurnitureBaseProps {
  length?: number;
  width?: number;
}

/**
 * Executive corporate conference table pivoted bottom-center (y = 0).
 * Features oak veneer slab, aluminum reveal perimeter, recessed center data/power trough,
 * and dual slab-and-column dark steel pedestal bases.
 */
export function ConferenceTableModule({
  materials,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  length = 3.2,
  width = 1.24,
  withCollider = true,
}: ConferenceTableProps) {
  const topY = 0.74;
  const pedOffset = length * 0.28;

  return (
    <group position={position} rotation={rotation}>
      {/* Main thick corporate veneer tabletop */}
      <mesh
        position={[0, topY, 0]}
        scale={[length, 0.056, width]}
        geometry={SHARED_BOX}
        material={materials.woodVeneer}
        castShadow
        receiveShadow
      />
      {/* Brushed aluminum lower edge reveal apron */}
      <mesh
        position={[0, topY - 0.036, 0]}
        scale={[length - 0.08, 0.018, width - 0.08]}
        geometry={SHARED_BOX}
        material={materials.brushedAluminum}
        raycast={noopRaycast}
      />
      {/* Recessed central cable/teleconference trough */}
      <mesh
        position={[0, topY + 0.03, 0]}
        scale={[length * 0.56, 0.008, 0.16]}
        geometry={SHARED_BOX}
        material={materials.darkSteel}
        raycast={noopRaycast}
      />
      {/* Twin brushed steel hinged access hatches along trough */}
      {[-length * 0.14, length * 0.14].map((hx, idx) => (
        <mesh
          key={idx}
          position={[hx, topY + 0.035, 0]}
          scale={[0.32, 0.006, 0.12]}
          geometry={SHARED_BOX}
          material={materials.brushedAluminum}
          raycast={noopRaycast}
        />
      ))}
      {/* Structural under-frame steel stretcher beam */}
      <mesh
        position={[0, 0.58, 0]}
        scale={[length * 0.62, 0.09, 0.16]}
        geometry={SHARED_BOX}
        material={materials.darkSteel}
        raycast={noopRaycast}
      />

      {/* Dual dark-steel pedestal bases */}
      {[-pedOffset, pedOffset].map((px, idx) => (
        <group key={idx} position={[px, 0, 0]}>
          {/* Floor plinth foot */}
          <mesh
            position={[0, 0.024, 0]}
            scale={[0.36, 0.048, width * 0.68]}
            geometry={SHARED_BOX}
            material={materials.baseboard}
            raycast={noopRaycast}
            receiveShadow
          />
          {/* Central slab pedestal column */}
          <mesh
            position={[0, 0.38, 0]}
            scale={[0.24, 0.68, width * 0.52]}
            geometry={SHARED_BOX}
            material={materials.darkSteel}
            raycast={noopRaycast}
            castShadow
            receiveShadow
          />
          {/* Vertical brushed aluminum accent strip */}
          <mesh
            position={[0, 0.38, width * 0.264]}
            scale={[0.04, 0.62, 0.008]}
            geometry={SHARED_BOX}
            material={materials.brushedAluminum}
            raycast={noopRaycast}
          />
          <mesh
            position={[0, 0.38, -width * 0.264]}
            scale={[0.04, 0.62, 0.008]}
            geometry={SHARED_BOX}
            material={materials.brushedAluminum}
            raycast={noopRaycast}
          />
        </group>
      ))}

      {withCollider && (
        <RigidBody type="fixed" colliders={false}>
          <CuboidCollider args={[length / 2, (topY + 0.03) / 2, width / 2]} position={[0, (topY + 0.03) / 2, 0]} />
        </RigidBody>
      )}
    </group>
  );
}

export interface ArchiveRackProps extends FurnitureBaseProps {
  width?: number;
  height?: number;
  depth?: number;
  tiers?: number;
  /** Populate shelves with instanced Meridian archive banker boxes (0 = empty rack) */
  boxDensity?: number;
  seed?: number;
}

/**
 * Industrial slotted-angle steel archive shelving bay pivoted bottom-center (y = 0).
 * Optionally populates shelves with batched InstancedMesh Meridian banker boxes + lids.
 */
export function ArchiveRackModule({
  materials,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  width = 1.24,
  height = 2.08,
  depth = 0.48,
  tiers = 4,
  boxDensity = 0.72,
  seed = 1408,
  withCollider = true,
}: ArchiveRackProps) {
  const halfW = width / 2;
  const halfD = depth / 2;

  const shelfHeights = useMemo(() => {
    const arr: number[] = [];
    const usableTop = height - 0.38;
    const base = 0.14;
    const count = Math.max(2, tiers);
    for (let i = 0; i < count; i++) {
      arr.push(base + (i / (count - 1)) * (usableTop - base));
    }
    return arr;
  }, [height, tiers]);

  const boxTransforms = useMemo(() => {
    if (boxDensity <= 0) return [];
    const rand = seededRand(seed);
    const boxW = 0.33;
    const boxH = 0.27;
    const boxD = 0.39;
    const cols = Math.max(1, Math.floor((width - 0.12) / (boxW + 0.04)));
    const stepX = (width - 0.16) / cols;
    const items: { x: number; y: number; z: number; rotY: number; shade: number }[] = [];

    for (const sy of shelfHeights) {
      for (let c = 0; c < cols; c++) {
        if (rand() > boxDensity) continue;
        const cx = -halfW + 0.08 + stepX * (c + 0.5) + (rand() - 0.5) * 0.025;
        const cz = (rand() - 0.5) * 0.03;
        const rotY = (rand() - 0.5) * 0.12;
        items.push({
          x: cx,
          y: sy + 0.015 + boxH / 2,
          z: cz,
          rotY,
          shade: 0.88 + rand() * 0.2,
        });
      }
    }
    return items.map((it) => ({ ...it, boxW, boxH, boxD }));
  }, [boxDensity, halfW, seed, shelfHeights, width]);

  const bodyMeshRef = useRef<THREE.InstancedMesh | null>(null);
  const lidMeshRef = useRef<THREE.InstancedMesh | null>(null);

  useLayoutEffect(() => {
    const body = bodyMeshRef.current;
    const lid = lidMeshRef.current;
    if (!body || !lid || boxTransforms.length === 0) return;

    boxTransforms.forEach((b, i) => {
      _rackDummy.position.set(b.x, b.y, b.z);
      _rackDummy.rotation.set(0, b.rotY, 0);
      _rackDummy.scale.set(b.boxW, b.boxH, b.boxD);
      _rackDummy.updateMatrix();
      body.setMatrixAt(i, _rackDummy.matrix);
      _rackColor.setRGB(b.shade, b.shade * 0.99, b.shade * 0.96);
      body.setColorAt(i, _rackColor);

      _rackDummy.position.set(b.x, b.y + b.boxH / 2 + 0.012, b.z);
      _rackDummy.scale.set(b.boxW + 0.016, 0.036, b.boxD + 0.016);
      _rackDummy.updateMatrix();
      lid.setMatrixAt(i, _rackDummy.matrix);
      lid.setColorAt(i, _rackColor);
    });

    body.instanceMatrix.needsUpdate = true;
    lid.instanceMatrix.needsUpdate = true;
    if (body.instanceColor) body.instanceColor.needsUpdate = true;
    if (lid.instanceColor) lid.instanceColor.needsUpdate = true;
    body.computeBoundingSphere();
    lid.computeBoundingSphere();
  }, [boxTransforms]);

  return (
    <group position={position} rotation={rotation}>
      {/* 4 vertical slotted steel corner uprights */}
      {[
        [-halfW + 0.02, -halfD + 0.02],
        [halfW - 0.02, -halfD + 0.02],
        [-halfW + 0.02, halfD - 0.02],
        [halfW - 0.02, halfD - 0.02],
      ].map(([ux, uz], idx) => (
        <mesh
          key={idx}
          position={[ux, height / 2, uz]}
          scale={[0.036, height, 0.036]}
          geometry={SHARED_BOX}
          material={materials.darkSteel}
          raycast={noopRaycast}
          castShadow
          receiveShadow
        />
      ))}

      {/* Steel shelf decks with front reinforcement lip */}
      {shelfHeights.map((sy, idx) => (
        <group key={idx} position={[0, sy, 0]}>
          <mesh
            scale={[width - 0.03, 0.026, depth - 0.03]}
            geometry={SHARED_BOX}
            material={materials.darkLaminate}
            raycast={noopRaycast}
            castShadow
            receiveShadow
          />
          <mesh
            position={[0, -0.008, halfD - 0.012]}
            scale={[width - 0.04, 0.018, 0.01]}
            geometry={SHARED_BOX}
            material={materials.brushedAluminum}
            raycast={noopRaycast}
          />
        </group>
      ))}

      {/* Rear diagonal sway brace */}
      <mesh
        position={[0, height * 0.5, -halfD + 0.015]}
        rotation={[0, 0, Math.atan2(height * 0.72, width * 0.85)]}
        scale={[Math.hypot(width * 0.85, height * 0.72), 0.022, 0.008]}
        geometry={SHARED_BOX}
        material={materials.darkSteel}
        raycast={noopRaycast}
      />

      {/* Batched InstancedMesh Meridian archive banker boxes */}
      {boxTransforms.length > 0 && (
        <>
          <instancedMesh
            ref={bodyMeshRef}
            args={[SHARED_BOX, materials.bankerBox, boxTransforms.length]}
            raycast={noopRaycast}
            castShadow
            receiveShadow
          />
          <instancedMesh
            ref={lidMeshRef}
            args={[SHARED_BOX, materials.bankerBoxLid, boxTransforms.length]}
            raycast={noopRaycast}
            castShadow
            receiveShadow
          />
        </>
      )}

      {withCollider && (
        <RigidBody type="fixed" colliders={false}>
          <CuboidCollider args={[width / 2, height / 2, depth / 2]} position={[0, height / 2, 0]} />
        </RigidBody>
      )}
    </group>
  );
}

export interface ReceptionCounterProps extends FurnitureBaseProps {
  width?: number;
  depth?: number;
}

/**
 * Corporate Meridian reception counter pivoted bottom-center (y = 0).
 * Visitor-facing front (+Z) features recessed toe-kick, oak veneer fascia with brushed aluminum
 * horizontal reveal bands, Meridian wall plaque, and elevated transaction ledge.
 */
export function ReceptionCounterModule({
  materials,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  width = 2.8,
  depth = 0.92,
  withCollider = true,
}: ReceptionCounterProps) {
  const halfD = depth / 2;

  return (
    <group position={position} rotation={rotation}>
      {/* Recessed dark toe-kick plinth */}
      <mesh
        position={[0, 0.06, 0.02]}
        scale={[width - 0.1, 0.12, depth - 0.12]}
        geometry={SHARED_BOX}
        material={materials.baseboard}
        raycast={noopRaycast}
      />
      {/* Main front oak fascia wall */}
      <mesh
        position={[0, 0.6, halfD - 0.08]}
        scale={[width, 0.98, 0.14]}
        geometry={SHARED_BOX}
        material={materials.woodVeneer}
        castShadow
        receiveShadow
      />
      {/* Left & right side return cheeks */}
      {([-1, 1] as const).map((side) => (
        <mesh
          key={side}
          position={[side * (width / 2 - 0.06), 0.56, 0]}
          scale={[0.12, 0.98, depth]}
          geometry={SHARED_BOX}
          material={materials.woodVeneer}
          castShadow
          receiveShadow
        />
      ))}
      {/* Brushed aluminum architectural reveal trim bands across front */}
      {[0.32, 0.88].map((ry, i) => (
        <mesh
          key={i}
          position={[0, ry, halfD - 0.005]}
          scale={[width + 0.01, 0.022, 0.012]}
          geometry={SHARED_BOX}
          material={materials.brushedAluminum}
          raycast={noopRaycast}
        />
      ))}
      {/* Front branded Meridian emblem plaque */}
      <mesh
        position={[0, 0.6, halfD + 0.002]}
        scale={[0.88, 0.44, 0.016]}
        geometry={SHARED_BOX}
        material={materials.brushedAluminum}
        raycast={noopRaycast}
      />
      <mesh
        position={[0, 0.6, halfD + 0.012]}
        scale={[0.82, 0.38, 1]}
        geometry={SHARED_PLANE}
        material={materials.plaqueFace}
        raycast={noopRaycast}
      />
      {/* Elevated visitor transaction ledge (y = 1.10) */}
      <mesh
        position={[0, 1.11, halfD - 0.12]}
        scale={[width + 0.06, 0.05, 0.34]}
        geometry={SHARED_BOX}
        material={materials.darkLaminate}
        castShadow
        receiveShadow
      />
      {/* Lower clerk desktop surface (y = 0.74) */}
      <mesh
        position={[0, 0.74, -0.08]}
        scale={[width - 0.18, 0.045, depth - 0.24]}
        geometry={SHARED_BOX}
        material={materials.woodVeneer}
        castShadow
        receiveShadow
      />

      {withCollider && (
        <RigidBody type="fixed" colliders={false}>
          <CuboidCollider args={[width / 2, 0.57, depth / 2]} position={[0, 0.57, 0]} />
        </RigidBody>
      )}
    </group>
  );
}

export interface EmployeeLockerBankProps extends FurnitureBaseProps {
  bays?: number;
  height?: number;
}

/**
 * Banked institutional steel employee lockers pivoted bottom-center (y = 0), doors facing +Z.
 * Features steel body shell, kickbase plinth, textured louvered doors, recessed handles,
 * and sloped top dust cap.
 */
export function EmployeeLockerBankModule({
  materials,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  bays = 3,
  height = 1.88,
  withCollider = true,
}: EmployeeLockerBankProps) {
  const bayWidth = 0.36;
  const totalWidth = Math.max(1, bays) * bayWidth;
  const depth = 0.46;
  const halfD = depth / 2;
  const bodyH = height - 0.1;

  return (
    <group position={position} rotation={rotation}>
      {/* Recessed dark plinth base */}
      <mesh
        position={[0, 0.05, -0.01]}
        scale={[totalWidth - 0.02, 0.1, depth - 0.04]}
        geometry={SHARED_BOX}
        material={materials.baseboard}
        raycast={noopRaycast}
      />
      {/* Main steel locker bank enclosure */}
      <mesh
        position={[0, 0.1 + bodyH / 2, -0.01]}
        scale={[totalWidth, bodyH, depth - 0.02]}
        geometry={SHARED_BOX}
        material={materials.darkSteel}
        castShadow
        receiveShadow
      />
      {/* Top brushed steel cap trim */}
      <mesh
        position={[0, height + 0.012, 0]}
        scale={[totalWidth + 0.016, 0.024, depth + 0.01]}
        geometry={SHARED_BOX}
        material={materials.brushedAluminum}
        raycast={noopRaycast}
      />

      {/* Individual locker bay doors, handles, and hinge pins */}
      {Array.from({ length: Math.max(1, bays) }).map((_, idx) => {
        const bx = -totalWidth / 2 + bayWidth * (idx + 0.5);
        return (
          <group key={idx} position={[bx, 0.1 + bodyH / 2, halfD - 0.008]}>
            {/* Stamped louvered locker door panel */}
            <mesh
              scale={[bayWidth - 0.022, bodyH - 0.036, 0.02]}
              geometry={SHARED_BOX}
              material={materials.lockerDoor}
              raycast={noopRaycast}
              castShadow
              receiveShadow
            />
            {/* Recessed brushed aluminum handle pocket */}
            <mesh
              position={[bayWidth * 0.32, 0.02, 0.014]}
              scale={[0.036, 0.12, 0.014]}
              geometry={SHARED_BOX}
              material={materials.brushedAluminum}
              raycast={noopRaycast}
            />
            {/* Padlock hasp / latch tab */}
            <mesh
              position={[bayWidth * 0.32, 0.0, 0.024]}
              scale={[0.016, 0.048, 0.014]}
              geometry={SHARED_BOX}
              material={materials.darkLaminate}
              raycast={noopRaycast}
            />
          </group>
        );
      })}

      {withCollider && (
        <RigidBody type="fixed" colliders={false}>
          <CuboidCollider
            args={[totalWidth / 2, height / 2, depth / 2]}
            position={[0, height / 2, 0]}
          />
        </RigidBody>
      )}
    </group>
  );
}

/**
 * Corporate 5-gallon bottled water cooler pivoted bottom-center (y = 0), taps facing +Z.
 * Built with matte off-white body, recessed drip alcove, hot/cold spigots, side paper cup
 * dispenser tube, and translucent polycarbonate 5-gallon bottle with inner water volume.
 */
export function WaterCoolerModule({
  materials,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  withCollider = true,
}: FurnitureBaseProps) {
  const customCooler = useCustomSlotModel('water-cooler');
  if (customCooler) {
    return (
      <group position={position} rotation={rotation}>
        <CustomGlbModelRenderer record={customCooler} positionOverride={[0, 0, 0]} rotationYOverride={0} />
        {withCollider && (
          <RigidBody type="fixed" colliders={false}>
            <CuboidCollider args={[0.2, 0.7, 0.2]} position={[0, 0.7, 0]} />
          </RigidBody>
        )}
      </group>
    );
  }

  return (
    <group position={position} rotation={rotation}>
      {/* Floor base plinth */}
      <mesh
        position={[0, 0.025, 0]}
        scale={[0.35, 0.05, 0.35]}
        geometry={SHARED_BOX}
        material={materials.baseboard}
        raycast={noopRaycast}
      />
      {/* Main white-enamel cabinet lower body */}
      <mesh
        position={[0, 0.5, 0]}
        scale={[0.34, 0.9, 0.34]}
        geometry={SHARED_BOX}
        material={materials.ceramicWhite}
        raycast={noopRaycast}
        castShadow
        receiveShadow
      />
      {/* Recessed dark dispensing alcove */}
      <mesh
        position={[0, 0.74, 0.145]}
        scale={[0.25, 0.24, 0.065]}
        geometry={SHARED_BOX}
        material={materials.darkLaminate}
        raycast={noopRaycast}
      />
      {/* Drip catch shelf + brushed metal grate */}
      <mesh
        position={[0, 0.615, 0.175]}
        scale={[0.26, 0.022, 0.09]}
        geometry={SHARED_BOX}
        material={materials.darkSteel}
        raycast={noopRaycast}
      />
      <mesh
        position={[0, 0.629, 0.178]}
        scale={[0.22, 0.006, 0.065]}
        geometry={SHARED_BOX}
        material={materials.brushedAluminum}
        raycast={noopRaycast}
      />
      {/* Cold (blue-slate) & Hot (muted red) spigot paddles */}
      <mesh
        position={[-0.055, 0.81, 0.185]}
        scale={[0.024, 0.048, 0.024]}
        geometry={SHARED_BOX}
        material={COOLER_COLD_TAP_MAT}
        raycast={noopRaycast}
      />
      <mesh
        position={[0.055, 0.81, 0.185]}
        scale={[0.024, 0.048, 0.024]}
        geometry={SHARED_BOX}
        material={materials.fireRed}
        raycast={noopRaycast}
      />
      {/* Side wall-mounted conical paper cup dispenser tube */}
      <mesh
        position={[0.195, 0.78, 0.02]}
        scale={[0.036, 0.34, 0.036]}
        geometry={SHARED_CYL_12}
        material={materials.brushedAluminum}
        raycast={noopRaycast}
      />
      <mesh
        position={[0.195, 0.955, 0.02]}
        scale={[0.04, 0.018, 0.04]}
        geometry={SHARED_CYL_12}
        material={materials.darkSteel}
        raycast={noopRaycast}
      />
      {/* Bottle collar ring */}
      <mesh
        position={[0, 0.97, 0]}
        geometry={COOLER_COLLAR_GEO}
        material={materials.darkSteel}
        raycast={noopRaycast}
      />
      {/* Inverted 5-gallon translucent polycarbonate water jug */}
      <mesh
        position={[0, 1.18, 0]}
        scale={[0.132, 0.36, 0.132]}
        geometry={SHARED_CYL_16}
        material={materials.waterBottle}
        raycast={noopRaycast}
        castShadow
      />
      <mesh
        position={[0, 1.385, 0]}
        geometry={COOLER_NECK_GEO}
        material={materials.waterBottle}
        raycast={noopRaycast}
      />
      {/* Inner water level meniscus subtle volume */}
      <mesh
        position={[0, 1.11, 0]}
        scale={[0.122, 0.21, 0.122]}
        geometry={SHARED_CYL_16}
        material={COOLER_WATER_MAT}
        raycast={noopRaycast}
      />

      {withCollider && (
        <RigidBody type="fixed" colliders={false}>
          <CuboidCollider args={[0.2, 0.7, 0.2]} position={[0, 0.7, 0]} />
        </RigidBody>
      )}
    </group>
  );
}
