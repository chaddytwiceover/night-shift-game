import type { ReactNode } from 'react';
import * as THREE from 'three';
import { useLoader } from '@react-three/fiber';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import cubiclePanelUrl from '../../assets/models/NS_CubiclePanel_01.glb?url';
import deskUrl from '../../assets/models/NS_Desk_02.glb?url';
import fileCabinetTallUrl from '../../assets/models/NS_FileCabinet_01.glb?url';
import fileCabinetLowUrl from '../../assets/models/NS_FileCabinet_02.glb?url';
import fluorescentFixtureUrl from '../../assets/models/NS_FluorescentFixture_01.glb?url';
import monitorUrl from '../../assets/models/NS_Monitor_01.glb?url';
import officeChairUrl from '../../assets/models/NS_OfficeChair_02.glb?url';
import { noopRaycast } from '../../three/sharedPropAssets';

/** Authored office meshes: metres, pivoted bottom-center, front facing +Z. */
const MODEL_URLS = {
  cubiclePanel: cubiclePanelUrl,
  desk: deskUrl,
  fileCabinetTall: fileCabinetTallUrl,
  fileCabinetLow: fileCabinetLowUrl,
  fluorescentFixture: fluorescentFixtureUrl,
  monitor: monitorUrl,
  officeChair: officeChairUrl,
} as const;

type OfficeModelName = keyof typeof MODEL_URLS;
type Vec3 = [number, number, number];

interface ModelPart {
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
}

// Preload one by one: useLoader caches by its exact input, and each model is read singly.
Object.values(MODEL_URLS).forEach((url) => useLoader.preload(GLTFLoader, url));

const partsCache = new WeakMap<THREE.Object3D, ModelPart[]>();

/** One geometry/material pair per material, shared by every placement of the model. */
function useModelParts(name: OfficeModelName): ModelPart[] {
  const { scene } = useLoader(GLTFLoader, MODEL_URLS[name]);
  let parts = partsCache.get(scene);
  if (!parts) {
    const found: ModelPart[] = [];
    scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        found.push({ geometry: obj.geometry, material: obj.material as THREE.Material });
      }
    });
    parts = found;
    partsCache.set(scene, parts);
  }
  return parts;
}

interface OfficeModelProps {
  name: OfficeModelName;
  position?: Vec3;
  rotation?: Vec3;
  /** Skip interaction raycasts for parts that should not block line of sight */
  decorative?: boolean;
  castShadow?: boolean;
  /** Replacement material elements keyed by the material name in the model */
  materialOverrides?: Record<string, ReactNode>;
}

export function OfficeModel({
  name,
  position,
  rotation,
  decorative = false,
  castShadow = true,
  materialOverrides,
}: OfficeModelProps) {
  const parts = useModelParts(name);
  return (
    <group position={position} rotation={rotation} dispose={null}>
      {parts.map(({ geometry, material }) => {
        const override = materialOverrides?.[material.name];
        return (
          <mesh
            key={material.name}
            geometry={geometry}
            {...(override ? {} : { material })}
            castShadow={castShadow}
            receiveShadow
            {...(decorative ? { raycast: noopRaycast } : {})}
          >
            {override}
          </mesh>
        );
      })}
    </group>
  );
}

const PANEL_POST_SPAN = 1.2;
const widenedPanels = new Map<string, THREE.BufferGeometry>();

/** Widens a panel by sliding its two ends apart, so posts and feet keep their proportions. */
function widenPanel(source: THREE.BufferGeometry, span: number): THREE.BufferGeometry {
  const key = `${source.uuid}:${span}`;
  let geometry = widenedPanels.get(key);
  if (!geometry) {
    geometry = source.clone();
    const shift = (span - PANEL_POST_SPAN) / 2;
    const pos = geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      pos.setX(i, x + Math.sign(x) * shift);
    }
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    widenedPanels.set(key, geometry);
  }
  return geometry;
}

interface CubiclePanelProps {
  /** Distance between the two end posts (m) */
  span: number;
  position?: Vec3;
  rotation?: Vec3;
}

export function CubiclePanel({ span, position, rotation }: CubiclePanelProps) {
  const parts = useModelParts('cubiclePanel');
  return (
    <group position={position} rotation={rotation} dispose={null}>
      {parts.map(({ geometry, material }) => (
        <mesh
          key={material.name}
          geometry={widenPanel(geometry, span)}
          material={material}
          castShadow
          receiveShadow
        />
      ))}
    </group>
  );
}
