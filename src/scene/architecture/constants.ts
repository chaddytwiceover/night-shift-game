import type { ArchitectureGeometryPool } from '../../three/geometryPool';
import type { MaterialLibrary } from '../../three/materials';

export const FLOOR_HEIGHT = 2.85;
export const WALL_THICKNESS = 0.2;
export const PARTITION_THICKNESS = 0.18;
export const DOOR_CLEAR_WIDTH = 1.08;
export const DOOR_CLEAR_HEIGHT = 2.22;
export const BASEBOARD_HEIGHT = 0.11;
export const CROWN_TRIM_HEIGHT = 0.045;
export const CHAIR_RAIL_HEIGHT = 0.96;

export type WallFinish = 'drywall' | 'drywallAccent' | 'concrete';
export type FloorSurface = 'carpet' | 'corridorTile' | 'restroomTile' | 'concrete';
export type TrimSide = 'front' | 'back';

export interface ArchitectureKit {
  materials: MaterialLibrary;
  geo: ArchitectureGeometryPool;
}

export function resolveWallMaterial(kit: ArchitectureKit, finish: WallFinish) {
  switch (finish) {
    case 'drywallAccent':
      return kit.materials.drywallAccent;
    case 'concrete':
      return kit.materials.concrete;
    case 'drywall':
    default:
      return kit.materials.drywall;
  }
}

export function resolveFloorMaterial(kit: ArchitectureKit, surface: FloorSurface) {
  switch (surface) {
    case 'carpet':
      return { material: kit.materials.carpet, defaultTileMeters: 1.6 };
    case 'restroomTile':
      return { material: kit.materials.restroomTile, defaultTileMeters: 1.1 };
    case 'concrete':
      return { material: kit.materials.concrete, defaultTileMeters: 2.2 };
    case 'corridorTile':
    default:
      return { material: kit.materials.corridorTile, defaultTileMeters: 2.0 };
  }
}
