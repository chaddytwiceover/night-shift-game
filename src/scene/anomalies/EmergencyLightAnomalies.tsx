import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { audioEngine } from '../../services/audio';
import { useGameStore } from '../../state/useGameStore';
import type { MaterialLibrary } from '../../three/materials';
import {
  SHARED_BOX,
  SHARED_CYL_10,
  SHARED_CYL_12,
  SHARED_CYL_8,
  SHARED_SPHERE_8,
  noopRaycast,
} from '../../three/sharedPropAssets';
import { hallwayAnomalySignal, resetHallwayAnomalySignal } from './anomalySignal';

const FLOOD_LAMP_HOUSING_GEO = new THREE.CylinderGeometry(0.046, 0.034, 0.075, 14);
const BEACON_COLLAR_GEO = new THREE.CylinderGeometry(0.048, 0.054, 0.026, 16);
const BEACON_DOME_GEO = new THREE.CapsuleGeometry(0.036, 0.038, 8, 14);

/**
 * Deterministic layered electrical-fault flicker curve.
 * Produces organic ballast stuttering and dying-battery dips instead of predictable sine waves.
 */
function sampleElectricalFlicker(t: number, seed: number, severe: boolean): number {
  const s = t + seed * 11.73;
  const fast = Math.sin(s * 31.4) * Math.sin(s * 17.9);
  const stutter = Math.sin(s * 67.2) * 0.5 + Math.cos(s * 43.8) * 0.5;
  const macro = Math.sin(s * 2.7) * Math.cos(s * 1.15);

  if (severe) {
    if (stutter > 0.62 && fast > 0.15) return 0.04;
    if (macro < -0.45 && fast < -0.1) return 0.14;
    if (stutter < -0.55) return 1.28; // brief voltage spike arc
    return 0.58 + 0.36 * Math.abs(fast);
  }

  // Subtle standby battery instability
  if (macro > 0.82 && stutter > 0.55) return 0.18;
  if (macro > 0.72 && fast > 0.4) return 0.48;
  return 0.86 + 0.12 * Math.sin(s * 9.2);
}

interface EmergencyFloodUnitProps {
  materials: MaterialLibrary;
  position: [number, number, number];
  rotation?: [number, number, number];
  seed: number;
  lightColor?: string;
  baseIntensity?: number;
  distance?: number;
}

/**
 * Composite 9-part early-2000s wall-mounted twin-head battery-backup emergency floodlight.
 * Mounted flush against corridor walls with twin gimballed halogen heads and status LED.
 */
export function EmergencyFloodUnit({
  materials,
  position,
  rotation = [0, 0, 0],
  seed,
  lightColor = '#ff703d',
  baseIntensity = 2.6,
  distance = 9.5,
}: EmergencyFloodUnitProps) {
  const lightRef = useRef<THREE.PointLight | null>(null);
  const leftLensMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const rightLensMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const ledMatRef = useRef<THREE.MeshStandardMaterial | null>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const baseOut = hallwayAnomalySignal.emergencyOutput;
    const severe = hallwayAnomalySignal.brownoutActive;

    // Slight per-head electrical desync so left and right bulbs arc independently
    const leftFlicker = baseOut > 0.08 ? sampleElectricalFlicker(t, seed, severe) : 0;
    const rightFlicker = baseOut > 0.08 ? sampleElectricalFlicker(t, seed + 3.4, severe) : 0;

    const combined = baseOut * (0.52 * leftFlicker + 0.48 * rightFlicker);
    const leftEmissive = baseOut * leftFlicker * 2.6;
    const rightEmissive = baseOut * rightFlicker * 2.6;

    if (lightRef.current) {
      lightRef.current.intensity = combined * baseIntensity;
    }
    if (leftLensMatRef.current) {
      leftLensMatRef.current.emissiveIntensity = leftEmissive;
    }
    if (rightLensMatRef.current) {
      rightLensMatRef.current.emissiveIntensity = rightEmissive;
    }
    if (ledMatRef.current) {
      ledMatRef.current.emissiveIntensity = severe ? 2.2 : 0.9;
    }
  });

  return (
    <group position={position} rotation={rotation}>
      {/* Steel wall mounting backplate */}
      <mesh
        position={[0, 0, 0.008]}
        scale={[0.34, 0.16, 0.016]}
        geometry={SHARED_BOX}
        material={materials.darkSteel}
        raycast={noopRaycast}
      />
      {/* Main industrial beige battery-pack housing */}
      <mesh
        position={[0, 0, 0.056]}
        scale={[0.3, 0.135, 0.084]}
        geometry={SHARED_BOX}
        material={materials.crtBeige}
        raycast={noopRaycast}
        castShadow
        receiveShadow
      />
      {/* Top ventilation seam trim */}
      <mesh
        position={[0, 0.07, 0.056]}
        scale={[0.26, 0.01, 0.068]}
        geometry={SHARED_BOX}
        material={materials.darkLaminate}
        raycast={noopRaycast}
      />
      {/* Front recessed test switch & status LED */}
      <mesh
        position={[-0.035, -0.02, 0.1]}
        scale={[0.022, 0.022, 0.01]}
        geometry={SHARED_BOX}
        material={materials.darkSteel}
        raycast={noopRaycast}
      />
      <mesh
        position={[0.03, -0.02, 0.1]}
        scale={[0.007, 0.007, 0.007]}
        geometry={SHARED_SPHERE_8}
        raycast={noopRaycast}
      >
        <meshStandardMaterial
          ref={ledMatRef}
          color="#e04838"
          emissive="#ff3b2c"
          emissiveIntensity={0.9}
        />
      </mesh>

      {/* Left gimbal arm + swiveled floodlight lamp head */}
      <group position={[-0.12, 0.095, 0.058]} rotation={[0.26, 0.36, 0]}>
        <mesh
          position={[0, -0.02, 0]}
          scale={[0.013, 0.044, 0.013]}
          geometry={SHARED_CYL_10}
          material={materials.darkSteel}
          raycast={noopRaycast}
        />
        <mesh
          position={[0, 0.02, 0.01]}
          rotation={[Math.PI / 2, 0, 0]}
          geometry={FLOOD_LAMP_HOUSING_GEO}
          material={materials.darkSteel}
          raycast={noopRaycast}
          castShadow
        />
        <mesh
          position={[0, 0.02, 0.049]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[0.04, 0.006, 0.04]}
          geometry={SHARED_CYL_12}
          raycast={noopRaycast}
        >
          <meshStandardMaterial
            ref={leftLensMatRef}
            color="#ffe5d0"
            emissive={lightColor}
            emissiveIntensity={0.25}
            roughness={0.2}
          />
        </mesh>
      </group>

      {/* Right gimbal arm + swiveled floodlight lamp head */}
      <group position={[0.12, 0.095, 0.058]} rotation={[0.28, -0.34, 0]}>
        <mesh
          position={[0, -0.02, 0]}
          scale={[0.013, 0.044, 0.013]}
          geometry={SHARED_CYL_10}
          material={materials.darkSteel}
          raycast={noopRaycast}
        />
        <mesh
          position={[0, 0.02, 0.01]}
          rotation={[Math.PI / 2, 0, 0]}
          geometry={FLOOD_LAMP_HOUSING_GEO}
          material={materials.darkSteel}
          raycast={noopRaycast}
          castShadow
        />
        <mesh
          position={[0, 0.02, 0.049]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[0.04, 0.006, 0.04]}
          geometry={SHARED_CYL_12}
          raycast={noopRaycast}
        >
          <meshStandardMaterial
            ref={rightLensMatRef}
            color="#ffe5d0"
            emissive={lightColor}
            emissiveIntensity={0.25}
            roughness={0.2}
          />
        </mesh>
      </group>

      {/* Dynamic spill light */}
      <pointLight
        ref={lightRef}
        position={[0, -0.06, 0.34]}
        color={lightColor}
        intensity={0.2}
        distance={distance}
        decay={2}
      />
    </group>
  );
}

interface BulkheadBeaconProps {
  materials: MaterialLibrary;
  position: [number, number, number];
  rotation?: [number, number, number];
}

/**
 * Wall-mounted crimson emergency bulkhead strobe beacon above the sealed East Wing Fire Doors.
 */
export function BulkheadEmergencyBeacon({
  materials,
  position,
  rotation = [0, 0, 0],
}: BulkheadBeaconProps) {
  const lightRef = useRef<THREE.PointLight | null>(null);
  const domeMatRef = useRef<THREE.MeshStandardMaterial | null>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const base = hallwayAnomalySignal.beaconOutput;
    const severe = hallwayAnomalySignal.brownoutActive;

    // Erratic double-pulse alarm cadence during surges; slow uneasy dying pulse otherwise
    const pulse = severe
      ? Math.pow(Math.max(0, Math.sin(t * 9.5)), 4) * 1.15 +
        (sampleElectricalFlicker(t, 7.2, true) > 0.7 ? 0.35 : 0.04)
      : 0.25 + 0.55 * Math.pow(0.5 + 0.5 * Math.sin(t * 2.1), 5) * sampleElectricalFlicker(t, 5.1, false);

    const out = base * pulse;
    if (lightRef.current) {
      lightRef.current.intensity = out * 2.2;
    }
    if (domeMatRef.current) {
      domeMatRef.current.emissiveIntensity = 0.35 + out * 2.4;
    }
  });

  return (
    <group position={position} rotation={rotation}>
      {/* Cast aluminum mount box */}
      <mesh
        position={[0, 0, 0.022]}
        scale={[0.13, 0.13, 0.044]}
        geometry={SHARED_BOX}
        material={materials.darkSteel}
        raycast={noopRaycast}
      />
      {/* Protective collar bezel */}
      <mesh
        position={[0, 0, 0.056]}
        rotation={[Math.PI / 2, 0, 0]}
        geometry={BEACON_COLLAR_GEO}
        material={materials.brushedAluminum}
        raycast={noopRaycast}
      />
      {/* Crimson polycarbonate Fresnel dome */}
      <mesh
        position={[0, 0, 0.088]}
        rotation={[Math.PI / 2, 0, 0]}
        geometry={BEACON_DOME_GEO}
        raycast={noopRaycast}
      >
        <meshStandardMaterial
          ref={domeMatRef}
          color="#781814"
          emissive="#ff2a1f"
          emissiveIntensity={0.6}
          roughness={0.22}
          metalness={0.08}
        />
      </mesh>
      {/* Conduit feed */}
      <mesh
        position={[0, 0.12, 0.018]}
        scale={[0.009, 0.14, 0.009]}
        geometry={SHARED_CYL_8}
        material={materials.darkSteel}
        raycast={noopRaycast}
      />
      <pointLight
        ref={lightRef}
        position={[0, -0.08, 0.24]}
        color="#ff3024"
        intensity={0.4}
        distance={7.5}
        decay={2}
      />
    </group>
  );
}

interface HallwayEmergencySystemProps {
  materials: MaterialLibrary;
  corridorLightsOn: boolean;
  alcoveLightOn: boolean;
}

/**
 * Coordinates procedural Floor 14 hallway power brownouts, emergency floodlight failover,
 * and bulkhead strobe anomalies. Syncs cleanly into hallwayAnomalySignal for zero-GC rendering.
 */
export function HallwayEmergencySystem({
  materials,
  corridorLightsOn,
  alcoveLightOn,
}: HallwayEmergencySystemProps) {
  const mode = useGameStore((s) => s.mode);
  const recordAnomalyObservation = useGameStore((s) => s.recordAnomalyObservation);

  const stateRef = useRef({
    brownoutActive: false,
    brownoutTimer: 0,
    brownoutDuration: 0,
    nextBrownoutAt: 11,
    hasTriggeredCorridorEntrySurge: false,
    hasTriggeredDuctSurge: false,
    lastClickAt: -10,
    prevCorridorLightsOn: corridorLightsOn,
  });

  useEffect(() => {
    resetHallwayAnomalySignal();
    return () => {
      resetHallwayAnomalySignal();
    };
  }, []);

  // Immediate relay click when corridor lights are switched off and battery failover engages
  useEffect(() => {
    const st = stateRef.current;
    if (st.prevCorridorLightsOn !== corridorLightsOn) {
      st.prevCorridorLightsOn = corridorLightsOn;
      if (!corridorLightsOn && mode === 'playing') {
        audioEngine.playEmergencyRelayClick(false);
      }
    }
  }, [corridorLightsOn, mode]);

  const startBrownout = useMemo(
    () => (elapsed: number, duration: number, reason: string) => {
      const st = stateRef.current;
      st.brownoutActive = true;
      st.brownoutTimer = 0;
      st.brownoutDuration = duration;
      st.lastClickAt = elapsed;
      hallwayAnomalySignal.brownoutActive = true;
      hallwayAnomalySignal.lastDarkDipTime = elapsed;
      audioEngine.playEmergencyRelayClick(true);
      recordAnomalyObservation(reason);
    },
    [recordAnomalyObservation],
  );

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const st = stateRef.current;

    if (mode !== 'playing') {
      return;
    }

    // Yield lighting control cleanly while the sudden East Wing entity flicker event drives the circuit
    if (hallwayAnomalySignal.entityFlickerActive) {
      return;
    }

    const camX = state.camera.position.x;
    const camZ = state.camera.position.z;

    // 1. Contextual triggers: entering East Corridor or passing under the HVAC duct
    if (!st.brownoutActive) {
      if (!st.hasTriggeredCorridorEntrySurge && camX > 5.4 && camZ < 1.1) {
        st.hasTriggeredCorridorEntrySurge = true;
        st.nextBrownoutAt = t + 20 + Math.random() * 10;
        startBrownout(
          t,
          4.8 + Math.random() * 2.0,
          'East Corridor overhead fluorescents dipped while wall emergency floodlights flickered on',
        );
      } else if (!st.hasTriggeredDuctSurge && camX > 11.4) {
        st.hasTriggeredDuctSurge = true;
        st.nextBrownoutAt = t + 18 + Math.random() * 12;
        startBrownout(
          t,
          5.2 + Math.random() * 2.2,
          'Power surge beyond the HVAC duct set off the East Turn emergency lights and bulkhead strobe',
        );
      } else if (t >= st.nextBrownoutAt && camX > 1.8) {
        st.nextBrownoutAt = t + 18 + Math.random() * 15;
        startBrownout(
          t,
          4.4 + Math.random() * 2.8,
          'Intermittent voltage brownout triggered flickering emergency floodlights along Floor 14',
        );
      }
    }

    // 2. Advance active brownout wave or standby emergency state
    if (st.brownoutActive) {
      st.brownoutTimer += delta;
      const progress = st.brownoutTimer / Math.max(0.1, st.brownoutDuration);

      // Sharp initial voltage plunge -> jagged unstable mid-phase -> stuttering recovery
      const flicker = sampleElectricalFlicker(t, 2.3, true);
      let targetPower: number;
      if (progress < 0.14) {
        targetPower = 0.08 + flicker * 0.14;
      } else if (progress < 0.82) {
        targetPower = flicker < 0.2 ? 0.06 : 0.18 + flicker * 0.34;
        if (flicker < 0.16 && t - hallwayAnomalySignal.lastDarkDipTime > 0.7) {
          hallwayAnomalySignal.lastDarkDipTime = t;
          if (t - st.lastClickAt > 1.6 && camX > 2.5) {
            st.lastClickAt = t;
            audioEngine.playEmergencyRelayClick(false);
          }
        }
      } else {
        targetPower = THREE.MathUtils.lerp(0.25, 0.95, (progress - 0.82) / 0.18) * (0.75 + 0.25 * flicker);
      }

      hallwayAnomalySignal.corridorPowerFactor = THREE.MathUtils.damp(
        hallwayAnomalySignal.corridorPowerFactor,
        targetPower,
        18,
        delta,
      );
      hallwayAnomalySignal.emergencyOutput = THREE.MathUtils.damp(
        hallwayAnomalySignal.emergencyOutput,
        1.08,
        12,
        delta,
      );
      hallwayAnomalySignal.beaconOutput = THREE.MathUtils.damp(
        hallwayAnomalySignal.beaconOutput,
        1.25,
        10,
        delta,
      );

      if (st.brownoutTimer >= st.brownoutDuration) {
        st.brownoutActive = false;
        hallwayAnomalySignal.brownoutActive = false;
        if (camX > 1.5) {
          audioEngine.playEmergencyRelayClick(false);
        }
      }
    } else {
      // Normal corridor operation vs battery-backup failover when corridor lights are switched OFF
      const failoverMode = !corridorLightsOn;
      const targetEmergency = failoverMode ? 0.76 : 0.11;
      const targetBeacon = !alcoveLightOn || failoverMode ? 0.68 : 0.32;

      hallwayAnomalySignal.corridorPowerFactor = THREE.MathUtils.damp(
        hallwayAnomalySignal.corridorPowerFactor,
        1.0,
        8,
        delta,
      );
      hallwayAnomalySignal.emergencyOutput = THREE.MathUtils.damp(
        hallwayAnomalySignal.emergencyOutput,
        targetEmergency,
        5,
        delta,
      );
      hallwayAnomalySignal.beaconOutput = THREE.MathUtils.damp(
        hallwayAnomalySignal.beaconOutput,
        targetBeacon,
        5,
        delta,
      );
    }
  });

  return (
    <group>
      {/* Mid-Corridor Twin-Head Emergency Unit (South Corridor Wall, facing North/East) */}
      <EmergencyFloodUnit
        materials={materials}
        position={[9.15, 2.46, 0.8]}
        rotation={[0, Math.PI, 0]}
        seed={1.7}
        lightColor="#ff743d"
        baseIntensity={2.8}
        distance={10.5}
      />

      {/* Far East Turn Twin-Head Emergency Unit (Far East Wall, facing West down entire corridor) */}
      <EmergencyFloodUnit
        materials={materials}
        position={[18.8, 2.46, -0.45]}
        rotation={[0, -Math.PI / 2, 0]}
        seed={4.9}
        lightColor="#ff5338"
        baseIntensity={3.1}
        distance={12.0}
      />

      {/* Bulkhead Alcove Crimson Strobe Beacon above the locked Double Fire Doors */}
      <BulkheadEmergencyBeacon
        materials={materials}
        position={[17.2, 2.62, 5.79]}
        rotation={[0, Math.PI, 0]}
      />
    </group>
  );
}
