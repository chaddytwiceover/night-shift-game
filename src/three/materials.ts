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
      roughness: 0.52,
      metalness: 0.08,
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
      roughness: 0.44,
      metalness: 0.14,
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
      color: '#3a4148',
      roughness: 0.38,
      metalness: 0.72,
    }),
  );

  const crtBeige = reg(
    new THREE.MeshStandardMaterial({
      color: '#9e9b8e',
      roughness: 0.58,
      metalness: 0.06,
    }),
  );

  const chairFabric = reg(
    new THREE.MeshStandardMaterial({
      color: '#252b31',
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
      roughness: 0.42,
      metalness: 0.04,
    }),
  );

  const lampShade = reg(
    new THREE.MeshStandardMaterial({
      color: '#2d3c34',
      roughness: 0.32,
      metalness: 0.52,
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
      color: '#8f2922',
      roughness: 0.34,
      metalness: 0.45,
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
    dispose: () => {
      mats.forEach((m) => m.dispose());
      textures.dispose();
    },
  };
}
