import { useMemo } from 'react';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import {
  BASEBOARD_HEIGHT,
  CROWN_TRIM_HEIGHT,
  FLOOR_HEIGHT,
  PARTITION_THICKNESS,
  resolveWallMaterial,
  type ArchitectureKit,
  type TrimSide,
  type WallFinish,
} from './constants';

export type GlassPartitionVariant = 'half-wall' | 'full-height';
export type GlassFinish = 'clear' | 'frosted';

export interface GlassPartitionModuleProps {
  kit: ArchitectureKit;
  /** Bottom-center anchor at y=0 */
  position: [number, number, number];
  /** Total span along local X axis */
  length: number;
  height?: number;
  thickness?: number;
  rotationY?: number;
  variant?: GlassPartitionVariant;
  glassFinish?: GlassFinish;
  /** Number of glazed bays separated by vertical aluminum mullions */
  panes?: number;
  /** For 'half-wall': height of lower drywall kneewall */
  sillHeight?: number;
  /** For 'half-wall': top height of glazing window */
  headHeight?: number;
  finish?: WallFinish;
  baseboardSides?: TrimSide[];
  crownTrimSides?: TrimSide[];
}

/**
 * Parametric corporate interior glass partition.
 * Supports both Security Office / Conference half-wall observation glass
 * and floor-to-ceiling anodized aluminum storefront partitions (clear or frosted).
 */
export function GlassPartitionModule({
  kit,
  position,
  length,
  height = FLOOR_HEIGHT,
  thickness = PARTITION_THICKNESS,
  rotationY = 0,
  variant = 'half-wall',
  glassFinish = 'clear',
  panes = 2,
  sillHeight = 1.02,
  headHeight = 2.26,
  finish = 'drywall',
  baseboardSides = ['front', 'back'],
  crownTrimSides = ['front', 'back'],
}: GlassPartitionModuleProps) {
  const wallMat = resolveWallMaterial(kit, finish);
  const glassMat =
    glassFinish === 'frosted' ? kit.materials.frostedGlass : kit.materials.observationGlass;
  const halfT = thickness / 2;

  const mullionXs = useMemo(() => {
    const clamped = Math.max(1, Math.min(6, Math.round(panes)));
    const xs: number[] = [];
    for (let i = 0; i <= clamped; i++) {
      xs.push(-length / 2 + (length * i) / clamped);
    }
    return xs;
  }, [length, panes]);

  const lowerGeo = useMemo(
    () =>
      variant === 'half-wall'
        ? kit.geo.getWorldUVBox(length, sillHeight, thickness, 2.85)
        : null,
    [kit.geo, variant, length, sillHeight, thickness],
  );

  const upperH = Math.max(0.05, height - headHeight);
  const upperGeo = useMemo(
    () =>
      variant === 'half-wall'
        ? kit.geo.getWorldUVBox(length, upperH, thickness, 2.85)
        : null,
    [kit.geo, variant, length, upperH, thickness],
  );

  const glassBottom = variant === 'half-wall' ? sillHeight : 0.08;
  const glassTop = variant === 'half-wall' ? headHeight : height - 0.06;
  const glassH = Math.max(0.4, glassTop - glassBottom);
  const glassCenterY = glassBottom + glassH / 2;

  return (
    <RigidBody type="fixed" colliders={false} position={position} rotation={[0, rotationY, 0]}>
      {/* Single solid partition collider */}
      <CuboidCollider
        args={[length / 2, height / 2, variant === 'full-height' ? 0.05 : halfT]}
        position={[0, height / 2, 0]}
      />

      {variant === 'half-wall' && lowerGeo && upperGeo ? (
        <>
          {/* Lower drywall kneewall */}
          <mesh
            position={[0, sillHeight / 2, 0]}
            geometry={lowerGeo}
            material={wallMat}
            castShadow
            receiveShadow
          />
          {/* Upper drywall header */}
          <mesh
            position={[0, headHeight + upperH / 2, 0]}
            geometry={upperGeo}
            material={wallMat}
            castShadow
            receiveShadow
          />
          {/* Baseboards */}
          {baseboardSides.map((side) => (
            <mesh
              key={`gp-bb-${side}`}
              position={[0, BASEBOARD_HEIGHT / 2, side === 'front' ? halfT + 0.008 : -halfT - 0.008]}
              scale={[length, BASEBOARD_HEIGHT, 0.016]}
              geometry={kit.geo.unitBox}
              material={kit.materials.baseboard}
            />
          ))}
          {/* Upper crown trim */}
          {crownTrimSides.map((side) => (
            <mesh
              key={`gp-cr-${side}`}
              position={[
                0,
                height - CROWN_TRIM_HEIGHT / 2,
                side === 'front' ? halfT + 0.007 : -halfT - 0.007,
              ]}
              scale={[length, CROWN_TRIM_HEIGHT, 0.014]}
              geometry={kit.geo.unitBox}
              material={kit.materials.darkSteel}
            />
          ))}
          {/* Anodized aluminum sill & head channels */}
          <mesh
            position={[0, sillHeight + 0.018, 0]}
            scale={[length + 0.02, 0.04, thickness + 0.03]}
            geometry={kit.geo.unitBox}
            material={kit.materials.brushedAluminum}
          />
          <mesh
            position={[0, headHeight - 0.018, 0]}
            scale={[length + 0.02, 0.04, thickness + 0.03]}
            geometry={kit.geo.unitBox}
            material={kit.materials.brushedAluminum}
          />
        </>
      ) : (
        <>
          {/* Full-height anodized aluminum storefront bottom kick-channel & top header */}
          <mesh
            position={[0, 0.045, 0]}
            scale={[length, 0.09, 0.095]}
            geometry={kit.geo.unitBox}
            material={kit.materials.darkSteel}
            receiveShadow
          />
          <mesh
            position={[0, height - 0.032, 0]}
            scale={[length, 0.064, 0.095]}
            geometry={kit.geo.unitBox}
            material={kit.materials.darkSteel}
          />
          {/* Mid-level architectural transom bar aligned with door head height */}
          <mesh
            position={[0, 2.22, 0]}
            scale={[length, 0.042, 0.082]}
            geometry={kit.geo.unitBox}
            material={kit.materials.brushedAluminum}
          />
          {/* Mid-height safety visibility band on frosted/clear storefront */}
          <mesh
            position={[0, 1.05, 0]}
            scale={[length - 0.04, 0.032, 0.034]}
            geometry={kit.geo.unitBox}
            material={kit.materials.brushedAluminum}
          />
        </>
      )}

      {/* Vertical anodized aluminum mullions */}
      {mullionXs.map((mx, idx) => (
        <mesh
          key={`gpm-${idx}`}
          position={[mx, glassCenterY, 0]}
          scale={[0.046, glassH, variant === 'full-height' ? 0.086 : 0.12]}
          geometry={kit.geo.unitBox}
          material={kit.materials.brushedAluminum}
          castShadow
        />
      ))}

      {/* Laminated clear or frosted architectural glass pane */}
      <mesh
        position={[0, glassCenterY, 0]}
        scale={[Math.max(0.1, length - 0.04), Math.max(0.1, glassH - 0.04), 0.022]}
        geometry={kit.geo.unitBox}
        material={glassMat}
        renderOrder={2}
      />
    </RigidBody>
  );
}
