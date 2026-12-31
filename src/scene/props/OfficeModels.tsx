import { createContext, useContext, type ReactNode } from 'react';
import * as THREE from 'three';
import { useLoader } from '@react-three/fiber';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import archiveCartUrl from '../../assets/models/NS_ArchiveCart_01.glb?url';
import breakerPanelUrl from '../../assets/models/NS_BreakerPanel_01.glb?url';
import cautionBarrierUrl from '../../assets/models/NS_CautionBarrier_01.glb?url';
import coffeeMugUrl from '../../assets/models/NS_CoffeeMug_01.glb?url';
import cryoEvaporatorUrl from '../../assets/models/NS_CryoEvaporator_01.glb?url';
import cryoValveAssemblyUrl from '../../assets/models/NS_CryoValveAssembly_01.glb?url';
import cubiclePanelUrl from '../../assets/models/NS_CubiclePanel_01.glb?url';
import deskLampUrl from '../../assets/models/NS_DeskLamp_01.glb?url';
import deskUrl from '../../assets/models/NS_Desk_02.glb?url';
import dispatchRadioUrl from '../../assets/models/NS_DispatchRadio_01.glb?url';
import domeCameraUrl from '../../assets/models/NS_DomeCamera_01.glb?url';
import emergencyFloodUrl from '../../assets/models/NS_EmergencyFlood_01.glb?url';
import emergencyStrobeUrl from '../../assets/models/NS_EmergencyStrobe_01.glb?url';
import exitSignUrl from '../../assets/models/NS_ExitSign_01.glb?url';
import fileCabinetTallUrl from '../../assets/models/NS_FileCabinet_01.glb?url';
import fileCabinetLowUrl from '../../assets/models/NS_FileCabinet_02.glb?url';
import fireExtinguisherUrl from '../../assets/models/NS_FireExtinguisher_01.glb?url';
import fluorescentFixtureUrl from '../../assets/models/NS_FluorescentFixture_01.glb?url';
import icedWallPhoneUrl from '../../assets/models/NS_IcedWallPhone_01.glb?url';
import keycardScannerUrl from '../../assets/models/NS_KeycardScanner_01.glb?url';
import keyboardMouseUrl from '../../assets/models/NS_KeyboardMouse_01.glb?url';
import monitorUrl from '../../assets/models/NS_Monitor_01.glb?url';
import officeChairUrl from '../../assets/models/NS_OfficeChair_02.glb?url';
import officePhoneUrl from '../../assets/models/NS_OfficePhone_01.glb?url';
import overturnedDeskUrl from '../../assets/models/NS_OverturnedDesk_01.glb?url';
import printerCopierUrl from '../../assets/models/NS_PrinterCopier_01.glb?url';
import securityMonitorUrl from '../../assets/models/NS_SecurityMonitor_01.glb?url';
import tippedCabinetUrl from '../../assets/models/NS_TippedCabinet_01.glb?url';
import toppledRackUrl from '../../assets/models/NS_ToppledRack_01.glb?url';
import wallClockUrl from '../../assets/models/NS_WallClock_01.glb?url';
import waterCoolerUrl from '../../assets/models/NS_WaterCooler_01.glb?url';
import type { MaterialLibrary } from '../../three/materials';
import { noopRaycast } from '../../three/sharedPropAssets';

/**
 * Authored NIGHT SHIFT meshes (V0.1 Office Essentials, V0.3 Security Equipment,
 * V0.4 Immersion & Obstacles, V0.5 Suite 1408 Cryo & Horror):
 * metres, front facing +Z, canonical material slot names bound to `MaterialLibrary.glbSlotMaterials`.
 */
const MODEL_URLS = {
  // V0.1 Office Essentials
  cubiclePanel: cubiclePanelUrl,
  desk: deskUrl,
  fileCabinetTall: fileCabinetTallUrl,
  fileCabinetLow: fileCabinetLowUrl,
  fluorescentFixture: fluorescentFixtureUrl,
  monitor: monitorUrl,
  officeChair: officeChairUrl,
  // V0.3 Security Equipment
  securityMonitor: securityMonitorUrl,
  dispatchRadio: dispatchRadioUrl,
  keycardScanner: keycardScannerUrl,
  domeCamera: domeCameraUrl,
  breakerPanel: breakerPanelUrl,
  emergencyFlood: emergencyFloodUrl,
  emergencyStrobe: emergencyStrobeUrl,
  exitSign: exitSignUrl,
  deskLamp: deskLampUrl,
  keyboardMouse: keyboardMouseUrl,
  // V0.4 Immersion & Obstacles
  officePhone: officePhoneUrl,
  printerCopier: printerCopierUrl,
  waterCooler: waterCoolerUrl,
  fireExtinguisher: fireExtinguisherUrl,
  archiveCart: archiveCartUrl,
  cautionBarrier: cautionBarrierUrl,
  wallClock: wallClockUrl,
  coffeeMug: coffeeMugUrl,
  // V0.5 Suite 1408 Cryo & Horror Obstacles
  tippedCabinet: tippedCabinetUrl,
  overturnedDesk: overturnedDeskUrl,
  toppledRack: toppledRackUrl,
  cryoEvaporator: cryoEvaporatorUrl,
  icedWallPhone: icedWallPhoneUrl,
  cryoValveAssembly: cryoValveAssemblyUrl,
} as const;

export type OfficeModelName = keyof typeof MODEL_URLS;
type Vec3 = [number, number, number];

interface ModelPart {
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
}

const MaterialLibraryContext = createContext<MaterialLibrary | null>(null);

/** Provides the active MaterialLibrary so all nested V0.1/V0.3 GLB models receive cohesive micro-wear bindings. */
export const MaterialLibraryProvider = MaterialLibraryContext.Provider;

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
  scale?: Vec3 | number;
  /** Optional explicit MaterialLibrary (falls back to MaterialLibraryProvider context) */
  materials?: MaterialLibrary;
  /** Skip interaction raycasts for parts that should not block line of sight */
  decorative?: boolean;
  castShadow?: boolean;
  receiveShadow?: boolean;
  /** Replacement Three.js Material instances keyed by canonical GLB material name */
  materialInstances?: Record<string, THREE.Material>;
  /** Replacement R3F JSX material elements (e.g. ref-driven animated materials) keyed by canonical GLB material name */
  materialOverrides?: Record<string, ReactNode>;
}

export function OfficeModel({
  name,
  position,
  rotation,
  scale,
  materials: explicitMaterials,
  decorative = false,
  castShadow = true,
  receiveShadow = true,
  materialInstances,
  materialOverrides,
}: OfficeModelProps) {
  const ctxMaterials = useContext(MaterialLibraryContext);
  const materials = explicitMaterials ?? ctxMaterials;
  const parts = useModelParts(name);

  return (
    <group position={position} rotation={rotation} scale={scale} dispose={null}>
      {parts.map(({ geometry, material }) => {
        const slotName = material.name;
        const jsxOverride = materialOverrides?.[slotName];
        const resolvedMaterial =
          materialInstances?.[slotName] ?? materials?.glbSlotMaterials[slotName] ?? material;

        return (
          <mesh
            key={slotName}
            geometry={geometry}
            {...(jsxOverride ? {} : { material: resolvedMaterial })}
            castShadow={castShadow}
            receiveShadow={receiveShadow}
            {...(decorative ? { raycast: noopRaycast } : {})}
          >
            {jsxOverride}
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
  materials?: MaterialLibrary;
}

export function CubiclePanel({ span, position, rotation, materials: explicitMaterials }: CubiclePanelProps) {
  const ctxMaterials = useContext(MaterialLibraryContext);
  const materials = explicitMaterials ?? ctxMaterials;
  const parts = useModelParts('cubiclePanel');

  return (
    <group position={position} rotation={rotation} dispose={null}>
      {parts.map(({ geometry, material }) => (
        <mesh
          key={material.name}
          geometry={widenPanel(geometry, span)}
          material={materials?.glbSlotMaterials[material.name] ?? material}
          castShadow
          receiveShadow
        />
      ))}
    </group>
  );
}
