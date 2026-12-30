import { CuboidCollider, RigidBody } from '@react-three/rapier';
import {
  BASEBOARD_HEIGHT,
  CHAIR_RAIL_HEIGHT,
  CROWN_TRIM_HEIGHT,
  FLOOR_HEIGHT,
  WALL_THICKNESS,
  resolveWallMaterial,
  type ArchitectureKit,
  type FloorSurface,
  type WallFinish,
} from './constants';
import { ExteriorWindowModule } from './ExteriorWindowModule';
import { FloorModule } from './FloorModule';
import { SuspendedCeilingModule } from './SuspendedCeilingModule';
import { WallModule } from './WallModule';

export interface StructuralColumnProps {
  kit: ArchitectureKit;
  /** Bottom-center anchor at y=0 */
  position: [number, number, number];
  width?: number;
  depth?: number;
  height?: number;
  finish?: WallFinish;
  withChairRail?: boolean;
}

/**
 * Corporate structural support column / corridor pilaster with dark rubber plinth,
 * optional mid-height bumper collar, ceiling reveal capital, and static Rapier collider.
 */
export function StructuralColumn({
  kit,
  position,
  width = 0.34,
  depth = 0.34,
  height = FLOOR_HEIGHT,
  finish = 'concrete',
  withChairRail = true,
}: StructuralColumnProps) {
  const mat = resolveWallMaterial(kit, finish);
  const columnGeo = kit.geo.getWorldUVBox(width, height, depth, 2.2);

  return (
    <RigidBody type="fixed" colliders={false} position={position}>
      <CuboidCollider args={[width / 2, height / 2, depth / 2]} position={[0, height / 2, 0]} />
      <mesh
        position={[0, height / 2, 0]}
        geometry={columnGeo}
        material={mat}
        castShadow
        receiveShadow
      />
      {/* Rubber base plinth */}
      <mesh
        position={[0, BASEBOARD_HEIGHT / 2, 0]}
        scale={[width + 0.022, BASEBOARD_HEIGHT, depth + 0.022]}
        geometry={kit.geo.unitBox}
        material={kit.materials.baseboard}
      />
      {/* Ceiling capital reveal */}
      <mesh
        position={[0, height - CROWN_TRIM_HEIGHT / 2, 0]}
        scale={[width + 0.024, CROWN_TRIM_HEIGHT, depth + 0.024]}
        geometry={kit.geo.unitBox}
        material={kit.materials.darkSteel}
      />
      {/* Optional mid-height bumper collar */}
      {withChairRail && (
        <mesh
          position={[0, CHAIR_RAIL_HEIGHT, 0]}
          scale={[width + 0.028, 0.068, depth + 0.028]}
          geometry={kit.geo.unitBox}
          material={kit.materials.chairRail}
        />
      )}
    </RigidBody>
  );
}

export interface OverheadDuctClearanceModuleProps {
  kit: ArchitectureKit;
  /** Floor-level center anchor [x, 0, z] beneath the overhead ductwork */
  position: [number, number, number];
  rotationY?: number;
  /** Width spanning across the corridor */
  spanWidth?: number;
  /** Depth along corridor travel direction */
  ductDepth?: number;
  /** Clear walkable/crouchable headroom beneath hazard beam (default 1.40m => must crouch!) */
  clearanceHeight?: number;
  ceilingHeight?: number;
}

/**
 * Low-clearance galvanized HVAC maintenance ductwork spanning a corridor.
 * Forces crouch traversal (and blocks standing up directly underneath via Rapier collider).
 */
export function OverheadDuctClearanceModule({
  kit,
  position,
  rotationY = 0,
  spanWidth = 3.58,
  ductDepth = 1.22,
  clearanceHeight = 1.4,
  ceilingHeight = FLOOR_HEIGHT,
}: OverheadDuctClearanceModuleProps) {
  const beamHeight = 0.12;
  const upperDuctBottom = clearanceHeight + beamHeight;
  const upperDuctHeight = Math.max(0.25, ceilingHeight - upperDuctBottom);
  const totalHeight = ceilingHeight - clearanceHeight;

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider
          args={[ductDepth / 2 + 0.03, totalHeight / 2, spanWidth / 2]}
          position={[0, clearanceHeight + totalHeight / 2, 0]}
        />
      </RigidBody>

      {/* Main galvanized sheet-metal HVAC trunk */}
      <mesh
        position={[0, upperDuctBottom + upperDuctHeight / 2, 0]}
        scale={[ductDepth, upperDuctHeight, spanWidth]}
        geometry={kit.geo.unitBox}
        material={kit.materials.brushedAluminum}
        castShadow
        receiveShadow
      />

      {/* Caution yellow/black low-clearance bumper along bottom edge */}
      <mesh
        position={[0, clearanceHeight + beamHeight / 2, 0]}
        scale={[ductDepth + 0.04, beamHeight, spanWidth - 0.02]}
        geometry={kit.geo.unitBox}
        material={kit.materials.hazardBeam}
        castShadow
      />

      {/* Steel vertical hanger flanges & flange bolts */}
      {[-spanWidth / 2 + 0.24, 0, spanWidth / 2 - 0.24].map((fz, idx) => (
        <mesh
          key={`flange-${idx}`}
          position={[0, clearanceHeight + totalHeight / 2, fz]}
          scale={[ductDepth + 0.08, totalHeight - 0.02, 0.075]}
          geometry={kit.geo.unitBox}
          material={kit.materials.darkSteel}
        />
      ))}
    </group>
  );
}

export type CorridorSideMode = 'solid' | 'window' | 'open';

export interface CorridorStraightModuleProps {
  kit: ArchitectureKit;
  /** Floor-level center anchor [x, 0, z] */
  position: [number, number, number];
  /** Corridor travel length along local X */
  length: number;
  /** Clear interior corridor width along local Z */
  width?: number;
  height?: number;
  rotationY?: number;
  surface?: FloorSurface;
  northSide?: CorridorSideMode;
  southSide?: CorridorSideMode;
  withChairRails?: boolean;
  showCeilingGrid?: boolean;
}

/**
 * Modular straight corporate hallway section with tiled floor,
 * instanced 3D suspended acoustic ceiling, and configurable north/south walls
 * (solid drywall with chair rails, recessed Floor 14 exterior window bay, or open).
 */
export function CorridorStraightModule({
  kit,
  position,
  length,
  width = 3.6,
  height = FLOOR_HEIGHT,
  rotationY = 0,
  surface = 'corridorTile',
  northSide = 'solid',
  southSide = 'solid',
  withChairRails = true,
  showCeilingGrid = true,
}: CorridorStraightModuleProps) {
  const halfW = width / 2;
  const wallOffsetZ = halfW + WALL_THICKNESS / 2;

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <FloorModule kit={kit} position={[0, 0, 0]} width={length} depth={width} surface={surface} />
      <SuspendedCeilingModule
        kit={kit}
        position={[0, height, 0]}
        width={length}
        depth={width}
        showPhysicalGrid={showCeilingGrid}
      />

      {northSide === 'solid' && (
        <WallModule
          kit={kit}
          position={[0, 0, -wallOffsetZ]}
          length={length}
          height={height}
          baseboardSides={['front']}
          crownTrimSides={['front']}
          chairRailSides={withChairRails ? ['front'] : []}
        />
      )}
      {northSide === 'window' && (
        <ExteriorWindowModule
          kit={kit}
          position={[0, 0, -wallOffsetZ]}
          width={length}
          height={height}
          panes={length >= 3.2 ? 3 : 2}
        />
      )}

      {southSide === 'solid' && (
        <WallModule
          kit={kit}
          position={[0, 0, wallOffsetZ]}
          length={length}
          height={height}
          baseboardSides={['back']}
          crownTrimSides={['back']}
          chairRailSides={withChairRails ? ['back'] : []}
        />
      )}
      {southSide === 'window' && (
        <ExteriorWindowModule
          kit={kit}
          position={[0, 0, wallOffsetZ]}
          rotationY={Math.PI}
          width={length}
          height={height}
          panes={length >= 3.2 ? 3 : 2}
        />
      )}
    </group>
  );
}

export interface CorridorCornerModuleProps {
  kit: ArchitectureKit;
  /** Floor-level center anchor [x, 0, z] */
  position: [number, number, number];
  /** Square junction size (matches corridor width) */
  size?: number;
  height?: number;
  /** Rotation in 90-degree increments: default opens to -X and +Z (East-to-South L-turn) */
  rotationY?: number;
  surface?: FloorSurface;
  withChairRails?: boolean;
  showCeilingGrid?: boolean;
}

/**
 * Modular 90-degree L-turn hallway junction ready for Floor 14 layout assembly.
 * Default orientation closes North (-Z) and East (+X) faces, opening to West (-X) and South (+Z).
 */
export function CorridorCornerModule({
  kit,
  position,
  size = 3.6,
  height = FLOOR_HEIGHT,
  rotationY = 0,
  surface = 'corridorTile',
  withChairRails = true,
  showCeilingGrid = true,
}: CorridorCornerModuleProps) {
  const half = size / 2;
  const wallOff = half + WALL_THICKNESS / 2;

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <FloorModule kit={kit} position={[0, 0, 0]} width={size} depth={size} surface={surface} />
      <SuspendedCeilingModule
        kit={kit}
        position={[0, height, 0]}
        width={size}
        depth={size}
        showPhysicalGrid={showCeilingGrid}
      />
      {/* North exterior wall */}
      <WallModule
        kit={kit}
        position={[0, 0, -wallOff]}
        length={size + WALL_THICKNESS}
        height={height}
        baseboardSides={['front']}
        crownTrimSides={['front']}
        chairRailSides={withChairRails ? ['front'] : []}
      />
      {/* East exterior wall */}
      <WallModule
        kit={kit}
        position={[wallOff, 0, 0]}
        length={size + WALL_THICKNESS}
        height={height}
        rotationY={Math.PI / 2}
        baseboardSides={['back']}
        crownTrimSides={['back']}
        chairRailSides={withChairRails ? ['back'] : []}
      />
      {/* Inner corner structural pilaster */}
      <StructuralColumn
        kit={kit}
        position={[-half + 0.16, 0, half - 0.16]}
        width={0.32}
        depth={0.32}
        height={height}
        withChairRail={withChairRails}
      />
    </group>
  );
}

export interface CorridorTJunctionModuleProps {
  kit: ArchitectureKit;
  position: [number, number, number];
  size?: number;
  height?: number;
  /** Default closes North (-Z) face, opening to West (-X), East (+X), and South (+Z) */
  rotationY?: number;
  surface?: FloorSurface;
  withChairRails?: boolean;
  showCeilingGrid?: boolean;
}

/**
 * Modular T-junction hallway hub ready for Phase 4 multi-wing corridor assembly.
 */
export function CorridorTJunctionModule({
  kit,
  position,
  size = 3.6,
  height = FLOOR_HEIGHT,
  rotationY = 0,
  surface = 'corridorTile',
  withChairRails = true,
  showCeilingGrid = true,
}: CorridorTJunctionModuleProps) {
  const half = size / 2;
  const wallOff = half + WALL_THICKNESS / 2;

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <FloorModule kit={kit} position={[0, 0, 0]} width={size} depth={size} surface={surface} />
      <SuspendedCeilingModule
        kit={kit}
        position={[0, height, 0]}
        width={size}
        depth={size}
        showPhysicalGrid={showCeilingGrid}
      />
      <WallModule
        kit={kit}
        position={[0, 0, -wallOff]}
        length={size}
        height={height}
        baseboardSides={['front']}
        crownTrimSides={['front']}
        chairRailSides={withChairRails ? ['front'] : []}
      />
      {/* Twin south-corner structural pilasters framing the stem branch */}
      <StructuralColumn
        kit={kit}
        position={[-half + 0.16, 0, half - 0.16]}
        width={0.32}
        depth={0.32}
        height={height}
        withChairRail={withChairRails}
      />
      <StructuralColumn
        kit={kit}
        position={[half - 0.16, 0, half - 0.16]}
        width={0.32}
        depth={0.32}
        height={height}
        withChairRail={withChairRails}
      />
    </group>
  );
}
