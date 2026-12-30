import * as THREE from 'three';

/**
 * Zero-cost raycast override for purely decorative meshes and InstancedMeshes
 * (ceiling T-bars, venetian blinds, chair parts, pipes, mist planes, frost decals, clutter)
 * that neither trigger [E] interactions nor act as wall/door line-of-sight occluders.
 */
export const noopRaycast: THREE.Object3D['raycast'] = () => {};

/**
 * Immortal module-scoped unit geometries shared across all procedural props.
 * Using `geometry={SHARED_BOX}` + `scale={[w, h, d]}` produces identical world
 * vertices, axis normals, and [0..1] UVs to `new BoxGeometry(w, h, d)` while
 * cutting hundreds of duplicate GPU VBO allocations and VAO state switches.
 */
export const SHARED_BOX = new THREE.BoxGeometry(1, 1, 1);
export const SHARED_PLANE = new THREE.PlaneGeometry(1, 1);
export const SHARED_CIRCLE_24 = new THREE.CircleGeometry(1, 24);
export const SHARED_CYL_8 = new THREE.CylinderGeometry(1, 1, 1, 8);
export const SHARED_CYL_10 = new THREE.CylinderGeometry(1, 1, 1, 10);
export const SHARED_CYL_12 = new THREE.CylinderGeometry(1, 1, 1, 12);
export const SHARED_CYL_16 = new THREE.CylinderGeometry(1, 1, 1, 16);
export const SHARED_CYL_24 = new THREE.CylinderGeometry(1, 1, 1, 24);
export const SHARED_SPHERE_8 = new THREE.SphereGeometry(1, 8, 8);
export const SHARED_SPHERE_12 = new THREE.SphereGeometry(1, 12, 12);
export const SHARED_DOME_16 = new THREE.SphereGeometry(
  1,
  16,
  12,
  0,
  Math.PI * 2,
  Math.PI / 2,
  Math.PI / 2,
);
export const SHARED_DODECA = new THREE.DodecahedronGeometry(1, 0);

/**
 * Shared invisible material for expanded interaction hit-proxy boxes.
 */
export const SHARED_HIT_PROXY_MAT = new THREE.MeshBasicMaterial({
  transparent: true,
  opacity: 0,
  depthWrite: false,
});

/**
 * Shared static indicator & accent PBR materials (avoids per-instance shader uniforms).
 */
export const SHARED_LED_GREEN_MAT = new THREE.MeshStandardMaterial({
  color: '#4eb87d',
  emissive: new THREE.Color('#4eb87d'),
  emissiveIntensity: 1.4,
});

export const SHARED_LED_AMBER_DIM_MAT = new THREE.MeshStandardMaterial({
  color: '#d99b38',
  emissive: new THREE.Color('#d99b38'),
  emissiveIntensity: 0.55,
});

export const SHARED_LED_AMBER_BRIGHT_MAT = new THREE.MeshStandardMaterial({
  color: '#d99b38',
  emissive: new THREE.Color('#d99b38'),
  emissiveIntensity: 1.4,
});

export const SHARED_LED_RED_MAT = new THREE.MeshStandardMaterial({
  color: '#c94a3f',
  emissive: new THREE.Color('#c94a3f'),
  emissiveIntensity: 1.6,
});

export const SHARED_LED_CRYO_MAT = new THREE.MeshStandardMaterial({
  color: '#96dcff',
  emissive: new THREE.Color('#64c4f5'),
  emissiveIntensity: 1.6,
  roughness: 0.2,
});
