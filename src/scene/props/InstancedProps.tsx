import { useLayoutEffect, useRef } from 'react';
import * as THREE from 'three';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import type { MaterialLibrary } from '../../three/materials';
import { SHARED_BOX, noopRaycast } from '../../three/sharedPropAssets';

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();
const _forward = new THREE.Vector3();
const _upAxis = new THREE.Vector3(0, 1, 0);

export interface BankerBoxInstance {
  position: [number, number, number];
  rotationY?: number;
  scale?: [number, number, number];
  shade?: number;
}

interface InstancedBankerBoxesProps {
  materials: MaterialLibrary;
  items: BankerBoxInstance[];
  withColliders?: boolean;
}

/**
 * Batched InstancedMesh Meridian archive banker boxes (body + separate overhanging lid)
 * pivoted bottom-center (each item's y is the floor/surface elevation it rests upon).
 */
export function InstancedBankerBoxes({
  materials,
  items,
  withColliders = false,
}: InstancedBankerBoxesProps) {
  const bodyRef = useRef<THREE.InstancedMesh | null>(null);
  const lidRef = useRef<THREE.InstancedMesh | null>(null);

  useLayoutEffect(() => {
    const body = bodyRef.current;
    const lid = lidRef.current;
    if (!body || !lid || items.length === 0) return;

    items.forEach((item, idx) => {
      const [sx, sy, sz] = item.scale ?? [0.34, 0.27, 0.41];
      const [x, y, z] = item.position;
      const rotY = item.rotationY ?? 0;
      const shade = item.shade ?? 0.96;

      _dummy.position.set(x, y + sy / 2, z);
      _dummy.rotation.set(0, rotY, 0);
      _dummy.scale.set(sx, sy, sz);
      _dummy.updateMatrix();
      body.setMatrixAt(idx, _dummy.matrix);
      _color.setRGB(shade, shade * 0.99, shade * 0.96);
      body.setColorAt(idx, _color);

      _dummy.position.set(x, y + sy + 0.014, z);
      _dummy.scale.set(sx + 0.018, 0.038, sz + 0.018);
      _dummy.updateMatrix();
      lid.setMatrixAt(idx, _dummy.matrix);
      lid.setColorAt(idx, _color);
    });

    body.instanceMatrix.needsUpdate = true;
    lid.instanceMatrix.needsUpdate = true;
    if (body.instanceColor) body.instanceColor.needsUpdate = true;
    if (lid.instanceColor) lid.instanceColor.needsUpdate = true;
    body.computeBoundingSphere();
    lid.computeBoundingSphere();
  }, [items]);

  if (items.length === 0) return null;

  return (
    <group>
      <instancedMesh
        ref={bodyRef}
        args={[SHARED_BOX, materials.bankerBox, items.length]}
        raycast={noopRaycast}
        castShadow
        receiveShadow
      />
      <instancedMesh
        ref={lidRef}
        args={[SHARED_BOX, materials.bankerBoxLid, items.length]}
        raycast={noopRaycast}
        castShadow
        receiveShadow
      />
      {withColliders && (
        <RigidBody type="fixed" colliders={false}>
          {items.map((item, idx) => {
            const [sx, sy, sz] = item.scale ?? [0.34, 0.27, 0.41];
            const [x, y, z] = item.position;
            return (
              <CuboidCollider
                key={idx}
                args={[sx / 2, (sy + 0.03) / 2, sz / 2]}
                position={[x, y + (sy + 0.03) / 2, z]}
              />
            );
          })}
        </RigidBody>
      )}
    </group>
  );
}

export interface PaperStackInstance {
  position: [number, number, number];
  rotationY?: number;
  /** Thickness in meters (e.g. 0.012 for thin folder, 0.045 for full ream) */
  thickness?: number;
  /** Optional tint hex (off-white paper or manila dossier folder) */
  tint?: string;
}

interface InstancedPaperStacksProps {
  materials: MaterialLibrary;
  items: PaperStackInstance[];
}

/**
 * Single-draw-call InstancedMesh for letter-size office paper stacks & manila audit folders.
 * Each item's `position[1]` is the desk/shelf surface height it rests upon.
 */
export function InstancedPaperStacks({ materials, items }: InstancedPaperStacksProps) {
  const meshRef = useRef<THREE.InstancedMesh | null>(null);

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh || items.length === 0) return;

    items.forEach((item, idx) => {
      const h = item.thickness ?? 0.024;
      const [x, y, z] = item.position;
      _dummy.position.set(x, y + h / 2, z);
      _dummy.rotation.set(0, item.rotationY ?? 0, 0);
      _dummy.scale.set(0.22, h, 0.29);
      _dummy.updateMatrix();
      mesh.setMatrixAt(idx, _dummy.matrix);

      _color.set(item.tint ?? '#e3e0d3');
      mesh.setColorAt(idx, _color);
    });

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [items]);

  if (items.length === 0) return null;

  return (
    <instancedMesh
      ref={meshRef}
      args={[SHARED_BOX, materials.paperWhite, items.length]}
      raycast={noopRaycast}
      castShadow
      receiveShadow
    />
  );
}

export interface BinderInstance {
  position: [number, number, number];
  rotationY?: number;
  height?: number;
  thickness?: number;
  color?: string;
}

interface InstancedBindersProps {
  materials: MaterialLibrary;
  items: BinderInstance[];
}

const CORPORATE_BINDER_PALETTE = [
  '#2d3d4f',
  '#3e454a',
  '#523535',
  '#2f473e',
  '#544c3c',
  '#262c33',
];

/**
 * Dual-draw-call InstancedMesh for upright 3-ring corporate audit binders (body + spine label).
 * Each item's `position[1]` is the desk/shelf surface height it stands on.
 */
export function InstancedBinders({ materials, items }: InstancedBindersProps) {
  const bodyRef = useRef<THREE.InstancedMesh | null>(null);
  const labelRef = useRef<THREE.InstancedMesh | null>(null);

  useLayoutEffect(() => {
    const body = bodyRef.current;
    const label = labelRef.current;
    if (!body || !label || items.length === 0) return;

    items.forEach((item, idx) => {
      const h = item.height ?? 0.31;
      const t = item.thickness ?? 0.058;
      const d = 0.25;
      const rotY = item.rotationY ?? 0;
      const [x, y, z] = item.position;

      _dummy.position.set(x, y + h / 2, z);
      _dummy.rotation.set(0, rotY, 0);
      _dummy.scale.set(t, h, d);
      _dummy.updateMatrix();
      body.setMatrixAt(idx, _dummy.matrix);
      _color.set(item.color ?? CORPORATE_BINDER_PALETTE[idx % CORPORATE_BINDER_PALETTE.length]);
      body.setColorAt(idx, _color);

      // White printed spine index slip on local +Z face
      _forward.set(0, 0, d / 2 + 0.002).applyAxisAngle(_upAxis, rotY);
      _dummy.position.set(x + _forward.x, y + h * 0.68, z + _forward.z);
      _dummy.rotation.set(0, rotY, 0);
      _dummy.scale.set(t * 0.72, h * 0.24, 0.004);
      _dummy.updateMatrix();
      label.setMatrixAt(idx, _dummy.matrix);
    });

    body.instanceMatrix.needsUpdate = true;
    label.instanceMatrix.needsUpdate = true;
    if (body.instanceColor) body.instanceColor.needsUpdate = true;
    body.computeBoundingSphere();
    label.computeBoundingSphere();
  }, [items]);

  if (items.length === 0) return null;

  return (
    <group>
      <instancedMesh
        ref={bodyRef}
        args={[SHARED_BOX, materials.binderCover, items.length]}
        raycast={noopRaycast}
        castShadow
        receiveShadow
      />
      <instancedMesh
        ref={labelRef}
        args={[SHARED_BOX, materials.paperWhite, items.length]}
        raycast={noopRaycast}
      />
    </group>
  );
}
