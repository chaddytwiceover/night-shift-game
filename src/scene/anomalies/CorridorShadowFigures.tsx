import { useEffect, useMemo, useRef, type RefObject } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { audioEngine } from '../../services/audio';
import { useGameStore } from '../../state/useGameStore';
import {
  noopRaycast,
  SHARED_BOX,
  SHARED_CIRCLE_24,
  SHARED_PLANE,
  SHARED_SPHERE_8,
} from '../../three/sharedPropAssets';
import { hallwayAnomalySignal } from './anomalySignal';
import { isReduceFlashing, sampleElectricalFlicker } from './electricalFlicker';
import { advanceScareDirector, tryStartScare } from './scareDirector';

// Zero-GC module-scope math scratch objects
const _camForward = new THREE.Vector3();
const _camRight = new THREE.Vector3();
const _camUp = new THREE.Vector3();
const _toTarget = new THREE.Vector3();
const _worldUp = new THREE.Vector3(0, 1, 0);
const _breathWorldPos = new THREE.Vector3();

// Immortal shared geometries across both Marcus Hale (#407) apparition rigs
const HALE_LEG_GEO = new THREE.CapsuleGeometry(0.068, 0.68, 6, 10);
const HALE_SKIRT_GEO = new THREE.CylinderGeometry(0.175, 0.265, 0.56, 14);
const HALE_HEM_GEO = new THREE.CylinderGeometry(0.256, 0.272, 0.065, 14);
const HALE_CHEST_GEO = new THREE.CylinderGeometry(0.215, 0.172, 0.48, 14);
const HALE_BELT_GEO = new THREE.CylinderGeometry(0.182, 0.186, 0.055, 14);
const HALE_SHOULDER_GEO = new THREE.CapsuleGeometry(0.088, 0.36, 6, 10);
const HALE_COLLAR_GEO = new THREE.CylinderGeometry(
  0.145,
  0.135,
  0.15,
  12,
  1,
  true,
  Math.PI * 0.68,
  Math.PI * 1.64,
);
const HALE_COLLAR_RIME_GEO = new THREE.CylinderGeometry(
  0.152,
  0.142,
  0.055,
  12,
  1,
  true,
  Math.PI * 0.65,
  Math.PI * 1.7,
);
const HALE_NECK_GEO = new THREE.CylinderGeometry(0.048, 0.058, 0.11, 10);
const HALE_HEAD_GEO = new THREE.SphereGeometry(0.112, 14, 12);
const HALE_CAP_GEO = new THREE.CylinderGeometry(0.122, 0.112, 0.075, 14);
const HALE_UPPER_ARM_GEO = new THREE.CapsuleGeometry(0.056, 0.27, 6, 8);
const HALE_FOREARM_GEO = new THREE.CapsuleGeometry(0.048, 0.28, 6, 8);
const HALE_CUFF_GEO = new THREE.CylinderGeometry(0.054, 0.056, 0.048, 10);
const HALE_MOTE_GEO = new THREE.OctahedronGeometry(0.011, 0);

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface ShadowVantageSpot {
  id: string;
  label: string;
  position: [number, number, number];
  retreatOffset: [number, number, number];
  rotationY: number;
  leanZ: number;
  requirePlayerXMin?: number;
  requirePlayerXMax?: number;
}

/**
 * Five choreographed Floor 14 vantage points along the hallway slice where
 * Former Night Officer Marcus Hale (#407) materializes in freezing air:
 */
const WATCHER_SPOTS: ShadowVantageSpot[] = [
  {
    id: 'far-east-turn',
    label:
      'Frost-rimmed officer in a dark security overcoat and #407 ID lanyard standing motionless beneath the far East Corridor emergency lights',
    position: [17.15, 0, -1.05],
    retreatOffset: [0.25, 0, 1.95],
    rotationY: -Math.PI / 2,
    leanZ: 0.04,
    requirePlayerXMax: 13.5,
  },
  {
    id: 'north-pilaster-peek',
    label:
      'Figure with pale ice-blue eyes and a frost-encrusted coat collar leaning from behind the East Corridor pilaster as breath mist drifted into the hall',
    position: [11.95, 0, -2.18],
    retreatOffset: [0.1, 0, -0.78],
    rotationY: -Math.PI * 0.42,
    leanZ: 0.13,
    requirePlayerXMin: 2.0,
    requirePlayerXMax: 9.8,
  },
  {
    id: 'east-corner-lean',
    label:
      'Tall guard silhouette with a swinging Meridian lanyard peeking around the East Bulkhead corner, leaving hoarfrost on the corridor tile',
    position: [16.05, 0, 0.35],
    retreatOffset: [-0.85, 0, 1.45],
    rotationY: -Math.PI * 0.72,
    leanZ: -0.14,
    requirePlayerXMin: 4.0,
    requirePlayerXMax: 14.2,
  },
  {
    id: 'bulkhead-exit-backlight',
    label:
      'Frost-covered former security officer standing before the sealed East Wing bulkhead doors in sub-freezing vapor',
    position: [17.2, 0, 4.45],
    retreatOffset: [1.55, 0, 0.2],
    rotationY: Math.PI,
    leanZ: 0.03,
    requirePlayerXMin: 11.8,
  },
  {
    id: 'observation-glass-watcher',
    label:
      'Pale-eyed officer in a rime-frosted coat watching through the Security Office observation glass from the darkened East Corridor',
    position: [4.18, 0, -0.08],
    retreatOffset: [2.2, 0, -1.2],
    rotationY: -Math.PI / 2,
    leanZ: 0.05,
    requirePlayerXMax: 2.5,
  },
];

interface HaleMaterialSuite {
  coat: THREE.MeshStandardMaterial;
  rime: THREE.MeshStandardMaterial;
  skin: THREE.MeshStandardMaterial;
  strap: THREE.MeshStandardMaterial;
  clip: THREE.MeshStandardMaterial;
  badge: THREE.MeshStandardMaterial;
  eyes: THREE.MeshStandardMaterial;
  contactShadow: THREE.MeshBasicMaterial;
  floorFrost: THREE.MeshBasicMaterial;
  lingeringFrost: THREE.MeshBasicMaterial;
  vapor: THREE.MeshBasicMaterial;
  mote: THREE.MeshBasicMaterial;
  dispose: () => void;
}

interface SharedHaleTextures {
  rimeColorTex: THREE.CanvasTexture;
  rimeBumpTex: THREE.CanvasTexture;
  badgeTex: THREE.CanvasTexture;
  frostFloorTex: THREE.CanvasTexture;
  vaporTex: THREE.CanvasTexture;
  refs: number;
}

let sharedHaleTextures: SharedHaleTextures | null = null;

function acquireSharedHaleTextures(): SharedHaleTextures {
  if (sharedHaleTextures) {
    sharedHaleTextures.refs += 1;
    return sharedHaleTextures;
  }

  const rand = mulberry32(40714);

  // 1. Dendritic Crystalline Frost-Rime Albedo + Bump (for collar, shoulders, cuffs & coat hem)
  const rimeC = document.createElement('canvas');
  rimeC.width = 256;
  rimeC.height = 256;
  const rimeCtx = rimeC.getContext('2d');
  const rimeB = document.createElement('canvas');
  rimeB.width = 256;
  rimeB.height = 256;
  const rimeBCtx = rimeB.getContext('2d');

  if (rimeCtx && rimeBCtx) {
    rimeCtx.fillStyle = '#141d26';
    rimeCtx.fillRect(0, 0, 256, 256);
    rimeBCtx.fillStyle = '#686868';
    rimeBCtx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 320; i++) {
      const sx = rand() * 256;
      const sy = Math.pow(rand(), 1.35) * 256;
      const len = 8 + rand() * 22;
      const ang = -Math.PI / 2 + (rand() - 0.5) * 1.9;
      const alpha = 0.28 + rand() * 0.55;

      rimeCtx.strokeStyle = `rgba(202, 232, 250, ${alpha})`;
      rimeCtx.lineWidth = 1 + rand() * 1.6;
      rimeCtx.beginPath();
      rimeCtx.moveTo(sx, sy);
      rimeCtx.lineTo(sx + Math.cos(ang) * len, sy + Math.sin(ang) * len);
      rimeCtx.stroke();

      rimeBCtx.strokeStyle = `rgba(235, 235, 235, ${alpha})`;
      rimeBCtx.lineWidth = 1.5;
      rimeBCtx.beginPath();
      rimeBCtx.moveTo(sx, sy);
      rimeBCtx.lineTo(sx + Math.cos(ang) * len, sy + Math.sin(ang) * len);
      rimeBCtx.stroke();
    }

    // Fast direct ImageData hoarfrost sparkle pass (replaces 6,800 DOM fillRect calls)
    const cImg = rimeCtx.getImageData(0, 0, 256, 256);
    const bImg = rimeBCtx.getImageData(0, 0, 256, 256);
    const cd = cImg.data;
    const bd = bImg.data;
    for (let i = 0; i < 3400; i++) {
      const px = Math.min(254, Math.floor(rand() * 255));
      const py = Math.min(254, Math.floor(rand() * 255));
      const bright = rand() > 0.65;
      const cr = bright ? 225 : 130;
      const cg = bright ? 244 : 174;
      const cb = bright ? 255 : 202;
      const ca = bright ? 0.48 : 0.22;
      const bv = bright ? 225 : 140;
      for (let dy = 0; dy < 2; dy++) {
        for (let dx = 0; dx < 2; dx++) {
          const idx = ((py + dy) * 256 + (px + dx)) * 4;
          cd[idx] = Math.round(cd[idx] * (1 - ca) + cr * ca);
          cd[idx + 1] = Math.round(cd[idx + 1] * (1 - ca) + cg * ca);
          cd[idx + 2] = Math.round(cd[idx + 2] * (1 - ca) + cb * ca);
          bd[idx] = bv;
          bd[idx + 1] = bv;
          bd[idx + 2] = bv;
        }
      }
    }
    rimeCtx.putImageData(cImg, 0, 0);
    rimeBCtx.putImageData(bImg, 0, 0);
  }

  const rimeColorTex = new THREE.CanvasTexture(rimeC);
  rimeColorTex.colorSpace = THREE.SRGBColorSpace;
  rimeColorTex.wrapS = THREE.RepeatWrapping;
  rimeColorTex.wrapT = THREE.RepeatWrapping;

  const rimeBumpTex = new THREE.CanvasTexture(rimeB);
  rimeBumpTex.colorSpace = THREE.NoColorSpace;
  rimeBumpTex.wrapS = THREE.RepeatWrapping;
  rimeBumpTex.wrapT = THREE.RepeatWrapping;

  // 2. Meridian Security Laminated ID Badge (#407 · M. HALE)
  const badgeC = document.createElement('canvas');
  badgeC.width = 128;
  badgeC.height = 192;
  const bCtx = badgeC.getContext('2d');
  if (bCtx) {
    bCtx.fillStyle = '#cfdbe3';
    bCtx.fillRect(0, 0, 128, 192);
    bCtx.fillStyle = '#182836';
    bCtx.fillRect(0, 0, 128, 36);
    bCtx.fillStyle = '#d99b38';
    bCtx.fillRect(0, 34, 128, 3);
    bCtx.fillStyle = '#e7eff5';
    bCtx.font = '700 13px "Barlow Condensed", sans-serif';
    bCtx.fillText('MERIDIAN SEC', 12, 23);

    bCtx.fillStyle = '#24303a';
    bCtx.fillRect(14, 48, 48, 60);
    bCtx.fillStyle = '#0e141a';
    bCtx.beginPath();
    bCtx.arc(38, 70, 11, 0, Math.PI * 2);
    bCtx.fill();
    bCtx.fillRect(23, 83, 30, 22);

    bCtx.fillStyle = '#152028';
    bCtx.font = '700 18px "IBM Plex Mono", monospace';
    bCtx.fillText('#407', 68, 72);
    bCtx.font = '600 11px "IBM Plex Mono", monospace';
    bCtx.fillText('HALE, M.', 68, 92);
    bCtx.fillStyle = '#7a2c28';
    bCtx.fillText('NIGHT OPS', 68, 107);

    bCtx.fillStyle = '#1b2228';
    for (let x = 16; x < 112; x += 5) {
      bCtx.fillRect(x, 148, (x % 3) + 1, 24);
    }

    const glaze = bCtx.createLinearGradient(0, 0, 128, 192);
    glaze.addColorStop(0, 'rgba(215,240,255,0.46)');
    glaze.addColorStop(0.5, 'rgba(180,220,245,0.08)');
    glaze.addColorStop(1, 'rgba(210,238,255,0.38)');
    bCtx.fillStyle = glaze;
    bCtx.fillRect(0, 0, 128, 192);
  }
  const badgeTex = new THREE.CanvasTexture(badgeC);
  badgeTex.colorSpace = THREE.SRGBColorSpace;

  // 3. Radial Floor Hoarfrost Ring Decal Texture
  const frostC = document.createElement('canvas');
  frostC.width = 256;
  frostC.height = 256;
  const fCtx = frostC.getContext('2d');
  if (fCtx) {
    fCtx.clearRect(0, 0, 256, 256);
    const rad = fCtx.createRadialGradient(128, 128, 14, 128, 128, 122);
    rad.addColorStop(0, 'rgba(176, 218, 242, 0.34)');
    rad.addColorStop(0.45, 'rgba(195, 232, 252, 0.42)');
    rad.addColorStop(0.78, 'rgba(162, 208, 235, 0.16)');
    rad.addColorStop(1, 'rgba(162, 208, 235, 0)');
    fCtx.fillStyle = rad;
    fCtx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 96; i++) {
      const a = (i / 96) * Math.PI * 2 + (rand() - 0.5) * 0.06;
      const r0 = 18 + rand() * 26;
      const r1 = 68 + rand() * 52;
      fCtx.strokeStyle = `rgba(220, 244, 255, ${0.18 + rand() * 0.32})`;
      fCtx.lineWidth = 0.8 + rand() * 1.3;
      fCtx.beginPath();
      fCtx.moveTo(128 + Math.cos(a) * r0, 128 + Math.sin(a) * r0);
      const midR = (r0 + r1) * 0.5;
      const jitterA = a + (rand() - 0.5) * 0.14;
      fCtx.lineTo(128 + Math.cos(jitterA) * midR, 128 + Math.sin(jitterA) * midR);
      fCtx.lineTo(128 + Math.cos(a) * r1, 128 + Math.sin(a) * r1);
      fCtx.stroke();
    }
  }
  const frostFloorTex = new THREE.CanvasTexture(frostC);
  frostFloorTex.colorSpace = THREE.SRGBColorSpace;

  // 4. Soft Breath Condensation Vapor Puff Texture
  const vapC = document.createElement('canvas');
  vapC.width = 128;
  vapC.height = 128;
  const vCtx = vapC.getContext('2d');
  if (vCtx) {
    vCtx.clearRect(0, 0, 128, 128);
    const g = vCtx.createRadialGradient(64, 64, 4, 64, 64, 58);
    g.addColorStop(0, 'rgba(212, 236, 250, 0.52)');
    g.addColorStop(0.45, 'rgba(186, 220, 242, 0.24)');
    g.addColorStop(1, 'rgba(170, 210, 236, 0)');
    vCtx.fillStyle = g;
    vCtx.fillRect(0, 0, 128, 128);
  }
  const vaporTex = new THREE.CanvasTexture(vapC);
  vaporTex.colorSpace = THREE.SRGBColorSpace;

  sharedHaleTextures = {
    rimeColorTex,
    rimeBumpTex,
    badgeTex,
    frostFloorTex,
    vaporTex,
    refs: 1,
  };
  return sharedHaleTextures;
}

function releaseSharedHaleTextures(): void {
  if (!sharedHaleTextures) return;
  sharedHaleTextures.refs -= 1;
  if (sharedHaleTextures.refs <= 0) {
    sharedHaleTextures.rimeColorTex.dispose();
    sharedHaleTextures.rimeBumpTex.dispose();
    sharedHaleTextures.badgeTex.dispose();
    sharedHaleTextures.frostFloorTex.dispose();
    sharedHaleTextures.vaporTex.dispose();
    sharedHaleTextures = null;
  }
}

/**
 * Generates 100% procedural PBR materials sharing ref-counted Canvas2D dendritic frost / ID badge
 * textures for Marcus Hale (Officer #407) with independent per-instance opacity and clean disposal.
 */
function createHaleMaterialSuite(): HaleMaterialSuite {
  const materials: THREE.Material[] = [];
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const { rimeColorTex, rimeBumpTex, badgeTex, frostFloorTex, vaporTex } =
    acquireSharedHaleTextures();

  // Build PBR Materials (contrasting ultra-matte 0.95 wool against 0.22 specular ice rime)
  const coat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#06090e',
      roughness: 0.95,
      metalness: 0.02,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    }),
  );

  const rime = trackMat(
    new THREE.MeshStandardMaterial({
      map: rimeColorTex,
      bumpMap: rimeBumpTex,
      bumpScale: 0.016,
      color: '#c4e3f5',
      emissive: new THREE.Color('#2c526e'),
      emissiveIntensity: 0.28,
      roughness: 0.22,
      metalness: 0.14,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    }),
  );

  const skin = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#1b2630',
      roughness: 0.82,
      metalness: 0.04,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    }),
  );

  const strap = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#13202d',
      roughness: 0.78,
      metalness: 0.08,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    }),
  );

  const clip = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#b8cad6',
      roughness: 0.24,
      metalness: 0.86,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    }),
  );

  const badge = trackMat(
    new THREE.MeshStandardMaterial({
      map: badgeTex,
      emissiveMap: badgeTex,
      emissive: new THREE.Color('#6ca2c4'),
      emissiveIntensity: 0.24,
      roughness: 0.18,
      metalness: 0.16,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    }),
  );

  const eyes = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#cbeeff',
      emissive: new THREE.Color('#92d6ff'),
      emissiveIntensity: 1.5,
      roughness: 0.12,
      metalness: 0.1,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    }),
  );

  const contactShadow = trackMat(
    new THREE.MeshBasicMaterial({
      color: '#030508',
      transparent: true,
      opacity: 0,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );

  const floorFrost = trackMat(
    new THREE.MeshBasicMaterial({
      map: frostFloorTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  );

  const lingeringFrost = trackMat(
    new THREE.MeshBasicMaterial({
      map: frostFloorTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  );

  const vapor = trackMat(
    new THREE.MeshBasicMaterial({
      map: vaporTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );

  const mote = trackMat(
    new THREE.MeshBasicMaterial({
      color: '#d2eeff',
      transparent: true,
      opacity: 0,
      depthWrite: false,
    }),
  );

  return {
    coat,
    rime,
    skin,
    strap,
    clip,
    badge,
    eyes,
    contactShadow,
    floorFrost,
    lingeringFrost,
    vapor,
    mote,
    dispose: () => {
      materials.forEach((m) => m.dispose());
      releaseSharedHaleTextures();
    },
  };
}

function setHaleSuiteOpacity(suite: HaleMaterialSuite, alpha: number, eyeBoost = 1): void {
  const clamped = Math.max(0, Math.min(0.96, alpha));
  suite.coat.opacity = clamped;
  suite.rime.opacity = Math.min(0.95, clamped * 1.02);
  suite.skin.opacity = clamped * 0.94;
  suite.strap.opacity = clamped;
  suite.clip.opacity = clamped;
  suite.badge.opacity = Math.min(0.96, clamped * 1.04);
  suite.eyes.opacity = Math.min(0.98, clamped * 0.96);
  suite.eyes.emissiveIntensity = 1.25 * eyeBoost;
  suite.contactShadow.opacity = Math.min(0.58, clamped * 0.54);
  suite.floorFrost.opacity = Math.min(0.72, clamped * 0.76);
  suite.mote.opacity = Math.min(0.52, clamped * 0.55);
}

interface MarcusHaleRigProps {
  suite: HaleMaterialSuite;
  headRef?: RefObject<THREE.Group | null>;
  leftArmRef?: RefObject<THREE.Group | null>;
  rightArmRef?: RefObject<THREE.Group | null>;
  torsoRef?: RefObject<THREE.Group | null>;
  lanyardRef?: RefObject<THREE.Group | null>;
  breathGroupRef?: RefObject<THREE.Group | null>;
  motesGroupRef?: RefObject<THREE.Group | null>;
  heightScale?: number;
}

/**
 * Expanded 22-part procedural 3D character rig for Former Night Officer Marcus Hale (#407).
 * Pivoted at bottom-center (y = 0). Combines a heavy dark winter security overcoat,
 * upturned frost-rimmed storm collar, shoulder epaulets, swinging Meridian #407 ID lanyard,
 * security visor cap, recessed pale ice-blue eyes, floor hoarfrost ring, and cold breath plumes.
 */
function MarcusHaleRig({
  suite,
  headRef,
  leftArmRef,
  rightArmRef,
  torsoRef,
  lanyardRef,
  breathGroupRef,
  motesGroupRef,
  heightScale = 1,
}: MarcusHaleRigProps) {
  return (
    <group scale={[1, heightScale, 1]}>
      {/* Grounded contact shadow disc + spreading radial floor hoarfrost decal */}
      <mesh
        position={[0, 0.013, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        scale={[0.42, 0.42, 1]}
        geometry={SHARED_CIRCLE_24}
        material={suite.contactShadow}
        renderOrder={2}
        raycast={noopRaycast}
      />
      <mesh
        position={[0, 0.017, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        scale={[0.78, 0.78, 1]}
        geometry={SHARED_CIRCLE_24}
        material={suite.floorFrost}
        renderOrder={2}
        raycast={noopRaycast}
      />

      {/* Heavy winter security boots & lower trousers */}
      {([-0.105, 0.105] as const).map((lx, idx) => (
        <group key={idx} position={[lx, 0, 0]}>
          <mesh
            position={[0, 0.055, 0.035]}
            scale={[0.105, 0.11, 0.23]}
            geometry={SHARED_BOX}
            material={suite.coat}
            renderOrder={3}
            raycast={noopRaycast}
          />
          <mesh
            position={[0, 0.02, 0.04]}
            scale={[0.112, 0.032, 0.24]}
            geometry={SHARED_BOX}
            material={suite.rime}
            renderOrder={3}
            raycast={noopRaycast}
          />
          <mesh
            position={[0, 0.45, 0]}
            geometry={HALE_LEG_GEO}
            material={suite.coat}
            renderOrder={3}
            raycast={noopRaycast}
          />
        </group>
      ))}

      {/* Articulated upper body & winter trench overcoat */}
      <group ref={torsoRef} position={[0, 0.88, 0]}>
        {/* Flared lower overcoat skirt + frost-encrusted bottom hem band */}
        <mesh
          position={[0, -0.04, 0]}
          geometry={HALE_SKIRT_GEO}
          material={suite.coat}
          renderOrder={3}
          raycast={noopRaycast}
        />
        <mesh
          position={[0, -0.295, 0]}
          geometry={HALE_HEM_GEO}
          material={suite.rime}
          renderOrder={3}
          raycast={noopRaycast}
        />

        {/* Double-breasted wool chest + waist belt */}
        <mesh
          position={[0, 0.36, 0]}
          geometry={HALE_CHEST_GEO}
          material={suite.coat}
          renderOrder={3}
          raycast={noopRaycast}
        />
        <mesh
          position={[0, 0.14, 0]}
          geometry={HALE_BELT_GEO}
          material={suite.strap}
          renderOrder={3}
          raycast={noopRaycast}
        />
        {/* Tarnished belt buckle */}
        <mesh
          position={[0, 0.14, 0.184]}
          scale={[0.046, 0.052, 0.014]}
          geometry={SHARED_BOX}
          material={suite.clip}
          renderOrder={4}
          raycast={noopRaycast}
        />

        {/* Structured coat shoulders + frost-rimmed shoulder epaulets */}
        <mesh
          position={[0, 0.565, 0]}
          rotation={[0, 0, Math.PI / 2]}
          geometry={HALE_SHOULDER_GEO}
          material={suite.coat}
          renderOrder={3}
          raycast={noopRaycast}
        />
        {([-0.19, 0.19] as const).map((ex, i) => (
          <mesh
            key={i}
            position={[ex, 0.642, 0]}
            rotation={[0, 0, ex < 0 ? 0.16 : -0.16]}
            scale={[0.14, 0.024, 0.11]}
            geometry={SHARED_BOX}
            material={suite.rime}
            renderOrder={4}
            raycast={noopRaycast}
          />
        ))}

        {/* High Upturned Frost-Rimmed Storm Collar framing the shadowed face */}
        <group position={[0, 0.635, 0]}>
          <mesh
            position={[0, 0.055, -0.02]}
            geometry={HALE_COLLAR_GEO}
            material={suite.coat}
            renderOrder={3}
            raycast={noopRaycast}
          />
          <mesh
            position={[0, 0.115, -0.015]}
            geometry={HALE_COLLAR_RIME_GEO}
            material={suite.rime}
            renderOrder={4}
            raycast={noopRaycast}
          />
          <mesh
            position={[-0.085, -0.04, 0.145]}
            rotation={[0.2, 0.28, 0.32]}
            scale={[0.075, 0.2, 0.022]}
            geometry={SHARED_BOX}
            material={suite.rime}
            renderOrder={4}
            raycast={noopRaycast}
          />
          <mesh
            position={[0.085, -0.04, 0.145]}
            rotation={[0.2, -0.28, -0.32]}
            scale={[0.075, 0.2, 0.022]}
            geometry={SHARED_BOX}
            material={suite.rime}
            renderOrder={4}
            raycast={noopRaycast}
          />
        </group>

        {/* Swinging Meridian Security ID Lanyard & Laminated Badge (#407) */}
        <group ref={lanyardRef} position={[0, 0.58, 0.165]}>
          <mesh
            position={[-0.042, -0.085, 0.018]}
            rotation={[-0.12, 0, 0.36]}
            scale={[0.014, 0.2, 0.005]}
            geometry={SHARED_BOX}
            material={suite.strap}
            renderOrder={4}
            raycast={noopRaycast}
          />
          <mesh
            position={[0.042, -0.085, 0.018]}
            rotation={[-0.12, 0, -0.36]}
            scale={[0.014, 0.2, 0.005]}
            geometry={SHARED_BOX}
            material={suite.strap}
            renderOrder={4}
            raycast={noopRaycast}
          />
          <mesh
            position={[0, -0.185, 0.032]}
            scale={[0.022, 0.024, 0.012]}
            geometry={SHARED_BOX}
            material={suite.clip}
            renderOrder={4}
            raycast={noopRaycast}
          />
          <mesh
            position={[0, -0.242, 0.035]}
            scale={[0.068, 0.098, 0.006]}
            geometry={SHARED_BOX}
            material={suite.badge}
            renderOrder={4}
            raycast={noopRaycast}
          />
        </group>

        {/* Articulated Head, Peaked Night-Guard Cap & Recessed Pale Ice-Blue Eyes */}
        <group ref={headRef} position={[0, 0.65, 0]}>
          <mesh
            position={[0, 0.055, 0]}
            geometry={HALE_NECK_GEO}
            material={suite.skin}
            renderOrder={3}
            raycast={noopRaycast}
          />
          <mesh
            position={[0, 0.2, 0]}
            scale={[0.92, 1.14, 0.98]}
            geometry={HALE_HEAD_GEO}
            material={suite.skin}
            renderOrder={3}
            raycast={noopRaycast}
          />
          <mesh
            position={[0, 0.285, -0.008]}
            geometry={HALE_CAP_GEO}
            material={suite.coat}
            renderOrder={3}
            raycast={noopRaycast}
          />
          <mesh
            position={[0, 0.252, 0.095]}
            rotation={[0.24, 0, 0]}
            scale={[0.16, 0.014, 0.095]}
            geometry={SHARED_BOX}
            material={suite.rime}
            renderOrder={4}
            raycast={noopRaycast}
          />
          <mesh
            position={[-0.037, 0.206, 0.098]}
            scale={[0.0095, 0.0095, 0.0095]}
            geometry={SHARED_SPHERE_8}
            material={suite.eyes}
            renderOrder={5}
            raycast={noopRaycast}
          />
          <mesh
            position={[0.037, 0.206, 0.098]}
            scale={[0.0095, 0.0095, 0.0095]}
            geometry={SHARED_SPHERE_8}
            material={suite.eyes}
            renderOrder={5}
            raycast={noopRaycast}
          />

          {/* Pooled cold exhaled breath vapor puffs rising from mouth/collar */}
          <group ref={breathGroupRef} position={[0, 0.135, 0.125]}>
            {[0, 1, 2].map((i) => (
              <mesh
                key={i}
                geometry={SHARED_PLANE}
                material={suite.vapor}
                renderOrder={6}
                raycast={noopRaycast}
              />
            ))}
          </group>
        </group>

        {/* Left articulated overcoat sleeve, frost-rimmed cuff & pale hand */}
        <group ref={leftArmRef} position={[-0.25, 0.54, 0]}>
          <mesh
            position={[0, -0.17, 0]}
            geometry={HALE_UPPER_ARM_GEO}
            material={suite.coat}
            renderOrder={3}
            raycast={noopRaycast}
          />
          <mesh
            position={[0.01, -0.46, 0.02]}
            geometry={HALE_FOREARM_GEO}
            material={suite.coat}
            renderOrder={3}
            raycast={noopRaycast}
          />
          <mesh
            position={[0.01, -0.58, 0.02]}
            geometry={HALE_CUFF_GEO}
            material={suite.rime}
            renderOrder={4}
            raycast={noopRaycast}
          />
          <mesh
            position={[0.01, -0.66, 0.028]}
            scale={[0.038, 0.038, 0.038]}
            geometry={SHARED_SPHERE_8}
            material={suite.skin}
            renderOrder={3}
            raycast={noopRaycast}
          />
        </group>

        {/* Right articulated overcoat sleeve, frost-rimmed cuff & pale hand */}
        <group ref={rightArmRef} position={[0.25, 0.54, 0]}>
          <mesh
            position={[0, -0.17, 0]}
            geometry={HALE_UPPER_ARM_GEO}
            material={suite.coat}
            renderOrder={3}
            raycast={noopRaycast}
          />
          <mesh
            position={[-0.01, -0.46, 0.02]}
            geometry={HALE_FOREARM_GEO}
            material={suite.coat}
            renderOrder={3}
            raycast={noopRaycast}
          />
          <mesh
            position={[-0.01, -0.58, 0.02]}
            geometry={HALE_CUFF_GEO}
            material={suite.rime}
            renderOrder={4}
            raycast={noopRaycast}
          />
          <mesh
            position={[-0.01, -0.66, 0.028]}
            scale={[0.038, 0.038, 0.038]}
            geometry={SHARED_SPHERE_8}
            material={suite.skin}
            renderOrder={3}
            raycast={noopRaycast}
          />
        </group>
      </group>

      {/* Subtle drifting ice-rime motes slowly descending around his coat silhouette */}
      <group ref={motesGroupRef} position={[0, 1.0, 0]}>
        {[0, 1, 2, 3, 4].map((i) => (
          <mesh
            key={i}
            geometry={HALE_MOTE_GEO}
            material={suite.mote}
            renderOrder={5}
            raycast={noopRaycast}
          />
        ))}
      </group>
    </group>
  );
}

/**
 * Animates Marcus Hale's pooled cold breath puffs & falling ice-rime motes with zero allocations.
 */
function animateHaleColdParticles(
  t: number,
  alpha: number,
  cameraQuaternion: THREE.Quaternion,
  breathGroup: THREE.Group | null,
  motesGroup: THREE.Group | null,
  vaporMat: THREE.MeshBasicMaterial,
): void {
  if (breathGroup) {
    // 3.6-second slow freezing exhalation cycle
    const cycle = (t * 0.28) % 1;
    vaporMat.opacity = alpha * Math.sin(cycle * Math.PI) * 0.44;

    const children = breathGroup.children;
    for (let i = 0; i < children.length; i++) {
      const puff = children[i];
      const phase = (t * 0.34 + i * 0.33) % 1;
      puff.position.set(
        Math.sin(t * 1.1 + i * 2.1) * 0.045 * phase,
        phase * 0.26,
        0.03 + phase * 0.22,
      );
      const s = (0.45 + phase * 1.15) * 0.22;
      puff.scale.set(s, s, s);
      // Face camera approximately in local head space
      puff.quaternion.copy(cameraQuaternion);
    }
  }

  if (motesGroup) {
    const motes = motesGroup.children;
    for (let i = 0; i < motes.length; i++) {
      const m = motes[i];
      const fall = (t * (0.18 + i * 0.03) + i * 0.21) % 1;
      const angle = t * 0.55 + i * 1.256;
      const rad = 0.24 + (i % 2) * 0.11;
      m.position.set(Math.cos(angle) * rad, 0.65 - fall * 1.35, Math.sin(angle) * rad);
      m.rotation.set(t * 1.2 + i, t * 0.8, 0);
    }
  }
}

/**
 * 1) Shifting Corridor Watcher — Marcus Hale (Officer #407):
 * Materializes at Floor 14 vantage points in sub-freezing air, tracks the player with pale
 * ice-blue eyes, exhales condensation mist, and leaves a sublimating patch of hoarfrost on
 * the floor for several seconds after slipping out of sight.
 */
function ShiftingCorridorWatcher() {
  const mode = useGameStore((s) => s.mode);
  const recordAnomalyObservation = useGameStore((s) => s.recordAnomalyObservation);

  const rootRef = useRef<THREE.Group | null>(null);
  const torsoRef = useRef<THREE.Group | null>(null);
  const headRef = useRef<THREE.Group | null>(null);
  const lanyardRef = useRef<THREE.Group | null>(null);
  const breathGroupRef = useRef<THREE.Group | null>(null);
  const motesGroupRef = useRef<THREE.Group | null>(null);
  const lingeringFrostRef = useRef<THREE.Mesh | null>(null);

  const suite = useMemo(() => createHaleMaterialSuite(), []);
  useEffect(() => {
    return () => {
      suite.dispose();
    };
  }, [suite]);

  const fsmRef = useRef<{
    phase: 'dormant' | 'appearing' | 'watching' | 'spotted-hold' | 'retreating';
    spotIndex: number;
    timer: number;
    nextSpawnAt: number;
    opacity: number;
    retreatProgress: number;
    holdDuration: number;
    lastDarkDipConsumed: number;
    loggedSpotId: string | null;
    lingerFrostTimer: number;
    lingerFrostPos: [number, number, number];
  }>({
    phase: 'dormant',
    spotIndex: 0,
    timer: 0,
    nextSpawnAt: 0,
    opacity: 0,
    retreatProgress: 0,
    holdDuration: 0.78,
    lastDarkDipConsumed: -10,
    loggedSpotId: null,
    lingerFrostTimer: 0,
    lingerFrostPos: [17.15, 0.017, -1.05],
  });

  const pickNextSpot = (camX: number, prevIdx: number): number => {
    const candidates: number[] = [];
    for (let i = 0; i < WATCHER_SPOTS.length; i++) {
      if (i === prevIdx) continue;
      const s = WATCHER_SPOTS[i];
      if (typeof s.requirePlayerXMin === 'number' && camX < s.requirePlayerXMin) continue;
      if (typeof s.requirePlayerXMax === 'number' && camX > s.requirePlayerXMax) continue;
      const dx = s.position[0] - camX;
      if (Math.abs(dx) < 3.4) continue;
      candidates.push(i);
    }
    if (candidates.length === 0) {
      return camX > 10 ? 4 : 0;
    }
    return candidates[Math.floor(Math.random() * candidates.length)];
  };

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const fsm = fsmRef.current;
    const root = rootRef.current;
    if (!root || mode !== 'playing') return;

    // Yield immediately whenever the sudden East Wing entity flicker event takes over or chiller is shut down
    if (hallwayAnomalySignal.entityFlickerActive || hallwayAnomalySignal.chillerShutdown) {
      if (fsm.phase !== 'dormant') {
        fsm.phase = 'dormant';
        fsm.timer = 0;
        fsm.opacity = 0;
        fsm.nextSpawnAt = t + 14 + Math.random() * 8;
      }
      root.visible = false;
      hallwayAnomalySignal.watcherChill = 0;
      return;
    }

    const cam = state.camera;
    const spot = WATCHER_SPOTS[fsm.spotIndex];

    // Update lingering floor hoarfrost left behind after retreat
    if (fsm.lingerFrostTimer > 0) {
      fsm.lingerFrostTimer = Math.max(0, fsm.lingerFrostTimer - delta);
      if (lingeringFrostRef.current) {
        lingeringFrostRef.current.visible = fsm.lingerFrostTimer > 0.02;
        lingeringFrostRef.current.position.set(
          fsm.lingerFrostPos[0],
          0.017,
          fsm.lingerFrostPos[2],
        );
        suite.lingeringFrost.opacity = Math.min(0.68, (fsm.lingerFrostTimer / 6.2) * 0.68);
      }
    } else if (lingeringFrostRef.current) {
      lingeringFrostRef.current.visible = false;
    }

    // Gaze alignment & stereo pan
    cam.getWorldDirection(_camForward);
    _camRight.crossVectors(_camForward, _worldUp).normalize();
    _toTarget.set(
      root.position.x - cam.position.x,
      1.42 - cam.position.y,
      root.position.z - cam.position.z,
    );
    const dist = _toTarget.length();
    if (dist > 0.001) {
      _toTarget.divideScalar(dist);
    }
    const gazeDot = _camForward.dot(_toTarget);
    const stereoPan = _camRight.dot(_toTarget);

    const flashlightOn = useGameStore.getState().player.flashlightOn;
    const directLookThreshold = flashlightOn ? 0.84 : 0.89;
    const isDirectlySeen = gazeDot > directLookThreshold && dist < 16.8;
    const isTooClose = dist < 5.0;
    const darkDipJustHappened =
      hallwayAnomalySignal.lastDarkDipTime > fsm.lastDarkDipConsumed &&
      t - hallwayAnomalySignal.lastDarkDipTime < 0.25;

    fsm.timer += delta;

    switch (fsm.phase) {
      case 'dormant': {
        fsm.opacity = THREE.MathUtils.damp(fsm.opacity, 0, 8, delta);
        root.visible = fsm.opacity > 0.01;

        // Every vantage spot is in the East Wing, so only appear when the player could notice
        if (
          t >= fsm.nextSpawnAt &&
          cam.position.z < 5.5 &&
          tryStartScare('watcher', useGameStore.getState().world.story.act, useGameStore.getState().world.story.kellermanSuspicion)
        ) {
          fsm.lastDarkDipConsumed = hallwayAnomalySignal.lastDarkDipTime;
          const nextIdx = pickNextSpot(cam.position.x, fsm.spotIndex);
          const nextSpot = WATCHER_SPOTS[nextIdx];
          fsm.spotIndex = nextIdx;
          fsm.phase = 'appearing';
          fsm.timer = 0;
          fsm.retreatProgress = 0;
          fsm.loggedSpotId = null;

          root.position.set(nextSpot.position[0], nextSpot.position[1], nextSpot.position[2]);
          root.rotation.set(0, nextSpot.rotationY, 0);
          root.visible = true;
        }
        break;
      }

      case 'appearing': {
        root.visible = true;
        const targetAlpha = hallwayAnomalySignal.brownoutActive ? 0.94 : 0.88;
        fsm.opacity = THREE.MathUtils.damp(fsm.opacity, targetAlpha, 2.8, delta);

        if (fsm.timer > 0.9 || isDirectlySeen) {
          fsm.phase = 'watching';
          fsm.timer = 0;
        }
        break;
      }

      case 'watching': {
        const targetAlpha = hallwayAnomalySignal.brownoutActive ? 0.95 : 0.89;
        fsm.opacity = THREE.MathUtils.damp(fsm.opacity, targetAlpha, 4, delta);

        if (isDirectlySeen || isTooClose) {
          fsm.phase = 'spotted-hold';
          fsm.timer = 0;
          fsm.holdDuration = isTooClose ? 0.36 : 0.62 + Math.random() * 0.45;

          if (fsm.loggedSpotId !== spot.id) {
            fsm.loggedSpotId = spot.id;
            recordAnomalyObservation(spot.label);
            audioEngine.playShadowDreadSting(isTooClose ? 0.95 : 0.74, stereoPan);
          }
        } else if (darkDipJustHappened && fsm.timer > 4.2) {
          fsm.lastDarkDipConsumed = hallwayAnomalySignal.lastDarkDipTime;
          fsm.lingerFrostPos = [spot.position[0], 0.017, spot.position[2]];
          fsm.lingerFrostTimer = 4.5;
          fsm.phase = 'dormant';
          fsm.timer = 0;
          fsm.nextSpawnAt = t + 4.5 + Math.random() * 5.0;
        } else if (fsm.timer > 22) {
          fsm.lingerFrostPos = [spot.position[0], 0.017, spot.position[2]];
          fsm.lingerFrostTimer = 5.5;
          fsm.phase = 'retreating';
          fsm.timer = 0;
        }
        break;
      }

      case 'spotted-hold': {
        if (fsm.timer >= fsm.holdDuration || isTooClose) {
          fsm.lingerFrostPos = [spot.position[0], 0.017, spot.position[2]];
          fsm.lingerFrostTimer = 6.2;
          fsm.phase = 'retreating';
          fsm.timer = 0;
          audioEngine.playDistantCorridorStep(stereoPan, 0.84);
        }
        break;
      }

      case 'retreating': {
        fsm.retreatProgress = THREE.MathUtils.damp(fsm.retreatProgress, 1, 3.6, delta);
        root.position.set(
          spot.position[0] + spot.retreatOffset[0] * fsm.retreatProgress,
          spot.position[1] + spot.retreatOffset[1] * fsm.retreatProgress,
          spot.position[2] + spot.retreatOffset[2] * fsm.retreatProgress,
        );
        fsm.opacity = THREE.MathUtils.damp(fsm.opacity, 0, 4.4, delta);

        if (fsm.timer > 0.36 && fsm.timer < 0.42) {
          audioEngine.playDistantCorridorStep(stereoPan * 0.85, 0.48);
        }

        if (fsm.opacity < 0.025 || fsm.timer > 1.75) {
          fsm.phase = 'dormant';
          fsm.timer = 0;
          fsm.opacity = 0;
          root.visible = false;
          fsm.nextSpawnAt = t + 9.5 + Math.random() * 10.5;
        }
        break;
      }
    }

    // Export continuous localized chill intensity from active watcher OR lingering floor hoarfrost
    let watcherChill = 0;
    if (fsm.opacity > 0.04) {
      const proximity = THREE.MathUtils.clamp(1 - (dist - 3.2) / 11.5, 0, 1);
      const gazeBoost = gazeDot > 0.75 ? 0.25 : 0;
      const holdBoost = fsm.phase === 'spotted-hold' ? 0.3 : 0;
      watcherChill = THREE.MathUtils.clamp(
        fsm.opacity * (proximity * 0.85 + gazeBoost + holdBoost),
        0,
        1,
      );
    }
    if (fsm.lingerFrostTimer > 0) {
      const frostDist = Math.hypot(
        cam.position.x - fsm.lingerFrostPos[0],
        cam.position.z - fsm.lingerFrostPos[2],
      );
      const frostProx = THREE.MathUtils.clamp(1 - frostDist / 5.5, 0, 1);
      const frostChill = frostProx * (fsm.lingerFrostTimer / 6.2) * 0.72;
      watcherChill = Math.max(watcherChill, frostChill);
    }
    hallwayAnomalySignal.watcherChill = watcherChill;

    // Articulated cold kinematics: subtle shivering breath, swinging #407 lanyard, tracking pale eyes
    if (root.visible) {
      const shiver = Math.sin(t * 21.0) * 0.004;
      if (torsoRef.current) {
        torsoRef.current.rotation.z = spot.leanZ + Math.sin(t * 1.15) * 0.022 + shiver;
        torsoRef.current.rotation.x = Math.sin(t * 0.82) * 0.02;
      }
      if (headRef.current) {
        const tilt =
          fsm.phase === 'spotted-hold'
            ? 0.22 * Math.sign(spot.leanZ || 1)
            : Math.sin(t * 0.9) * 0.085;
        headRef.current.rotation.z = THREE.MathUtils.damp(
          headRef.current.rotation.z,
          tilt,
          5,
          delta,
        );
      }
      if (lanyardRef.current) {
        const retreatSwing = fsm.phase === 'retreating' ? -0.22 : 0;
        const targetSwayZ = -spot.leanZ * 0.65 + Math.sin(t * 1.9) * 0.045;
        const targetSwayX = 0.06 + Math.sin(t * 1.35) * 0.03 + retreatSwing;
        lanyardRef.current.rotation.z = THREE.MathUtils.damp(
          lanyardRef.current.rotation.z,
          targetSwayZ,
          6,
          delta,
        );
        lanyardRef.current.rotation.x = THREE.MathUtils.damp(
          lanyardRef.current.rotation.x,
          targetSwayX,
          6,
          delta,
        );
      }

      const strobeBoost = hallwayAnomalySignal.brownoutActive ? 1.06 : 1.0;
      const eyeBoost = fsm.phase === 'spotted-hold' ? 2.15 : isDirectlySeen ? 1.55 : 0.95;
      setHaleSuiteOpacity(suite, fsm.opacity * strobeBoost, eyeBoost);

      animateHaleColdParticles(
        t,
        fsm.opacity,
        cam.quaternion,
        breathGroupRef.current,
        motesGroupRef.current,
        suite.vapor,
      );
    }
  });

  return (
    <group>
      {/* Lingering crystalline floor hoarfrost decal left behind after Marcus Hale vanishes */}
      <mesh
        ref={lingeringFrostRef}
        visible={false}
        position={[17.15, 0.017, -1.05]}
        rotation={[-Math.PI / 2, 0, 0]}
        scale={[0.82, 0.82, 1]}
        geometry={SHARED_CIRCLE_24}
        material={suite.lingeringFrost}
        renderOrder={2}
        raycast={noopRaycast}
      />

      <group
        ref={rootRef}
        visible={false}
        position={[17.15, 0, -1.05]}
        rotation={[0, -Math.PI / 2, 0]}
      >
        <MarcusHaleRig
          suite={suite}
          headRef={headRef}
          torsoRef={torsoRef}
          lanyardRef={lanyardRef}
          breathGroupRef={breathGroupRef}
          motesGroupRef={motesGroupRef}
          heightScale={1.07}
        />
      </group>
    </group>
  );
}

/**
 * 2) Frosted-Glass Vestibule Apparition + Freezing Handprint Condensation:
 * Marcus Hale paces slowly behind the full-height frosted glass partition in the East Bulkhead Alcove,
 * presses his frost-bitten palm against the glass, and leaves a lingering crystalline ice handprint bloom.
 */
function FrostedGlassVestibuleFigure() {
  const mode = useGameStore((s) => s.mode);
  const recordAnomalyObservation = useGameStore((s) => s.recordAnomalyObservation);

  const figRef = useRef<THREE.Group | null>(null);
  const rightArmRef = useRef<THREE.Group | null>(null);
  const headRef = useRef<THREE.Group | null>(null);
  const lanyardRef = useRef<THREE.Group | null>(null);
  const breathGroupRef = useRef<THREE.Group | null>(null);
  const backlightRef = useRef<THREE.PointLight | null>(null);
  const handprintMeshRef = useRef<THREE.Mesh | null>(null);

  const suite = useMemo(() => createHaleMaterialSuite(), []);

  // Procedural frozen palm + radiating ice-crystal bloom decal for the frosted alcove pane
  const handprintMat = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    const rand = mulberry32(14079);
    if (ctx) {
      ctx.clearRect(0, 0, 256, 256);
      // Outer icy condensation halo
      const halo = ctx.createRadialGradient(128, 136, 12, 128, 136, 114);
      halo.addColorStop(0, 'rgba(210, 238, 255, 0.56)');
      halo.addColorStop(0.5, 'rgba(176, 218, 244, 0.34)');
      halo.addColorStop(1, 'rgba(160, 208, 236, 0)');
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, 256, 256);

      // Stylized pressed palm & 5 finger contact silhouette
      ctx.fillStyle = 'rgba(232, 247, 255, 0.62)';
      ctx.beginPath();
      ctx.ellipse(128, 152, 28, 34, 0.05, 0, Math.PI * 2);
      ctx.fill();

      const fingers: [number, number, number, number, number][] = [
        [88, 136, 7, 22, -0.52],
        [104, 102, 7, 28, -0.18],
        [124, 94, 7.5, 32, -0.02],
        [144, 100, 7, 29, 0.14],
        [161, 114, 6.5, 23, 0.34],
      ];
      for (const [fx, fy, rx, ry, rot] of fingers) {
        ctx.beginPath();
        ctx.ellipse(fx, fy, rx, ry, rot, 0, Math.PI * 2);
        ctx.fill();
      }

      // Crystalline ice needles radiating outward from the cold palm
      for (let i = 0; i < 84; i++) {
        const ang = (i / 84) * Math.PI * 2 + (rand() - 0.5) * 0.08;
        const r0 = 26 + rand() * 24;
        const r1 = 68 + rand() * 44;
        ctx.strokeStyle = `rgba(226, 246, 255, ${0.22 + rand() * 0.32})`;
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(128 + Math.cos(ang) * r0, 138 + Math.sin(ang) * r0);
        ctx.lineTo(128 + Math.cos(ang) * r1, 138 + Math.sin(ang) * r1);
        ctx.stroke();
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;

    return new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
  }, []);

  useEffect(() => {
    return () => {
      suite.dispose();
      handprintMat.map?.dispose();
      handprintMat.dispose();
    };
  }, [suite, handprintMat]);

  const stateRef = useRef({
    phase: 'idle' as 'idle' | 'pacing' | 'pausing' | 'vanishing',
    timer: 0,
    cooldownUntil: 0,
    zPos: 2.45,
    zDir: 1,
    opacity: 0,
    handprintFrost: 0,
    handprintZ: 3.2,
    hasLogged: false,
  });

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const st = stateRef.current;
    const fig = figRef.current;
    if (!fig || mode !== 'playing') return;

    const cam = state.camera;
    const dx = cam.position.x - 15.5;
    const dz = cam.position.z - 3.2;
    const distToGlass = Math.hypot(dx, dz);

    cam.getWorldDirection(_camForward);
    _toTarget.set(14.88 - cam.position.x, 1.4 - cam.position.y, st.zPos - cam.position.z).normalize();
    const lookingAtGlass = _camForward.dot(_toTarget) > 0.72;

    st.timer += delta;

    // Decay lingering frozen handprint on the alcove glass slowly over ~8 seconds
    if (st.phase !== 'pausing' && st.handprintFrost > 0) {
      st.handprintFrost = Math.max(0, st.handprintFrost - delta * 0.125);
    }
    if (handprintMeshRef.current) {
      handprintMeshRef.current.visible = st.handprintFrost > 0.015;
      handprintMeshRef.current.position.set(15.56, 1.42, st.handprintZ);
      handprintMat.opacity = st.handprintFrost * 0.78;
    }

    // Export localized chill near the frosted alcove glass
    const glassProx = THREE.MathUtils.clamp(1 - distToGlass / 5.4, 0, 1);
    const activeFactor = Math.max(st.opacity, st.handprintFrost * 0.8);
    hallwayAnomalySignal.vestibuleChill = glassProx * activeFactor * 0.92;

    if (st.phase === 'idle') {
      st.opacity = THREE.MathUtils.damp(st.opacity, 0, 6, delta);
      fig.visible = st.opacity > 0.01;
      if (backlightRef.current) {
        backlightRef.current.intensity = THREE.MathUtils.damp(
          backlightRef.current.intensity,
          0.22,
          4,
          delta,
        );
      }

      if (
        cam.position.x > 12.2 &&
        cam.position.z < 5.8 &&
        t > st.cooldownUntil &&
        tryStartScare('vestibule', useGameStore.getState().world.story.act, useGameStore.getState().world.story.kellermanSuspicion)
      ) {
        st.phase = 'pacing';
        st.timer = 0;
        st.zPos = cam.position.z < 3.2 ? 3.85 : 2.55;
        st.zDir = cam.position.z < 3.2 ? -1 : 1;
        fig.visible = true;
      }
      return;
    }

    if (st.phase === 'pacing') {
      st.opacity = THREE.MathUtils.damp(st.opacity, 0.92, 3.2, delta);
      st.zPos += st.zDir * 0.42 * delta;

      if ((st.zDir > 0 && st.zPos >= 3.22) || (st.zDir < 0 && st.zPos <= 3.18)) {
        st.phase = 'pausing';
        st.handprintZ = st.zPos;
        st.timer = 0;
        if (!st.hasLogged && distToGlass < 6.8) {
          st.hasLogged = true;
          recordAnomalyObservation(
            'A frost-rimmed security officer behind the Bulkhead Alcove glass pressed a freezing handprint onto the pane',
          );
        }
      }
    } else if (st.phase === 'pausing') {
      st.opacity = THREE.MathUtils.damp(st.opacity, 0.95, 4, delta);
      st.handprintFrost = THREE.MathUtils.damp(st.handprintFrost, 1, 2.0, delta);

      if (rightArmRef.current) {
        rightArmRef.current.rotation.z = THREE.MathUtils.damp(
          rightArmRef.current.rotation.z,
          0.42,
          2.2,
          delta,
        );
        rightArmRef.current.rotation.x = THREE.MathUtils.damp(
          rightArmRef.current.rotation.x,
          -1.18,
          2.2,
          delta,
        );
      }
      if (headRef.current) {
        headRef.current.rotation.z = THREE.MathUtils.damp(headRef.current.rotation.z, 0.16, 2.5, delta);
      }

      if ((distToGlass < 2.85 && lookingAtGlass && st.timer > 0.75) || st.timer > 6.8) {
        st.phase = 'vanishing';
        st.timer = 0;
        if (distToGlass < 5.8) {
          audioEngine.playEmergencyRelayClick(false);
          audioEngine.playShadowDreadSting(0.66, -0.35);
        }
      }
    } else if (st.phase === 'vanishing') {
      st.zPos -= st.zDir * 0.95 * delta;
      st.opacity = THREE.MathUtils.damp(st.opacity, 0, 6.5, delta);
      if (rightArmRef.current) {
        rightArmRef.current.rotation.x = THREE.MathUtils.damp(
          rightArmRef.current.rotation.x,
          0,
          5,
          delta,
        );
        rightArmRef.current.rotation.z = THREE.MathUtils.damp(
          rightArmRef.current.rotation.z,
          0,
          5,
          delta,
        );
      }
      if (st.opacity < 0.02 || st.timer > 1.2) {
        st.phase = 'idle';
        st.timer = 0;
        st.cooldownUntil = t + 21 + Math.random() * 13;
        fig.visible = false;
      }
    }

    fig.position.set(14.88, 0, st.zPos);
    fig.rotation.set(0, Math.PI / 2, 0);
    if (lanyardRef.current) {
      lanyardRef.current.rotation.z = Math.sin(t * 2.1) * 0.05;
    }
    setHaleSuiteOpacity(suite, st.opacity, st.phase === 'pausing' ? 1.8 : 1.1);
    animateHaleColdParticles(
      t,
      st.opacity,
      cam.quaternion,
      breathGroupRef.current,
      null,
      suite.vapor,
    );

    if (backlightRef.current) {
      const flicker =
        st.phase === 'vanishing'
          ? 0.05
          : 1.55 * sampleElectricalFlicker(t, 9.4, false);
      backlightRef.current.intensity = THREE.MathUtils.damp(
        backlightRef.current.intensity,
        flicker,
        12,
        delta,
      );
    }
  });

  return (
    <group>
      {/* Glacier-blue flickering backlight inside the sealed frosted vestibule */}
      <pointLight
        ref={backlightRef}
        position={[14.52, 2.35, 3.2]}
        color="#8cc0de"
        intensity={0.22}
        distance={4.8}
        decay={2}
      />

      {/* Freezing palm condensation bloom on the alcove side of the frosted storefront glass */}
      <mesh
        ref={handprintMeshRef}
        visible={false}
        position={[15.56, 1.42, 3.2]}
        rotation={[0, Math.PI / 2, 0]}
        scale={[0.52, 0.52, 1]}
        geometry={SHARED_PLANE}
        material={handprintMat}
        renderOrder={6}
        raycast={noopRaycast}
      />

      <group ref={figRef} visible={false} position={[14.88, 0, 3.2]} rotation={[0, Math.PI / 2, 0]}>
        <MarcusHaleRig
          suite={suite}
          headRef={headRef}
          rightArmRef={rightArmRef}
          lanyardRef={lanyardRef}
          breathGroupRef={breathGroupRef}
          heightScale={1.04}
        />
      </group>
    </group>
  );
}

/**
 * 3) Passing Cold Wall Shadow & Frost Sweep:
 * A tall overcoat shadow band drifting across the East Corridor south drywall accompanied by
 * frozen boot steps, lanyard-clip clinks, and a momentary pocket of frigid air.
 */
function PassingWallShadowSweep() {
  const mode = useGameStore((s) => s.mode);
  const groupRef = useRef<THREE.Group | null>(null);

  const shadowMat = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, 128, 256);
      // Tall overcoat + upturned collar silhouette shadow projection
      const grad = ctx.createRadialGradient(64, 150, 10, 64, 148, 62);
      grad.addColorStop(0, 'rgba(4, 7, 11, 0.8)');
      grad.addColorStop(0.55, 'rgba(8, 14, 22, 0.44)');
      grad.addColorStop(1, 'rgba(8, 14, 22, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 54, 128, 202);

      // Peaked cap & head shadow
      const headGrad = ctx.createRadialGradient(64, 50, 4, 64, 50, 27);
      headGrad.addColorStop(0, 'rgba(4, 7, 11, 0.75)');
      headGrad.addColorStop(0.6, 'rgba(8, 14, 22, 0.34)');
      headGrad.addColorStop(1, 'rgba(8, 14, 22, 0)');
      ctx.fillStyle = headGrad;
      ctx.fillRect(26, 14, 76, 74);
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;

    return new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
  }, []);

  useEffect(() => {
    return () => {
      shadowMat.map?.dispose();
      shadowMat.dispose();
    };
  }, [shadowMat]);

  const sweepRef = useRef({
    active: false,
    progress: 0,
    nextAt: 15,
    startX: 7.8,
    endX: 14.6,
    step1Played: false,
    step2Played: false,
  });

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const sw = sweepRef.current;
    const grp = groupRef.current;
    if (!grp || mode !== 'playing') return;

    const camX = state.camera.position.x;

    if (!sw.active) {
      grp.visible = false;
      shadowMat.opacity = 0;
      hallwayAnomalySignal.sweepChill = 0;
      if (
        t >= sw.nextAt &&
        camX > 2.2 &&
        camX < 15.8 &&
        state.camera.position.z < 1.1 &&
        tryStartScare('sweep', useGameStore.getState().world.story.act, useGameStore.getState().world.story.kellermanSuspicion)
      ) {
        sw.active = true;
        sw.progress = 0;
        sw.step1Played = false;
        sw.step2Played = false;
        const goEast = camX < 11.0;
        sw.startX = goEast ? Math.max(7.6, camX + 2.4) : Math.min(14.8, camX - 1.5);
        sw.endX = goEast ? Math.min(15.1, sw.startX + 4.4) : Math.max(7.4, sw.startX - 4.4);
        grp.visible = true;
      }
      return;
    }

    sw.progress += delta * 0.48;
    const x = THREE.MathUtils.lerp(sw.startX, sw.endX, sw.progress);
    const envelope = Math.sin(Math.min(1, sw.progress) * Math.PI);

    grp.position.set(x, 1.18, 0.785);
    shadowMat.opacity = envelope * 0.64;

    const distX = Math.abs(camX - x);
    hallwayAnomalySignal.sweepChill =
      envelope * THREE.MathUtils.clamp(1 - distX / 5.5, 0, 1) * 0.52;

    if (!sw.step1Played && sw.progress > 0.22) {
      sw.step1Played = true;
      audioEngine.playDistantCorridorStep(sw.endX > sw.startX ? 0.45 : -0.45, 0.56);
    }
    if (!sw.step2Played && sw.progress > 0.62) {
      sw.step2Played = true;
      audioEngine.playDistantCorridorStep(sw.endX > sw.startX ? 0.65 : -0.65, 0.4);
    }

    if (sw.progress >= 1) {
      sw.active = false;
      sw.nextAt = t + 24 + Math.random() * 18;
      grp.visible = false;
      shadowMat.opacity = 0;
      hallwayAnomalySignal.sweepChill = 0;
    }
  });

  return (
    <group ref={groupRef} visible={false} position={[10, 1.18, 0.785]} rotation={[0, Math.PI, 0]}>
      <mesh
        scale={[1.15, 2.32, 1]}
        geometry={SHARED_PLANE}
        material={shadowMat}
        renderOrder={2}
        raycast={noopRaycast}
      />
    </group>
  );
}

/**
 * 4) Corridor Thermal Field & Officer #408 Camera-Space Freezing Breath Vapor:
 * Aggregates all active Marcus Hale chill sources + subtle passive cold bleed near the sealed
 * East Wing bulkhead, updates ambientTempF, and emits soft visible breath vapor in front of
 * Officer #408 whenever air temperature drops toward freezing.
 */
function CorridorThermalController() {
  const mode = useGameStore((s) => s.mode);
  const puffMeshRef = useRef<THREE.Mesh | null>(null);
  const lastBreathSoundRef = useRef(0);

  const playerVaporMat = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    if (ctx) {
      const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 60);
      g.addColorStop(0, 'rgba(214, 238, 252, 0.24)');
      g.addColorStop(0.5, 'rgba(186, 222, 244, 0.11)');
      g.addColorStop(1, 'rgba(170, 212, 238, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      depthTest: false,
    });
  }, []);

  useEffect(() => {
    return () => {
      playerVaporMat.map?.dispose();
      playerVaporMat.dispose();
    };
  }, [playerVaporMat]);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    if (mode !== 'playing') return;

    const cam = state.camera;

    advanceScareDirector(delta);

    // Spatial thermal field: Suite 1408 sub-zero archive vault + open vault door bleed into 14-M
    const storeState = useGameStore.getState();
    const vaultOpen = storeState.world.doors.vault1408DoorOpen;
    const isThawed = hallwayAnomalySignal.chillerShutdown || storeState.world.story.chillerShutdown;
    if (isThawed && !hallwayAnomalySignal.chillerShutdown) {
      hallwayAnomalySignal.chillerShutdown = true;
    }

    let vaultChill = 0;
    if (!isThawed) {
      if (cam.position.x < 0.85 && cam.position.z > 15.85) {
        // Directly inside Suite 1408 Sub-Zero Microfilm Vault
        vaultChill = 0.98;
      } else if (cam.position.x < 0.85 && cam.position.z > 10.0) {
        // Inside Maintenance Wing 14-M: cold draft intensifies dramatically if vault door is open
        const vaultDoorDist = Math.hypot(cam.position.x - -3.4, cam.position.z - 15.9);
        const maxBleed = vaultOpen ? 0.62 : 0.28;
        vaultChill = THREE.MathUtils.clamp(1 - vaultDoorDist / 5.8, 0, 1) * maxBleed;
      }
    }
    hallwayAnomalySignal.vault1408Chill = vaultChill;

    // Slight passive cold draft near the East Bulkhead threshold (clears when chiller shuts down)
    const bulkheadDist = Math.hypot(cam.position.x - 17.2, cam.position.z - 5.5);
    const bulkheadDraft = isThawed ? 0 : THREE.MathUtils.clamp(1 - bulkheadDist / 4.0, 0, 1) * 0.2;

    const rawChill = isThawed
      ? 0.02
      : THREE.MathUtils.clamp(
          Math.max(
            hallwayAnomalySignal.watcherChill,
            hallwayAnomalySignal.vestibuleChill,
            hallwayAnomalySignal.sweepChill,
            hallwayAnomalySignal.entityFlickerChill,
            vaultChill,
            bulkheadDraft,
          ),
          0,
          1,
        );

    hallwayAnomalySignal.chillIntensity = THREE.MathUtils.damp(
      hallwayAnomalySignal.chillIntensity,
      rawChill,
      isThawed ? 1.8 : 3.4,
      delta,
    );

    // 68.0°F heated Security Office baseline -> drops to ~27.6°F near Hale or ~21.8°F inside Suite 1408
    const maxDropF = vaultChill > 0.7 ? 46.8 : 40.4;
    const targetTempF = 68.0 - hallwayAnomalySignal.chillIntensity * maxDropF;
    hallwayAnomalySignal.ambientTempF = THREE.MathUtils.damp(
      hallwayAnomalySignal.ambientTempF,
      targetTempF,
      2.8,
      delta,
    );

    // Officer #408's own visible breath condensation puff when chillIntensity > 0.34
    const chill = hallwayAnomalySignal.chillIntensity;
    const puff = puffMeshRef.current;
    if (puff) {
      if (chill > 0.34) {
        const breathCycle = (t * 0.26) % 1; // ~3.85s natural breath rhythm
        const exhaleWindow = breathCycle < 0.46 ? Math.sin((breathCycle / 0.46) * Math.PI) : 0;

        if (breathCycle < 0.06 && t - lastBreathSoundRef.current > 3.4 && chill > 0.46) {
          lastBreathSoundRef.current = t;
          audioEngine.playFrostBreathExhale(chill);
        }

        cam.getWorldDirection(_camForward);
        _camRight.crossVectors(_camForward, _worldUp).normalize();
        _camUp.crossVectors(_camRight, _camForward).normalize();

        const driftForward = 0.34 + breathCycle * 0.16;
        const driftUp = -0.15 + breathCycle * 0.07;
        const driftSide = Math.sin(t * 0.9) * 0.025;

        _breathWorldPos
          .copy(cam.position)
          .addScaledVector(_camForward, driftForward)
          .addScaledVector(_camUp, driftUp)
          .addScaledVector(_camRight, driftSide);

        puff.position.copy(_breathWorldPos);
        puff.quaternion.copy(cam.quaternion);
        const s = 0.22 + breathCycle * 0.24;
        puff.scale.set(s * 1.25, s * 0.85, 1);
        puff.visible = exhaleWindow > 0.02;
        playerVaporMat.opacity = exhaleWindow * THREE.MathUtils.clamp((chill - 0.3) * 1.25, 0, 0.65);
      } else {
        puff.visible = false;
        playerVaporMat.opacity = 0;
      }
    }
  });

  return (
    <mesh
      ref={puffMeshRef}
      visible={false}
      geometry={SHARED_PLANE}
      material={playerVaporMat}
      renderOrder={9}
      raycast={noopRaycast}
    />
  );
}

/**
 * 5) One-time Corridor Entity Flicker Event:
 * A high-tension multi-beat encounter in the East or Central Corridor, held back until the
 * player has logged two patrol checkpoints and knows what an ordinary round looks like.
 * Overhead fluorescents and Officer #408's flashlight violently cut out and arc back on
 * across 4 escalating beats as Marcus Hale (#407) flashes progressively closer down the
 * corridor sightline without walking—culminating in a split-second close-range freeze-frame
 * before snapping to blackness and leaving a sublimating trail of floor hoarfrost.
 */
interface FlickerBeatSpec {
  darkDuration: number;
  flashDuration: number;
  lightOverride: number;
  flashlightMult: number;
  eyeBoost: number;
  rimIntensity: number;
  chill: number;
  tensionPulse: number;
  headTilt: number;
  torsoPitch: number;
  rightArmLift: number;
  leftArmLift: number;
}

/** One dark + flash cycle lasts 0.66 s, about 1.5 flashes per second (the safety limit is three). */
const FLICKER_BEATS: readonly FlickerBeatSpec[] = [
  {
    darkDuration: 0.36,
    flashDuration: 0.3,
    lightOverride: 1.18,
    flashlightMult: 0.72,
    eyeBoost: 1.45,
    rimIntensity: 2.0,
    chill: 0.52,
    tensionPulse: 0.14,
    headTilt: 0.08,
    torsoPitch: 0.02,
    rightArmLift: 0.04,
    leftArmLift: 0.02,
  },
  {
    darkDuration: 0.36,
    flashDuration: 0.3,
    lightOverride: 1.26,
    flashlightMult: 0.48,
    eyeBoost: 2.05,
    rimIntensity: 2.8,
    chill: 0.72,
    tensionPulse: 0.34,
    headTilt: -0.16,
    torsoPitch: 0.06,
    rightArmLift: 0.14,
    leftArmLift: 0.06,
  },
  {
    darkDuration: 0.36,
    flashDuration: 0.3,
    lightOverride: 1.35,
    flashlightMult: 0.26,
    eyeBoost: 2.75,
    rimIntensity: 3.6,
    chill: 0.88,
    tensionPulse: 0.62,
    headTilt: 0.22,
    torsoPitch: 0.1,
    rightArmLift: 0.42,
    leftArmLift: 0.12,
  },
  {
    darkDuration: 0.36,
    flashDuration: 0.3,
    lightOverride: 1.45,
    flashlightMult: 0.14,
    eyeBoost: 3.45,
    rimIntensity: 4.5,
    chill: 1.0,
    tensionPulse: 0.92,
    headTilt: -0.27,
    torsoPitch: 0.14,
    rightArmLift: 0.68,
    leftArmLift: 0.34,
  },
];

const PRELUDE_SECONDS = 0.7;
const RECOVERY_SECONDS = 1.1;
/** "Reduce flashing" setting: steady dim level and slow figure fade used instead of flashes. */
const REDUCED_DIM_LEVEL = 0.3;
const REDUCED_FLASH_SECONDS = 1.1;

type FlickerPhase = 'idle' | 'prelude' | 'beat-dark' | 'beat-flash' | 'vanish' | 'recovery';

const HVAC_DUCT_MIN_X = 9.55;
const HVAC_DUCT_MAX_X = 11.75;

/**
 * Computes 4 monotonically approaching corridor positions along the player's current East Wing
 * sightline while staying clear of the low overhead HVAC duct (x: 9.55..11.75) and walls.
 * Returns false if the player does not currently have enough clear corridor sightline ahead.
 */
function computeEastCorridorFlickerBeats(
  camX: number,
  camZ: number,
  forwardX: number,
  forwardZ: number,
  outPositions: [number, number, number][],
): boolean {
  // Never trigger while crouched directly underneath the low HVAC duct
  if (camX > HVAC_DUCT_MIN_X && camX < HVAC_DUCT_MAX_X && camZ < 0.7) {
    return false;
  }

  // Case A: Main East Corridor (x: 4.2..18.2, z: -2.5..0.65) looking East or West
  if (camX >= 4.2 && camX <= 18.2 && camZ >= -2.5 && camZ <= 0.65 && Math.abs(forwardX) > 0.56) {
    const dir = forwardX > 0 ? 1 : -1;
    const corridorMinX = 4.35;
    const corridorMaxX = 16.45;
    const maxAvailDist = dir > 0 ? corridorMaxX - camX : camX - corridorMinX;
    if (maxAvailDist < 4.8) return false;

    const farDist = Math.min(maxAvailDist, 8.2);
    const closeDist = Math.min(2.05, Math.max(1.75, farDist * 0.28));
    const mid1Dist = THREE.MathUtils.lerp(farDist, closeDist, 0.34);
    const mid2Dist = THREE.MathUtils.lerp(farDist, closeDist, 0.68);
    const desiredDists = [farDist, mid1Dist, mid2Dist, closeDist];

    for (let i = 0; i < 4; i++) {
      let bx = camX + dir * desiredDists[i];
      // Nudge clear of the low overhead HVAC duct so Marcus Hale never clips through it
      if (bx > HVAC_DUCT_MIN_X && bx < HVAC_DUCT_MAX_X) {
        const distToWestEdge = Math.abs(bx - HVAC_DUCT_MIN_X);
        const distToEastEdge = Math.abs(HVAC_DUCT_MAX_X - bx);
        bx = distToWestEdge < distToEastEdge ? HVAC_DUCT_MIN_X - 0.12 : HVAC_DUCT_MAX_X + 0.12;
      }
      bx = THREE.MathUtils.clamp(bx, corridorMinX, corridorMaxX);
      // Slight subtle lateral offset on early beats, dead-center on final close beat
      const lateralZ = i === 3 ? -1.0 : -1.0 + (i % 2 === 0 ? -0.14 : 0.14);
      outPositions[i][0] = bx;
      outPositions[i][1] = 0;
      outPositions[i][2] = lateralZ;
    }

    // Ensure beat 3 is genuinely closer than beat 0 and never behind the player
    const d0 = (outPositions[0][0] - camX) * dir;
    const d3 = (outPositions[3][0] - camX) * dir;
    if (d0 < 3.6 || d3 < 1.5 || d3 >= d0 - 1.2) return false;
    return true;
  }

  // Case B: East Turn & Bulkhead Alcove (x: 15.7..18.5, z: -2.4..4.9) looking South or North
  if (camX >= 15.7 && camX <= 18.5 && camZ >= -2.4 && camZ <= 4.9 && Math.abs(forwardZ) > 0.58) {
    const dir = forwardZ > 0 ? 1 : -1;
    const alcoveMinZ = -2.15;
    const alcoveMaxZ = 5.05;
    const maxAvailDist = dir > 0 ? alcoveMaxZ - camZ : camZ - alcoveMinZ;
    if (maxAvailDist < 4.5) return false;

    const farDist = Math.min(maxAvailDist, 6.4);
    const closeDist = 1.95;
    const desiredDists = [
      farDist,
      THREE.MathUtils.lerp(farDist, closeDist, 0.35),
      THREE.MathUtils.lerp(farDist, closeDist, 0.68),
      closeDist,
    ];

    for (let i = 0; i < 4; i++) {
      const bz = THREE.MathUtils.clamp(camZ + dir * desiredDists[i], alcoveMinZ, alcoveMaxZ);
      const lateralX = i === 3 ? 17.2 : 17.2 + (i % 2 === 0 ? 0.14 : -0.14);
      outPositions[i][0] = lateralX;
      outPositions[i][1] = 0;
      outPositions[i][2] = bz;
    }
    return true;
  }

  // Case C: Central Patrol Corridor (x: 0.8..14.2, z: 10.1..12.9) looking East or West
  if (camX >= 1.2 && camX <= 14 && camZ >= 10.2 && camZ <= 12.8 && Math.abs(forwardX) > 0.56) {
    const dir = forwardX > 0 ? 1 : -1;
    const maxAvailDist = dir > 0 ? 13.6 - camX : camX - 1.5;
    if (maxAvailDist < 4.5) return false;

    const farDist = Math.min(maxAvailDist, 8.2);
    const closeDist = 2;
    for (let i = 0; i < 4; i++) {
      outPositions[i][0] = camX + dir * THREE.MathUtils.lerp(farDist, closeDist, i / 3);
      outPositions[i][1] = 0;
      outPositions[i][2] = i === 3 ? 11.5 : 11.5 + (i % 2 === 0 ? -0.14 : 0.14);
    }
    return true;
  }

  return false;
}

function EastWingEntityFlickerEvent() {
  const mode = useGameStore((s) => s.mode);
  const recordAnomalyObservation = useGameStore((s) => s.recordAnomalyObservation);
  const markCorridorEncounterSeen = useGameStore((s) => s.markCorridorEncounterSeen);

  const rootRef = useRef<THREE.Group | null>(null);
  const torsoRef = useRef<THREE.Group | null>(null);
  const headRef = useRef<THREE.Group | null>(null);
  const lanyardRef = useRef<THREE.Group | null>(null);
  const leftArmRef = useRef<THREE.Group | null>(null);
  const rightArmRef = useRef<THREE.Group | null>(null);
  const breathGroupRef = useRef<THREE.Group | null>(null);
  const motesGroupRef = useRef<THREE.Group | null>(null);
  const rimLightRef = useRef<THREE.PointLight | null>(null);
  const trailFrostRefs = useRef<(THREE.Mesh | null)[]>([null, null, null, null]);

  const suite = useMemo(() => createHaleMaterialSuite(), []);

  useEffect(() => {
    return () => {
      suite.dispose();
      hallwayAnomalySignal.entityFlickerActive = false;
      hallwayAnomalySignal.entityFlickerLightOverride = -1;
      hallwayAnomalySignal.flashlightInterference = 1;
      hallwayAnomalySignal.entityFlickerChill = 0;
      hallwayAnomalySignal.cameraTensionPulse = 0;
    };
  }, [suite]);

  const fsmRef = useRef({
    phase: 'idle' as FlickerPhase,
    timer: 0,
    beatIndex: 0,
    corridorDwell: 0,
    beatPositions: [
      [12.4, 0, -1.0],
      [9.2, 0, -1.0],
      [7.4, 0, -1.0],
      [6.1, 0, -1.0],
    ] as [number, number, number][],
    trailVisibleCount: 0,
    trailTimer: 0,
    activeStereoPan: 0,
  });

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const fsm = fsmRef.current;
    const root = rootRef.current;

    if (mode !== 'playing') {
      // Ensure lights and tension cleanly release if player opens pause/tablet menu mid-event
      if (fsm.phase !== 'idle') {
        fsm.phase = 'idle';
        fsm.timer = 0;
        if (root) root.visible = false;
        if (rimLightRef.current) rimLightRef.current.visible = false;
        hallwayAnomalySignal.entityFlickerActive = false;
        hallwayAnomalySignal.brownoutActive = false;
        hallwayAnomalySignal.entityFlickerLightOverride = -1;
        hallwayAnomalySignal.flashlightInterference = 1;
        hallwayAnomalySignal.entityFlickerChill = 0;
        hallwayAnomalySignal.cameraTensionPulse = 0;
      }
      return;
    }

    if (!root) return;

    const cam = state.camera;
    const camX = cam.position.x;
    const camZ = cam.position.z;

    // 1. Update lingering sublimating floor hoarfrost trail decals left by every strobe beat
    let trailChill = 0;
    if (fsm.trailTimer > 0) {
      fsm.trailTimer = Math.max(0, fsm.trailTimer - delta);
      const trailFade = Math.min(1, fsm.trailTimer / 7.5);
      suite.lingeringFrost.opacity = trailFade * 0.72;

      for (let i = 0; i < 4; i++) {
        const mesh = trailFrostRefs.current[i];
        if (!mesh) continue;
        const shouldShow = i < fsm.trailVisibleCount && fsm.trailTimer > 0.02;
        mesh.visible = shouldShow;
        if (shouldShow) {
          const bp = fsm.beatPositions[i];
          mesh.position.set(bp[0], 0.018, bp[2]);
          const s = 0.85 + i * 0.14;
          mesh.scale.set(s, s, 1);
          const distToFrost = Math.hypot(camX - bp[0], camZ - bp[2]);
          const prox = THREE.MathUtils.clamp(1 - distToFrost / 4.2, 0, 1);
          trailChill = Math.max(trailChill, prox * trailFade * 0.65);
        }
      }
    } else if (fsm.trailVisibleCount > 0) {
      fsm.trailVisibleCount = 0;
      for (let i = 0; i < 4; i++) {
        const mesh = trailFrostRefs.current[i];
        if (mesh) mesh.visible = false;
      }
    }

    // 2. Idle trigger checks inside the East Wing Corridor
    if (fsm.phase === 'idle') {
      hallwayAnomalySignal.entityFlickerChill = trailChill;
      hallwayAnomalySignal.cameraTensionPulse = THREE.MathUtils.damp(
        hallwayAnomalySignal.cameraTensionPulse,
        0,
        8,
        delta,
      );

      if (hallwayAnomalySignal.chillerShutdown) {
        fsm.corridorDwell = 0;
        return;
      }

      const story = useGameStore.getState().world.story;
      if (story.corridorEncounterSeen || (story.act < 2 && story.patrolCheckpoints.length < 2)) {
        return;
      }

      const inCorridor =
        (camX >= 1.2 && camX <= 14 && camZ >= 10.2 && camZ <= 12.8) ||
        (camX >= 4.2 && camX <= 18.4 && camZ >= -2.5 && camZ <= 0.65) ||
        (camX >= 15.7 && camX <= 18.5 && camZ >= -2.4 && camZ <= 4.9);

      if (inCorridor) {
        fsm.corridorDwell += delta;

        if (fsm.corridorDwell >= 1.2) {
          cam.getWorldDirection(_camForward);
          _camRight.crossVectors(_camForward, _worldUp).normalize();

          const validSightline = computeEastCorridorFlickerBeats(
            camX,
            camZ,
            _camForward.x,
            _camForward.z,
            fsm.beatPositions,
          );

          if (validSightline && tryStartScare('encounter', story.act)) {
            fsm.phase = 'prelude';
            fsm.timer = 0;
            fsm.beatIndex = 0;
            fsm.trailVisibleCount = 0;
            fsm.trailTimer = 0;

            _toTarget.set(
              fsm.beatPositions[0][0] - camX,
              0,
              fsm.beatPositions[0][2] - camZ,
            );
            if (_toTarget.lengthSq() > 0.001) _toTarget.normalize();
            fsm.activeStereoPan = THREE.MathUtils.clamp(_camRight.dot(_toTarget), -0.8, 0.8);

            hallwayAnomalySignal.entityFlickerActive = true;
            hallwayAnomalySignal.brownoutActive = true;
            hallwayAnomalySignal.lastDarkDipTime = t;
            audioEngine.playEntityFlickerPrelude(fsm.activeStereoPan);
          }
        }
      } else {
        // Slowly decay dwell outside corridor so re-entering feels natural
        fsm.corridorDwell = Math.max(0, fsm.corridorDwell - delta * 0.5);
      }
      return;
    }

    // 3. Active choreography state machine
    fsm.timer += delta;
    const reduceFlashing = isReduceFlashing();
    cam.getWorldDirection(_camForward);
    _camRight.crossVectors(_camForward, _worldUp).normalize();

    const applyBeatPose = (beatIdx: number) => {
      const spec = FLICKER_BEATS[beatIdx];
      const pos = fsm.beatPositions[beatIdx];
      root.position.set(pos[0], pos[1], pos[2]);
      const yawToPlayer = Math.atan2(camX - pos[0], camZ - pos[2]);
      root.rotation.set(0, yawToPlayer, 0);

      if (torsoRef.current) {
        torsoRef.current.rotation.set(spec.torsoPitch, 0, spec.headTilt * -0.25);
      }
      if (headRef.current) {
        headRef.current.rotation.set(0.05, 0, spec.headTilt);
      }
      if (lanyardRef.current) {
        lanyardRef.current.rotation.set(0.14 + beatIdx * 0.06, 0, spec.headTilt * 0.9);
      }
      if (rightArmRef.current) {
        rightArmRef.current.rotation.set(-spec.rightArmLift, 0, -0.06 - beatIdx * 0.03);
      }
      if (leftArmRef.current) {
        leftArmRef.current.rotation.set(-spec.leftArmLift, 0, 0.06 + beatIdx * 0.02);
      }

      // Compute fresh stereo pan toward this beat's position
      _toTarget.set(pos[0] - camX, 0, pos[2] - camZ);
      if (_toTarget.lengthSq() > 0.001) _toTarget.normalize();
      fsm.activeStereoPan = THREE.MathUtils.clamp(_camRight.dot(_toTarget), -0.8, 0.8);
    };

    switch (fsm.phase) {
      case 'prelude': {
        // Single smooth voltage sag before the first blackout
        const sag = Math.min(1, fsm.timer / PRELUDE_SECONDS);
        const sputter = THREE.MathUtils.lerp(1, reduceFlashing ? REDUCED_DIM_LEVEL : 0.12, sag);
        hallwayAnomalySignal.entityFlickerLightOverride = sputter;
        hallwayAnomalySignal.corridorPowerFactor = sputter;
        hallwayAnomalySignal.emergencyOutput = 0.14;
        hallwayAnomalySignal.beaconOutput = 0.25;
        hallwayAnomalySignal.flashlightInterference = THREE.MathUtils.lerp(1, 0.45, sag);
        hallwayAnomalySignal.entityFlickerChill = 0.38;
        hallwayAnomalySignal.cameraTensionPulse = THREE.MathUtils.damp(
          hallwayAnomalySignal.cameraTensionPulse,
          0.12,
          12,
          delta,
        );
        root.visible = false;
        if (rimLightRef.current) rimLightRef.current.visible = false;

        if (fsm.timer >= PRELUDE_SECONDS) {
          fsm.phase = 'beat-dark';
          fsm.timer = 0;
          fsm.beatIndex = 0;
          applyBeatPose(0);
        }
        break;
      }

      case 'beat-dark': {
        const spec = FLICKER_BEATS[fsm.beatIndex];
        // Pitch-dark inter-beat blackout while Hale repositions closer
        const darkLevel = reduceFlashing ? REDUCED_DIM_LEVEL : 0.008;
        hallwayAnomalySignal.entityFlickerLightOverride = darkLevel;
        hallwayAnomalySignal.corridorPowerFactor = darkLevel;
        hallwayAnomalySignal.emergencyOutput = reduceFlashing ? 0.14 : 0.03;
        hallwayAnomalySignal.beaconOutput = reduceFlashing ? 0.25 : 0.08;
        hallwayAnomalySignal.flashlightInterference = reduceFlashing
          ? 0.45
          : Math.max(0.02, spec.flashlightMult * 0.18);
        hallwayAnomalySignal.entityFlickerChill = Math.max(trailChill, spec.chill * 0.85);
        hallwayAnomalySignal.cameraTensionPulse = THREE.MathUtils.damp(
          hallwayAnomalySignal.cameraTensionPulse,
          spec.tensionPulse * 0.55,
          16,
          delta,
        );

        root.visible = false;
        if (rimLightRef.current) rimLightRef.current.visible = false;

        if (fsm.timer >= spec.darkDuration) {
          fsm.phase = 'beat-flash';
          fsm.timer = 0;
          // Re-aim yaw right before the flash in case the player turned slightly during blackout
          applyBeatPose(fsm.beatIndex);
          root.visible = true;
          setHaleSuiteOpacity(suite, reduceFlashing ? 0 : 0.98, spec.eyeBoost);

          // Leave a crystalline floor hoarfrost print at every illuminated beat position
          fsm.trailVisibleCount = Math.max(fsm.trailVisibleCount, fsm.beatIndex + 1);
          fsm.trailTimer = 7.5;

          if (rimLightRef.current) {
            rimLightRef.current.visible = true;
            rimLightRef.current.intensity = reduceFlashing ? 0 : spec.rimIntensity;
          }

          audioEngine.playEntityFlickerStrobe(fsm.beatIndex, FLICKER_BEATS.length, fsm.activeStereoPan);
        }
        break;
      }

      case 'beat-flash': {
        const spec = FLICKER_BEATS[fsm.beatIndex];
        const flashDuration = reduceFlashing ? REDUCED_FLASH_SECONDS : spec.flashDuration;
        // With reduced flashing the lights stay dim and Hale fades slowly in and out instead
        const presence = reduceFlashing
          ? Math.sin(Math.min(1, fsm.timer / flashDuration) * Math.PI)
          : 1;
        const flashLevel = reduceFlashing ? REDUCED_DIM_LEVEL : spec.lightOverride;
        hallwayAnomalySignal.entityFlickerLightOverride = flashLevel;
        hallwayAnomalySignal.corridorPowerFactor = flashLevel;
        hallwayAnomalySignal.emergencyOutput = reduceFlashing ? 0.14 : fsm.beatIndex >= 2 ? 0.95 : 0.42;
        hallwayAnomalySignal.beaconOutput = reduceFlashing ? 0.25 : 1.25;
        hallwayAnomalySignal.flashlightInterference = reduceFlashing ? 0.45 : spec.flashlightMult;
        if (reduceFlashing) setHaleSuiteOpacity(suite, 0.98 * presence, spec.eyeBoost * presence);
        hallwayAnomalySignal.entityFlickerChill = Math.max(trailChill, spec.chill);
        hallwayAnomalySignal.cameraTensionPulse = THREE.MathUtils.damp(
          hallwayAnomalySignal.cameraTensionPulse,
          spec.tensionPulse,
          24,
          delta,
        );

        // High-frequency cold shiver on the looming silhouette during illuminated freeze-frame
        if (torsoRef.current) {
          torsoRef.current.rotation.z =
            spec.headTilt * -0.25 + Math.sin(t * 58.0) * (0.008 + fsm.beatIndex * 0.004);
        }
        if (rimLightRef.current) {
          rimLightRef.current.visible = true;
          rimLightRef.current.intensity = spec.rimIntensity * presence * (reduceFlashing ? 0.4 : 1);
        }
        animateHaleColdParticles(
          t,
          0.98 * presence,
          cam.quaternion,
          breathGroupRef.current,
          motesGroupRef.current,
          suite.vapor,
        );

        if (fsm.timer >= flashDuration) {
          if (fsm.beatIndex < FLICKER_BEATS.length - 1) {
            fsm.beatIndex += 1;
            fsm.phase = 'beat-dark';
            fsm.timer = 0;
            root.visible = false;
            if (rimLightRef.current) rimLightRef.current.visible = false;
          } else {
            // Climax snap to sudden blackout & vanish
            fsm.phase = 'vanish';
            fsm.timer = 0;
            root.visible = false;
            if (rimLightRef.current) rimLightRef.current.visible = false;
            audioEngine.playEntityFlickerVanish(fsm.activeStereoPan);
            recordAnomalyObservation(
              'Corridor lights cut out and Marcus Hale (#407) stood closer each time they came back, before vanishing into freezing air',
            );
            markCorridorEncounterSeen();
          }
        }
        break;
      }

      case 'vanish': {
        // Complete blackout drop after climax frame before the ballasts stutter back on
        const vanishLevel = reduceFlashing ? REDUCED_DIM_LEVEL : 0.005;
        hallwayAnomalySignal.entityFlickerLightOverride = vanishLevel;
        hallwayAnomalySignal.corridorPowerFactor = vanishLevel;
        hallwayAnomalySignal.emergencyOutput = reduceFlashing ? 0.14 : 0.04;
        hallwayAnomalySignal.beaconOutput = reduceFlashing ? 0.25 : 0.12;
        hallwayAnomalySignal.flashlightInterference = reduceFlashing ? 0.45 : 0.04;
        hallwayAnomalySignal.entityFlickerChill = Math.max(trailChill, 0.92);
        hallwayAnomalySignal.cameraTensionPulse = THREE.MathUtils.damp(
          hallwayAnomalySignal.cameraTensionPulse,
          0.18,
          10,
          delta,
        );
        root.visible = false;
        if (rimLightRef.current) rimLightRef.current.visible = false;

        if (fsm.timer >= 0.6) {
          fsm.phase = 'recovery';
          fsm.timer = 0;
          audioEngine.playEmergencyRelayClick(false);
        }
        break;
      }

      case 'recovery': {
        // Lights swell smoothly back to normal circuit control
        const p = THREE.MathUtils.clamp(fsm.timer / RECOVERY_SECONDS, 0, 1);
        const sputter = THREE.MathUtils.lerp(reduceFlashing ? REDUCED_DIM_LEVEL : 0.05, 1, p);
        hallwayAnomalySignal.entityFlickerLightOverride = sputter;
        hallwayAnomalySignal.corridorPowerFactor = sputter;
        hallwayAnomalySignal.emergencyOutput = 0.14;
        hallwayAnomalySignal.beaconOutput = THREE.MathUtils.lerp(0.12, 0.35, p);
        hallwayAnomalySignal.flashlightInterference = THREE.MathUtils.lerp(
          reduceFlashing ? 0.45 : 0.04,
          1.0,
          p,
        );
        hallwayAnomalySignal.entityFlickerChill = Math.max(trailChill, (1 - p) * 0.72);
        hallwayAnomalySignal.cameraTensionPulse = THREE.MathUtils.damp(
          hallwayAnomalySignal.cameraTensionPulse,
          0,
          12,
          delta,
        );

        if (fsm.timer >= RECOVERY_SECONDS) {
          fsm.phase = 'idle';
          fsm.timer = 0;
          fsm.corridorDwell = 0;

          hallwayAnomalySignal.entityFlickerActive = false;
          hallwayAnomalySignal.brownoutActive = false;
          hallwayAnomalySignal.entityFlickerLightOverride = -1;
          hallwayAnomalySignal.corridorPowerFactor = 1.0;
          hallwayAnomalySignal.flashlightInterference = 1.0;
          hallwayAnomalySignal.cameraTensionPulse = 0;
        }
        break;
      }
    }
  });

  return (
    <group>
      {/* Marcus Hale strobe apparition rig (hidden except during illuminated strobe beats) */}
      <group ref={rootRef} visible={false} position={[12.4, 0, -1.0]}>
        <MarcusHaleRig
          suite={suite}
          torsoRef={torsoRef}
          headRef={headRef}
          lanyardRef={lanyardRef}
          leftArmRef={leftArmRef}
          rightArmRef={rightArmRef}
          breathGroupRef={breathGroupRef}
          motesGroupRef={motesGroupRef}
        />
        {/* Cold pale-cyan flash rim light — visible ONLY during ~160ms illuminated strobe frames (0 idle GPU cost) */}
        <pointLight
          ref={rimLightRef}
          visible={false}
          position={[0, 1.85, 0.55]}
          color="#a8dcff"
          intensity={0}
          distance={6.2}
          decay={2}
        />
      </group>

      {/* 4 pooled sublimating floor hoarfrost rings marking Marcus Hale's approaching corridor path */}
      {[0, 1, 2, 3].map((idx) => (
        <mesh
          key={idx}
          ref={(el) => {
            trailFrostRefs.current[idx] = el;
          }}
          visible={false}
          position={[10, 0.018, -1.0]}
          rotation={[-Math.PI / 2, 0, idx * 1.1]}
          geometry={SHARED_CIRCLE_24}
          material={suite.lingeringFrost}
          renderOrder={2}
          raycast={noopRaycast}
        />
      ))}
    </group>
  );
}

/**
 * Combined procedural Marcus Hale (#407) chilling apparition & thermal anomaly suite.
 */
export function CorridorShadowAnomalies() {
  return (
    <group>
      <ShiftingCorridorWatcher />
      <EastWingEntityFlickerEvent />
      <FrostedGlassVestibuleFigure />
      <PassingWallShadowSweep />
      <CorridorThermalController />
    </group>
  );
}
