import * as THREE from 'three';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import type { MaterialLibrary } from '../../three/materials';
import {
  noopRaycast,
  SHARED_BOX,
  SHARED_CYL_12,
  SHARED_PLANE,
} from '../../three/sharedPropAssets';
import { FLOOR_HEIGHT } from '../architecture/constants';
import { OfficeModel } from './OfficeModels';

type Vec3 = [number, number, number];

// Shared wheel ring geometry for valve handwheels on industrial glycol bridges
const PIPE_VALVE_RING_GEO = new THREE.TorusGeometry(0.11, 0.018, 8, 16);

export interface ArchiveUtilityCartProps {
  materials: MaterialLibrary;
  position: Vec3;
  rotationY?: number;
  /** Optional frost rime tinting for late-shift or west-wing carts */
  frosted?: boolean;
}

/**
 * Heavy institutional stainless-steel two-tier archive rolling cart loaded with
 * Meridian banker boxes and tilted audit binders (authored Blender 4.0.2 V0.4 GLB).
 * Bottom-center anchor at y = 0. Footprint ~1.08 x 0.98 x 0.52 m.
 */
export function ArchiveUtilityCart({
  materials,
  position,
  rotationY = 0,
  frosted = false,
}: ArchiveUtilityCartProps) {
  return (
    <RigidBody
      type="fixed"
      colliders={false}
      position={position}
      rotation={[0, rotationY, 0]}
    >
      <CuboidCollider args={[0.56, 0.49, 0.3]} position={[0, 0.49, 0]} />
      <OfficeModel
        name="archiveCart"
        materials={materials}
        decorative
        materialInstances={{
          'Warm gray laminate': materials.bankerBox,
          'Office putty': materials.bankerBoxLid,
          ...(frosted ? { 'Hammered enamel steel': materials.brushedAluminum } : {}),
        }}
      />
    </RigidBody>
  );
}

export interface TippedFilingCabinetProps {
  materials: MaterialLibrary;
  position: Vec3;
  rotationY?: number;
}

/**
 * Heavy 4-drawer putty-enamel steel filing cabinet toppled onto its side with
 * partially spilled drawers and scattered actuarial papers across the floor.
 * Footprint ~1.28 x 0.56 x 0.64 m.
 */
export function TippedFilingCabinet({
  materials,
  position,
  rotationY = 0,
}: TippedFilingCabinetProps) {
  return (
    <RigidBody
      type="fixed"
      colliders={false}
      position={position}
      rotation={[0, rotationY, 0]}
    >
      <CuboidCollider args={[0.65, 0.29, 0.34]} position={[0, 0.29, 0]} />
      <OfficeModel name="tippedCabinet" materials={materials} decorative />
    </RigidBody>
  );
}

export interface OverturnedDeskBarricadeProps {
  materials: MaterialLibrary;
  position: Vec3;
  rotationY?: number;
}

/**
 * Corporate oak-laminate workstation desk tipped onto its front apron, creating
 * a waist-to-chest sightline breaker and deliberate hallway chicane (V0.5 GLB).
 * Footprint ~1.48 x 0.86 x 0.78 m.
 */
export function OverturnedDeskBarricade({
  materials,
  position,
  rotationY = 0,
}: OverturnedDeskBarricadeProps) {
  return (
    <RigidBody
      type="fixed"
      colliders={false}
      position={position}
      rotation={[0, rotationY, 0]}
    >
      <CuboidCollider args={[0.75, 0.44, 0.4]} position={[0, 0.44, 0]} />
      <OfficeModel
        name="overturnedDesk"
        materials={materials}
        decorative
        materialInstances={{
          'Warm gray laminate': materials.woodVeneer,
          'Office putty': materials.bankerBox,
        }}
      />
    </RigidBody>
  );
}

export interface CollapsedCeilingDebrisProps {
  materials: MaterialLibrary;
  /** Floor-level center anchor [x, 0, z] */
  position: Vec3;
  rotationY?: number;
  /** Span width across the corridor along local Z */
  spanWidth?: number;
  /** Depth along travel direction (local X) */
  debrisDepth?: number;
  /** Clear walkable/crouchable headroom beneath sagging grid (1.36-1.38m forces crouch) */
  clearanceHeight?: number;
  /** Optional scattered fallen acoustic tiles on the floor */
  showFloorTiles?: boolean;
}

/**
 * Sagging suspended acoustic ceiling T-bar grid & dangling troffer baffle that drops
 * down to crouch-only clearance (1.36-1.38m), paired with shattered floor ceiling tiles.
 * Blocks standing capsule (1.64m) while cleanly allowing crouch traversal (1.08m).
 */
export function CollapsedCeilingDebris({
  materials,
  position,
  rotationY = 0,
  spanWidth = 3.2,
  debrisDepth = 1.05,
  clearanceHeight = 1.38,
  showFloorTiles = true,
}: CollapsedCeilingDebrisProps) {
  const totalBlockH = Math.max(0.4, FLOOR_HEIGHT - clearanceHeight);

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Static overhead Rapier collider blocking standing passage cleanly */}
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider
          args={[debrisDepth / 2 + 0.04, totalBlockH / 2, spanWidth / 2]}
          position={[0, clearanceHeight + totalBlockH / 2, 0]}
        />
      </RigidBody>

      {/* Main sagging extruded aluminum T-bar ceiling frame */}
      <mesh
        position={[0, clearanceHeight + 0.14, 0]}
        rotation={[0.08, 0, -0.14]}
        scale={[debrisDepth * 0.96, 0.045, spanWidth - 0.06]}
        geometry={SHARED_BOX}
        material={materials.brushedAluminum}
        castShadow
        raycast={noopRaycast}
      />

      {/* Dislodged acoustic ceiling panels wedged inside the sagging grid */}
      {[-spanWidth * 0.27, 0, spanWidth * 0.27].map((pz, idx) => (
        <mesh
          key={`sag-tile-${idx}`}
          position={[idx === 1 ? 0.06 : -0.05, clearanceHeight + 0.26 + (idx % 2) * 0.1, pz]}
          rotation={[0.16 * (idx - 1), 0.06 * idx, -0.22 + idx * 0.08]}
          scale={[0.62, 0.035, Math.min(1.1, spanWidth * 0.32)]}
          geometry={SHARED_BOX}
          material={materials.ceiling}
          castShadow
          receiveShadow
          raycast={noopRaycast}
        />
      ))}

      {/* Bent vertical steel ceiling suspension wires & angled plenum brace */}
      {[-spanWidth * 0.36, 0, spanWidth * 0.36].map((wz, idx) => (
        <mesh
          key={`wire-${idx}`}
          position={[idx === 1 ? -0.18 : 0.16, clearanceHeight + totalBlockH * 0.55, wz]}
          rotation={[0.08 * (idx - 1), 0, idx === 1 ? 0.22 : -0.18]}
          scale={[0.022, totalBlockH * 0.92, 0.022]}
          geometry={SHARED_BOX}
          material={materials.darkSteel}
          raycast={noopRaycast}
        />
      ))}

      {/* Dangling dead fluorescent troffer housing hanging at an eerie tilt */}
      <mesh
        position={[0.12, clearanceHeight + 0.38, -spanWidth * 0.12]}
        rotation={[0.24, 0.12, -0.32]}
        scale={[0.56, 0.08, 1.12]}
        geometry={SHARED_BOX}
        material={materials.darkSteel}
        castShadow
        raycast={noopRaycast}
      />

      {/* High-contrast hazard edge ribbon / bent ceiling rail cue at crouch lip */}
      <mesh
        position={[0, clearanceHeight + 0.04, 0]}
        scale={[0.14, 0.05, spanWidth - 0.08]}
        geometry={SHARED_BOX}
        material={materials.hazardBeam}
        raycast={noopRaycast}
      />

      {/* Shattered acoustic ceiling tiles & aluminum strips scattered flat on floor (non-blocking) */}
      {showFloorTiles &&
        (
          [
            [-0.42, 0.014, -spanWidth * 0.26, 0.44, 0.58, 0.34],
            [0.36, 0.015, spanWidth * 0.18, -0.62, 0.54, 0.48],
            [-0.14, 0.012, spanWidth * 0.3, 1.12, 0.42, 0.32],
            [0.48, 0.013, -spanWidth * 0.12, 0.18, 0.38, 0.52],
          ] as [number, number, number, number, number, number][]
        ).map(([tx, ty, tz, rot, sx, sz], i) => (
          <mesh
            key={`floor-tile-${i}`}
            position={[tx, ty, tz]}
            rotation={[0, rot, 0]}
            scale={[sx, 0.022, sz]}
            geometry={SHARED_BOX}
            material={materials.ceiling}
            receiveShadow
            raycast={noopRaycast}
          />
        ))}
    </group>
  );
}

export interface LowUtilityPipeBridgeProps {
  materials: MaterialLibrary;
  /** Floor-level center anchor [x, 0, z] */
  position: Vec3;
  rotationY?: number;
  /** Span width across the industrial bay along local Z */
  spanWidth?: number;
  /** Depth along travel direction (local X) */
  bridgeDepth?: number;
  /** Clear headroom beneath bottom bumper (default 1.36m => must crouch!) */
  clearanceHeight?: number;
}

/**
 * Industrial twin insulated cryo-glycol / conduit pipe bridge spanning Maintenance 14-M
 * at low crouch clearance (1.36m), with crimson handwheels, steel hangers, and hazard bumper.
 */
export function LowUtilityPipeBridge({
  materials,
  position,
  rotationY = 0,
  spanWidth = 5.4,
  bridgeDepth = 0.78,
  clearanceHeight = 1.36,
}: LowUtilityPipeBridgeProps) {
  const totalBlockH = Math.max(0.4, FLOOR_HEIGHT - clearanceHeight);

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider
          args={[bridgeDepth / 2 + 0.03, totalBlockH / 2, spanWidth / 2]}
          position={[0, clearanceHeight + totalBlockH / 2, 0]}
        />
      </RigidBody>

      {/* Bottom caution yellow/black low-clearance steel bumper */}
      <mesh
        position={[0, clearanceHeight + 0.06, 0]}
        scale={[bridgeDepth + 0.04, 0.12, spanWidth]}
        geometry={SHARED_BOX}
        material={materials.hazardBeam}
        castShadow
        raycast={noopRaycast}
      />

      {/* Twin heavy horizontal insulated glycol pipes above bumper */}
      {([-0.19, 0.19] as const).map((px, i) => (
        <mesh
          key={`glycol-pipe-${i}`}
          position={[px, clearanceHeight + 0.32 + i * 0.14, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[0.12, spanWidth, 0.12]}
          geometry={SHARED_CYL_12}
          material={i === 0 ? materials.brushedAluminum : materials.darkSteel}
          castShadow
          receiveShadow
          raycast={noopRaycast}
        />
      ))}

      {/* Upper steel unistrut conduit tray */}
      <mesh
        position={[0, clearanceHeight + 0.74, 0]}
        scale={[bridgeDepth * 0.88, 0.16, spanWidth]}
        geometry={SHARED_BOX}
        material={materials.darkSteel}
        castShadow
        raycast={noopRaycast}
      />

      {/* Vertical threaded rod hangers & structural clamping collars */}
      {[-spanWidth * 0.36, 0, spanWidth * 0.36].map((hz, idx) => (
        <group key={`hanger-${idx}`} position={[0, 0, hz]}>
          <mesh
            position={[0, clearanceHeight + totalBlockH / 2, 0]}
            scale={[bridgeDepth + 0.08, totalBlockH - 0.04, 0.065]}
            geometry={SHARED_BOX}
            material={materials.darkSteel}
            raycast={noopRaycast}
          />
          {idx === 1 && (
            <mesh
              position={[bridgeDepth / 2 + 0.06, clearanceHeight + 0.34, 0]}
              rotation={[0, Math.PI / 2, 0]}
              geometry={PIPE_VALVE_RING_GEO}
              material={materials.fireRed}
              castShadow
              raycast={noopRaycast}
            />
          )}
        </group>
      ))}
    </group>
  );
}

export interface MaintenanceCautionBarrierProps {
  materials: MaterialLibrary;
  position: Vec3;
  rotationY?: number;
  /** Optional width of the hazard sawhorse bar (default 0.92m) */
  width?: number;
}

/**
 * Institutional yellow/black hazard maintenance A-frame sawhorse barrier used for
 * spatial channeling across lobbies, restrooms, and corridors.
 */
export function MaintenanceCautionBarrier({
  materials,
  position,
  rotationY = 0,
  width = 0.92,
}: MaintenanceCautionBarrierProps) {
  return (
    <RigidBody
      type="fixed"
      colliders={false}
      position={position}
      rotation={[0, rotationY, 0]}
    >
      <CuboidCollider args={[width / 2 + 0.02, 0.42, 0.26]} position={[0, 0.42, 0]} />
      <OfficeModel
        name="cautionBarrier"
        materials={materials}
        scale={[width / 0.92, 1, 1]}
        decorative
      />
    </RigidBody>
  );
}

export interface ToppledArchiveRackProps {
  materials: MaterialLibrary;
  position: Vec3;
  rotationY?: number;
}

/**
 * Heavy slotted-steel microfilm archive shelving rack toppled onto an angled resting
 * position with tumbled banker boxes — used inside Suite 1408 Cold Vault.
 * Footprint ~1.58 x 1.05 x 0.96 m.
 */
export function ToppledArchiveRack({
  materials,
  position,
  rotationY = 0,
}: ToppledArchiveRackProps) {
  return (
    <RigidBody
      type="fixed"
      colliders={false}
      position={position}
      rotation={[0, rotationY, 0]}
    >
      <CuboidCollider args={[0.8, 0.56, 0.48]} position={[0, 0.56, 0]} />
      <OfficeModel
        name="toppledRack"
        materials={materials}
        decorative
        materialInstances={{
          'Warm gray laminate': materials.bankerBox,
          'Office putty': materials.bankerBoxLid,
        }}
      />
    </RigidBody>
  );
}
