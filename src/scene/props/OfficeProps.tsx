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
  SHARED_DOME_16,
  SHARED_HIT_PROXY_MAT,
  SHARED_LED_GREEN_MAT,
  SHARED_LED_RED_MAT,
  SHARED_PLANE,
  SHARED_SPHERE_8,
  SHARED_SPHERE_12,
} from '../../three/sharedPropAssets';
import { hallwayAnomalySignal } from '../anomalies/anomalySignal';
import type { InteractableUserData } from '../FirstPersonController';
import { CustomGlbModelRenderer, useCustomSlotModel } from './CustomGlbModels';

// Immortal specialized tapered/open-ended prop geometries shared across all instances
const CRT_NECK_GEO = new THREE.CylinderGeometry(0.055, 0.075, 0.06, 12);
const WHIP_ANTENNA_GEO = new THREE.CylinderGeometry(0.003, 0.005, 0.36, 8);
const LAMP_BASE_GEO = new THREE.CylinderGeometry(0.095, 0.105, 0.036, 18);
const LAMP_SHADE_GEO = new THREE.ConeGeometry(0.105, 0.12, 18, 1, true);
const CHAIR_PISTON_GEO = new THREE.CylinderGeometry(0.03, 0.036, 0.36, 12);
const DOME_MOUNT_GEO = new THREE.CylinderGeometry(0.09, 0.1, 0.04, 18);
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
  const customDesk = useCustomSlotModel('security-desk');
  if (customDesk) {
    return (
      <group position={position} rotation={rotation}>
        <CustomGlbModelRenderer record={customDesk} positionOverride={[0, 0, 0]} rotationYOverride={0} />
        <RigidBody type="fixed" colliders={false}>
          <CuboidCollider args={[1.05, 0.38, 0.42]} position={[0, 0.38, 0]} />
        </RigidBody>
      </group>
    );
  }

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
  const customCrt = useCustomSlotModel('crt-monitor');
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

  if (customCrt) {
    return (
      <group position={position} rotation={rotation} userData={{ interactable }}>
        <CustomGlbModelRenderer record={customCrt} positionOverride={[0, 0, 0]} rotationYOverride={0} />
        <mesh
          position={[0, 0.24, 0.04]}
          scale={[1.15, 0.44, 0.56]}
          geometry={SHARED_BOX}
          material={SHARED_HIT_PROXY_MAT}
        />
      </group>
    );
  }

  const renderCrt = (
    key: string,
    pos: [number, number, number],
    rotY: number,
    screenMat: THREE.Material,
  ) => (
    <group key={key} position={pos} rotation={[0, rotY, 0]}>
      {/* Tilt stand base */}
      <mesh
        position={[0, 0.02, 0]}
        scale={[0.26, 0.035, 0.24]}
        geometry={SHARED_BOX}
        material={materials.crtBeige}
        castShadow
      />
      <mesh position={[0, 0.06, -0.02]} geometry={CRT_NECK_GEO} material={materials.darkSteel} />
      {/* Front CRT bezel housing */}
      <mesh
        position={[0, 0.25, 0.02]}
        scale={[0.42, 0.34, 0.14]}
        geometry={SHARED_BOX}
        material={materials.crtBeige}
        castShadow
        receiveShadow
      />
      {/* Deep tapered CRT cathode rear housing */}
      <mesh
        position={[0, 0.25, -0.14]}
        scale={[0.32, 0.25, 0.22]}
        geometry={SHARED_BOX}
        material={materials.crtBeige}
        castShadow
      />
      {/* Recessed dark screen surround */}
      <mesh
        position={[0, 0.255, 0.092]}
        scale={[0.36, 0.27, 0.012]}
        geometry={SHARED_BOX}
        material={materials.darkLaminate}
      />
      {/* Emissive phosphor screen */}
      <mesh
        position={[0, 0.255, 0.099]}
        scale={[0.33, 0.24, 1]}
        geometry={SHARED_PLANE}
        material={screenMat}
      />
      {/* Static power LED indicator */}
      <mesh
        position={[0.16, 0.105, 0.093]}
        scale={[0.016, 0.008, 0.006]}
        geometry={SHARED_BOX}
        material={SHARED_LED_GREEN_MAT}
        raycast={noopRaycast}
      />
    </group>
  );

  return (
    <group position={position} rotation={rotation} userData={{ interactable }}>
      {renderCrt('crt-center', [0, 0, -0.08], 0, materials.crtMainScreen)}
      {renderCrt('crt-left', [-0.46, 0, 0.02], 0.28, materials.crtSideScreen)}
      {renderCrt('crt-right', [0.46, 0, 0.02], -0.28, materials.crtSideScreen)}

      {/* Mechanical early-2000s keyboard */}
      <group position={[0, 0.015, 0.26]} rotation={[0.07, 0, 0]}>
        <mesh scale={[0.46, 0.028, 0.16]} geometry={SHARED_BOX} material={materials.crtBeige} castShadow />
        <mesh
          position={[0, 0.017, -0.005]}
          scale={[0.42, 0.01, 0.12]}
          geometry={SHARED_BOX}
          material={materials.darkLaminate}
        />
      </group>

      {/* Mouse pad + ball mouse */}
      <mesh
        position={[0.34, 0.003, 0.27]}
        scale={[0.18, 0.006, 0.2]}
        geometry={SHARED_BOX}
        material={materials.baseboard}
      />
      <mesh
        position={[0.34, 0.02, 0.26]}
        scale={[0.06, 0.028, 0.1]}
        geometry={SHARED_BOX}
        material={materials.crtBeige}
      />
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
  const customRadio = useCustomSlotModel('dispatch-radio');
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

  if (customRadio) {
    return (
      <group position={position} rotation={rotation} userData={{ interactable }}>
        <CustomGlbModelRenderer record={customRadio} positionOverride={[0, 0, 0]} rotationYOverride={0} />
        <mesh
          position={[0, 0.14, 0]}
          scale={[0.36, 0.28, 0.28]}
          geometry={SHARED_BOX}
          material={SHARED_HIT_PROXY_MAT}
        />
      </group>
    );
  }

  return (
    <group position={position} rotation={rotation} userData={{ interactable }}>
      {/* Main VHF desk transceiver chassis */}
      <mesh
        position={[0, 0.055, 0]}
        scale={[0.28, 0.11, 0.2]}
        geometry={SHARED_BOX}
        material={materials.darkSteel}
        castShadow
        receiveShadow
      />
      {/* Front angled control faceplate */}
      <mesh
        position={[0, 0.055, 0.102]}
        scale={[0.26, 0.092, 0.01]}
        geometry={SHARED_BOX}
        material={materials.darkLaminate}
      />
      {/* Speaker louver grille */}
      {[-0.08, -0.06, -0.04, -0.02].map((sx, idx) => (
        <mesh
          key={idx}
          position={[sx, 0.055, 0.109]}
          scale={[0.008, 0.058, 0.004]}
          geometry={SHARED_BOX}
          material={materials.baseboard}
          raycast={noopRaycast}
        />
      ))}
      {/* Amber channel readout */}
      <mesh position={[0.055, 0.072, 0.109]} scale={[0.095, 0.028, 1]} geometry={SHARED_PLANE}>
        <meshStandardMaterial
          color="#d99b38"
          emissive="#d99b38"
          emissiveIntensity={isTransmitting ? 2.0 : 0.85}
        />
      </mesh>
      {/* Volume & squelch rotary knobs */}
      <mesh
        position={[0.03, 0.032, 0.115]}
        rotation={[Math.PI / 2, 0, 0]}
        scale={[0.012, 0.016, 0.012]}
        geometry={SHARED_CYL_12}
        material={materials.brushedAluminum}
        raycast={noopRaycast}
      />
      <mesh
        position={[0.08, 0.032, 0.115]}
        rotation={[Math.PI / 2, 0, 0]}
        scale={[0.012, 0.016, 0.012]}
        geometry={SHARED_CYL_12}
        material={materials.brushedAluminum}
        raycast={noopRaycast}
      />
      {/* Side handset cradle & microphone */}
      <mesh
        position={[0.165, 0.055, 0.01]}
        scale={[0.045, 0.095, 0.14]}
        geometry={SHARED_BOX}
        material={materials.baseboard}
      />
      {/* Telescopic whip antenna */}
      <mesh
        position={[-0.1, 0.28, -0.06]}
        geometry={WHIP_ANTENNA_GEO}
        material={materials.brushedAluminum}
        raycast={noopRaycast}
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
  const customLamp = useCustomSlotModel('desk-lamp');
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

  if (customLamp) {
    return (
      <group position={position} rotation={rotation} userData={{ interactable }}>
        <CustomGlbModelRenderer record={customLamp} positionOverride={[0, 0, 0]} rotationYOverride={0} />
        <mesh
          position={[0, 0.24, 0]}
          scale={[0.3, 0.48, 0.3]}
          geometry={SHARED_BOX}
          material={SHARED_HIT_PROXY_MAT}
        />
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

  return (
    <group position={position} rotation={rotation} userData={{ interactable }}>
      {/* Weighted base */}
      <mesh position={[0, 0.018, 0]} geometry={LAMP_BASE_GEO} material={materials.darkSteel} castShadow />
      {/* Lower articulated arm */}
      <mesh
        position={[0, 0.16, -0.03]}
        rotation={[-0.22, 0, 0]}
        scale={[0.01, 0.28, 0.01]}
        geometry={SHARED_CYL_10}
        material={materials.brushedAluminum}
      />
      {/* Upper arm */}
      <mesh
        position={[0, 0.34, 0.02]}
        rotation={[0.52, 0, 0]}
        scale={[0.009, 0.22, 0.009]}
        geometry={SHARED_CYL_10}
        material={materials.brushedAluminum}
      />
      {/* Metal conical lamp shade */}
      <mesh
        position={[0, 0.39, 0.1]}
        rotation={[0.32, 0, 0]}
        geometry={LAMP_SHADE_GEO}
        material={materials.lampShade}
        castShadow
      />
      {/* Glowing warm tungsten bulb */}
      <mesh position={[0, 0.36, 0.105]} scale={[0.028, 0.028, 0.028]} geometry={SHARED_SPHERE_12}>
        <meshStandardMaterial
          color={isOn ? '#ffdfa8' : '#706c64'}
          emissive="#ffb85c"
          emissiveIntensity={isOn ? 2.6 : 0}
        />
      </mesh>
      {/* Warm local tungsten point light (visible toggled without unmounting light object if active) */}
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

export function SwivelChair({ materials, position = [0, 0, 0], rotation = [0, 0, 0] }: PropBaseProps) {
  const customChair = useCustomSlotModel('swivel-chair');
  if (customChair) {
    return (
      <group position={position} rotation={rotation}>
        <CustomGlbModelRenderer record={customChair} positionOverride={[0, 0, 0]} rotationYOverride={0} />
        <RigidBody type="fixed" colliders={false}>
          <CuboidCollider args={[0.3, 0.48, 0.3]} position={[0, 0.48, 0]} />
        </RigidBody>
      </group>
    );
  }

  return (
    <group position={position} rotation={rotation}>
      {/* 5-star caster legs */}
      {[0, 1, 2, 3, 4].map((idx) => {
        const ang = (idx / 5) * Math.PI * 2;
        return (
          <group key={idx} rotation={[0, ang, 0]}>
            <mesh
              position={[0.15, 0.07, 0]}
              rotation={[0, 0, -0.15]}
              scale={[0.3, 0.028, 0.032]}
              geometry={SHARED_BOX}
              material={materials.darkSteel}
              raycast={noopRaycast}
            />
            <mesh
              position={[0.28, 0.028, 0]}
              scale={[0.024, 0.022, 0.024]}
              geometry={SHARED_CYL_10}
              material={materials.baseboard}
              raycast={noopRaycast}
            />
          </group>
        );
      })}
      {/* Pneumatic central cylinder */}
      <mesh
        position={[0, 0.26, 0]}
        geometry={CHAIR_PISTON_GEO}
        material={materials.darkSteel}
        raycast={noopRaycast}
      />
      {/* Seat cushion */}
      <mesh
        position={[0, 0.46, 0]}
        scale={[0.48, 0.075, 0.46]}
        geometry={SHARED_BOX}
        material={materials.chairFabric}
        castShadow
        receiveShadow
        raycast={noopRaycast}
      />
      {/* Backrest metal spine */}
      <mesh
        position={[0, 0.65, -0.23]}
        rotation={[-0.1, 0, 0]}
        scale={[0.075, 0.36, 0.03]}
        geometry={SHARED_BOX}
        material={materials.darkSteel}
        raycast={noopRaycast}
      />
      {/* Cushioned backrest */}
      <mesh
        position={[0, 0.78, -0.21]}
        rotation={[-0.08, 0, 0]}
        scale={[0.44, 0.42, 0.068]}
        geometry={SHARED_BOX}
        material={materials.chairFabric}
        castShadow
        raycast={noopRaycast}
      />
      {/* Dual T-armrests */}
      {[-0.25, 0.25].map((ax, i) => (
        <group key={i} position={[ax, 0.57, -0.02]}>
          <mesh
            scale={[0.03, 0.2, 0.03]}
            geometry={SHARED_BOX}
            material={materials.darkSteel}
            raycast={noopRaycast}
          />
          <mesh
            position={[0, 0.1, 0.02]}
            scale={[0.055, 0.028, 0.26]}
            geometry={SHARED_BOX}
            material={materials.baseboard}
            raycast={noopRaycast}
          />
        </group>
      ))}
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[0.3, 0.48, 0.3]} position={[0, 0.48, 0]} />
      </RigidBody>
    </group>
  );
}

export function FilingCabinet({ materials, position = [0, 0, 0], rotation = [0, 0, 0] }: PropBaseProps) {
  const customCabinet = useCustomSlotModel('filing-cabinet');
  if (customCabinet) {
    return (
      <group position={position} rotation={rotation}>
        <CustomGlbModelRenderer record={customCabinet} positionOverride={[0, 0, 0]} rotationYOverride={0} />
        <RigidBody type="fixed" colliders={false}>
          <CuboidCollider args={[0.24, 0.66, 0.31]} position={[0, 0.66, 0]} />
        </RigidBody>
      </group>
    );
  }

  return (
    <group position={position} rotation={rotation}>
      <mesh
        position={[0, 0.66, 0]}
        scale={[0.48, 1.32, 0.62]}
        geometry={SHARED_BOX}
        material={materials.darkSteel}
        castShadow
        receiveShadow
      />
      {[0.18, 0.5, 0.82, 1.14].map((dy, idx) => (
        <group key={idx}>
          <mesh
            position={[0, dy, 0.315]}
            scale={[0.42, 0.27, 0.015]}
            geometry={SHARED_BOX}
            material={materials.darkLaminate}
            raycast={noopRaycast}
          />
          <mesh
            position={[0, dy + 0.04, 0.33]}
            scale={[0.12, 0.018, 0.02]}
            geometry={SHARED_BOX}
            material={materials.brushedAluminum}
            raycast={noopRaycast}
          />
          <mesh
            position={[0, dy - 0.04, 0.326]}
            scale={[0.08, 0.045, 0.006]}
            geometry={SHARED_BOX}
            material={materials.crtBeige}
            raycast={noopRaycast}
          />
        </group>
      ))}
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[0.24, 0.66, 0.31]} position={[0, 0.66, 0]} />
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
  intensity: number;
}

function DynamicTrofferDriver({
  lightRef,
  diffuserMatRef,
  isOn,
  flicker,
  corridorCircuit,
  intensity,
}: DynamicTrofferDriverProps) {
  useFrame((state) => {
    const override = corridorCircuit ? hallwayAnomalySignal.entityFlickerLightOverride : -1;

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
      const wave = Math.sin(t * 23.0) * Math.sin(t * 7.3) + Math.sin(t * 47.0) * 0.45;
      // Periodic subtle early-2000s failing ballast dip
      const cycle = Math.sin(t * 0.65);
      if (cycle > 0.72 && wave > 0.35) {
        mult = 0.22;
      } else if (cycle > 0.65) {
        mult = 0.74 + Math.sin(t * 58) * 0.12;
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
  materials: MaterialLibrary;
  position: [number, number, number];
  rotation?: [number, number, number];
  isOn: boolean;
  flicker?: boolean;
  corridorCircuit?: boolean;
  intensity?: number;
  distance?: number;
  color?: string;
  /** When false, renders the glowing physical ceiling fixture while sharing a room PointLight */
  emitLight?: boolean;
  /** Optional local offset for shared room-centered PointLight */
  lightOffset?: [number, number, number];
}

export function FluorescentTroffer({
  materials,
  position,
  rotation = [0, 0, 0],
  isOn,
  flicker = false,
  corridorCircuit = false,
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
      {((isOn && flicker) || corridorCircuit) && (
        <DynamicTrofferDriver
          lightRef={lightRef}
          diffuserMatRef={diffuserMatRef}
          isOn={isOn}
          flicker={flicker}
          corridorCircuit={corridorCircuit}
          intensity={intensity}
        />
      )}
      {/* Aluminum ceiling flange */}
      <mesh
        position={[0, -0.015, 0]}
        scale={[1.24, 0.03, 0.62]}
        geometry={SHARED_BOX}
        material={materials.brushedAluminum}
        raycast={noopRaycast}
      />
      {/* Frosted acrylic diffuser lens */}
      <mesh
        position={[0, -0.032, 0]}
        scale={[1.14, 0.012, 0.52]}
        geometry={SHARED_BOX}
        raycast={noopRaycast}
      >
        <meshStandardMaterial
          ref={diffuserMatRef}
          color={isOn ? '#edf5f8' : '#585d60'}
          emissive={color}
          emissiveIntensity={isOn ? 1.9 : 0}
          roughness={0.35}
        />
      </mesh>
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
      <mesh
        position={[0, -0.02, 0]}
        geometry={DOME_MOUNT_GEO}
        material={materials.crtBeige}
        raycast={noopRaycast}
      />
      <mesh
        position={[0, -0.05, 0]}
        scale={[0.072, 0.072, 0.072]}
        geometry={SHARED_DOME_16}
        material={materials.darkSteel}
        raycast={noopRaycast}
      />
      {/* Static red indicator */}
      <mesh
        position={[0.055, -0.036, 0.055]}
        scale={[0.007, 0.007, 0.007]}
        geometry={SHARED_SPHERE_8}
        material={SHARED_LED_RED_MAT}
        raycast={noopRaycast}
      />
    </group>
  );
}

function ExitSpillDriver({ spillRef }: { spillRef: React.RefObject<THREE.PointLight | null> }) {
  useFrame((state) => {
    if (!spillRef.current) return;
    const t = state.clock.elapsedTime;
    const surge = hallwayAnomalySignal.brownoutActive;
    const flutter = surge
      ? 0.55 + 0.65 * Math.abs(Math.sin(t * 27.5))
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
      {/* Ceiling drop stem */}
      <mesh
        position={[0, 0.13, 0]}
        scale={[0.012, 0.14, 0.012]}
        geometry={SHARED_CYL_8}
        material={materials.darkSteel}
        raycast={noopRaycast}
      />
      {/* Sign housing */}
      <mesh
        scale={[0.42, 0.19, 0.06]}
        geometry={SHARED_BOX}
        material={materials.darkSteel}
        raycast={noopRaycast}
      />
      {/* Front & back illuminated EXIT faces */}
      <mesh
        position={[0, 0, 0.032]}
        scale={[0.37, 0.15, 1]}
        geometry={SHARED_PLANE}
        material={materials.exitSignFace}
        raycast={noopRaycast}
      />
      <mesh
        position={[0, 0, -0.032]}
        rotation={[0, Math.PI, 0]}
        scale={[0.37, 0.15, 1]}
        geometry={SHARED_PLANE}
        material={materials.exitSignFace}
        raycast={noopRaycast}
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
  const customPlanter = useCustomSlotModel('office-planter');
  if (customPlanter) {
    return (
      <group position={position}>
        <CustomGlbModelRenderer record={customPlanter} positionOverride={[0, 0, 0]} rotationYOverride={0} />
        <RigidBody type="fixed" colliders={false}>
          <CuboidCollider args={[0.23, 0.62, 0.23]} position={[0, 0.62, 0]} />
        </RigidBody>
      </group>
    );
  }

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
