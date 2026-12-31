import * as THREE from 'three';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import type { MaterialLibrary } from '../../three/materials';
import {
  noopRaycast,
  SHARED_BOX,
  SHARED_CYL_10,
  SHARED_CYL_12,
  SHARED_PLANE,
} from '../../three/sharedPropAssets';
import { FLOOR_HEIGHT } from '../architecture/constants';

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
 * Meridian banker boxes and tilted audit binders. Bottom-center anchor at y = 0.
 * Footprint ~1.08 x 0.96 x 0.56 m.
 */
export function ArchiveUtilityCart({
  materials,
  position,
  rotationY = 0,
  frosted = false,
}: ArchiveUtilityCartProps) {
  const frameMat = frosted ? materials.brushedAluminum : materials.darkSteel;

  return (
    <RigidBody
      type="fixed"
      colliders={false}
      position={position}
      rotation={[0, rotationY, 0]}
    >
      <CuboidCollider args={[0.56, 0.49, 0.3]} position={[0, 0.49, 0]} />

      {/* Four rubberized swivel caster wheels & steel forks */}
      {(
        [
          [-0.44, -0.21],
          [0.44, -0.21],
          [-0.44, 0.21],
          [0.44, 0.21],
        ] as [number, number][]
      ).map(([cx, cz], idx) => (
        <group key={`caster-${idx}`} position={[cx, 0, cz]}>
          <mesh
            position={[0, 0.048, 0]}
            rotation={[Math.PI / 2, 0, 0]}
            scale={[0.048, 0.028, 0.048]}
            geometry={SHARED_CYL_10}
            material={materials.baseboard}
            castShadow
            raycast={noopRaycast}
          />
          <mesh
            position={[0, 0.095, 0]}
            scale={[0.036, 0.06, 0.036]}
            geometry={SHARED_BOX}
            material={frameMat}
            raycast={noopRaycast}
          />
        </group>
      ))}

      {/* Lower & upper brushed stainless steel tray shelves with raised lip rails */}
      {[0.14, 0.66].map((sy, idx) => (
        <group key={`shelf-${idx}`} position={[0, sy, 0]}>
          <mesh
            scale={[1.04, 0.036, 0.52]}
            geometry={SHARED_BOX}
            material={materials.brushedAluminum}
            castShadow
            receiveShadow
            raycast={noopRaycast}
          />
          <mesh
            position={[0, 0.028, 0.25]}
            scale={[1.04, 0.028, 0.018]}
            geometry={SHARED_BOX}
            material={frameMat}
            raycast={noopRaycast}
          />
          <mesh
            position={[0, 0.028, -0.25]}
            scale={[1.04, 0.028, 0.018]}
            geometry={SHARED_BOX}
            material={frameMat}
            raycast={noopRaycast}
          />
        </group>
      ))}

      {/* Four corner tubular steel upright stanchions */}
      {(
        [
          [-0.5, -0.24],
          [0.5, -0.24],
          [-0.5, 0.24],
          [0.5, 0.24],
        ] as [number, number][]
      ).map(([px, pz], idx) => (
        <mesh
          key={`post-${idx}`}
          position={[px, 0.48, pz]}
          scale={[0.016, 0.78, 0.016]}
          geometry={SHARED_CYL_10}
          material={frameMat}
          castShadow
          raycast={noopRaycast}
        />
      ))}

      {/* Push handle bar on +X end */}
      <mesh
        position={[0.53, 0.89, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        scale={[0.016, 0.5, 0.016]}
        geometry={SHARED_CYL_10}
        material={materials.brushedAluminum}
        castShadow
        raycast={noopRaycast}
      />

      {/* Lower shelf banker archive boxes */}
      <mesh
        position={[-0.22, 0.305, 0.01]}
        rotation={[0, 0.06, 0]}
        scale={[0.42, 0.28, 0.36]}
        geometry={SHARED_BOX}
        material={materials.bankerBox}
        castShadow
        receiveShadow
        raycast={noopRaycast}
      />
      <mesh
        position={[0.24, 0.305, -0.02]}
        rotation={[0, -0.08, 0]}
        scale={[0.4, 0.28, 0.36]}
        geometry={SHARED_BOX}
        material={materials.bankerBox}
        castShadow
        receiveShadow
        raycast={noopRaycast}
      />

      {/* Upper shelf banker box + crooked lid + leaning actuarial binders */}
      <mesh
        position={[-0.22, 0.82, 0.02]}
        rotation={[0, -0.07, 0]}
        scale={[0.42, 0.28, 0.36]}
        geometry={SHARED_BOX}
        material={materials.bankerBox}
        castShadow
        receiveShadow
        raycast={noopRaycast}
      />
      <mesh
        position={[-0.21, 0.965, 0.03]}
        rotation={[0, -0.14, 0.03]}
        scale={[0.44, 0.04, 0.38]}
        geometry={SHARED_BOX}
        material={materials.bankerBoxLid}
        castShadow
        raycast={noopRaycast}
      />
      {[0.14, 0.21, 0.28, 0.36].map((bx, i) => (
        <mesh
          key={`binder-${i}`}
          position={[bx, 0.82, -0.02 + (i % 2) * 0.03]}
          rotation={[0, 0.08 * (i - 1), i === 3 ? -0.22 : 0.04]}
          scale={[0.055, 0.3, 0.26]}
          geometry={SHARED_BOX}
          material={i % 2 === 0 ? materials.binderCover : materials.darkLaminate}
          castShadow
          raycast={noopRaycast}
        />
      ))}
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

      {/* Main knocked-over 4-drawer cabinet carcass */}
      <mesh
        position={[0, 0.24, 0]}
        scale={[1.26, 0.48, 0.56]}
        geometry={SHARED_BOX}
        material={materials.crtBeige}
        castShadow
        receiveShadow
        raycast={noopRaycast}
      />

      {/* Four recessed drawer fronts along +Z face (two popped partway out) */}
      {([-0.44, -0.15, 0.14, 0.43] as const).map((dx, i) => {
        const pulledOut = i === 1 ? 0.16 : i === 2 ? 0.09 : 0.015;
        return (
          <group key={`drawer-${i}`} position={[dx, 0.24, 0.28 + pulledOut * 0.5]}>
            <mesh
              scale={[0.26, 0.41, 0.03 + pulledOut]}
              geometry={SHARED_BOX}
              material={i === 1 ? materials.darkSteel : materials.drywallAccent}
              castShadow
              raycast={noopRaycast}
            />
            {/* Brushed steel drawer pull & label frame */}
            <mesh
              position={[0, 0.04, pulledOut * 0.5 + 0.024]}
              scale={[0.09, 0.024, 0.018]}
              geometry={SHARED_BOX}
              material={materials.brushedAluminum}
              raycast={noopRaycast}
            />
          </group>
        );
      })}

      {/* Spilled floor paper sheets & manila folder debris beside open drawer */}
      {(
        [
          [-0.12, 0.008, 0.58, 0.32],
          [0.08, 0.009, 0.66, -0.48],
          [0.26, 0.008, 0.52, 0.85],
          [-0.36, 0.008, 0.46, -0.22],
          [0.44, 0.009, 0.48, 0.61],
        ] as [number, number, number, number][]
      ).map(([px, py, pz, rot], i) => (
        <mesh
          key={`sheet-${i}`}
          position={[px, py, pz]}
          rotation={[-Math.PI / 2, 0, rot]}
          scale={[0.22, 0.29, 1]}
          geometry={SHARED_PLANE}
          material={i % 2 === 0 ? materials.paperWhite : materials.memoPaper}
          receiveShadow
          raycast={noopRaycast}
        />
      ))}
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
 * a waist-to-chest sightline breaker and deliberate hallway chicane.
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

      {/* Tipped oak laminate desktop slab angled slightly past vertical */}
      <mesh
        position={[0, 0.42, 0.16]}
        rotation={[0.14, 0, 0]}
        scale={[1.46, 0.78, 0.055]}
        geometry={SHARED_BOX}
        material={materials.woodVeneer}
        castShadow
        receiveShadow
        raycast={noopRaycast}
      />

      {/* Steel modesty panel & under-desk drawer pedestal resting on floor */}
      <mesh
        position={[0.42, 0.24, -0.14]}
        scale={[0.48, 0.46, 0.56]}
        geometry={SHARED_BOX}
        material={materials.darkSteel}
        castShadow
        receiveShadow
        raycast={noopRaycast}
      />
      <mesh
        position={[-0.18, 0.42, -0.02]}
        rotation={[0.14, 0, 0]}
        scale={[0.88, 0.44, 0.03]}
        geometry={SHARED_BOX}
        material={materials.darkLaminate}
        castShadow
        raycast={noopRaycast}
      />

      {/* Jutting tubular steel desk legs on the upturned side */}
      {(
        [
          [-0.64, 0.14, -0.18],
          [-0.64, 0.68, -0.12],
          [0.64, 0.68, -0.12],
        ] as Vec3[]
      ).map(([lx, ly, lz], idx) => (
        <mesh
          key={`leg-${idx}`}
          position={[lx, ly, lz]}
          rotation={[Math.PI / 2 + 0.14, 0, 0]}
          scale={[0.045, 0.68, 0.045]}
          geometry={SHARED_BOX}
          material={materials.darkSteel}
          castShadow
          raycast={noopRaycast}
        />
      ))}

      {/* Spilled banker box jammed behind the overturned apron */}
      <mesh
        position={[-0.36, 0.15, -0.26]}
        rotation={[0, 0.34, 0]}
        scale={[0.42, 0.28, 0.34]}
        geometry={SHARED_BOX}
        material={materials.bankerBox}
        castShadow
        receiveShadow
        raycast={noopRaycast}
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

      {/* Top hazard striped barricade plank */}
      <mesh
        position={[0, 0.72, 0]}
        scale={[width, 0.16, 0.055]}
        geometry={SHARED_BOX}
        material={materials.hazardBeam}
        castShadow
        receiveShadow
        raycast={noopRaycast}
      />

      {/* Lower cross-brace */}
      <mesh
        position={[0, 0.36, 0]}
        scale={[width - 0.08, 0.075, 0.036]}
        geometry={SHARED_BOX}
        material={materials.darkSteel}
        castShadow
        raycast={noopRaycast}
      />

      {/* Twin angled A-frame galvanized steel legs */}
      {([-width * 0.4, width * 0.4] as const).map((lx, idx) => (
        <group key={`aframe-${idx}`} position={[lx, 0, 0]}>
          <mesh
            position={[0, 0.41, 0.12]}
            rotation={[-0.24, 0, 0]}
            scale={[0.042, 0.84, 0.042]}
            geometry={SHARED_BOX}
            material={materials.brushedAluminum}
            castShadow
            raycast={noopRaycast}
          />
          <mesh
            position={[0, 0.41, -0.12]}
            rotation={[0.24, 0, 0]}
            scale={[0.042, 0.84, 0.042]}
            geometry={SHARED_BOX}
            material={materials.brushedAluminum}
            castShadow
            raycast={noopRaycast}
          />
        </group>
      ))}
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

      {/* Slotted steel rack frame tipped at ~62° resting against spilled boxes */}
      <group position={[0, 0.36, 0]} rotation={[1.08, 0, 0]}>
        {(
          [
            [-0.72, -0.22],
            [0.72, -0.22],
            [-0.72, 0.22],
            [0.72, 0.22],
          ] as [number, number][]
        ).map(([px, pz], idx) => (
          <mesh
            key={`rack-post-${idx}`}
            position={[px, 0, pz]}
            scale={[0.04, 1.82, 0.04]}
            geometry={SHARED_BOX}
            material={materials.darkSteel}
            castShadow
            raycast={noopRaycast}
          />
        ))}
        {[-0.7, -0.18, 0.34, 0.82].map((sy, idx) => (
          <mesh
            key={`rack-shelf-${idx}`}
            position={[0, sy, 0]}
            scale={[1.48, 0.032, 0.46]}
            geometry={SHARED_BOX}
            material={materials.brushedAluminum}
            castShadow
            receiveShadow
            raycast={noopRaycast}
          />
        ))}
      </group>

      {/* Tumbled frost-dusted archive boxes underneath & beside the collapsed rack */}
      <mesh
        position={[-0.42, 0.15, 0.28]}
        rotation={[0, 0.28, 0]}
        scale={[0.42, 0.28, 0.36]}
        geometry={SHARED_BOX}
        material={materials.bankerBox}
        castShadow
        receiveShadow
        raycast={noopRaycast}
      />
      <mesh
        position={[0.38, 0.15, -0.22]}
        rotation={[0.14, -0.42, 0.08]}
        scale={[0.42, 0.28, 0.36]}
        geometry={SHARED_BOX}
        material={materials.bankerBox}
        castShadow
        receiveShadow
        raycast={noopRaycast}
      />
      <mesh
        position={[0.06, 0.14, 0.36]}
        rotation={[0, -0.15, 0.22]}
        scale={[0.38, 0.26, 0.34]}
        geometry={SHARED_BOX}
        material={materials.bankerBoxLid}
        castShadow
        raycast={noopRaycast}
      />
    </RigidBody>
  );
}
