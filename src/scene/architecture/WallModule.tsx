import { useMemo } from 'react';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { noopRaycast } from '../../three/sharedPropAssets';
import {
  BASEBOARD_HEIGHT,
  CHAIR_RAIL_HEIGHT,
  CROWN_TRIM_HEIGHT,
  DOOR_CLEAR_HEIGHT,
  DOOR_CLEAR_WIDTH,
  FLOOR_HEIGHT,
  WALL_THICKNESS,
  resolveWallMaterial,
  type ArchitectureKit,
  type TrimSide,
  type WallFinish,
} from './constants';

export interface WallModuleProps {
  kit: ArchitectureKit;
  /** Bottom-center anchor position [x, y, z] so y=0 rests flush on floor */
  position: [number, number, number];
  /** Span along local X axis */
  length: number;
  /** Wall height along Y axis */
  height?: number;
  /** Wall thickness along local Z axis */
  thickness?: number;
  /** Rotation around Y in radians */
  rotationY?: number;
  finish?: WallFinish;
  /** Sides receiving dark rubber cove baseboard ('front' = +Z, 'back' = -Z in local space) */
  baseboardSides?: TrimSide[];
  /** Sides receiving upper ceiling shadow reveal trim */
  crownTrimSides?: TrimSide[];
  /** Sides receiving mid-height corporate corridor bumper / chair rail */
  chairRailSides?: TrimSide[];
  castShadow?: boolean;
  receiveShadow?: boolean;
  withCollider?: boolean;
}

/**
 * Parametric corporate wall segment with world-space UV mapping,
 * optional rubber cove baseboards, ceiling shadow molding, corridor chair rails,
 * shared unit trim geometry, and a single simplified static Rapier collider.
 */
export function WallModule({
  kit,
  position,
  length,
  height = FLOOR_HEIGHT,
  thickness = WALL_THICKNESS,
  rotationY = 0,
  finish = 'drywall',
  baseboardSides = [],
  crownTrimSides = [],
  chairRailSides = [],
  castShadow = false,
  receiveShadow = true,
  withCollider = true,
}: WallModuleProps) {
  const wallMaterial = resolveWallMaterial(kit, finish);
  const tileMeters = finish === 'concrete' ? 2.4 : 2.85;

  const wallGeometry = useMemo(
    () => kit.geo.getWorldUVBox(length, height, thickness, tileMeters),
    [kit.geo, length, height, thickness, tileMeters],
  );

  const halfH = height / 2;
  const halfT = thickness / 2;

  const content = (
    <>
      <mesh
        position={[0, halfH, 0]}
        geometry={wallGeometry}
        material={wallMaterial}
        castShadow={castShadow}
        receiveShadow={receiveShadow}
      />

      {baseboardSides.map((side) => {
        const zOff = side === 'front' ? halfT + 0.008 : -halfT - 0.008;
        return (
          <mesh
            key={`bb-${side}`}
            position={[0, BASEBOARD_HEIGHT / 2, zOff]}
            scale={[length, BASEBOARD_HEIGHT, 0.016]}
            geometry={kit.geo.unitBox}
            material={kit.materials.baseboard}
            receiveShadow={receiveShadow}
            raycast={noopRaycast}
          />
        );
      })}

      {crownTrimSides.map((side) => {
        const zOff = side === 'front' ? halfT + 0.007 : -halfT - 0.007;
        return (
          <mesh
            key={`cr-${side}`}
            position={[0, height - CROWN_TRIM_HEIGHT / 2, zOff]}
            scale={[length, CROWN_TRIM_HEIGHT, 0.014]}
            geometry={kit.geo.unitBox}
            material={kit.materials.darkSteel}
            raycast={noopRaycast}
          />
        );
      })}

      {chairRailSides.map((side) => {
        if (height < CHAIR_RAIL_HEIGHT + 0.1) return null;
        const zOff = side === 'front' ? halfT + 0.012 : -halfT - 0.012;
        return (
          <mesh
            key={`rail-${side}`}
            position={[0, CHAIR_RAIL_HEIGHT, zOff]}
            scale={[length, 0.068, 0.024]}
            geometry={kit.geo.unitBox}
            material={kit.materials.chairRail}
            castShadow={castShadow}
            receiveShadow={receiveShadow}
            raycast={noopRaycast}
          />
        );
      })}
    </>
  );

  if (!withCollider) {
    return (
      <group position={position} rotation={[0, rotationY, 0]}>
        {content}
      </group>
    );
  }

  return (
    <RigidBody type="fixed" colliders={false} position={position} rotation={[0, rotationY, 0]}>
      <CuboidCollider args={[length / 2, halfH, halfT]} position={[0, halfH, 0]} />
      {content}
    </RigidBody>
  );
}

export interface WallWithDoorwayProps {
  kit: ArchitectureKit;
  /** Bottom-center anchor of the overall wall span */
  position: [number, number, number];
  /** Full span length along local X axis */
  length: number;
  height?: number;
  thickness?: number;
  rotationY?: number;
  /** Center offset of doorway along local X relative to wall center */
  doorOffset?: number;
  doorWidth?: number;
  doorHeight?: number;
  finish?: WallFinish;
  baseboardSides?: TrimSide[];
  crownTrimSides?: TrimSide[];
  chairRailSides?: TrimSide[];
}

/**
 * Parametric wall assembly automatically partitioned into left pier, right pier,
 * and lintel header around a precise clear doorway opening with matching trim
 * and exact non-overlapping Rapier colliders.
 */
export function WallWithDoorway({
  kit,
  position,
  length,
  height = FLOOR_HEIGHT,
  thickness = WALL_THICKNESS,
  rotationY = 0,
  doorOffset = 0,
  doorWidth = DOOR_CLEAR_WIDTH,
  doorHeight = DOOR_CLEAR_HEIGHT,
  finish = 'drywall',
  baseboardSides = [],
  crownTrimSides = [],
  chairRailSides = [],
}: WallWithDoorwayProps) {
  const halfLen = length / 2;
  const openLeft = doorOffset - doorWidth / 2;
  const openRight = doorOffset + doorWidth / 2;

  const leftSpan = Math.max(0, openLeft - -halfLen);
  const rightSpan = Math.max(0, halfLen - openRight);
  const headerHeight = Math.max(0, height - doorHeight);

  const leftCenter = -halfLen + leftSpan / 2;
  const rightCenter = openRight + rightSpan / 2;

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {leftSpan > 0.02 && (
        <WallModule
          kit={kit}
          position={[leftCenter, 0, 0]}
          length={leftSpan}
          height={height}
          thickness={thickness}
          finish={finish}
          baseboardSides={baseboardSides}
          crownTrimSides={crownTrimSides}
          chairRailSides={chairRailSides}
        />
      )}

      {rightSpan > 0.02 && (
        <WallModule
          kit={kit}
          position={[rightCenter, 0, 0]}
          length={rightSpan}
          height={height}
          thickness={thickness}
          finish={finish}
          baseboardSides={baseboardSides}
          crownTrimSides={crownTrimSides}
          chairRailSides={chairRailSides}
        />
      )}

      {headerHeight > 0.02 && (
        <WallModule
          kit={kit}
          position={[doorOffset, doorHeight, 0]}
          length={doorWidth}
          height={headerHeight}
          thickness={thickness}
          finish={finish}
          crownTrimSides={crownTrimSides}
        />
      )}
    </group>
  );
}
