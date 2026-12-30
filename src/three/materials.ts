import * as THREE from 'three';
import { createProceduralTextureBundle, type ProceduralTextureBundle } from './textures';

export interface MaterialLibrary {
  textures: ProceduralTextureBundle;
  carpet: THREE.MeshStandardMaterial;
  corridorTile: THREE.MeshStandardMaterial;
  drywall: THREE.MeshStandardMaterial;
  ceiling: THREE.MeshStandardMaterial;
  baseboard: THREE.MeshStandardMaterial;
  woodVeneer: THREE.MeshStandardMaterial;
  darkLaminate: THREE.MeshStandardMaterial;
  brushedAluminum: THREE.MeshStandardMaterial;
  darkSteel: THREE.MeshStandardMaterial;
  crtBeige: THREE.MeshStandardMaterial;
  chairFabric: THREE.MeshStandardMaterial;
  observationGlass: THREE.MeshPhysicalMaterial;
  plaqueFace: THREE.MeshStandardMaterial;
  crtMainScreen: THREE.MeshStandardMaterial;
  crtSideScreen: THREE.MeshStandardMaterial;
  exitSignFace: THREE.MeshStandardMaterial;
  corkboardFace: THREE.MeshStandardMaterial;
  hazardBeam: THREE.MeshStandardMaterial;
  memoPaper: THREE.MeshStandardMaterial;
  clockFace: THREE.MeshStandardMaterial;
  switchPlastic: THREE.MeshStandardMaterial;
  lampShade: THREE.MeshStandardMaterial;
  planterFoliage: THREE.MeshStandardMaterial;
  fireRed: THREE.MeshStandardMaterial;
  concrete: THREE.MeshStandardMaterial;
  drywallAccent: THREE.MeshStandardMaterial;
  restroomTile: THREE.MeshStandardMaterial;
  frostedGlass: THREE.MeshPhysicalMaterial;
  nightSkylineBackdrop: THREE.MeshStandardMaterial;
  chairRail: THREE.MeshStandardMaterial;
  blindSlat: THREE.MeshStandardMaterial;
  cubicleFabric: THREE.MeshStandardMaterial;
  bankerBox: THREE.MeshStandardMaterial;
  bankerBoxLid: THREE.MeshStandardMaterial;
  whiteboardFace: THREE.MeshStandardMaterial;
  directoryBoardFace: THREE.MeshStandardMaterial;
  printerPanel: THREE.MeshStandardMaterial;
  workstationScreen: THREE.MeshStandardMaterial;
  lockerDoor: THREE.MeshStandardMaterial;
  waterBottle: THREE.MeshPhysicalMaterial;
  paperWhite: THREE.MeshStandardMaterial;
  binderCover: THREE.MeshStandardMaterial;
  ceramicWhite: THREE.MeshStandardMaterial;
  radioReadoutIdle: THREE.MeshStandardMaterial;
  radioReadoutTx: THREE.MeshStandardMaterial;
  scannerNameplate: THREE.MeshStandardMaterial;
  smokedDomeAcrylic: THREE.MeshPhysicalMaterial;
  /** Canonical V0.1/V0.3/V0.5 GLB material-slot bindings keyed by exact Blender material name */
  glbSlotMaterials: Record<string, THREE.Material>;
  dispose: () => void;
}

export function createMaterialLibrary(
  maxAnisotropy: number,
  isSoftwareGl: boolean,
): MaterialLibrary {
  const textures = createProceduralTextureBundle(maxAnisotropy);
  const mats: THREE.Material[] = [];
  const reg = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  const carpet = reg(
    new THREE.MeshStandardMaterial({
      map: textures.carpetColor,
      bumpMap: textures.carpetBump,
      bumpScale: 0.014,
      roughness: 0.94,
      metalness: 0.02,
    }),
  );

  const corridorTile = reg(
    new THREE.MeshStandardMaterial({
      map: textures.tileColor,
      bumpMap: textures.tileBump,
      bumpScale: 0.008,
      roughness: 0.36,
      metalness: 0.06,
    }),
  );

  const drywall = reg(
    new THREE.MeshStandardMaterial({
      map: textures.drywallColor,
      bumpMap: textures.drywallBump,
      bumpScale: 0.006,
      roughness: 0.88,
      metalness: 0.02,
    }),
  );

  const ceiling = reg(
    new THREE.MeshStandardMaterial({
      map: textures.ceilingColor,
      bumpMap: textures.ceilingBump,
      bumpScale: 0.012,
      roughness: 0.92,
      metalness: 0.02,
    }),
  );

  const baseboard = reg(
    new THREE.MeshStandardMaterial({
      color: '#25292e',
      bumpMap: textures.agedPolymerBump,
      bumpScale: 0.0025,
      roughness: 0.56,
      metalness: 0.06,
    }),
  );

  const woodVeneer = reg(
    new THREE.MeshStandardMaterial({
      map: textures.woodColor,
      bumpMap: textures.woodBump,
      bumpScale: 0.007,
      roughness: 0.46,
      metalness: 0.04,
    }),
  );

  const darkLaminate = reg(
    new THREE.MeshStandardMaterial({
      color: '#2b3036',
      bumpMap: textures.laminateGrainBump,
      bumpScale: 0.0025,
      roughness: 0.48,
      metalness: 0.12,
    }),
  );

  const brushedAluminum = reg(
    new THREE.MeshStandardMaterial({
      map: textures.metalBrushed,
      color: '#adb5bd',
      roughness: 0.28,
      metalness: 0.82,
    }),
  );

  const darkSteel = reg(
    new THREE.MeshStandardMaterial({
      map: textures.metalBrushed,
      bumpMap: textures.paintedSteelWearBump,
      bumpScale: 0.0045,
      roughnessMap: textures.paintedSteelWearRoughness,
      color: '#3a4148',
      roughness: 0.44,
      metalness: 0.68,
    }),
  );

  const crtBeige = reg(
    new THREE.MeshStandardMaterial({
      color: '#a19d8f',
      bumpMap: textures.agedPolymerBump,
      bumpScale: 0.0035,
      roughnessMap: textures.agedPolymerRoughness,
      roughness: 0.64,
      metalness: 0.04,
    }),
  );

  const chairFabric = reg(
    new THREE.MeshStandardMaterial({
      color: '#252b31',
      bumpMap: textures.cubicleFabricBump,
      bumpScale: 0.009,
      roughness: 0.92,
      metalness: 0.02,
    }),
  );

  const observationGlass = reg(
    new THREE.MeshPhysicalMaterial({
      color: '#b8ced0',
      roughness: 0.06,
      metalness: 0.08,
      clearcoat: isSoftwareGl ? 0 : 0.9,
      clearcoatRoughness: 0.06,
      envMapIntensity: 1.45,
      ior: 1.52,
      reflectivity: 0.9,
      transparent: true,
      opacity: isSoftwareGl ? 0.28 : 0.32,
      depthWrite: false,
    }),
  );

  const plaqueFace = reg(
    new THREE.MeshStandardMaterial({
      map: textures.meridianPlaque,
      roughness: 0.34,
      metalness: 0.55,
    }),
  );

  const crtMainScreen = reg(
    new THREE.MeshStandardMaterial({
      map: textures.crtTerminal,
      emissiveMap: textures.crtTerminal,
      emissive: new THREE.Color('#68d396'),
      emissiveIntensity: 0.95,
      roughness: 0.16,
      metalness: 0.1,
    }),
  );

  const crtSideScreen = reg(
    new THREE.MeshStandardMaterial({
      map: textures.crtCameraFeed,
      emissiveMap: textures.crtCameraFeed,
      emissive: new THREE.Color('#70b59c'),
      emissiveIntensity: 0.78,
      roughness: 0.18,
      metalness: 0.1,
    }),
  );

  const exitSignFace = reg(
    new THREE.MeshStandardMaterial({
      map: textures.exitSign,
      emissiveMap: textures.exitSign,
      emissive: new THREE.Color('#ff3e30'),
      emissiveIntensity: 1.8,
      roughness: 0.35,
      metalness: 0.05,
    }),
  );

  const corkboardFace = reg(
    new THREE.MeshStandardMaterial({
      map: textures.corkboard,
      roughness: 0.9,
      metalness: 0.0,
    }),
  );

  const hazardBeam = reg(
    new THREE.MeshStandardMaterial({
      map: textures.hazardStripe,
      roughness: 0.48,
      metalness: 0.25,
    }),
  );

  const memoPaper = reg(
    new THREE.MeshStandardMaterial({
      map: textures.memoSheet,
      roughness: 0.88,
      metalness: 0.0,
    }),
  );

  const clockFace = reg(
    new THREE.MeshStandardMaterial({
      map: textures.clockFace,
      roughness: 0.22,
      metalness: 0.05,
    }),
  );

  const switchPlastic = reg(
    new THREE.MeshStandardMaterial({
      color: '#cbc8bc',
      bumpMap: textures.agedPolymerBump,
      bumpScale: 0.0025,
      roughnessMap: textures.agedPolymerRoughness,
      roughness: 0.48,
      metalness: 0.04,
    }),
  );

  const lampShade = reg(
    new THREE.MeshStandardMaterial({
      color: '#2e3d35',
      bumpMap: textures.paintedSteelWearBump,
      bumpScale: 0.0035,
      roughnessMap: textures.paintedSteelWearRoughness,
      roughness: 0.36,
      metalness: 0.48,
      side: THREE.DoubleSide,
    }),
  );

  const planterFoliage = reg(
    new THREE.MeshStandardMaterial({
      color: '#344c38',
      roughness: 0.72,
      metalness: 0.02,
    }),
  );

  const fireRed = reg(
    new THREE.MeshStandardMaterial({
      color: '#8e2a23',
      bumpMap: textures.paintedSteelWearBump,
      bumpScale: 0.0045,
      roughnessMap: textures.paintedSteelWearRoughness,
      roughness: 0.38,
      metalness: 0.38,
    }),
  );

  const concrete = reg(
    new THREE.MeshStandardMaterial({
      map: textures.concreteColor,
      bumpMap: textures.concreteBump,
      bumpScale: 0.014,
      roughness: 0.9,
      metalness: 0.04,
    }),
  );

  const drywallAccent = reg(
    new THREE.MeshStandardMaterial({
      map: textures.drywallColor,
      bumpMap: textures.drywallBump,
      bumpScale: 0.006,
      color: '#9aa4ab',
      roughness: 0.86,
      metalness: 0.02,
    }),
  );

  const restroomTile = reg(
    new THREE.MeshStandardMaterial({
      map: textures.restroomTileColor,
      bumpMap: textures.restroomTileBump,
      bumpScale: 0.009,
      roughness: 0.3,
      metalness: 0.06,
    }),
  );

  const frostedGlass = reg(
    new THREE.MeshPhysicalMaterial({
      color: '#b8c8cc',
      roughness: 0.36,
      metalness: 0.05,
      clearcoat: isSoftwareGl ? 0 : 0.45,
      clearcoatRoughness: 0.32,
      envMapIntensity: 1.2,
      ior: 1.5,
      reflectivity: 0.72,
      transparent: true,
      opacity: isSoftwareGl ? 0.56 : 0.62,
      depthWrite: false,
    }),
  );

  const nightSkylineBackdrop = reg(
    new THREE.MeshStandardMaterial({
      map: textures.nightSkyline,
      emissiveMap: textures.nightSkyline,
      emissive: new THREE.Color('#9ab2c8'),
      emissiveIntensity: 0.85,
      roughness: 0.95,
      metalness: 0.0,
      fog: false,
    }),
  );

  const chairRail = reg(
    new THREE.MeshStandardMaterial({
      color: '#3c4043',
      roughness: 0.48,
      metalness: 0.12,
    }),
  );

  const blindSlat = reg(
    new THREE.MeshStandardMaterial({
      color: '#99978c',
      roughness: 0.44,
      metalness: 0.22,
    }),
  );

  const cubicleFabric = reg(
    new THREE.MeshStandardMaterial({
      map: textures.cubicleFabricColor,
      bumpMap: textures.cubicleFabricBump,
      bumpScale: 0.014,
      roughness: 0.94,
      metalness: 0.02,
    }),
  );

  const bankerBox = reg(
    new THREE.MeshStandardMaterial({
      map: textures.bankerBoxColor,
      roughness: 0.88,
      metalness: 0.0,
    }),
  );

  const bankerBoxLid = reg(
    new THREE.MeshStandardMaterial({
      color: '#b09a7a',
      roughness: 0.9,
      metalness: 0.0,
    }),
  );

  const whiteboardFace = reg(
    new THREE.MeshStandardMaterial({
      map: textures.whiteboardFace,
      roughness: 0.16,
      metalness: 0.04,
    }),
  );

  const directoryBoardFace = reg(
    new THREE.MeshStandardMaterial({
      map: textures.directoryBoardFace,
      roughness: 0.44,
      metalness: 0.06,
    }),
  );

  const printerPanel = reg(
    new THREE.MeshStandardMaterial({
      map: textures.printerPanel,
      emissiveMap: textures.printerPanel,
      emissive: new THREE.Color('#74b88d'),
      emissiveIntensity: 0.45,
      roughness: 0.34,
      metalness: 0.12,
    }),
  );

  const workstationScreen = reg(
    new THREE.MeshStandardMaterial({
      map: textures.workstationScreen,
      emissiveMap: textures.workstationScreen,
      emissive: new THREE.Color('#76acc2'),
      emissiveIntensity: 0.72,
      roughness: 0.18,
      metalness: 0.1,
    }),
  );

  const lockerDoor = reg(
    new THREE.MeshStandardMaterial({
      map: textures.lockerLouvers,
      roughness: 0.42,
      metalness: 0.56,
    }),
  );

  const waterBottle = reg(
    new THREE.MeshPhysicalMaterial({
      color: '#9ecae0',
      roughness: 0.1,
      metalness: 0.04,
      clearcoat: isSoftwareGl ? 0 : 0.85,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.4,
      ior: 1.46,
      reflectivity: 0.85,
      transparent: true,
      opacity: isSoftwareGl ? 0.52 : 0.66,
      depthWrite: false,
    }),
  );

  const paperWhite = reg(
    new THREE.MeshStandardMaterial({
      color: '#dbd8cb',
      roughness: 0.88,
      metalness: 0.0,
    }),
  );

  const binderCover = reg(
    new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.62,
      metalness: 0.06,
    }),
  );

  const ceramicWhite = reg(
    new THREE.MeshStandardMaterial({
      color: '#cfd2ce',
      roughness: 0.24,
      metalness: 0.04,
    }),
  );

  // --- Canonical Early-2000s Worn Realism GLB Slot Materials (mirrors tools/blender/palette.json) ---
  const radioReadoutIdle = reg(
    new THREE.MeshStandardMaterial({
      map: textures.radioFaceplate,
      emissiveMap: textures.radioFaceplate,
      emissive: new THREE.Color('#d99b38'),
      emissiveIntensity: 0.9,
      roughness: 0.25,
      metalness: 0.0,
    }),
  );

  const radioReadoutTx = reg(
    new THREE.MeshStandardMaterial({
      map: textures.radioFaceplate,
      emissiveMap: textures.radioFaceplate,
      emissive: new THREE.Color('#ffb542'),
      emissiveIntensity: 2.1,
      roughness: 0.22,
      metalness: 0.0,
    }),
  );

  const scannerNameplate = reg(
    new THREE.MeshStandardMaterial({
      map: textures.scannerFaceplate,
      roughness: 0.38,
      metalness: 0.45,
    }),
  );

  const smokedDomeAcrylic = reg(
    new THREE.MeshPhysicalMaterial({
      color: '#1f2226',
      roughness: 0.08,
      metalness: 0.08,
      clearcoat: isSoftwareGl ? 0 : 0.85,
      clearcoatRoughness: 0.06,
      envMapIntensity: 1.5,
      ior: 1.5,
      reflectivity: 0.9,
      transparent: true,
      opacity: isSoftwareGl ? 0.72 : 0.78,
      depthWrite: false,
    }),
  );

  const glbSlotMaterials: Record<string, THREE.Material> = {
    // V0.1 Preserved Slots (retrofitted with subtle micro-wear bump & roughness)
    'Office putty': reg(
      new THREE.MeshStandardMaterial({
        color: '#aaa89b',
        bumpMap: textures.agedPolymerBump,
        bumpScale: 0.004,
        roughnessMap: textures.agedPolymerRoughness,
        roughness: 0.68,
        metalness: 0.0,
      }),
    ),
    'Warm gray laminate': reg(
      new THREE.MeshStandardMaterial({
        color: '#b8b1a2',
        bumpMap: textures.laminateGrainBump,
        bumpScale: 0.003,
        roughness: 0.68,
        metalness: 0.0,
      }),
    ),
    'Sage upholstery': reg(
      new THREE.MeshStandardMaterial({
        color: '#617269',
        bumpMap: textures.cubicleFabricBump,
        bumpScale: 0.011,
        roughness: 0.92,
        metalness: 0.0,
      }),
    ),
    'Slate upholstery': reg(
      new THREE.MeshStandardMaterial({
        color: '#535f6c',
        bumpMap: textures.cubicleFabricBump,
        bumpScale: 0.01,
        roughness: 0.92,
        metalness: 0.0,
      }),
    ),
    'Powder coated steel': reg(
      new THREE.MeshStandardMaterial({
        color: '#7c8484',
        bumpMap: textures.paintedSteelWearBump,
        bumpScale: 0.005,
        roughnessMap: textures.paintedSteelWearRoughness,
        roughness: 0.5,
        metalness: 0.35,
      }),
    ),
    'Brushed steel': reg(
      new THREE.MeshStandardMaterial({
        map: textures.metalBrushed,
        color: '#a8adb1',
        roughness: 0.3,
        metalness: 0.78,
      }),
    ),
    'Charcoal polymer': reg(
      new THREE.MeshStandardMaterial({
        color: '#2f3337',
        bumpMap: textures.agedPolymerBump,
        bumpScale: 0.004,
        roughnessMap: textures.agedPolymerRoughness,
        roughness: 0.58,
        metalness: 0.0,
      }),
    ),
    Rubber: reg(
      new THREE.MeshStandardMaterial({
        color: '#212325',
        bumpMap: textures.agedPolymerBump,
        bumpScale: 0.005,
        roughness: 0.88,
        metalness: 0.0,
      }),
    ),
    'Frosted diffuser': reg(
      new THREE.MeshStandardMaterial({
        color: '#e4e4d7',
        roughness: 0.44,
        metalness: 0.0,
      }),
    ),
    'Inactive screen': reg(
      new THREE.MeshStandardMaterial({
        color: '#252e31',
        roughness: 0.2,
        metalness: 0.05,
      }),
    ),

    // V0.3 Security Equipment Slots
    'Aged CRT beige': crtBeige,
    'Hammered enamel steel': reg(
      new THREE.MeshStandardMaterial({
        color: '#50575e',
        bumpMap: textures.paintedSteelWearBump,
        bumpScale: 0.007,
        roughnessMap: textures.paintedSteelWearRoughness,
        roughness: 0.46,
        metalness: 0.58,
      }),
    ),
    'Dark enamel shade': lampShade,
    'Safety crimson paint': fireRed,
    'Hazard yellow stripe': hazardBeam,
    'Smoked dome acrylic': smokedDomeAcrylic,
    'Fluted strobe lens': reg(
      new THREE.MeshStandardMaterial({
        color: '#ae2b26',
        emissive: new THREE.Color('#ff2418'),
        emissiveIntensity: 0.4,
        roughness: 0.18,
        metalness: 0.05,
      }),
    ),
    'Emissive CRT phosphor': crtMainScreen,
    'Emissive amber readout': radioReadoutIdle,
    'Emissive exit face': exitSignFace,
    'Emissive halogen lens': reg(
      new THREE.MeshStandardMaterial({
        color: '#ffd1b3',
        emissive: new THREE.Color('#ff703d'),
        emissiveIntensity: 1.5,
        roughness: 0.18,
        metalness: 0.0,
      }),
    ),
    'Emissive tungsten bulb': reg(
      new THREE.MeshStandardMaterial({
        color: '#ffdfa8',
        emissive: new THREE.Color('#ffb85c'),
        emissiveIntensity: 2.4,
        roughness: 0.2,
        metalness: 0.0,
      }),
    ),
    'LED indicator green': reg(
      new THREE.MeshStandardMaterial({
        color: '#4eb87d',
        emissive: new THREE.Color('#4eb87d'),
        emissiveIntensity: 1.4,
        roughness: 0.2,
      }),
    ),
    'LED indicator red': reg(
      new THREE.MeshStandardMaterial({
        color: '#c94a3f',
        emissive: new THREE.Color('#c94a3f'),
        emissiveIntensity: 1.6,
        roughness: 0.2,
      }),
    ),
    'LED indicator amber': reg(
      new THREE.MeshStandardMaterial({
        color: '#d99b38',
        emissive: new THREE.Color('#d99b38'),
        emissiveIntensity: 1.4,
        roughness: 0.2,
      }),
    ),
    'Scanner nameplate': scannerNameplate,

    // V0.5 Horror & Suite 1408 Frost Modifiers (Ready for V0.5 Pack)
    'Hoarfrost rime': reg(
      new THREE.MeshStandardMaterial({
        color: '#c3dce8',
        bumpMap: textures.hoarfrostBump,
        bumpScale: 0.012,
        roughness: 0.26,
        metalness: 0.05,
      }),
    ),
    'Ballast soot scorch': reg(
      new THREE.MeshStandardMaterial({
        color: '#292827',
        bumpMap: textures.agedPolymerBump,
        bumpScale: 0.008,
        roughness: 0.94,
        metalness: 0.0,
      }),
    ),
  };

  return {
    textures,
    carpet,
    corridorTile,
    drywall,
    ceiling,
    baseboard,
    woodVeneer,
    darkLaminate,
    brushedAluminum,
    darkSteel,
    crtBeige,
    chairFabric,
    observationGlass,
    plaqueFace,
    crtMainScreen,
    crtSideScreen,
    exitSignFace,
    corkboardFace,
    hazardBeam,
    memoPaper,
    clockFace,
    switchPlastic,
    lampShade,
    planterFoliage,
    fireRed,
    concrete,
    drywallAccent,
    restroomTile,
    frostedGlass,
    nightSkylineBackdrop,
    chairRail,
    blindSlat,
    cubicleFabric,
    bankerBox,
    bankerBoxLid,
    whiteboardFace,
    directoryBoardFace,
    printerPanel,
    workstationScreen,
    lockerDoor,
    waterBottle,
    paperWhite,
    binderCover,
    ceramicWhite,
    radioReadoutIdle,
    radioReadoutTx,
    scannerNameplate,
    smokedDomeAcrylic,
    glbSlotMaterials,
    dispose: () => {
      mats.forEach((m) => m.dispose());
      textures.dispose();
    },
  };
}
