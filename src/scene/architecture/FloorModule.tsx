import { useMemo } from 'react';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import {
  resolveFloorMaterial,
  type ArchitectureKit,
  type FloorSurface,
} from './constants';

export interface FloorModuleProps {
  kit: ArchitectureKit;
  /** Center position of floor slab (default y = 0) */
  position: [number, number, number];
  /** Span along X axis */
  width: number;
  /** Span along Z axis */
  depth: number;
  surface: FloorSurface;
  /** Override meters per texture repeat */
  tileSizeMeters?: number;
  receiveShadow?: boolean;
  withCollider?: boolean;
}

/**
 * Parametric architectural floor slab with true-to-scale world-UV tiling
 * and a flush static Rapier collider below y=0.
 */
export function FloorModule({
  kit,
  position,
  width,
  depth,
  surface,
  tileSizeMeters,
  receiveShadow = true,
  withCollider = true,
}: FloorModuleProps) {
  const { material, defaultTileMeters } = resolveFloorMaterial(kit, surface);
  const resolvedTile = tileSizeMeters ?? defaultTileMeters;

  const geometry = useMemo(
    () => kit.geo.getWorldUVPlane(width, depth, resolvedTile),
    [kit.geo, width, depth, resolvedTile],
  );

  const mesh = (
    <mesh
      rotation={[-Math.PI / 2, 0, 0]}
      geometry={geometry}
      material={material}
      receiveShadow={receiveShadow}
    />
  );

  if (!withCollider) {
    return <group position={position}>{mesh}</group>;
  }

  return (
    <RigidBody type="fixed" colliders={false} position={position}>
      <CuboidCollider args={[width / 2, 0.1, depth / 2]} position={[0, -0.1, 0]} />
      {mesh}
    </RigidBody>
  );
}

export interface ThresholdStripProps {
  kit: ArchitectureKit;
  position: [number, number, number];
  /** Length spanning the doorway clear width */
  length: number;
  width?: number;
  rotationY?: number;
}

/**
 * Brushed anodized aluminum floor transition strip between differing floor surfaces
 * or beneath doorways. Physically offset +4mm above floor to prevent Z-fighting.
 */
export function ThresholdStrip({
  kit,
  position,
  length,
  width = 0.16,
  rotationY = 0,
}: ThresholdStripProps) {
  return (
    <group position={[position[0], position[1] + 0.004, position[2]]} rotation={[0, rotationY, 0]}>
      <mesh
        scale={[length, 0.008, width]}
        geometry={kit.geo.unitBox}
        material={kit.materials.brushedAluminum}
        receiveShadow
      />
      {/* Subtle dark grip groove along center of threshold */}
      <mesh
        position={[0, 0.0045, 0]}
        scale={[length - 0.04, 0.002, width * 0.28]}
        geometry={kit.geo.unitBox}
        material={kit.materials.darkSteel}
      />
    </group>
  );
}
