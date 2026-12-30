import * as THREE from 'three';

/**
 * Shared procedural geometry pool for Phase 2+ architectural modules.
 *
 * - Provides unit primitives (unitBox, unitPlane, unitCylinder) for trim,
 *   mullions, hardware, and instanced ceiling grids.
 * - Provides world-space UV-scaled BoxGeometry and PlaneGeometry instances
 *   cached by quantized dimensions so walls, piers, headers, floors, and
 *   ceilings maintain crisp, true-to-scale PBR texture density with zero
 *   stretching across arbitrary spans.
 */
export interface ArchitectureGeometryPool {
  unitBox: THREE.BoxGeometry;
  unitPlane: THREE.PlaneGeometry;
  unitCylinder: THREE.CylinderGeometry;
  getWorldUVBox: (w: number, h: number, d: number, tileSizeMeters?: number) => THREE.BoxGeometry;
  getWorldUVPlane: (w: number, h: number, tileSizeMeters?: number) => THREE.PlaneGeometry;
  dispose: () => void;
}

function quantize(v: number): number {
  return Math.round(v * 1000) / 1000;
}

/**
 * Scales the UVs of a BoxGeometry in-place so each face maps directly to world meters
 * divided by `tileSizeMeters`. Face order in Three.js BoxGeometry:
 * 0: +X (d x h), 1: -X (d x h), 2: +Y (w x d), 3: -Y (w x d), 4: +Z (w x h), 5: -Z (w x h).
 */
function applyWorldUVsToBox(
  geo: THREE.BoxGeometry,
  w: number,
  h: number,
  d: number,
  tileSizeMeters: number,
): void {
  const uv = geo.attributes.uv;
  if (!uv) return;
  const inv = 1 / Math.max(0.05, tileSizeMeters);

  // Each of the 6 box faces has 4 vertices (standard 1x1x1 segmented BoxGeometry)
  const faceScales: [number, number][] = [
    [d * inv, h * inv], // +X
    [d * inv, h * inv], // -X
    [w * inv, d * inv], // +Y
    [w * inv, d * inv], // -Y
    [w * inv, h * inv], // +Z
    [w * inv, h * inv], // -Z
  ];

  for (let face = 0; face < 6; face++) {
    const [su, sv] = faceScales[face];
    const base = face * 4;
    for (let v = 0; v < 4; v++) {
      const idx = base + v;
      uv.setXY(idx, uv.getX(idx) * su, uv.getY(idx) * sv);
    }
  }
  uv.needsUpdate = true;
}

function applyWorldUVsToPlane(
  geo: THREE.PlaneGeometry,
  w: number,
  h: number,
  tileSizeMeters: number,
): void {
  const uv = geo.attributes.uv;
  if (!uv) return;
  const inv = 1 / Math.max(0.05, tileSizeMeters);
  const su = w * inv;
  const sv = h * inv;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  }
  uv.needsUpdate = true;
}

export function createArchitectureGeometryPool(): ArchitectureGeometryPool {
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const unitPlane = new THREE.PlaneGeometry(1, 1);
  const unitCylinder = new THREE.CylinderGeometry(0.5, 0.5, 1, 12);

  const boxCache = new Map<string, THREE.BoxGeometry>();
  const planeCache = new Map<string, THREE.PlaneGeometry>();

  const getWorldUVBox = (w: number, h: number, d: number, tileSizeMeters = 2.4) => {
    const qw = quantize(w);
    const qh = quantize(h);
    const qd = quantize(d);
    const qt = quantize(tileSizeMeters);
    const key = `b:${qw}:${qh}:${qd}:${qt}`;
    let geo = boxCache.get(key);
    if (!geo) {
      geo = new THREE.BoxGeometry(qw, qh, qd);
      applyWorldUVsToBox(geo, qw, qh, qd, qt);
      boxCache.set(key, geo);
    }
    return geo;
  };

  const getWorldUVPlane = (w: number, h: number, tileSizeMeters = 2.0) => {
    const qw = quantize(w);
    const qh = quantize(h);
    const qt = quantize(tileSizeMeters);
    const key = `p:${qw}:${qh}:${qt}`;
    let geo = planeCache.get(key);
    if (!geo) {
      geo = new THREE.PlaneGeometry(qw, qh);
      applyWorldUVsToPlane(geo, qw, qh, qt);
      planeCache.set(key, geo);
    }
    return geo;
  };

  const dispose = () => {
    unitBox.dispose();
    unitPlane.dispose();
    unitCylinder.dispose();
    boxCache.forEach((g) => g.dispose());
    planeCache.forEach((g) => g.dispose());
    boxCache.clear();
    planeCache.clear();
  };

  return {
    unitBox,
    unitPlane,
    unitCylinder,
    getWorldUVBox,
    getWorldUVPlane,
    dispose,
  };
}
