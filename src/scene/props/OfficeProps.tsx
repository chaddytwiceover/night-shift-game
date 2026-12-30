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
  SHARED_CYL_24,
  SHARED_DODECA,
  SHARED_HIT_PROXY_MAT,
  SHARED_PLANE,
  SHARED_SPHERE_8,
} from '../../three/sharedPropAssets';
import { hallwayAnomalySignal } from '../anomalies/anomalySignal';
import { sampleElectricalFlicker } from '../anomalies/electricalFlicker';
import type { InteractableUserData } from '../FirstPersonController';
import { OfficeModel } from './OfficeModels';

// Immortal specialized tapered/open-ended prop geometries shared across all instances
const MUG_BODY_GEO = new THREE.CylinderGeometry(0.038, 0.034, 0.096, 14);
const MUG_HANDLE_GEO = new THREE.TorusGeometry(0.022, 0.006, 8, 12, Math.PI);
const WASTEBASKET_WALL_GEO = new THREE.CylinderGeometry(0.14, 0.105, 0.34, 16, 1, true);
const WASTEBASKET_RIM_GEO = new THREE.TorusGeometry(0.14, 0.008, 8, 20);
const PLANTER_STEM_GEO = new THREE.CylinderGeometry(0.022, 0.032, 0.68, 8);
const EXTINGUISHER_NOZZLE_GEO = new THREE.CylinderGeometry(0.022, 0.032, 0.06, 10);

interface PropBaseProps {
  materials: MaterialLibrary;
  position?: [number, number, number];
  rotation?: [number, number, number];
}

export function SecurityDesk({ materials, position = [0, 0, 0], rotation = [0, 0, 0] }: PropBaseProps) {
  return (
    <group position={position} rotation={rotation}>
      {/* Main desktop slab (2.1m x 0.84m at y=0.75) */}
      <mesh
        position={[0, 0.74, 0]}
        scale={[2.1, 0.05, 0.84]}
        geometry={SHARED_BOX}
        material={materials.woodVeneer}
        castShadow
        receiveShadow
      />
      {/* Front aluminum edge trim */}
      <mesh
        position={[0, 0.74, 0.425]}
        scale={[2.1, 0.045, 0.014]}
        geometry={SHARED_BOX}
        material={materials.brushedAluminum}
        raycast={noopRaycast}
      />
      {/* Modesty rear panel */}
      <mesh
        position={[0, 0.42, -0.36]}
        scale={[1.96, 0.62, 0.04]}
        geometry={SHARED_BOX}
        material={materials.darkLaminate}
        castShadow
        receiveShadow
      />
      {/* Left drawer pedestal */}
      <mesh
        position={[-0.76, 0.36, 0.02]}
        scale={[0.48, 0.72, 0.74]}
        geometry={SHARED_BOX}
        material={materials.darkSteel}
        castShadow
        receiveShadow
      />
      {/* Right drawer pedestal */}
      <mesh
        position={[0.76, 0.36, 0.02]}
        scale={[0.48, 0.72, 0.74]}
        geometry={SHARED_BOX}
        material={materials.darkSteel}
        castShadow
        receiveShadow
      />
      {/* Left pedestal 3 drawer faces + brushed handles */}
      {[0.14, 0.36, 0.58].map((dy, i) => (
        <group key={`ld-${i}`}>
          <mesh
            position={[-0.76, dy, 0.398]}
            scale={[0.42, 0.18, 0.018]}
            geometry={SHARED_BOX}
            material={materials.darkLaminate}
            raycast={noopRaycast}
          />
          <mesh
            position={[-0.76, dy + 0.02, 0.415]}
            scale={[0.14, 0.018, 0.018]}
            geometry={SHARED_BOX}
            material={materials.brushedAluminum}
            raycast={noopRaycast}
          />
        </group>
      ))}
      {/* Right pedestal 2 deep file drawers */}
      {[0.21, 0.52].map((dy, i) => (
        <group key={`rd-${i}`}>
          <mesh
            position={[0.76, dy, 0.398]}
            scale={[0.42, 0.27, 0.018]}
            geometry={SHARED_BOX}
            material={materials.darkLaminate}
            raycast={noopRaycast}
          />
          <mesh
            position={[0.76, dy + 0.04, 0.415]}
            scale={[0.14, 0.018, 0.018]}
            geometry={SHARED_BOX}
            material={materials.brushedAluminum}
            raycast={noopRaycast}
          />
        </group>
      ))}
      {/* Cable grommet ring */}
      <mesh
        position={[0.42, 0.768, -0.26]}
        scale={[0.036, 0.01, 0.036]}
        geometry={SHARED_CYL_16}
        material={materials.baseboard}
        raycast={noopRaycast}
      />

      {/* Simplified static physics collider */}
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[1.05, 0.38, 0.42]} position={[0, 0.38, 0]} />
      </RigidBody>
    </group>
  );
}

interface CrtBankProps extends PropBaseProps {
  onInspectTerminal: () => void;
  terminalLabel?: string;
  terminalActionText?: string;
}

export function CrtMonitorBank({
  materials,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  onInspectTerminal,
  terminalLabel = 'Meridian SEC-OS Terminal',
  terminalActionText = 'Inspect Console Status',
}: CrtBankProps) {
  const interactable = useMemo<InteractableUserData>(
    () => ({
      id: 'security-terminal-preview',
      getPrompt: () => ({
        id: 'security-terminal-preview',
        label: terminalLabel,
        actionText: terminalActionText,
      }),
      onInteract: onInspectTerminal,
    }),
    [onInspectTerminal, terminalLabel, terminalActionText],
  );

  return (
    <group position={position} rotation={rotation} userData={{ interactable }}>
      <OfficeModel
        name="securityMonitor"
        position={[0, 0, -0.08]}
        materials={materials}
        materialInstances={{ 'Emissive CRT phosphor': materials.crtMainScreen }}
      />
      <OfficeModel
        name="securityMonitor"
        position={[-0.46, 0, 0.02]}
        rotation={[0, 0.28, 0]}
        materials={materials}
        materialInstances={{ 'Emissive CRT phosphor': materials.crtSideScreen }}
      />
      <OfficeModel
        name="securityMonitor"
        position={[0.46, 0, 0.02]}
        rotation={[0, -0.28, 0]}
        materials={materials}
        materialInstances={{ 'Emissive CRT phosphor': materials.crtSideScreen }}
      />
      {/* Sculpted early-2000s keyboard + ball mouse & desk mat aligned to desk center */}
      <OfficeModel name="keyboardMouse" position={[0.095, 0, 0.26]} materials={materials} />
    </group>
  );
}

interface RadioUnitProps extends PropBaseProps {
  isTransmitting: boolean;
  onUseRadio: () => void;
}

export function DispatchRadioUnit({
  materials,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  isTransmitting,
  onUseRadio,
}: RadioUnitProps) {
  const interactable = useMemo<InteractableUserData>(
    () => ({
      id: 'dispatch-radio-unit',
      getPrompt: () => ({
        id: 'dispatch-radio-unit',
        label: 'Security Dispatch Radio (Ch. 04)',
        actionText: 'Contact Supervisor H. Kellerman',
        detailText: 'Shortcut: R',
      }),
      onInteract: onUseRadio,
    }),
    [onUseRadio],
  );

  return (
    <group position={position} rotation={rotation} userData={{ interactable }}>
      <OfficeModel
        name="dispatchRadio"
        materials={materials}
        materialInstances={{
          'Emissive amber readout': isTransmitting
            ? materials.radioReadoutTx
            : materials.radioReadoutIdle,
        }}
      />
    </group>
  );
}

interface DeskLampProps extends PropBaseProps {
  isOn: boolean;
  onToggle: () => void;
}

export function DeskLamp({
  materials,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  isOn,
  onToggle,
}: DeskLampProps) {
  const interactable = useMemo<InteractableUserData>(
    () => ({
      id: 'office-desk-lamp',
      getPrompt: () => ({
        id: 'office-desk-lamp',
        label: 'Tungsten Desk Lamp',
        actionText: isOn ? 'Switch Off' : 'Switch On',
      }),
      onInteract: onToggle,
    }),
    [isOn, onToggle],
  );

  return (
    <group position={position} rotation={rotation} userData={{ interactable }}>
      <OfficeModel
        name="deskLamp"
        materials={materials}
        materialOverrides={{
          'Emissive tungsten bulb': (
            <meshStandardMaterial
              color={isOn ? '#ffdfa8' : '#706c64'}
              emissive="#ffb85c"
              emissiveIntensity={isOn ? 2.6 : 0}
            />
          ),
        }}
      />
      {/* Warm local tungsten point light */}
      {isOn && (
        <pointLight
          position={[0, 0.32, 0.14]}
          color="#ffcb85"
          intensity={2.4}
          distance={4.8}
          decay={2}
        />
      )}
    </group>
  );
}

type StaticPropProps = Omit<PropBaseProps, 'materials'>;

export function SwivelChair({ position = [0, 0, 0], rotation = [0, 0, 0] }: StaticPropProps) {
  return (
    <group position={position} rotation={rotation}>
      <OfficeModel name="officeChair" decorative />
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[0.3, 0.52, 0.3]} position={[0, 0.52, 0]} />
      </RigidBody>
    </group>
  );
}

/** Four-drawer steel cabinet. Its top surface sits at y = 1.28. */
export function FilingCabinet({ position = [0, 0, 0], rotation = [0, 0, 0] }: StaticPropProps) {
  return (
    <group position={position} rotation={rotation}>
      <OfficeModel name="fileCabinetTall" />
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[0.23, 0.64, 0.3]} position={[0, 0.64, 0.02]} />
      </RigidBody>
    </group>
  );
}

interface ClipboardProps extends PropBaseProps {
  onRead: () => void;
}

export function HandoverClipboard({
  materials,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  onRead,
}: ClipboardProps) {
  const interactable = useMemo<InteractableUserData>(
    () => ({
      id: 'handover-memo-clipboard',
      getPrompt: () => ({
        id: 'handover-memo-clipboard',
        label: 'Shift Handover Memo',
        actionText: 'Read Document',
      }),
      onInteract: onRead,
    }),
    [onRead],
  );

  return (
    <group position={position} rotation={rotation} userData={{ interactable }}>
      {/* Hardboard backing */}
      <mesh
        position={[0, 0.006, 0]}
        scale={[0.23, 0.012, 0.32]}
        geometry={SHARED_BOX}
        material={materials.woodVeneer}
        castShadow
      />
      {/* Memo paper sheet */}
      <mesh
        position={[0, 0.014, 0.008]}
        rotation={[-Math.PI / 2, 0, 0]}
        scale={[0.2, 0.27, 1]}
        geometry={SHARED_PLANE}
        material={materials.memoPaper}
      />
      {/* Brushed metal spring clip */}
      <mesh
        position={[0, 0.02, -0.135]}
        scale={[0.095, 0.016, 0.032]}
        geometry={SHARED_BOX}
        material={materials.brushedAluminum}
      />
    </group>
  );
}

interface WallSwitchProps extends PropBaseProps {
  id: string;
  label: string;
  isOn: boolean;
  onToggle: () => void;
}

export function WallLightSwitch({
  materials,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  id,
  label,
  isOn,
  onToggle,
}: WallSwitchProps) {
  const interactable = useMemo<InteractableUserData>(
    () => ({
      id,
      getPrompt: () => ({
        id,
        label,
        actionText: isOn ? 'Turn Off' : 'Turn On',
      }),
      onInteract: onToggle,
    }),
    [id, isOn, label, onToggle],
  );

  return (
    <group position={position} rotation={rotation} userData={{ interactable }}>
      {/* Beveled switch wall plate */}
      <mesh
        position={[0, 0, 0.007]}
        scale={[0.085, 0.13, 0.014]}
        geometry={SHARED_BOX}
        material={materials.switchPlastic}
      />
      {/* Rocker toggle switch */}
      <mesh
        position={[0, 0, 0.018]}
        rotation={[isOn ? -0.24 : 0.24, 0, 0]}
        scale={[0.028, 0.056, 0.016]}
        geometry={SHARED_BOX}
        material={materials.crtBeige}
      />
      {/* Invisible expanded interaction proxy so clicking the small switch feels effortless */}
      <mesh
        position={[0, 0, 0.02]}
        scale={[0.24, 0.28, 0.1]}
        geometry={SHARED_BOX}
        material={SHARED_HIT_PROXY_MAT}
        visible={false}
      />
    </group>
  );
}

/**
 * Only mounted on troffers that actively flicker or ride the corridor brownout bus
 * AND are currently switched on (or on the East Corridor anomaly circuit).
 */
interface DynamicTrofferDriverProps {
  lightRef: React.RefObject<THREE.PointLight | null>;
  diffuserMatRef: React.RefObject<THREE.MeshStandardMaterial | null>;
  isOn: boolean;
  flicker: boolean;
  corridorCircuit: boolean;
  encounterCircuit: boolean;
  intensity: number;
}

function DynamicTrofferDriver({
  lightRef,
  diffuserMatRef,
  isOn,
  flicker,
  corridorCircuit,
  encounterCircuit,
  intensity,
}: DynamicTrofferDriverProps) {
  useFrame((state) => {
    const override =
      corridorCircuit || encounterCircuit ? hallwayAnomalySignal.entityFlickerLightOverride : -1;

    if (override >= 0) {
      // Involuntary ballast arc even if wall switch is OFF during intense strobe flash frames
      const mult = isOn ? override : override > 0.6 ? override * 0.72 : 0;
      const outIntensity = intensity * mult;
      if (lightRef.current) {
        lightRef.current.visible = outIntensity > 0.015;
        lightRef.current.intensity = outIntensity;
      }
      if (diffuserMatRef.current) {
        diffuserMatRef.current.emissiveIntensity = 2.15 * mult;
      }
      return;
    }

    if (!isOn) {
      if (lightRef.current) {
        if (lightRef.current.visible) lightRef.current.visible = false;
        if (lightRef.current.intensity !== 0) lightRef.current.intensity = 0;
      }
      if (diffuserMatRef.current && diffuserMatRef.current.emissiveIntensity !== 0) {
        diffuserMatRef.current.emissiveIntensity = 0;
      }
      return;
    }

    let mult = 1;
    if (flicker) {
      const t = state.clock.elapsedTime;
      // Periodic failing-ballast spell, stepping on the shared flash-safe clock
      if (Math.sin(t * 0.65) > 0.65) {
        mult = 0.3 + 0.7 * Math.min(1, sampleElectricalFlicker(t, 1.6, true));
      }
    }

    if (corridorCircuit) {
      mult *= hallwayAnomalySignal.corridorPowerFactor;
    }

    if (lightRef.current) {
      if (!lightRef.current.visible) lightRef.current.visible = true;
      lightRef.current.intensity = intensity * mult;
    }
    if (diffuserMatRef.current) {
      diffuserMatRef.current.emissiveIntensity = 1.9 * mult;
    }
  });

  return null;
}

interface FluorescentProps {
  position: [number, number, number];
  rotation?: [number, number, number];
  isOn: boolean;
  flicker?: boolean;
  corridorCircuit?: boolean;
  /** Follows only the one-time corridor encounter, not East Corridor brownouts */
  encounterCircuit?: boolean;
  intensity?: number;
  distance?: number;
  color?: string;
  /** When false, renders the glowing physical ceiling fixture while sharing a room PointLight */
  emitLight?: boolean;
  /** Optional local offset for shared room-centered PointLight */
  lightOffset?: [number, number, number];
}

export function FluorescentTroffer({
  position,
  rotation = [0, 0, 0],
  isOn,
  flicker = false,
  corridorCircuit = false,
  encounterCircuit = false,
  intensity = 3.2,
  distance = 9.5,
  color = '#d9e7ee',
  emitLight = true,
  lightOffset = [0, -0.22, 0],
}: FluorescentProps) {
  const lightRef = useRef<THREE.PointLight | null>(null);
  const diffuserMatRef = useRef<THREE.MeshStandardMaterial | null>(null);

  useEffect(() => {
    if (lightRef.current) {
      lightRef.current.visible = isOn;
      lightRef.current.intensity = isOn ? intensity : 0;
    }
    if (diffuserMatRef.current) {
      diffuserMatRef.current.emissiveIntensity = isOn ? 1.9 : 0;
    }
  }, [isOn, intensity]);

  return (
    <group position={position} rotation={rotation}>
      {((isOn && flicker) || corridorCircuit || encounterCircuit) && (
        <DynamicTrofferDriver
          lightRef={lightRef}
          diffuserMatRef={diffuserMatRef}
          isOn={isOn}
          flicker={flicker}
          corridorCircuit={corridorCircuit}
          encounterCircuit={encounterCircuit}
          intensity={intensity}
        />
      )}
      {/* The model stands on its mounting plate, so flip it to hang from the ceiling */}
      <group rotation={[Math.PI, 0, 0]}>
        <OfficeModel
          name="fluorescentFixture"
          decorative
          castShadow={false}
          materialOverrides={{
            'Frosted diffuser': (
              <meshStandardMaterial
                ref={diffuserMatRef}
                color={isOn ? '#edf5f8' : '#585d60'}
                emissive={color}
                emissiveIntensity={isOn ? 1.9 : 0}
                roughness={0.35}
              />
            ),
          }}
        />
      </group>
      {emitLight && (
        <pointLight
          ref={lightRef}
          visible={isOn}
          position={lightOffset}
          color={color}
          intensity={isOn ? intensity : 0}
          distance={distance}
          decay={2}
        />
      )}
    </group>
  );
}

export function MeridianPlaque({ materials, position = [0, 0, 0], rotation = [0, 0, 0] }: PropBaseProps) {
  return (
    <group position={position} rotation={rotation}>
      <mesh
        position={[0, 0, 0.01]}
        scale={[0.84, 0.44, 0.02]}
        geometry={SHARED_BOX}
        material={materials.brushedAluminum}
        raycast={noopRaycast}
      />
      <mesh
        position={[0, 0, 0.022]}
        scale={[0.8, 0.4, 1]}
        geometry={SHARED_PLANE}
        material={materials.plaqueFace}
        raycast={noopRaycast}
      />
    </group>
  );
}

export function OfficeCorkboard({ materials, position = [0, 0, 0], rotation = [0, 0, 0] }: PropBaseProps) {
  return (
    <group position={position} rotation={rotation}>
      <mesh
        position={[0, 0, 0.012]}
        scale={[1.18, 0.84, 0.024]}
        geometry={SHARED_BOX}
        material={materials.brushedAluminum}
        raycast={noopRaycast}
      />
      <mesh
        position={[0, 0, 0.026]}
        scale={[1.12, 0.78, 1]}
        geometry={SHARED_PLANE}
        material={materials.corkboardFace}
        raycast={noopRaycast}
      />
    </group>
  );
}

export function WallClock({ materials, position = [0, 0, 0], rotation = [0, 0, 0] }: PropBaseProps) {
  return (
    <group position={position} rotation={rotation}>
      <mesh
        rotation={[Math.PI / 2, 0, 0]}
        scale={[0.17, 0.036, 0.17]}
        geometry={SHARED_CYL_24}
        material={materials.darkSteel}
        raycast={noopRaycast}
      />
      <mesh
        position={[0, 0, 0.02]}
        scale={[0.15, 0.15, 1]}
        geometry={SHARED_CIRCLE_24}
        material={materials.clockFace}
        raycast={noopRaycast}
      />
    </group>
  );
}

export function CeilingVent({ materials, position = [0, 0, 0] }: PropBaseProps) {
  return (
    <group position={position}>
      <mesh
        position={[0, -0.01, 0]}
        scale={[0.56, 0.02, 0.56]}
        geometry={SHARED_BOX}
        material={materials.brushedAluminum}
        raycast={noopRaycast}
      />
      <mesh
        position={[0, -0.022, 0]}
        scale={[0.46, 0.008, 0.46]}
        geometry={SHARED_BOX}
        material={materials.baseboard}
        raycast={noopRaycast}
      />
      {[-0.16, -0.08, 0, 0.08, 0.16].map((offset, idx) => (
        <mesh
          key={idx}
          position={[0, -0.026, offset]}
          scale={[0.44, 0.006, 0.016]}
          geometry={SHARED_BOX}
          material={materials.brushedAluminum}
          raycast={noopRaycast}
        />
      ))}
    </group>
  );
}

export function SecurityDomeCamera({ materials, position = [0, 0, 0] }: PropBaseProps) {
  return (
    <group position={position}>
      <OfficeModel name="domeCamera" materials={materials} decorative castShadow={false} />
    </group>
  );
}

function ExitSpillDriver({ spillRef }: { spillRef: React.RefObject<THREE.PointLight | null> }) {
  useFrame((state) => {
    if (!spillRef.current) return;
    const t = state.clock.elapsedTime;
    const flutter = hallwayAnomalySignal.brownoutActive
      ? 0.55 + 0.45 * sampleElectricalFlicker(t, 6.3, true)
      : 0.94 + 0.06 * Math.sin(t * 3.1);
    spillRef.current.intensity = 1.15 * flutter;
  });
  return null;
}

export interface ExitSignProps extends PropBaseProps {
  /** Enable real-time crimson pointLight spill in unlit industrial zones */
  withSpillLight?: boolean;
}

export function ExitSign({
  materials,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  withSpillLight = false,
}: ExitSignProps) {
  const spillRef = useRef<THREE.PointLight | null>(null);

  return (
    <group position={position} rotation={rotation}>
      {withSpillLight && <ExitSpillDriver spillRef={spillRef} />}
      {/* Top-center pivot offset +0.258m preserves exact sign-box placement height across Floor 14 */}
      <OfficeModel
        name="exitSign"
        position={[0, 0.258, 0]}
        materials={materials}
        decorative
        castShadow={false}
      />
      {/* Optional crimson emergency spill light for dark mechanical thresholds */}
      {withSpillLight && (
        <pointLight
          ref={spillRef}
          position={[0, -0.2, 0.18]}
          color="#ff4438"
          intensity={1.15}
          distance={5.2}
          decay={2}
        />
      )}
    </group>
  );
}

export function CoffeeMug({ materials, position = [0, 0, 0] }: PropBaseProps) {
  return (
    <group position={position}>
      <mesh
        position={[0, 0.048, 0]}
        geometry={MUG_BODY_GEO}
        material={materials.crtBeige}
        castShadow
        raycast={noopRaycast}
      />
      <mesh
        position={[0, 0.088, 0]}
        scale={[0.032, 0.008, 0.032]}
        geometry={SHARED_CYL_12}
        material={materials.baseboard}
        raycast={noopRaycast}
      />
      <mesh
        position={[0.044, 0.048, 0]}
        rotation={[0, 0, Math.PI / 2]}
        geometry={MUG_HANDLE_GEO}
        material={materials.crtBeige}
        raycast={noopRaycast}
      />
    </group>
  );
}

export function Wastebasket({ materials, position = [0, 0, 0] }: PropBaseProps) {
  return (
    <group position={position}>
      <mesh
        position={[0, 0.17, 0]}
        geometry={WASTEBASKET_WALL_GEO}
        material={materials.darkSteel}
        castShadow
        raycast={noopRaycast}
      />
      <mesh
        position={[0, 0.01, 0]}
        scale={[0.105, 0.02, 0.105]}
        geometry={SHARED_CYL_16}
        material={materials.darkSteel}
        raycast={noopRaycast}
      />
      <mesh
        position={[0, 0.34, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        geometry={WASTEBASKET_RIM_GEO}
        material={materials.brushedAluminum}
        raycast={noopRaycast}
      />
    </group>
  );
}

export function OfficePlanter({ materials, position = [0, 0, 0] }: PropBaseProps) {
  return (
    <group position={position}>
      {/* Brushed dark square corporate planter box */}
      <mesh
        position={[0, 0.24, 0]}
        scale={[0.44, 0.48, 0.44]}
        geometry={SHARED_BOX}
        material={materials.darkLaminate}
        castShadow
        receiveShadow
        raycast={noopRaycast}
      />
      <mesh
        position={[0, 0.46, 0]}
        scale={[0.38, 0.04, 0.38]}
        geometry={SHARED_BOX}
        material={materials.baseboard}
        raycast={noopRaycast}
      />
      {/* Central woody stem */}
      <mesh
        position={[0, 0.78, 0]}
        geometry={PLANTER_STEM_GEO}
        material={materials.woodVeneer}
        castShadow
        raycast={noopRaycast}
      />
      {/* Layered corporate ficus canopy clusters */}
      {(
        [
          [0, 1.12, 0, 0.24],
          [0.14, 1.0, 0.08, 0.18],
          [-0.14, 1.02, -0.06, 0.19],
          [0.06, 0.94, -0.14, 0.16],
          [-0.08, 1.24, 0.05, 0.16],
        ] as [number, number, number, number][]
      ).map(([x, y, z, r], i) => (
        <mesh
          key={i}
          position={[x, y, z]}
          scale={[r, r, r]}
          geometry={SHARED_DODECA}
          material={materials.planterFoliage}
          castShadow
          raycast={noopRaycast}
        />
      ))}
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[0.23, 0.62, 0.23]} position={[0, 0.62, 0]} />
      </RigidBody>
    </group>
  );
}

export function FireExtinguisherCabinet({
  materials,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
}: PropBaseProps) {
  return (
    <group position={position} rotation={rotation}>
      <mesh
        position={[0, 0, 0.06]}
        scale={[0.32, 0.68, 0.12]}
        geometry={SHARED_BOX}
        material={materials.brushedAluminum}
        castShadow
        raycast={noopRaycast}
      />
      <mesh
        position={[0, 0, 0.122]}
        scale={[0.24, 0.56, 0.01]}
        geometry={SHARED_BOX}
        material={materials.darkLaminate}
        raycast={noopRaycast}
      />
      {/* Red canister visible inside */}
      <mesh
        position={[0, -0.05, 0.135]}
        scale={[0.055, 0.36, 0.055]}
        geometry={SHARED_CYL_12}
        material={materials.fireRed}
        raycast={noopRaycast}
      />
      <mesh
        position={[0, 0.15, 0.135]}
        geometry={EXTINGUISHER_NOZZLE_GEO}
        material={materials.darkSteel}
        raycast={noopRaycast}
      />
    </group>
  );
}

interface PaIntercomPanelProps extends PropBaseProps {
  isActive: boolean;
  onTriggerPa: () => void;
}

export function PaIntercomPanel({
  materials,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  isActive,
  onTriggerPa,
}: PaIntercomPanelProps) {
  const interactable = useMemo<InteractableUserData>(
    () => ({
      id: 'floor14-pa-intercom',
      getPrompt: () => ({
        id: 'floor14-pa-intercom',
        label: 'Floor 14 PA Intercom Box',
        actionText: isActive ? 'PA Active' : 'Test Building Announcement',
        detailText: 'Flash-Lite Voice Intercom',
      }),
      onInteract: onTriggerPa,
    }),
    [isActive, onTriggerPa],
  );

  return (
    <group position={position} rotation={rotation} userData={{ interactable }}>
      {/* Wall-mounted steel intercom enclosure */}
      <mesh
        position={[0, 0, 0.032]}
        scale={[0.24, 0.34, 0.064]}
        geometry={SHARED_BOX}
        material={materials.darkSteel}
        castShadow
        receiveShadow
      />
      {/* Brushed aluminum faceplate */}
      <mesh
        position={[0, 0, 0.066]}
        scale={[0.205, 0.305, 0.008]}
        geometry={SHARED_BOX}
        material={materials.brushedAluminum}
      />
      {/* Recessed speaker grille louvers */}
      {[0.1, 0.072, 0.044, 0.016, -0.012].map((sy, idx) => (
        <mesh
          key={idx}
          position={[0, sy, 0.073]}
          scale={[0.145, 0.012, 0.006]}
          geometry={SHARED_BOX}
          material={materials.baseboard}
          raycast={noopRaycast}
        />
      ))}
      {/* Push-to-test intercom button */}
      <mesh
        position={[0, -0.088, 0.076]}
        scale={[0.072, 0.042, 0.014]}
        geometry={SHARED_BOX}
        material={materials.darkLaminate}
      />
      {/* Static LED indicator */}
      <mesh
        position={[0.068, -0.088, 0.074]}
        scale={[0.008, 0.008, 0.008]}
        geometry={SHARED_SPHERE_8}
        raycast={noopRaycast}
      >
        <meshStandardMaterial
          color={isActive ? '#67b887' : '#d99b38'}
          emissive={isActive ? '#67b887' : '#d99b38'}
          emissiveIntensity={isActive ? 2.0 : 0.75}
        />
      </mesh>
      {/* Vertical electrical conduit running up to ceiling */}
      <mesh
        position={[0, 0.68, 0.022]}
        scale={[0.012, 1.05, 0.012]}
        geometry={SHARED_CYL_8}
        material={materials.darkSteel}
        raycast={noopRaycast}
      />
      {/* Expanded invisible hit target for easy interaction */}
      <mesh
        position={[0, 0, 0.04]}
        scale={[0.36, 0.44, 0.14]}
        geometry={SHARED_BOX}
        material={SHARED_HIT_PROXY_MAT}
        visible={false}
      />
    </group>
  );
}
