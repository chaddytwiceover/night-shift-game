import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import type { MaterialLibrary } from '../../three/materials';
import {
  noopRaycast,
  SHARED_BOX,
  SHARED_CYL_10,
  SHARED_CYL_12,
  SHARED_CYL_16,
  SHARED_HIT_PROXY_MAT,
  SHARED_LED_AMBER_BRIGHT_MAT,
  SHARED_LED_CRYO_MAT,
  SHARED_LED_GREEN_MAT,
  SHARED_LED_RED_MAT,
} from '../../three/sharedPropAssets';
import type { InteractableUserData } from '../FirstPersonController';

// Immortal module-scoped geometries for diegetic story stations
const MASTER_VALVE_WHEEL_GEO = new THREE.TorusGeometry(0.14, 0.02, 8, 20);
const BREAKER_HANDLE_GRIP_GEO = new THREE.CylinderGeometry(0.016, 0.016, 0.12, 10);

interface StoryPropBase {
  materials: MaterialLibrary;
  position: [number, number, number];
  rotation?: [number, number, number];
}

export interface PatrolCheckpointScannerProps extends StoryPropBase {
  id: string;
  label: string;
  code: string;
  isScanned: boolean;
  onScan: () => void;
}

/**
 * Early-2000s wall-mounted magnetic keycard patrol checkpoint reader.
 * Displays warm amber pilot LED until scanned, shifting to emerald green on swipe.
 * Front faces +Z.
 */
export function PatrolCheckpointScanner({
  materials,
  position,
  rotation = [0, 0, 0],
  id,
  label,
  code,
  isScanned,
  onScan,
}: PatrolCheckpointScannerProps) {
  const interactable = useMemo<InteractableUserData>(
    () => ({
      id: `patrol-scanner-${id}`,
      getPrompt: () => ({
        id: `patrol-scanner-${id}`,
        label: `${label} (${code})`,
        actionText: isScanned ? 'Checkpoint Verified (Log Recorded)' : 'Swipe Security Badge',
      }),
      onInteract: onScan,
    }),
    [id, label, code, isScanned, onScan],
  );

  return (
    <group position={position} rotation={rotation}>
      {/* Steel wall mounting backplate */}
      <mesh
        position={[0, 0, 0.01]}
        scale={[0.14, 0.22, 0.02]}
        geometry={SHARED_BOX}
        material={materials.darkSteel}
        castShadow
        raycast={noopRaycast}
      />
      {/* Matte charcoal scanner faceplate */}
      <mesh
        position={[0, 0, 0.024]}
        scale={[0.115, 0.19, 0.012]}
        geometry={SHARED_BOX}
        material={materials.darkLaminate}
        raycast={noopRaycast}
      />
      {/* Vertical magnetic stripe swipe groove on right edge */}
      <mesh
        position={[0.044, -0.01, 0.032]}
        scale={[0.014, 0.15, 0.016]}
        geometry={SHARED_BOX}
        material={materials.brushedAluminum}
        raycast={noopRaycast}
      />
      {/* Small brushed nameplate strip */}
      <mesh
        position={[-0.012, 0.056, 0.031]}
        scale={[0.072, 0.024, 0.004]}
        geometry={SHARED_BOX}
        material={materials.brushedAluminum}
        raycast={noopRaycast}
      />
      {/* Status LED: amber while awaiting patrol swipe, green once logged */}
      <mesh
        position={[-0.022, 0.012, 0.032]}
        scale={[0.012, 0.012, 0.008]}
        geometry={SHARED_CYL_10}
        rotation={[Math.PI / 2, 0, 0]}
        material={isScanned ? SHARED_LED_GREEN_MAT : SHARED_LED_AMBER_BRIGHT_MAT}
        raycast={noopRaycast}
      />
      {/* Invisible interaction proxy */}
      <mesh
        position={[0, 0, 0.05]}
        scale={[0.26, 0.34, 0.14]}
        geometry={SHARED_BOX}
        material={SHARED_HIT_PROXY_MAT}
        userData={{ interactable }}
      />
    </group>
  );
}

export interface AuxBreakerPanelPropProps extends StoryPropBase {
  isRestored: boolean;
  onRestore: () => void;
}

/**
 * Interactive Electrical Closet 14-U Auxiliary Power Breaker Cabinet.
 * Smoothly animates the heavy throw handle from TRIPPED (down) to ONLINE (up).
 * Front faces -Z (matches Closet 14-U south concrete wall placement).
 */
export function AuxBreakerPanelProp({
  materials,
  position,
  rotation = [0, 0, 0],
  isRestored,
  onRestore,
}: AuxBreakerPanelPropProps) {
  const handlePivotRef = useRef<THREE.Group | null>(null);
  const angleRef = useRef(isRestored ? 0.58 : -0.62);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const target = isRestored ? 0.58 : -0.62;
    angleRef.current = THREE.MathUtils.damp(angleRef.current, target, 10, delta);
    if (handlePivotRef.current) {
      handlePivotRef.current.rotation.x = angleRef.current;
    }
  });

  const interactable = useMemo<InteractableUserData>(
    () => ({
      id: 'closet-14u-aux-breaker',
      getPrompt: () => ({
        id: 'closet-14u-aux-breaker',
        label: 'Floor 14 Auxiliary Breaker Panel (14-U)',
        actionText: isRestored
          ? 'Auxiliary Bus Online (PBX & Uplinks Restored)'
          : 'Throw Auxiliary Power Breaker',
      }),
      onInteract: onRestore,
    }),
    [isRestored, onRestore],
  );

  return (
    <group position={position} rotation={rotation}>
      {/* Heavy industrial steel cabinet */}
      <mesh
        scale={[0.62, 0.88, 0.1]}
        geometry={SHARED_BOX}
        material={materials.darkSteel}
        castShadow
        raycast={noopRaycast}
      />
      {/* Recessed slate breaker face */}
      <mesh
        position={[0, 0, -0.052]}
        scale={[0.52, 0.76, 0.014]}
        geometry={SHARED_BOX}
        material={materials.darkLaminate}
        raycast={noopRaycast}
      />
      {/* Yellow/black hazard header stripe */}
      <mesh
        position={[0, 0.3, -0.062]}
        scale={[0.38, 0.055, 0.008]}
        geometry={SHARED_BOX}
        material={materials.hazardBeam}
        raycast={noopRaycast}
      />
      {/* Bus status pilot lamp (Red/Amber tripped -> Green online) */}
      <mesh
        position={[-0.16, 0.18, -0.064]}
        rotation={[Math.PI / 2, 0, 0]}
        scale={[0.018, 0.014, 0.018]}
        geometry={SHARED_CYL_12}
        material={isRestored ? SHARED_LED_GREEN_MAT : SHARED_LED_RED_MAT}
        raycast={noopRaycast}
      />
      <mesh
        position={[-0.1, 0.18, -0.064]}
        rotation={[Math.PI / 2, 0, 0]}
        scale={[0.014, 0.012, 0.014]}
        geometry={SHARED_CYL_12}
        material={isRestored ? SHARED_LED_GREEN_MAT : SHARED_LED_AMBER_BRIGHT_MAT}
        raycast={noopRaycast}
      />
      {/* Row of miniature branch circuit toggles */}
      {[-0.12, -0.04, 0.04, 0.12].map((bx, i) => (
        <mesh
          key={i}
          position={[bx, -0.14, -0.064]}
          scale={[0.045, 0.075, 0.016]}
          geometry={SHARED_BOX}
          material={materials.brushedAluminum}
          raycast={noopRaycast}
        />
      ))}
      {/* Main heavy articulated throw lever on right side */}
      <group ref={handlePivotRef} position={[0.16, 0.06, -0.06]}>
        <mesh
          position={[0, 0, -0.05]}
          scale={[0.022, 0.022, 0.11]}
          geometry={SHARED_BOX}
          material={materials.brushedAluminum}
          raycast={noopRaycast}
        />
        <mesh
          position={[0, 0, -0.105]}
          rotation={[0, 0, Math.PI / 2]}
          geometry={BREAKER_HANDLE_GRIP_GEO}
          material={isRestored ? SHARED_LED_GREEN_MAT : SHARED_LED_RED_MAT}
          raycast={noopRaycast}
        />
      </group>
      {/* Generous invisible interaction proxy */}
      <mesh
        position={[0, 0, -0.11]}
        scale={[0.72, 0.96, 0.22]}
        geometry={SHARED_BOX}
        material={SHARED_HIT_PROXY_MAT}
        userData={{ interactable }}
      />
    </group>
  );
}

export interface CryoChillerMasterValveProps extends StoryPropBase {
  isShutdown: boolean;
  canShutdown: boolean;
  onShutdown: () => void;
}

/**
 * Heavy industrial Glycol Cryo-Chiller Master Shutoff Wheel mounted on the
 * Maintenance 14-M bulkhead beside Suite 1408.
 * Spins shut smoothly when deactivated, triggering the Floor 14 thermal thaw.
 * Front faces +Z.
 */
export function CryoChillerMasterValve({
  materials,
  position,
  rotation = [0, 0, 0],
  isShutdown,
  canShutdown,
  onShutdown,
}: CryoChillerMasterValveProps) {
  const wheelRef = useRef<THREE.Group | null>(null);
  const spinRef = useRef(isShutdown ? Math.PI * 3.5 : 0);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const target = isShutdown ? Math.PI * 3.5 : 0;
    spinRef.current = THREE.MathUtils.damp(spinRef.current, target, 4.2, delta);
    if (wheelRef.current) {
      wheelRef.current.rotation.z = spinRef.current;
    }
  });

  const interactable = useMemo<InteractableUserData>(
    () => ({
      id: 'cryo-chiller-master-valve',
      getPrompt: () => ({
        id: 'cryo-chiller-master-valve',
        label: 'Suite 1408 Glycol Chiller Master Valve',
        actionText: isShutdown
          ? 'Chiller Bypass Closed (Vault Thawing)'
          : canShutdown
            ? 'Shut Down Glycol Chiller & Thaw Suite 1408'
            : 'Inspect Glycol Chiller Valve (Locked Until Act III)',
      }),
      onInteract: onShutdown,
    }),
    [isShutdown, canShutdown, onShutdown],
  );

  return (
    <group position={position} rotation={rotation}>
      {/* Heavy flanged manifold housing plate */}
      <mesh
        position={[0, 0, 0.025]}
        scale={[0.42, 0.56, 0.05]}
        geometry={SHARED_BOX}
        material={materials.darkSteel}
        castShadow
        raycast={noopRaycast}
      />
      {/* Vertical insulated glycol feed pipe passing behind valve */}
      <mesh
        position={[0, 0, 0.05]}
        scale={[0.055, 1.35, 0.055]}
        geometry={SHARED_CYL_12}
        material={materials.brushedAluminum}
        castShadow
        raycast={noopRaycast}
      />
      {/* Valve spindle hub */}
      <mesh
        position={[0, 0.02, 0.12]}
        rotation={[Math.PI / 2, 0, 0]}
        scale={[0.036, 0.12, 0.036]}
        geometry={SHARED_CYL_12}
        material={materials.darkSteel}
        raycast={noopRaycast}
      />
      {/* Rotating industrial handwheel (crimson valve iron) */}
      <group ref={wheelRef} position={[0, 0.02, 0.18]}>
        <mesh
          geometry={MASTER_VALVE_WHEEL_GEO}
          material={SHARED_LED_RED_MAT}
          castShadow
          raycast={noopRaycast}
        />
        <mesh
          scale={[0.26, 0.024, 0.018]}
          geometry={SHARED_BOX}
          material={materials.darkSteel}
          raycast={noopRaycast}
        />
        <mesh
          scale={[0.024, 0.26, 0.018]}
          geometry={SHARED_BOX}
          material={materials.darkSteel}
          raycast={noopRaycast}
        />
        <mesh
          rotation={[Math.PI / 2, 0, 0]}
          scale={[0.036, 0.026, 0.036]}
          geometry={SHARED_CYL_10}
          material={materials.brushedAluminum}
          raycast={noopRaycast}
        />
      </group>
      {/* Cryo / Thaw pilot lamp */}
      <mesh
        position={[0, 0.22, 0.058]}
        rotation={[Math.PI / 2, 0, 0]}
        scale={[0.018, 0.014, 0.018]}
        geometry={SHARED_CYL_10}
        material={isShutdown ? SHARED_LED_GREEN_MAT : SHARED_LED_CRYO_MAT}
        raycast={noopRaycast}
      />
      {/* Interaction proxy */}
      <mesh
        position={[0, 0.02, 0.16]}
        scale={[0.52, 0.64, 0.34]}
        geometry={SHARED_BOX}
        material={SHARED_HIT_PROXY_MAT}
        userData={{ interactable }}
      />
    </group>
  );
}

export interface StoryDocumentPropProps extends StoryPropBase {
  id: string;
  label: string;
  actionText: string;
  variant: 'audit' | 'chiller' | 'clipboard';
  isCollected: boolean;
  onRead: () => void;
}

/**
 * Physical readable evidence document (manila payroll audit folder, maintenance
 * chiller service sheet, or frost-rimmed Suite 1408 patrol clipboard).
 */
export function StoryDocumentProp({
  materials,
  position,
  rotation = [0, 0, 0],
  id,
  label,
  actionText,
  variant,
  isCollected,
  onRead,
}: StoryDocumentPropProps) {
  const interactable = useMemo<InteractableUserData>(
    () => ({
      id: `story-doc-${id}`,
      getPrompt: () => ({
        id: `story-doc-${id}`,
        label,
        actionText: isCollected ? `${actionText} (Logged)` : actionText,
      }),
      onInteract: onRead,
    }),
    [id, label, actionText, isCollected, onRead],
  );

  const isClipboard = variant === 'clipboard';
  const backingMat =
    variant === 'audit'
      ? materials.woodVeneer
      : variant === 'chiller'
        ? materials.darkSteel
        : materials.brushedAluminum;

  return (
    <group position={position} rotation={rotation}>
      {/* Folder / clipboard backing */}
      <mesh
        position={[0, 0.006, 0]}
        scale={[0.25, 0.012, 0.33]}
        geometry={SHARED_BOX}
        material={backingMat}
        castShadow
        receiveShadow
        raycast={noopRaycast}
      />
      {/* Printed document sheet */}
      <mesh
        position={[0, 0.014, 0.006]}
        scale={[0.215, 0.006, 0.285]}
        geometry={SHARED_BOX}
        material={materials.memoPaper}
        raycast={noopRaycast}
      />
      {/* Accent clip or red audit folder tab */}
      {isClipboard ? (
        <mesh
          position={[0, 0.022, -0.135]}
          scale={[0.095, 0.014, 0.036]}
          geometry={SHARED_BOX}
          material={materials.darkSteel}
          raycast={noopRaycast}
        />
      ) : (
        <mesh
          position={[-0.068, 0.016, -0.155]}
          scale={[0.08, 0.008, 0.024]}
          geometry={SHARED_BOX}
          material={variant === 'audit' ? SHARED_LED_RED_MAT : SHARED_LED_CRYO_MAT}
          raycast={noopRaycast}
        />
      )}
      {/* Subtle tiny corner status marker until collected */}
      {!isCollected && (
        <mesh
          position={[0.088, 0.019, -0.118]}
          scale={[0.012, 0.004, 0.012]}
          geometry={SHARED_CYL_10}
          material={variant === 'clipboard' ? SHARED_LED_CRYO_MAT : SHARED_LED_AMBER_BRIGHT_MAT}
          raycast={noopRaycast}
        />
      )}
      {/* Generous interaction hitbox */}
      <mesh
        position={[0, 0.06, 0]}
        scale={[0.42, 0.16, 0.48]}
        geometry={SHARED_BOX}
        material={SHARED_HIT_PROXY_MAT}
        userData={{ interactable }}
      />
    </group>
  );
}

export interface ReceptionUplinkTerminalProps extends StoryPropBase {
  auxRestored: boolean;
  isUploaded: boolean;
  readyForUpload: boolean;
  onUpload: () => void;
}

/**
 * External OSHA / Risk Management Modem Uplink Bridge mounted on the Reception
 * 1400 desk beside the CRT terminal. Transmits the compiled Floor 14 cover-up
 * evidence dossier during Act III.
 */
export function ReceptionUplinkTerminal({
  materials,
  position,
  rotation = [0, 0, 0],
  auxRestored,
  isUploaded,
  readyForUpload,
  onUpload,
}: ReceptionUplinkTerminalProps) {
  const interactable = useMemo<InteractableUserData>(
    () => ({
      id: 'reception-osha-uplink',
      getPrompt: () => ({
        id: 'reception-osha-uplink',
        label: 'Reception 1400 External Trunk Modem',
        actionText: isUploaded
          ? 'Evidence Transmitted to Risk & OSHA'
          : readyForUpload
            ? 'Transmit Cover-Up Dossier to External Authorities'
            : auxRestored
              ? 'Check External Trunk Status (Gather More Evidence)'
              : 'External Trunk Offline (Restore 14-U Breaker)',
      }),
      onInteract: onUpload,
    }),
    [auxRestored, isUploaded, readyForUpload, onUpload],
  );

  const ledMat = isUploaded
    ? SHARED_LED_GREEN_MAT
    : readyForUpload
      ? SHARED_LED_CRYO_MAT
      : auxRestored
        ? SHARED_LED_AMBER_BRIGHT_MAT
        : SHARED_LED_RED_MAT;

  return (
    <group position={position} rotation={rotation}>
      {/* Desktop external modem chassis */}
      <mesh
        position={[0, 0.036, 0]}
        scale={[0.26, 0.072, 0.2]}
        geometry={SHARED_BOX}
        material={materials.darkSteel}
        castShadow
        receiveShadow
        raycast={noopRaycast}
      />
      {/* Front brushed faceplate */}
      <mesh
        position={[0, 0.036, 0.102]}
        scale={[0.24, 0.056, 0.008]}
        geometry={SHARED_BOX}
        material={materials.darkLaminate}
        raycast={noopRaycast}
      />
      {/* External trunk antenna stub */}
      <mesh
        position={[0.09, 0.14, -0.05]}
        scale={[0.008, 0.16, 0.008]}
        geometry={SHARED_CYL_10}
        material={materials.brushedAluminum}
        raycast={noopRaycast}
      />
      {/* 3 diagnostic modem status LEDs */}
      {[-0.075, -0.04, -0.005].map((lx, idx) => (
        <mesh
          key={idx}
          position={[lx, 0.042, 0.108]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[0.008, 0.008, 0.008]}
          geometry={SHARED_CYL_16}
          material={idx === 0 ? ledMat : auxRestored ? SHARED_LED_AMBER_BRIGHT_MAT : SHARED_LED_RED_MAT}
          raycast={noopRaycast}
        />
      ))}
      {/* Interaction hitbox covering both modem and adjacent Reception workstation */}
      <mesh
        position={[0, 0.12, 0]}
        scale={[0.46, 0.28, 0.42]}
        geometry={SHARED_BOX}
        material={SHARED_HIT_PROXY_MAT}
        userData={{ interactable }}
      />
    </group>
  );
}
