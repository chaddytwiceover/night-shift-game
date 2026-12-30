import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import type { MaterialLibrary } from '../../three/materials';
import {
  noopRaycast,
  SHARED_BOX,
  SHARED_CIRCLE_24,
  SHARED_CYL_8,
  SHARED_CYL_10,
  SHARED_CYL_12,
  SHARED_CYL_16,
  SHARED_HIT_PROXY_MAT,
  SHARED_LED_AMBER_BRIGHT_MAT,
  SHARED_LED_CRYO_MAT,
  SHARED_PLANE,
} from '../../three/sharedPropAssets';
import type { InteractableUserData } from '../FirstPersonController';

// Immortal specialized fixture geometries shared across wing props
const TOILET_PEDESTAL_GEO = new THREE.CylinderGeometry(0.16, 0.12, 0.42, 14);
const TOILET_RIM_GEO = new THREE.CylinderGeometry(0.2, 0.18, 0.06, 14);
const SINK_BASIN_GEO = new THREE.CylinderGeometry(0.21, 0.17, 0.03, 16);
const FAUCET_STEM_GEO = new THREE.CylinderGeometry(0.016, 0.02, 0.18, 10);
const FAUCET_SPOUT_GEO = new THREE.CylinderGeometry(0.012, 0.014, 0.13, 10);
const VALVE_WHEEL_GEO = new THREE.TorusGeometry(0.09, 0.016, 8, 16);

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

export interface WallSignagePlaqueProps {
  materials: MaterialLibrary;
  position: [number, number, number];
  rotation?: [number, number, number];
  title: string;
  subtitle?: string;
  code?: string;
  width?: number;
  height?: number;
  accent?: 'standard' | 'hazard' | 'cryo';
}

/**
 * Diegetic early-2000s institutional brushed-aluminum & slate wall wayfinding plaque
 * rendered via procedural Canvas2D texture with deterministic GPU disposal.
 */
export function WallSignagePlaque({
  materials,
  position,
  rotation = [0, 0, 0],
  title,
  subtitle,
  code,
  width = 0.72,
  height = 0.24,
  accent = 'standard',
}: WallSignagePlaqueProps) {
  const faceMat = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 176;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      // Slate institutional plaque face
      ctx.fillStyle =
        accent === 'hazard' ? '#231616' : accent === 'cryo' ? '#12202b' : '#1b2229';
      ctx.fillRect(0, 0, 512, 176);

      // Left vertical accent band
      const accentColor =
        accent === 'hazard' ? '#c94a3f' : accent === 'cryo' ? '#79bfe8' : '#d99b38';
      ctx.fillStyle = accentColor;
      ctx.fillRect(0, 0, 18, 176);

      // Subtle top hairline
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(18, 0, 494, 4);
      ctx.fillRect(18, 172, 494, 4);

      // Optional suite code badge on right
      if (code) {
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.fillRect(388, 22, 102, 54);
        ctx.fillStyle = accentColor;
        ctx.font = '700 26px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(code, 439, 58);
        ctx.textAlign = 'left';
      }

      // Main suite / directional title
      ctx.fillStyle = '#e7edf2';
      ctx.font = '700 32px "Barlow Condensed", sans-serif';
      ctx.fillText(title, 36, subtitle ? 74 : 100);

      // Directional subtitle
      if (subtitle) {
        ctx.fillStyle = accent === 'cryo' ? '#a5d4f0' : '#9aa6b2';
        ctx.font = '600 20px "IBM Plex Mono", monospace';
        ctx.fillText(subtitle, 36, 126);
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.34,
      metalness: 0.28,
    });
  }, [title, subtitle, code, accent]);

  useEffect(() => {
    return () => {
      faceMat.map?.dispose();
      faceMat.dispose();
    };
  }, [faceMat]);

  return (
    <group position={position} rotation={rotation}>
      {/* Extruded aluminum sign housing */}
      <mesh
        position={[0, 0, 0.009]}
        scale={[width + 0.02, height + 0.02, 0.018]}
        geometry={SHARED_BOX}
        material={materials.brushedAluminum}
        castShadow
        raycast={noopRaycast}
      />
      {/* Procedural engraved/screenprinted face */}
      <mesh
        position={[0, 0, 0.019]}
        scale={[width, height, 1]}
        geometry={SHARED_PLANE}
        material={faceMat}
        raycast={noopRaycast}
      />
    </group>
  );
}

export interface ElevatorBankModuleProps {
  materials: MaterialLibrary;
  position: [number, number, number];
  rotation?: [number, number, number];
  canDepart?: boolean;
  onPressCallButton: () => void;
}

/**
 * Twin recessed stainless-steel passenger elevator portals with illuminated "14"
 * hall lantern indicators and an interactive night-locked call panel.
 * Front faces +Z; centered along local X (total width ~4.1m).
 */
export function ElevatorBankModule({
  materials,
  position,
  rotation = [0, 0, 0],
  canDepart = false,
  onPressCallButton,
}: ElevatorBankModuleProps) {
  const { floor14Mat, upBtnMat, downBtnMat } = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 160;
    c.height = 64;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#0d1216';
      ctx.fillRect(0, 0, 160, 64);
      ctx.strokeStyle = '#3d4750';
      ctx.lineWidth = 4;
      ctx.strokeRect(4, 4, 152, 56);
      ctx.fillStyle = canDepart ? '#5ed996' : '#e89d3c';
      ctx.font = '700 34px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(canDepart ? '14  ▼' : '14  —', 80, 44);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const indicatorMat = new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: new THREE.Color(canDepart ? '#5ed996' : '#e89d3c'),
      emissiveIntensity: 1.15,
      roughness: 0.28,
      metalness: 0.15,
    });
    const upMat = new THREE.MeshStandardMaterial({
      color: '#3c434a',
      roughness: 0.3,
      metalness: 0.6,
    });
    const downMat = new THREE.MeshStandardMaterial({
      color: canDepart ? '#5ed996' : '#d99b38',
      emissive: new THREE.Color(canDepart ? '#3bb578' : '#c94a3f'),
      emissiveIntensity: canDepart ? 1.35 : 0.95,
      roughness: 0.3,
    });
    return { floor14Mat: indicatorMat, upBtnMat: upMat, downBtnMat: downMat };
  }, [canDepart]);

  useEffect(() => {
    return () => {
      floor14Mat.map?.dispose();
      floor14Mat.dispose();
      upBtnMat.dispose();
      downBtnMat.dispose();
    };
  }, [floor14Mat, upBtnMat, downBtnMat]);

  const callInteractable = useMemo<InteractableUserData>(
    () => ({
      id: 'elevator-call-panel',
      getPrompt: () => ({
        id: 'elevator-call-panel',
        label: canDepart
          ? 'Elevator Car 14-A — Service Override Active'
          : 'Passenger Elevator Bank (Cars A & B)',
        actionText: canDepart ? 'Board Car 14-A & Depart Floor 14' : 'Press Hall Call Button',
      }),
      onInteract: onPressCallButton,
    }),
    [canDepart, onPressCallButton],
  );

  return (
    <group position={position} rotation={rotation}>
      {([-1.1, 1.1] as const).map((cx, idx) => (
        <group key={idx} position={[cx, 0, 0]}>
          {/* Outer brushed stainless portal jambs & deep transom */}
          <mesh
            position={[-0.78, 1.18, 0.04]}
            scale={[0.14, 2.36, 0.12]}
            geometry={SHARED_BOX}
            material={materials.brushedAluminum}
            castShadow
            raycast={noopRaycast}
          />
          <mesh
            position={[0.78, 1.18, 0.04]}
            scale={[0.14, 2.36, 0.12]}
            geometry={SHARED_BOX}
            material={materials.brushedAluminum}
            castShadow
            raycast={noopRaycast}
          />
          <mesh
            position={[0, 2.32, 0.04]}
            scale={[1.7, 0.16, 0.12]}
            geometry={SHARED_BOX}
            material={materials.brushedAluminum}
            castShadow
            raycast={noopRaycast}
          />

          {/* Twin center-parting elevator steel doors */}
          <mesh
            position={[-0.36, 1.11, 0.015]}
            scale={[0.7, 2.22, 0.04]}
            geometry={SHARED_BOX}
            material={materials.darkSteel}
            receiveShadow
          />
          <mesh
            position={[0.36, 1.11, 0.015]}
            scale={[0.7, 2.22, 0.04]}
            geometry={SHARED_BOX}
            material={materials.darkSteel}
            receiveShadow
          />
          {/* Vertical brushed steel door center seam */}
          <mesh
            position={[0, 1.11, 0.038]}
            scale={[0.016, 2.22, 0.01]}
            geometry={SHARED_BOX}
            material={materials.baseboard}
            raycast={noopRaycast}
          />
          {/* Bottom grooved threshold sill */}
          <mesh
            position={[0, 0.012, 0.06]}
            scale={[1.54, 0.024, 0.12]}
            geometry={SHARED_BOX}
            material={materials.brushedAluminum}
            raycast={noopRaycast}
          />

          {/* Illuminated Floor 14 digital position indicator above transom */}
          <mesh
            position={[0, 2.52, 0.045]}
            scale={[0.36, 0.14, 0.045]}
            geometry={SHARED_BOX}
            material={materials.darkSteel}
            raycast={noopRaycast}
          />
          <mesh
            position={[0, 2.52, 0.07]}
            scale={[0.32, 0.11, 1]}
            geometry={SHARED_PLANE}
            material={floor14Mat}
            raycast={noopRaycast}
          />
        </group>
      ))}

      {/* Central Stainless Hall Call Panel between Cars A & B */}
      <group position={[0, 1.18, 0.03]} userData={{ interactable: callInteractable }}>
        <mesh
          scale={[0.16, 0.34, 0.028]}
          geometry={SHARED_BOX}
          material={materials.brushedAluminum}
          castShadow
        />
        {/* Up / Down call buttons */}
        <mesh
          position={[0, 0.055, 0.018]}
          scale={[0.022, 0.012, 0.022]}
          geometry={SHARED_CYL_12}
          material={upBtnMat}
        />
        <mesh
          position={[0, -0.025, 0.018]}
          scale={[0.022, 0.012, 0.022]}
          geometry={SHARED_CYL_12}
          material={downBtnMat}
        />
        {/* Night-lockout key cylinder */}
        <mesh
          position={[0, -0.105, 0.016]}
          scale={[0.015, 0.01, 0.015]}
          geometry={SHARED_CYL_10}
          material={materials.darkSteel}
        />
        {/* Expanded invisible hit target for easy interaction */}
        <mesh
          position={[0, 0, 0.02]}
          scale={[0.32, 0.48, 0.12]}
          geometry={SHARED_BOX}
          material={SHARED_HIT_PROXY_MAT}
          visible={false}
        />
      </group>
    </group>
  );
}

export interface RestroomFixturesModuleProps {
  materials: MaterialLibrary;
  /** Center of Floor 14 Restrooms room (x: 7.6..14.2, z: 5.9..10.1 => [10.9, 0, 8.0]) */
  position: [number, number, number];
}

/**
 * Multi-part institutional corporate restroom interior: 3 North-wall toilet stalls
 * with laminate dividers, steel pilasters, porcelain fixtures, plus an East-wall
 * twin-basin laminate vanity counter, chrome faucets, soap dispensers, mirror, and dryer.
 */
export function RestroomFixturesModule({ materials, position }: RestroomFixturesModuleProps) {
  const mirrorMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#a8b7be',
        roughness: 0.06,
        metalness: 0.92,
      }),
    [],
  );

  useEffect(() => {
    return () => {
      mirrorMat.dispose();
    };
  }, [mirrorMat]);

  return (
    <group position={position}>
      {/* NORTH WALL: 3 Institutional Toilet Stalls (local z: -2.0..-0.45, x: -2.85..+1.35) */}
      <group position={[-0.75, 0, -1.25]}>
        {/* Overhead steel headrail spanning all 3 stalls */}
        <mesh
          position={[0, 2.08, 0.74]}
          scale={[4.28, 0.055, 0.055]}
          geometry={SHARED_BOX}
          material={materials.brushedAluminum}
          raycast={noopRaycast}
        />

        {/* 4 Side Divider Partitions + Front Pilasters */}
        {[-2.1, -0.7, 0.7, 2.1].map((px, i) => (
          <group key={`div-${i}`} position={[px, 0, 0]}>
            <mesh
              position={[0, 1.14, 0]}
              scale={[0.045, 1.62, 1.48]}
              geometry={SHARED_BOX}
              material={materials.darkLaminate}
              castShadow
              receiveShadow
              raycast={noopRaycast}
            />
            {/* Pilaster post anchored to floor */}
            <mesh
              position={[0, 1.04, 0.74]}
              scale={[0.11, 2.08, 0.05]}
              geometry={SHARED_BOX}
              material={materials.darkSteel}
              castShadow
              raycast={noopRaycast}
            />
          </group>
        ))}

        {/* 3 Stall Doors (middle slightly ajar for eerie institutional realism) & Porcelain Toilets */}
        {[-1.4, 0, 1.4].map((sx, idx) => (
          <group key={`stall-${idx}`} position={[sx, 0, 0]}>
            {/* Hinged stall door */}
            <group position={[-0.56, 1.14, 0.74]} rotation={[0, idx === 1 ? -0.34 : 0, 0]}>
              <mesh
                position={[0.56, 0, 0]}
                scale={[1.1, 1.56, 0.036]}
                geometry={SHARED_BOX}
                material={materials.darkLaminate}
                castShadow
                raycast={noopRaycast}
              />
              <mesh
                position={[1.02, 0, 0.024]}
                scale={[0.06, 0.08, 0.014]}
                geometry={SHARED_BOX}
                material={materials.brushedAluminum}
                raycast={noopRaycast}
              />
            </group>

            {/* Porcelain toilet tank, bowl & chrome flush valve */}
            <group position={[0, 0, -0.44]}>
              <mesh
                position={[0, 0.21, 0.06]}
                geometry={TOILET_PEDESTAL_GEO}
                material={materials.ceramicWhite}
                castShadow
                raycast={noopRaycast}
              />
              <mesh
                position={[0, 0.42, 0.08]}
                geometry={TOILET_RIM_GEO}
                material={materials.ceramicWhite}
                raycast={noopRaycast}
              />
              <mesh
                position={[0, 0.62, -0.16]}
                scale={[0.42, 0.42, 0.2]}
                geometry={SHARED_BOX}
                material={materials.ceramicWhite}
                castShadow
                raycast={noopRaycast}
              />
              <mesh
                position={[0.16, 0.74, -0.05]}
                scale={[0.08, 0.018, 0.03]}
                geometry={SHARED_BOX}
                material={materials.brushedAluminum}
                raycast={noopRaycast}
              />
            </group>
          </group>
        ))}

        {/* Simplified unified Rapier collider covering the stall bank */}
        <RigidBody type="fixed" colliders={false}>
          <CuboidCollider args={[2.16, 1.05, 0.76]} position={[0, 1.05, 0]} />
        </RigidBody>
      </group>

      {/* EAST WALL: Twin-Sink Counter Vanity, Mirror & Wall Hand Dryer (local x = +2.88) */}
      <group position={[2.86, 0, 0.25]} rotation={[0, -Math.PI / 2, 0]}>
        {/* Dark laminate vanity apron + countertop */}
        <mesh
          position={[0, 0.76, 0]}
          scale={[2.24, 0.22, 0.62]}
          geometry={SHARED_BOX}
          material={materials.darkLaminate}
          castShadow
          receiveShadow
          raycast={noopRaycast}
        />
        <mesh
          position={[0, 0.88, 0]}
          scale={[2.28, 0.04, 0.64]}
          geometry={SHARED_BOX}
          material={materials.ceramicWhite}
          receiveShadow
          raycast={noopRaycast}
        />
        {/* Backsplash */}
        <mesh
          position={[0, 0.96, -0.29]}
          scale={[2.28, 0.14, 0.04]}
          geometry={SHARED_BOX}
          material={materials.ceramicWhite}
          raycast={noopRaycast}
        />
        {/* Under-counter chrome drain traps */}
        {[-0.58, 0.58].map((bx, i) => (
          <group key={`sink-${i}`} position={[bx, 0, 0]}>
            <mesh
              position={[0, 0.895, 0.04]}
              geometry={SINK_BASIN_GEO}
              material={materials.baseboard}
              raycast={noopRaycast}
            />
            {/* Chrome goose-neck faucet */}
            <mesh
              position={[0, 0.98, -0.18]}
              geometry={FAUCET_STEM_GEO}
              material={materials.brushedAluminum}
              raycast={noopRaycast}
            />
            <mesh
              position={[0, 1.05, -0.12]}
              rotation={[Math.PI / 2.3, 0, 0]}
              geometry={FAUCET_SPOUT_GEO}
              material={materials.brushedAluminum}
              raycast={noopRaycast}
            />
            {/* Drain pipe */}
            <mesh
              position={[0, 0.42, -0.1]}
              scale={[0.022, 0.55, 0.022]}
              geometry={SHARED_CYL_10}
              material={materials.brushedAluminum}
              raycast={noopRaycast}
            />
          </group>
        ))}

        {/* Wide stainless-framed corporate bathroom mirror */}
        <mesh
          position={[0, 1.56, -0.29]}
          scale={[2.18, 0.96, 0.026]}
          geometry={SHARED_BOX}
          material={materials.brushedAluminum}
          castShadow
          raycast={noopRaycast}
        />
        <mesh
          position={[0, 1.56, -0.274]}
          scale={[2.1, 0.88, 1]}
          geometry={SHARED_PLANE}
          material={mirrorMat}
          raycast={noopRaycast}
        />

        {/* Wall soap dispenser & steel hand dryer */}
        <mesh
          position={[0, 1.18, -0.24]}
          scale={[0.11, 0.2, 0.09]}
          geometry={SHARED_BOX}
          material={materials.darkSteel}
          raycast={noopRaycast}
        />
        <mesh
          position={[-1.42, 1.24, -0.21]}
          scale={[0.26, 0.22, 0.16]}
          geometry={SHARED_BOX}
          material={materials.brushedAluminum}
          castShadow
          raycast={noopRaycast}
        />

        <RigidBody type="fixed" colliders={false}>
          <CuboidCollider args={[1.14, 0.46, 0.34]} position={[0, 0.46, 0]} />
        </RigidBody>
      </group>
    </group>
  );
}

export interface VisitorSignInLogbookProps {
  materials: MaterialLibrary;
  position: [number, number, number];
  rotation?: [number, number, number];
  onRead: () => void;
}

/**
 * Open leather-bound Evening Visitor & Sign-Out Register resting on the Meridian Reception desk.
 * Features open ruled ledger spreads, brass pen, and faint frost ring near the 02:14 entry.
 */
export function VisitorSignInLogbook({
  materials,
  position,
  rotation = [0, 0, 0],
  onRead,
}: VisitorSignInLogbookProps) {
  const spreadMat = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 192;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#ddd7c5';
      ctx.fillRect(0, 0, 256, 192);
      // Center binding shadow
      const g = ctx.createLinearGradient(116, 0, 140, 0);
      g.addColorStop(0, 'rgba(30,25,20,0)');
      g.addColorStop(0.5, 'rgba(30,25,20,0.34)');
      g.addColorStop(1, 'rgba(30,25,20,0)');
      ctx.fillStyle = g;
      ctx.fillRect(116, 0, 24, 192);
      // Ruled register lines
      ctx.strokeStyle = 'rgba(72,88,108,0.32)';
      ctx.lineWidth = 1;
      for (let y = 26; y < 178; y += 16) {
        ctx.beginPath();
        ctx.moveTo(14, y);
        ctx.lineTo(118, y);
        ctx.moveTo(138, y);
        ctx.lineTo(242, y);
        ctx.stroke();
      }
      ctx.fillStyle = '#24292e';
      ctx.font = 'bold 9px monospace';
      ctx.fillText('FLOOR 14 SIGN-OUT', 16, 20);
      ctx.fillText('02:14  M. HALE #407', 142, 134);
      // Frost condensation ring smudge over lower right entry
      ctx.strokeStyle = 'rgba(130, 188, 224, 0.55)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(198, 138, 26, 0, Math.PI * 2);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.88,
      metalness: 0.02,
    });
  }, []);

  useEffect(() => {
    return () => {
      spreadMat.map?.dispose();
      spreadMat.dispose();
    };
  }, [spreadMat]);

  const interactable = useMemo<InteractableUserData>(
    () => ({
      id: 'reception-sign-in-logbook',
      getPrompt: () => ({
        id: 'reception-sign-in-logbook',
        label: 'Floor 14 Evening Sign-Out Register',
        actionText: 'Read Visitor Log',
      }),
      onInteract: onRead,
    }),
    [onRead],
  );

  return (
    <group position={position} rotation={rotation} userData={{ interactable }}>
      {/* Leather hardcover backing */}
      <mesh
        position={[0, 0.008, 0]}
        scale={[0.42, 0.016, 0.3]}
        geometry={SHARED_BOX}
        material={materials.darkLaminate}
        castShadow
        receiveShadow
      />
      {/* Open ruled pages */}
      <mesh
        position={[0, 0.02, 0]}
        scale={[0.39, 0.012, 0.275]}
        geometry={SHARED_BOX}
        material={spreadMat}
        receiveShadow
      />
      {/* Ballpoint pen beside register */}
      <mesh
        position={[0.25, 0.012, 0.02]}
        rotation={[Math.PI / 2, 0, 0.24]}
        scale={[0.006, 0.14, 0.006]}
        geometry={SHARED_CYL_8}
        material={materials.darkSteel}
        raycast={noopRaycast}
      />
      {/* Expanded pick target */}
      <mesh
        position={[0, 0.04, 0]}
        scale={[0.52, 0.1, 0.4]}
        geometry={SHARED_BOX}
        material={SHARED_HIT_PROXY_MAT}
        visible={false}
      />
    </group>
  );
}

export interface GlycolChillerPipeworkProps {
  materials: MaterialLibrary;
  /** Center of Maintenance Wing 14-M ([-3.4, 0, 13.0]) */
  position: [number, number, number];
}

/**
 * Overhead frost-insulated glycol chiller conduit mains, crimson shutoff valves,
 * pressure gauge manifold, and floor condenser unit for Maintenance Wing 14-M.
 */
export function GlycolChillerPipework({ materials, position }: GlycolChillerPipeworkProps) {
  const frostPipeMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#9db8c8',
        roughness: 0.38,
        metalness: 0.46,
      }),
    [],
  );

  useEffect(() => {
    return () => {
      frostPipeMat.dispose();
    };
  }, [frostPipeMat]);

  return (
    <group position={position}>
      {/* Twin overhead horizontal insulated glycol mains running E-W toward Suite 1408 manifold */}
      {[-1.2, -0.82].map((pz, i) => (
        <group key={`main-${i}`} position={[0, 2.48, pz]}>
          <mesh
            rotation={[0, 0, Math.PI / 2]}
            scale={[0.072, 7.6, 0.072]}
            geometry={SHARED_CYL_12}
            material={i === 0 ? frostPipeMat : materials.darkSteel}
            raycast={noopRaycast}
          />
          {/* Pipe hanger flanges */}
          {[-2.8, -0.6, 1.6, 3.2].map((hx, hi) => (
            <mesh
              key={hi}
              position={[hx, 0, 0]}
              rotation={[0, 0, Math.PI / 2]}
              scale={[0.092, 0.06, 0.092]}
              geometry={SHARED_CYL_12}
              material={materials.brushedAluminum}
              raycast={noopRaycast}
            />
          ))}
        </group>
      ))}

      {/* Vertical chilled glycol supply riser dropping along South wall toward Suite 1408 */}
      {[-1.6, -1.28].map((rx, i) => (
        <group key={`riser-${i}`} position={[rx, 1.24, 2.58]}>
          <mesh
            scale={[0.062, 2.48, 0.062]}
            geometry={SHARED_CYL_12}
            material={frostPipeMat}
            castShadow
            raycast={noopRaycast}
          />
          {/* Crimson shutoff handwheel */}
          <mesh
            position={[0, 0.22 - i * 0.26, -0.1]}
            rotation={[Math.PI / 2, 0, 0]}
            geometry={VALVE_WHEEL_GEO}
            material={materials.fireRed}
            raycast={noopRaycast}
          />
        </group>
      ))}

      {/* Floor-mounted Industrial Glycol Condenser & Pressure Gauge Cabinet (West end of 14-M) */}
      <group position={[-3.35, 0, -1.45]}>
        <mesh
          position={[0, 0.94, 0]}
          scale={[1.1, 1.88, 1.56]}
          geometry={SHARED_BOX}
          material={materials.darkSteel}
          castShadow
          receiveShadow
        />
        {/* Brushed aluminum inspection access doors */}
        <mesh
          position={[0.56, 0.96, 0]}
          scale={[0.025, 1.56, 1.32]}
          geometry={SHARED_BOX}
          material={materials.brushedAluminum}
          raycast={noopRaycast}
        />
        {/* Upper louver grille */}
        <mesh
          position={[0.575, 1.44, 0]}
          scale={[0.02, 0.42, 1.06]}
          geometry={SHARED_BOX}
          material={materials.darkLaminate}
          raycast={noopRaycast}
        />
        {/* Dual pressure gauges + cold status indicator LED */}
        {[-0.22, 0.14].map((gz, i) => (
          <mesh
            key={i}
            position={[0.58, 1.02, gz]}
            rotation={[0, 0, Math.PI / 2]}
            scale={[0.062, 0.022, 0.062]}
            geometry={SHARED_CYL_12}
            material={materials.ceramicWhite}
            raycast={noopRaycast}
          />
        ))}
        <mesh
          position={[0.58, 0.84, 0.42]}
          scale={[0.018, 0.032, 0.032]}
          geometry={SHARED_BOX}
          material={SHARED_LED_CRYO_MAT}
          raycast={noopRaycast}
        />

        <RigidBody type="fixed" colliders={false}>
          <CuboidCollider args={[0.58, 0.94, 0.8]} position={[0, 0.94, 0]} />
        </RigidBody>
      </group>
    </group>
  );
}

export interface Suite1408VaultInteriorProps {
  materials: MaterialLibrary;
  /** Center of Suite 1408 Sub-Zero Microfilm Cold-Storage Vault ([-3.4, 0, 18.7]) */
  position: [number, number, number];
  onInspectExt406Phone: () => void;
}

/**
 * Suite 1408 Sub-Zero Microfilm Cold-Storage Vault centerpiece:
 * - South-wall industrial cryo-evaporator compressor unit with glacier-blue illumination
 * - Multi-patch procedural dendritic hoarfrost floor decals across the concrete slab
 * - Zero-allocation pooled drifting low sub-zero cold mist vapor planes
 * - Inspectable iced-over Extension 406 Wall Phone (Marcus Hale's final 02:14 call site)
 */
export function Suite1408VaultInterior({
  materials,
  position,
  onInspectExt406Phone,
}: Suite1408VaultInteriorProps) {
  const mistGroupRef = useRef<THREE.Group | null>(null);
  const fanBladeRef = useRef<THREE.Mesh | null>(null);

  const vaultAssets = useMemo(() => {
    const rand = mulberry32(1408407);

    // 1. Procedural dendritic floor hoarfrost decal texture
    const fCanvas = document.createElement('canvas');
    fCanvas.width = 256;
    fCanvas.height = 256;
    const fCtx = fCanvas.getContext('2d');
    if (fCtx) {
      fCtx.clearRect(0, 0, 256, 256);
      const rad = fCtx.createRadialGradient(128, 128, 12, 128, 128, 124);
      rad.addColorStop(0, 'rgba(205, 236, 252, 0.54)');
      rad.addColorStop(0.48, 'rgba(176, 220, 245, 0.38)');
      rad.addColorStop(0.82, 'rgba(148, 198, 228, 0.14)');
      rad.addColorStop(1, 'rgba(148, 198, 228, 0)');
      fCtx.fillStyle = rad;
      fCtx.fillRect(0, 0, 256, 256);

      for (let i = 0; i < 120; i++) {
        const a = (i / 120) * Math.PI * 2 + (rand() - 0.5) * 0.08;
        const r0 = 14 + rand() * 28;
        const r1 = 68 + rand() * 54;
        fCtx.strokeStyle = `rgba(228, 247, 255, ${0.22 + rand() * 0.34})`;
        fCtx.lineWidth = 0.8 + rand() * 1.4;
        fCtx.beginPath();
        fCtx.moveTo(128 + Math.cos(a) * r0, 128 + Math.sin(a) * r0);
        fCtx.lineTo(128 + Math.cos(a) * r1, 128 + Math.sin(a) * r1);
        fCtx.stroke();
      }
    }
    const frostTex = new THREE.CanvasTexture(fCanvas);
    frostTex.colorSpace = THREE.SRGBColorSpace;

    const frostDecalMat = new THREE.MeshBasicMaterial({
      map: frostTex,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });

    // 2. Soft low-lying sub-zero mist vapor puff texture
    const mCanvas = document.createElement('canvas');
    mCanvas.width = 128;
    mCanvas.height = 128;
    const mCtx = mCanvas.getContext('2d');
    if (mCtx) {
      mCtx.clearRect(0, 0, 128, 128);
      const g = mCtx.createRadialGradient(64, 64, 6, 64, 64, 60);
      g.addColorStop(0, 'rgba(196, 232, 250, 0.24)');
      g.addColorStop(0.55, 'rgba(164, 212, 238, 0.11)');
      g.addColorStop(1, 'rgba(148, 198, 228, 0)');
      mCtx.fillStyle = g;
      mCtx.fillRect(0, 0, 128, 128);
    }
    const mistTex = new THREE.CanvasTexture(mCanvas);
    mistTex.colorSpace = THREE.SRGBColorSpace;

    const mistMat = new THREE.MeshBasicMaterial({
      map: mistTex,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    // 3. Frost-glazed casing material for evaporator & Ext 406 phone
    const rimeShellMat = new THREE.MeshStandardMaterial({
      color: '#a9cfe4',
      emissive: new THREE.Color('#274c66'),
      emissiveIntensity: 0.25,
      roughness: 0.26,
      metalness: 0.34,
    });

    return {
      frostDecalMat,
      mistMat,
      rimeShellMat,
      dispose: () => {
        frostTex.dispose();
        mistTex.dispose();
        frostDecalMat.dispose();
        mistMat.dispose();
        rimeShellMat.dispose();
      },
    };
  }, []);

  useEffect(() => {
    return () => {
      vaultAssets.dispose();
    };
  }, [vaultAssets]);

  const phoneInteractable = useMemo<InteractableUserData>(
    () => ({
      id: 'suite-1408-ext-406-phone',
      getPrompt: () => ({
        id: 'suite-1408-ext-406-phone',
        label: 'Iced Emergency Wall Phone (Ext. 406)',
        actionText: 'Lift Frozen Handset',
        detailText: 'LAST CALL · 02:14',
      }),
      onInteract: onInspectExt406Phone,
    }),
    [onInspectExt406Phone],
  );

  // Zero-allocation slow cold mist drift & evaporator fan rotation
  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    if (fanBladeRef.current) {
      fanBladeRef.current.rotation.z -= dt * 3.8;
    }
    const group = mistGroupRef.current;
    if (group) {
      const children = group.children;
      for (let i = 0; i < children.length; i++) {
        const m = children[i];
        const phase = t * 0.22 + i * 1.15;
        m.position.x = Math.sin(phase) * 2.4;
        m.position.z = Math.cos(phase * 0.7 + i) * 1.7;
        m.position.y = 0.26 + Math.sin(t * 0.4 + i) * 0.06;
        m.rotation.z = t * 0.06 * (i % 2 === 0 ? 1 : -1);
      }
    }
  });

  return (
    <group position={position}>
      {/* Floor Dendritic Hoarfrost Patches (slightly above concrete floor y=0.015) */}
      {(
        [
          [0, 0.016, -2.0, 2.3],
          [-2.2, 0.016, -0.3, 2.6],
          [2.1, 0.016, 0.4, 2.5],
          [0.2, 0.016, 1.5, 2.9],
        ] as [number, number, number, number][]
      ).map(([fx, fy, fz, radius], idx) => (
        <mesh
          key={`frost-${idx}`}
          position={[fx, fy, fz]}
          rotation={[-Math.PI / 2, 0, idx * 0.9]}
          scale={[radius, radius, 1]}
          geometry={SHARED_CIRCLE_24}
          material={vaultAssets.frostDecalMat}
          renderOrder={2}
          raycast={noopRaycast}
        />
      ))}

      {/* Pooled Low Drifting Sub-Zero Cold Vapor Planes */}
      <group ref={mistGroupRef}>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <mesh
            key={`mist-${i}`}
            position={[(i - 2.5) * 1.1, 0.25, (i % 2 === 0 ? -1 : 1) * 0.8]}
            rotation={[-Math.PI / 2, 0, 0]}
            scale={[2.8, 2.8, 1]}
            geometry={SHARED_PLANE}
            material={vaultAssets.mistMat}
            renderOrder={4}
            raycast={noopRaycast}
          />
        ))}
      </group>

      {/* SOUTH WALL: Industrial Cryo-Evaporator Chiller Unit (local z = +2.38) */}
      <group position={[0, 0, 2.34]}>
        <mesh
          position={[0, 1.18, 0]}
          scale={[2.3, 2.36, 0.68]}
          geometry={SHARED_BOX}
          material={materials.darkSteel}
          castShadow
          receiveShadow
        />
        {/* Frost-encrusted front coil bezel */}
        <mesh
          position={[0, 1.62, -0.355]}
          scale={[1.98, 0.96, 0.04]}
          geometry={SHARED_BOX}
          material={vaultAssets.rimeShellMat}
          raycast={noopRaycast}
        />
        {/* Evaporator blower shroud + spinning fan rotor */}
        <mesh
          position={[0, 1.62, -0.38]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[0.38, 0.04, 0.38]}
          geometry={SHARED_CYL_16}
          material={materials.darkLaminate}
          raycast={noopRaycast}
        />
        <mesh
          ref={fanBladeRef}
          position={[0, 1.62, -0.405]}
          scale={[0.62, 0.08, 0.015]}
          geometry={SHARED_BOX}
          material={materials.brushedAluminum}
          raycast={noopRaycast}
        />
        {/* Glacier-blue LED temperature readout strip (-18.4°C / 21°F) */}
        <mesh
          position={[0.74, 0.92, -0.35]}
          scale={[0.34, 0.1, 0.025]}
          geometry={SHARED_BOX}
          material={SHARED_LED_CRYO_MAT}
          raycast={noopRaycast}
        />
        <RigidBody type="fixed" colliders={false}>
          <CuboidCollider args={[1.18, 1.18, 0.38]} position={[0, 1.18, 0]} />
        </RigidBody>
      </group>

      {/* NORTH WALL (beside Vault Entry): Frosted Extension 406 Emergency Wall Phone */}
      <group
        position={[1.15, 1.38, -2.62]}
        userData={{ interactable: phoneInteractable }}
      >
        {/* Steel mounting backplate */}
        <mesh scale={[0.22, 0.32, 0.075]} geometry={SHARED_BOX} material={materials.darkSteel} castShadow />
        {/* Frost-encrusted upper shell & faceplate */}
        <mesh
          position={[0, 0.09, 0.042]}
          scale={[0.18, 0.11, 0.018]}
          geometry={SHARED_BOX}
          material={vaultAssets.rimeShellMat}
        />
        {/* Hanging frosted handset receiver */}
        <mesh
          position={[-0.072, 0, 0.068]}
          scale={[0.044, 0.21, 0.044]}
          geometry={SHARED_BOX}
          material={materials.darkLaminate}
          castShadow
        />
        {/* Dim amber PBX off-hook fault LED */}
        <mesh
          position={[0.055, 0.02, 0.046]}
          scale={[0.018, 0.018, 0.014]}
          geometry={SHARED_BOX}
          material={SHARED_LED_AMBER_BRIGHT_MAT}
          raycast={noopRaycast}
        />
        {/* Expanded invisible pick box */}
        <mesh
          position={[0, 0, 0.06]}
          scale={[0.38, 0.46, 0.22]}
          geometry={SHARED_BOX}
          material={SHARED_HIT_PROXY_MAT}
          visible={false}
        />
      </group>

      {/* Centered Glacier-Blue Vault Ambient Point Light (strictly castShadow={false}, smooth reach) */}
      <pointLight
        position={[0, 2.38, -0.25]}
        color="#8ac9ec"
        intensity={3.1}
        distance={10.0}
        decay={2}
      />
    </group>
  );
}
