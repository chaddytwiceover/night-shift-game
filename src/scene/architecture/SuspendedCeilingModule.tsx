import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { noopRaycast } from '../../three/sharedPropAssets';
import { FLOOR_HEIGHT, type ArchitectureKit } from './constants';

export interface SuspendedCeilingModuleProps {
  kit: ArchitectureKit;
  /** Center position of ceiling bay (default y = FLOOR_HEIGHT) */
  position: [number, number, number];
  width: number;
  depth: number;
  /** T-bar acoustic grid pitch along X (default 1.2m) */
  gridPitchX?: number;
  /** T-bar acoustic grid pitch along Z (default 0.6m) */
  gridPitchZ?: number;
  /** Render physical 3D instanced aluminum T-bar runners below the acoustic tiles */
  showPhysicalGrid?: boolean;
  withCollider?: boolean;
}

const _dummy = new THREE.Object3D();

/**
 * Parametric suspended corporate acoustic ceiling bay.
 * Combines a world-UV acoustic tile slab with a single InstancedMesh
 * rendering physical 3D anodized T-bar grid runners for crisp grazing reflections
 * under fluorescent light and flashlight beams.
 */
export function SuspendedCeilingModule({
  kit,
  position,
  width,
  depth,
  gridPitchX = 1.2,
  gridPitchZ = 0.6,
  showPhysicalGrid = true,
  withCollider = true,
}: SuspendedCeilingModuleProps) {
  const gridRef = useRef<THREE.InstancedMesh | null>(null);

  const slabGeometry = useMemo(
    () => kit.geo.getWorldUVPlane(width, depth, 1.6),
    [kit.geo, width, depth],
  );

  // Compute physical T-bar runner specs (X-axis cross tees + Z-axis main runners + perimeter edge)
  const runnerSpecs = useMemo(() => {
    if (!showPhysicalGrid) return [];
    const specs: { pos: [number, number, number]; scale: [number, number, number] }[] = [];
    const barThick = 0.024;
    const barDrop = 0.012;
    const barY = -barDrop / 2 - 0.002;

    // Main runners parallel to Z spaced along X
    const countX = Math.max(1, Math.floor(width / gridPitchX));
    for (let i = 1; i < countX; i++) {
      const rx = -width / 2 + i * (width / countX);
      specs.push({
        pos: [rx, barY, 0],
        scale: [barThick, barDrop, depth],
      });
    }

    // Cross tees parallel to X spaced along Z
    const countZ = Math.max(1, Math.floor(depth / gridPitchZ));
    for (let j = 1; j < countZ; j++) {
      const rz = -depth / 2 + j * (depth / countZ);
      specs.push({
        pos: [0, barY, rz],
        scale: [width, barDrop * 0.85, barThick * 0.85],
      });
    }

    return specs;
  }, [width, depth, gridPitchX, gridPitchZ, showPhysicalGrid]);

  useEffect(() => {
    const mesh = gridRef.current;
    if (!mesh || runnerSpecs.length === 0) return;
    for (let i = 0; i < runnerSpecs.length; i++) {
      const r = runnerSpecs[i];
      _dummy.position.set(r.pos[0], r.pos[1], r.pos[2]);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(r.scale[0], r.scale[1], r.scale[2]);
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [runnerSpecs]);

  const ceilingVisuals = (
    <>
      <mesh
        rotation={[Math.PI / 2, 0, 0]}
        geometry={slabGeometry}
        material={kit.materials.ceiling}
        raycast={noopRaycast}
      />
      {showPhysicalGrid && runnerSpecs.length > 0 && (
        <instancedMesh
          ref={gridRef}
          args={[kit.geo.unitBox, kit.materials.brushedAluminum, runnerSpecs.length]}
          frustumCulled
          raycast={noopRaycast}
        />
      )}
    </>
  );

  if (!withCollider) {
    return (
      <group position={[position[0], position[1] ?? FLOOR_HEIGHT, position[2]]}>
        {ceilingVisuals}
      </group>
    );
  }

  return (
    <RigidBody type="fixed" colliders={false} position={position}>
      <CuboidCollider args={[width / 2, 0.1, depth / 2]} position={[0, 0.1, 0]} />
      {ceilingVisuals}
    </RigidBody>
  );
}
