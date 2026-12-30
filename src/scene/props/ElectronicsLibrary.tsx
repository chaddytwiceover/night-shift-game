import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import type { MaterialLibrary } from '../../three/materials';
import {
  SHARED_BOX,
  SHARED_CYL_10,
  SHARED_CYL_8,
  SHARED_HIT_PROXY_MAT,
  SHARED_LED_AMBER_DIM_MAT,
  SHARED_LED_GREEN_MAT,
  SHARED_LED_RED_MAT,
  SHARED_PLANE,
  noopRaycast,
} from '../../three/sharedPropAssets';
import type { InteractableUserData } from '../FirstPersonController';
import { CustomGlbModelRenderer, useCustomSlotModel } from './CustomGlbModels';

const MONITOR_NECK_GEO = new THREE.CylinderGeometry(0.05, 0.07, 0.05, 12);

const PHONE_LCD_IDLE_MAT = new THREE.MeshStandardMaterial({
  color: '#263c32',
  emissive: new THREE.Color('#63b388'),
  emissiveIntensity: 0.4,
  roughness: 0.3,
});

const PHONE_LCD_ACTIVE_MAT = new THREE.MeshStandardMaterial({
  color: '#263c32',
  emissive: new THREE.Color('#63b388'),
  emissiveIntensity: 1.5,
  roughness: 0.3,
});

const MARKER_BLUE_MAT = new THREE.MeshStandardMaterial({
  color: '#2b547e',
  roughness: 0.35,
  metalness: 0.05,
});

const MARKER_BLACK_MAT = new THREE.MeshStandardMaterial({
  color: '#222629',
  roughness: 0.35,
  metalness: 0.05,
});

const MARKER_RED_MAT = new THREE.MeshStandardMaterial({
  color: '#99322c',
  roughness: 0.35,
  metalness: 0.05,
});

export interface ElectronicsBaseProps {
  materials: MaterialLibrary;
  position?: [number, number, number];
  rotation?: [number, number, number];
  withCollider?: boolean;
}

/**
 * Early-2000s beige mid-tower ATX corporate PC pivoted bottom-center (y = 0), front facing +Z.
 * Features twin 5.25" optical bays, 3.5" floppy bay, front intake louvers, and status LEDs.
 */
export function DesktopTowerPc({
  materials,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  withCollider = false,
}: ElectronicsBaseProps) {
  return (
    <group position={position} rotation={rotation}>
      {/* Rubber isolation feet */}
      {[
        [-0.075, -0.17],
        [0.075, -0.17],
        [-0.075, 0.17],
        [0.075, 0.17],
      ].map(([fx, fz], i) => (
        <mesh
          key={i}
          position={[fx, 0.008, fz]}
          scale={[0.015, 0.016, 0.015]}
          geometry={SHARED_CYL_10}
          material={materials.baseboard}
          raycast={noopRaycast}
        />
      ))}
      {/* Main ATX steel chassis */}
      <mesh
        position={[0, 0.23, 0]}
        scale={[0.2, 0.43, 0.44]}
        geometry={SHARED_BOX}
        material={materials.crtBeige}
        raycast={noopRaycast}
        castShadow
        receiveShadow
      />
      {/* Front molded bezel fascia */}
      <mesh
        position={[0, 0.23, 0.226]}
        scale={[0.194, 0.422, 0.014]}
        geometry={SHARED_BOX}
        material={materials.switchPlastic}
        raycast={noopRaycast}
      />
      {/* Two 5.25" CD-ROM drive bay faces */}
      {[0.375, 0.325].map((by, i) => (
        <group key={i} position={[0, by, 0.235]}>
          <mesh
            scale={[0.155, 0.04, 0.008]}
            geometry={SHARED_BOX}
            material={materials.crtBeige}
            raycast={noopRaycast}
          />
          <mesh
            position={[0, 0.004, 0.005]}
            scale={[0.135, 0.008, 0.004]}
            geometry={SHARED_BOX}
            material={materials.darkLaminate}
            raycast={noopRaycast}
          />
          <mesh
            position={[0.056, -0.01, 0.005]}
            scale={[0.018, 0.008, 0.004]}
            geometry={SHARED_BOX}
            material={materials.darkSteel}
            raycast={noopRaycast}
          />
        </group>
      ))}
      {/* 3.5" Floppy drive slot */}
      <mesh
        position={[0, 0.265, 0.236]}
        scale={[0.105, 0.008, 0.006]}
        geometry={SHARED_BOX}
        material={materials.darkLaminate}
        raycast={noopRaycast}
      />
      {/* Power button + static green power / amber HDD LEDs */}
      <mesh
        position={[-0.042, 0.195, 0.236]}
        scale={[0.024, 0.024, 0.008]}
        geometry={SHARED_BOX}
        material={materials.darkSteel}
        raycast={noopRaycast}
      />
      <mesh
        position={[0.032, 0.2, 0.236]}
        scale={[0.01, 0.008, 0.006]}
        geometry={SHARED_BOX}
        material={SHARED_LED_GREEN_MAT}
        raycast={noopRaycast}
      />
      <mesh
        position={[0.052, 0.2, 0.236]}
        scale={[0.01, 0.008, 0.006]}
        geometry={SHARED_BOX}
        material={SHARED_LED_AMBER_DIM_MAT}
        raycast={noopRaycast}
      />
      {/* Lower intake vent slots */}
      {[0.125, 0.105, 0.085, 0.065].map((vy, i) => (
        <mesh
          key={i}
          position={[0, vy, 0.235]}
          scale={[0.14, 0.008, 0.004]}
          geometry={SHARED_BOX}
          material={materials.darkLaminate}
          raycast={noopRaycast}
        />
      ))}

      {withCollider && (
        <RigidBody type="fixed" colliders={false}>
          <CuboidCollider args={[0.11, 0.23, 0.23]} position={[0, 0.23, 0]} />
        </RigidBody>
      )}
    </group>
  );
}

export interface WorkstationMonitorSetProps extends ElectronicsBaseProps {
  screenVariant?: 'spreadsheet' | 'cctv' | 'off';
}

/**
 * Single corporate CRT desktop workstation (monitor, keyboard, mouse pad, ball mouse)
 * pivoted bottom-center (y = 0) to sit cleanly on top of cubicle or office desks.
 */
export function WorkstationMonitorSet({
  materials,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  screenVariant = 'spreadsheet',
}: WorkstationMonitorSetProps) {
  const screenMat =
    screenVariant === 'cctv'
      ? materials.crtSideScreen
      : screenVariant === 'off'
        ? materials.darkLaminate
        : materials.workstationScreen;

  return (
    <group position={position} rotation={rotation}>
      {/* Swivel tilt base */}
      <mesh
        position={[0, 0.018, -0.05]}
        scale={[0.25, 0.036, 0.23]}
        geometry={SHARED_BOX}
        material={materials.crtBeige}
        raycast={noopRaycast}
        castShadow
      />
      <mesh
        position={[0, 0.055, -0.06]}
        geometry={MONITOR_NECK_GEO}
        material={materials.darkSteel}
        raycast={noopRaycast}
      />
      {/* Front bezel & tapered cathode rear */}
      <mesh
        position={[0, 0.24, -0.03]}
        scale={[0.4, 0.33, 0.14]}
        geometry={SHARED_BOX}
        material={materials.crtBeige}
        raycast={noopRaycast}
        castShadow
        receiveShadow
      />
      <mesh
        position={[0, 0.24, -0.18]}
        scale={[0.3, 0.24, 0.2]}
        geometry={SHARED_BOX}
        material={materials.crtBeige}
        raycast={noopRaycast}
        castShadow
      />
      <mesh
        position={[0, 0.245, 0.042]}
        scale={[0.34, 0.26, 0.012]}
        geometry={SHARED_BOX}
        material={materials.darkLaminate}
        raycast={noopRaycast}
      />
      <mesh
        position={[0, 0.245, 0.049]}
        scale={[0.31, 0.23, 1]}
        geometry={SHARED_PLANE}
        material={screenMat}
        raycast={noopRaycast}
      />
      {/* Power LED */}
      <mesh
        position={[0.145, 0.1, 0.043]}
        scale={[0.014, 0.008, 0.006]}
        geometry={SHARED_BOX}
        material={screenVariant === 'off' ? SHARED_LED_AMBER_DIM_MAT : SHARED_LED_GREEN_MAT}
        raycast={noopRaycast}
      />

      {/* Mechanical keyboard */}
      <group position={[0, 0.014, 0.2]} rotation={[0.07, 0, 0]}>
        <mesh
          scale={[0.44, 0.026, 0.15]}
          geometry={SHARED_BOX}
          material={materials.crtBeige}
          raycast={noopRaycast}
          castShadow
        />
        <mesh
          position={[0, 0.015, -0.004]}
          scale={[0.4, 0.008, 0.115]}
          geometry={SHARED_BOX}
          material={materials.darkLaminate}
          raycast={noopRaycast}
        />
      </group>

      {/* Mouse pad + ball mouse */}
      <mesh
        position={[0.32, 0.003, 0.21]}
        scale={[0.17, 0.006, 0.19]}
        geometry={SHARED_BOX}
        material={materials.baseboard}
        raycast={noopRaycast}
      />
      <mesh
        position={[0.32, 0.019, 0.2]}
        scale={[0.058, 0.026, 0.095]}
        geometry={SHARED_BOX}
        material={materials.crtBeige}
        raycast={noopRaycast}
      />
    </group>
  );
}

export interface OfficeTelephoneProps extends ElectronicsBaseProps {
  id?: string;
  extensionLabel?: string;
  lineActive?: boolean;
  onInteract?: () => void;
}

/**
 * Early-2000s corporate multi-line desk telephone pivoted bottom-center (y = 0).
 * Ready for Phase 6 Extension 408 Ring Anomaly; supports optional [E] inspection.
 */
export function OfficeTelephone({
  materials,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  id = 'office-desk-phone',
  extensionLabel = 'Meridian Multi-Line Phone (Ext. 408)',
  lineActive = false,
  onInteract,
}: OfficeTelephoneProps) {
  const customPhone = useCustomSlotModel('office-phone');
  const interactable = useMemo<InteractableUserData | undefined>(() => {
    if (!onInteract) return undefined;
    return {
      id,
      getPrompt: () => ({
        id,
        label: extensionLabel,
        actionText: 'Lift Handset / Check Line',
      }),
      onInteract,
    };
  }, [extensionLabel, id, onInteract]);

  if (customPhone) {
    return (
      <group
        position={position}
        rotation={rotation}
        userData={interactable ? { interactable } : undefined}
      >
        <CustomGlbModelRenderer record={customPhone} positionOverride={[0, 0, 0]} rotationYOverride={0} />
        {onInteract && (
          <mesh
            position={[0, 0.08, 0]}
            scale={[0.28, 0.18, 0.28]}
            geometry={SHARED_BOX}
            material={SHARED_HIT_PROXY_MAT}
          />
        )}
      </group>
    );
  }

  const partRaycast = onInteract ? undefined : noopRaycast;

  return (
    <group
      position={position}
      rotation={rotation}
      userData={interactable ? { interactable } : undefined}
    >
      {/* Sloped dark-laminate phone base console */}
      <mesh
        position={[0, 0.028, 0]}
        scale={[0.21, 0.052, 0.22]}
        geometry={SHARED_BOX}
        material={materials.darkLaminate}
        raycast={partRaycast}
        castShadow
        receiveShadow
      />
      <mesh
        position={[0.032, 0.06, -0.005]}
        rotation={[0.22, 0, 0]}
        scale={[0.135, 0.026, 0.19]}
        geometry={SHARED_BOX}
        material={materials.darkSteel}
        raycast={noopRaycast}
      />
      {/* Monochrome LCD line readout strip */}
      <mesh
        position={[0.032, 0.088, -0.056]}
        rotation={[-Math.PI / 2 + 0.22, 0, 0]}
        scale={[0.1, 0.03, 1]}
        geometry={SHARED_PLANE}
        material={lineActive ? PHONE_LCD_ACTIVE_MAT : PHONE_LCD_IDLE_MAT}
        raycast={noopRaycast}
      />
      {/* 12-key dial pad cluster */}
      {[0, 1, 2, 3].map((row) =>
        [0, 1, 2].map((col) => (
          <mesh
            key={`${row}-${col}`}
            position={[0.004 + col * 0.028, 0.065 - row * 0.004, 0.002 + row * 0.024]}
            scale={[0.018, 0.01, 0.014]}
            geometry={SHARED_BOX}
            material={materials.switchPlastic}
            raycast={noopRaycast}
          />
        )),
      )}
      {/* Extension line indicator LED */}
      <mesh
        position={[0.085, 0.072, -0.01]}
        scale={[0.012, 0.008, 0.012]}
        geometry={SHARED_BOX}
        material={lineActive ? SHARED_LED_RED_MAT : SHARED_LED_AMBER_DIM_MAT}
        raycast={noopRaycast}
      />

      {/* Molded left-side handset resting in cradle */}
      <group position={[-0.068, 0.078, 0]}>
        {/* Grip bridge */}
        <mesh
          position={[0, 0.012, 0]}
          scale={[0.034, 0.022, 0.14]}
          geometry={SHARED_BOX}
          material={materials.darkLaminate}
          raycast={noopRaycast}
          castShadow
        />
        {/* Ear & mouth cups */}
        <mesh
          position={[0, 0.004, -0.074]}
          scale={[0.048, 0.034, 0.048]}
          geometry={SHARED_BOX}
          material={materials.darkLaminate}
          raycast={noopRaycast}
          castShadow
        />
        <mesh
          position={[0, 0.004, 0.074]}
          scale={[0.048, 0.034, 0.048]}
          geometry={SHARED_BOX}
          material={materials.darkLaminate}
          raycast={noopRaycast}
          castShadow
        />
      </group>

      {/* Invisible slightly expanded raycast target for effortless picking */}
      {onInteract && (
        <mesh
          position={[0, 0.06, 0]}
          scale={[0.28, 0.16, 0.28]}
          geometry={SHARED_BOX}
          material={SHARED_HIT_PROXY_MAT}
        />
      )}
    </group>
  );
}

export interface OfficePrinterCopierProps extends ElectronicsBaseProps {
  id?: string;
  label?: string;
  onInteract?: () => void;
}

/**
 * Freestanding corporate laser printer / multifunction copier (MERIDIAN MFP-4400)
 * pivoted bottom-center (y = 0), front facing +Z. Ready for Phase 6 Phantom Printer Job.
 */
export function OfficePrinterCopier({
  materials,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  id = 'office-mfp-copier',
  label = 'Meridian MFP-4400 Network Copier',
  onInteract,
  withCollider = true,
}: OfficePrinterCopierProps) {
  const customCopier = useCustomSlotModel('office-copier');
  const interactable = useMemo<InteractableUserData | undefined>(() => {
    if (!onInteract) return undefined;
    return {
      id,
      getPrompt: () => ({
        id,
        label,
        actionText: 'Inspect Print Queue',
      }),
      onInteract,
    };
  }, [id, label, onInteract]);

  if (customCopier) {
    return (
      <group
        position={position}
        rotation={rotation}
        userData={interactable ? { interactable } : undefined}
      >
        <CustomGlbModelRenderer record={customCopier} positionOverride={[0, 0, 0]} rotationYOverride={0} />
        {onInteract && (
          <mesh
            position={[0, 0.54, 0]}
            scale={[0.72, 1.08, 0.66]}
            geometry={SHARED_BOX}
            material={SHARED_HIT_PROXY_MAT}
          />
        )}
        {withCollider && (
          <RigidBody type="fixed" colliders={false}>
            <CuboidCollider args={[0.36, 0.54, 0.33]} position={[0, 0.54, 0]} />
          </RigidBody>
        )}
      </group>
    );
  }

  const bodyRaycast = onInteract ? undefined : noopRaycast;

  return (
    <group
      position={position}
      rotation={rotation}
      userData={interactable ? { interactable } : undefined}
    >
      {/* Rolling dark steel base plinth */}
      <mesh
        position={[0, 0.035, 0]}
        scale={[0.64, 0.07, 0.6]}
        geometry={SHARED_BOX}
        material={materials.baseboard}
        raycast={noopRaycast}
      />
      {/* Lower dual-tray paper feeder cabinet */}
      <mesh
        position={[0, 0.34, 0]}
        scale={[0.66, 0.54, 0.62]}
        geometry={SHARED_BOX}
        material={materials.crtBeige}
        raycast={bodyRaycast}
        castShadow
        receiveShadow
      />
      {/* Two pull-out paper tray faces + brushed handles */}
      {[0.21, 0.45].map((ty, idx) => (
        <group key={idx} position={[0, ty, 0.314]}>
          <mesh
            scale={[0.56, 0.2, 0.014]}
            geometry={SHARED_BOX}
            material={materials.switchPlastic}
            raycast={noopRaycast}
          />
          <mesh
            position={[0, 0.04, 0.014]}
            scale={[0.16, 0.022, 0.018]}
            geometry={SHARED_BOX}
            material={materials.darkSteel}
            raycast={noopRaycast}
          />
        </group>
      ))}
      {/* Main laser engine upper housing */}
      <mesh
        position={[0, 0.78, -0.02]}
        scale={[0.68, 0.34, 0.58]}
        geometry={SHARED_BOX}
        material={materials.switchPlastic}
        raycast={bodyRaycast}
        castShadow
        receiveShadow
      />
      {/* Recessed dark output tray alcove + resting printed sheet */}
      <mesh
        position={[-0.06, 0.82, 0.2]}
        scale={[0.42, 0.14, 0.22]}
        geometry={SHARED_BOX}
        material={materials.darkLaminate}
        raycast={noopRaycast}
      />
      <mesh
        position={[-0.06, 0.765, 0.22]}
        rotation={[0.04, 0.05, 0]}
        scale={[0.21, 0.006, 0.28]}
        geometry={SHARED_BOX}
        material={materials.memoPaper}
        raycast={noopRaycast}
      />
      {/* Hinged top ADF document scanner platen */}
      <mesh
        position={[0, 0.99, -0.03]}
        scale={[0.68, 0.075, 0.56]}
        geometry={SHARED_BOX}
        material={materials.crtBeige}
        raycast={bodyRaycast}
        castShadow
      />
      <mesh
        position={[0.06, 1.045, -0.05]}
        scale={[0.44, 0.04, 0.36]}
        geometry={SHARED_BOX}
        material={materials.darkSteel}
        raycast={noopRaycast}
      />
      {/* Angled front operator control panel with backlit LCD texture */}
      <group position={[0.15, 0.96, 0.285]} rotation={[-0.45, 0, 0]}>
        <mesh
          scale={[0.32, 0.03, 0.14]}
          geometry={SHARED_BOX}
          material={materials.darkSteel}
          raycast={bodyRaycast}
          castShadow
        />
        <mesh
          position={[0, 0.017, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[0.29, 0.115, 1]}
          geometry={SHARED_PLANE}
          material={materials.printerPanel}
          raycast={noopRaycast}
        />
      </group>
      {/* Side bypass tray folded flat */}
      <mesh
        position={[-0.355, 0.68, 0]}
        scale={[0.03, 0.24, 0.36]}
        geometry={SHARED_BOX}
        material={materials.darkSteel}
        raycast={noopRaycast}
      />

      {withCollider && (
        <RigidBody type="fixed" colliders={false}>
          <CuboidCollider args={[0.36, 0.54, 0.33]} position={[0, 0.54, 0]} />
        </RigidBody>
      )}
    </group>
  );
}

export interface WhiteboardProps extends ElectronicsBaseProps {
  width?: number;
  height?: number;
}

/**
 * Wall-mounted corporate aluminum-framed dry-erase whiteboard facing +Z.
 * Includes full-length marker tray, 3 colored markers, and felt eraser block.
 */
export function WhiteboardModule({
  materials,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  width = 1.44,
  height = 0.96,
}: WhiteboardProps) {
  return (
    <group position={position} rotation={rotation}>
      {/* Brushed aluminum outer frame */}
      <mesh
        position={[0, 0, 0.012]}
        scale={[width, height, 0.024]}
        geometry={SHARED_BOX}
        material={materials.brushedAluminum}
        raycast={noopRaycast}
        castShadow
      />
      {/* Glossy melamine dry-erase face */}
      <mesh
        position={[0, 0, 0.026]}
        scale={[width - 0.06, height - 0.06, 1]}
        geometry={SHARED_PLANE}
        material={materials.whiteboardFace}
        raycast={noopRaycast}
      />
      {/* Bottom extruded aluminum marker tray */}
      <mesh
        position={[0, -height / 2 + 0.008, 0.05]}
        scale={[width - 0.12, 0.018, 0.065]}
        geometry={SHARED_BOX}
        material={materials.brushedAluminum}
        raycast={noopRaycast}
        castShadow
      />
      {/* Felt dry-erase eraser block */}
      <mesh
        position={[-0.34, -height / 2 + 0.032, 0.055]}
        scale={[0.12, 0.034, 0.044]}
        geometry={SHARED_BOX}
        material={materials.darkSteel}
        raycast={noopRaycast}
      />
      {/* Three dry-erase markers (blue, black, red) */}
      {[
        { x: 0.08, mat: MARKER_BLUE_MAT },
        { x: 0.24, mat: MARKER_BLACK_MAT },
        { x: 0.4, mat: MARKER_RED_MAT },
      ].map((m, idx) => (
        <mesh
          key={idx}
          position={[m.x, -height / 2 + 0.026, 0.056]}
          rotation={[0, 0, Math.PI / 2]}
          scale={[0.008, 0.12, 0.008]}
          geometry={SHARED_CYL_8}
          material={m.mat}
          raycast={noopRaycast}
        />
      ))}
    </group>
  );
}

/**
 * Wall-mounted glass-fronted corporate Floor 14 building directory board facing +Z.
 */
export function WallDirectoryBoard({
  materials,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
}: ElectronicsBaseProps) {
  return (
    <group position={position} rotation={rotation}>
      {/* Deep dark steel cabinet box */}
      <mesh
        position={[0, 0, 0.024]}
        scale={[0.82, 0.96, 0.048]}
        geometry={SHARED_BOX}
        material={materials.darkSteel}
        raycast={noopRaycast}
        castShadow
      />
      {/* Brushed aluminum outer bezel */}
      <mesh
        position={[0, 0, 0.05]}
        scale={[0.84, 0.98, 0.012]}
        geometry={SHARED_BOX}
        material={materials.brushedAluminum}
        raycast={noopRaycast}
      />
      {/* Grooved felt directory backing with suite listings */}
      <mesh
        position={[0, 0, 0.058]}
        scale={[0.74, 0.88, 1]}
        geometry={SHARED_PLANE}
        material={materials.directoryBoardFace}
        raycast={noopRaycast}
      />
      {/* Protective glass glazing pane */}
      <mesh
        position={[0, 0, 0.064]}
        scale={[0.76, 0.9, 1]}
        geometry={SHARED_PLANE}
        material={materials.observationGlass}
        raycast={noopRaycast}
      />
    </group>
  );
}

export interface RestrictedDossierProps extends ElectronicsBaseProps {
  id?: string;
  label?: string;
  onRead?: () => void;
}

/**
 * Inspectable restricted personnel dossier (#407 — M. Hale) resting atop Closet 14-U's spare
 * filing cabinet. Pivoted bottom-center (y = 0) as an 8-part composite procedural prop:
 * manila jacket with CONFIDENTIAL stamp, raised index tab, crimson classification band,
 * fanned incident report pages, hoarfrost rime corner patch, recovered #407 laminated ID card,
 * brushed metal alligator clip, and woven lanyard tail.
 */
export function RestrictedDossierProp({
  materials,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  id = 'hale-personnel-dossier-407',
  label = 'Sealed Personnel File (#407 — M. Hale)',
  onRead,
}: RestrictedDossierProps) {
  const customSuite = useMemo(() => {
    // 1. Manila folder cover texture with crimson RESTRICTED stamp & Suite 1408 file code
    const folderCanvas = document.createElement('canvas');
    folderCanvas.width = 256;
    folderCanvas.height = 320;
    const fCtx = folderCanvas.getContext('2d');
    if (fCtx) {
      fCtx.fillStyle = '#c4ab7d';
      fCtx.fillRect(0, 0, 256, 320);

      // Subtle paper fiber mottling
      for (let i = 0; i < 420; i++) {
        const px = (i * 73) % 256;
        const py = (i * 137) % 320;
        fCtx.fillStyle = i % 2 === 0 ? 'rgba(92,74,46,0.08)' : 'rgba(255,248,230,0.08)';
        fCtx.fillRect(px, py, 3, 2);
      }

      // Faint frost stain creeping across bottom-right corner
      const frostGrad = fCtx.createRadialGradient(236, 292, 6, 224, 282, 118);
      frostGrad.addColorStop(0, 'rgba(218, 240, 252, 0.72)');
      frostGrad.addColorStop(0.55, 'rgba(182, 218, 240, 0.28)');
      frostGrad.addColorStop(1, 'rgba(196, 171, 125, 0)');
      fCtx.fillStyle = frostGrad;
      fCtx.fillRect(90, 160, 166, 160);

      // Header rule & file index block
      fCtx.fillStyle = '#2d2822';
      fCtx.font = 'bold 13px monospace';
      fCtx.fillText('MARC-HR-CONF-0407', 22, 42);
      fCtx.font = '11px monospace';
      fCtx.fillStyle = '#473f35';
      fCtx.fillText('HALE, MARCUS — BADGE #407', 22, 60);
      fCtx.fillText('SUITE 1408 COLD VAULT INCIDENT', 22, 76);

      fCtx.strokeStyle = 'rgba(45,40,34,0.35)';
      fCtx.lineWidth = 1.5;
      fCtx.beginPath();
      fCtx.moveTo(20, 88);
      fCtx.lineTo(234, 88);
      fCtx.stroke();

      // Angled red RESTRICTED containment stamp
      fCtx.save();
      fCtx.translate(126, 166);
      fCtx.rotate(-0.16);
      fCtx.strokeStyle = '#8f241e';
      fCtx.lineWidth = 3.5;
      fCtx.strokeRect(-86, -24, 172, 48);
      fCtx.fillStyle = '#8f241e';
      fCtx.font = 'bold 21px sans-serif';
      fCtx.textAlign = 'center';
      fCtx.fillText('RESTRICTED', 0, 2);
      fCtx.font = 'bold 10px monospace';
      fCtx.fillText('DO NOT LOG ON CH-04', 0, 16);
      fCtx.restore();
    }

    const folderTex = new THREE.CanvasTexture(folderCanvas);
    folderTex.colorSpace = THREE.SRGBColorSpace;

    const folderMat = new THREE.MeshStandardMaterial({
      map: folderTex,
      roughness: 0.84,
      metalness: 0.02,
    });

    // 2. Laminated #407 Meridian Security ID badge texture
    const badgeCanvas = document.createElement('canvas');
    badgeCanvas.width = 128;
    badgeCanvas.height = 192;
    const bCtx = badgeCanvas.getContext('2d');
    if (bCtx) {
      bCtx.fillStyle = '#dce4ea';
      bCtx.fillRect(0, 0, 128, 192);
      bCtx.fillStyle = '#182b3d';
      bCtx.fillRect(0, 0, 128, 34);
      bCtx.fillStyle = '#d99b38';
      bCtx.fillRect(0, 34, 128, 5);

      bCtx.fillStyle = '#e8eef2';
      bCtx.font = 'bold 12px sans-serif';
      bCtx.fillText('MERIDIAN CORP', 12, 22);

      // Muted monochrome officer portrait silhouette
      bCtx.fillStyle = '#7f8c96';
      bCtx.fillRect(14, 48, 44, 54);
      bCtx.fillStyle = '#252d34';
      bCtx.beginPath();
      bCtx.arc(36, 67, 10, 0, Math.PI * 2);
      bCtx.fill();
      bCtx.fillRect(21, 80, 30, 22);

      // Badge number #407 & surname
      bCtx.fillStyle = '#151b20';
      bCtx.font = 'bold 20px monospace';
      bCtx.fillText('#407', 64, 72);
      bCtx.font = 'bold 11px monospace';
      bCtx.fillText('HALE, M.', 64, 90);
      bCtx.fillStyle = '#8f241e';
      bCtx.font = 'bold 10px monospace';
      bCtx.fillText('NIGHT SEC · F14', 14, 122);

      // Barcode stripes
      bCtx.fillStyle = '#1b2024';
      for (let x = 14; x < 112; x += 5) {
        const w = (x * 7) % 3 === 0 ? 3 : 1.5;
        bCtx.fillRect(x, 146, w, 26);
      }
    }

    const badgeTex = new THREE.CanvasTexture(badgeCanvas);
    badgeTex.colorSpace = THREE.SRGBColorSpace;

    const badgeMat = new THREE.MeshStandardMaterial({
      map: badgeTex,
      roughness: 0.22,
      metalness: 0.08,
    });

    const frostCornerMat = new THREE.MeshStandardMaterial({
      color: '#cfe8f7',
      emissive: new THREE.Color('#7cb8dc'),
      emissiveIntensity: 0.16,
      roughness: 0.32,
      metalness: 0.12,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
    });

    return {
      folderMat,
      badgeMat,
      frostCornerMat,
      dispose: () => {
        folderTex.dispose();
        badgeTex.dispose();
        folderMat.dispose();
        badgeMat.dispose();
        frostCornerMat.dispose();
      },
    };
  }, []);

  useEffect(() => {
    return () => {
      customSuite.dispose();
    };
  }, [customSuite]);

  const interactable = useMemo<InteractableUserData | undefined>(() => {
    if (!onRead) return undefined;
    return {
      id,
      getPrompt: () => ({
        id,
        label,
        actionText: 'Read Restricted Dossier',
        detailText: 'CONFIDENTIAL #407',
      }),
      onInteract: onRead,
    };
  }, [id, label, onRead]);

  return (
    <group
      position={position}
      rotation={rotation}
      userData={interactable ? { interactable } : undefined}
    >
      {/* 1. Lower heavy manila back leaf */}
      <mesh
        position={[0, 0.003, 0]}
        scale={[0.255, 0.006, 0.335]}
        geometry={SHARED_BOX}
        material={materials.bankerBoxLid}
        raycast={noopRaycast}
        castShadow
        receiveShadow
      />

      {/* 2. Raised top manila index tab */}
      <mesh
        position={[-0.068, 0.004, -0.176]}
        scale={[0.105, 0.005, 0.022]}
        geometry={SHARED_BOX}
        material={materials.bankerBoxLid}
        raycast={noopRaycast}
      />

      {/* 3. Fanned internal typed incident report sheets */}
      <mesh
        position={[0.008, 0.008, 0.004]}
        rotation={[0, 0.045, 0]}
        scale={[0.236, 0.005, 0.312]}
        geometry={SHARED_BOX}
        material={materials.memoPaper}
        raycast={noopRaycast}
      />
      <mesh
        position={[-0.005, 0.011, -0.003]}
        rotation={[0, -0.03, 0]}
        scale={[0.234, 0.004, 0.31]}
        geometry={SHARED_BOX}
        material={materials.paperWhite}
        raycast={noopRaycast}
      />

      {/* 4. Stamped upper manila cover leaf */}
      <mesh
        position={[0, 0.015, 0.002]}
        rotation={[0, 0.012, 0]}
        scale={[0.248, 0.005, 0.328]}
        geometry={SHARED_BOX}
        material={customSuite.folderMat}
        castShadow
        receiveShadow
      />

      {/* 5. Crimson RESTRICTED spine classification band */}
      <mesh
        position={[-0.116, 0.016, 0.002]}
        scale={[0.018, 0.006, 0.329]}
        geometry={SHARED_BOX}
        material={materials.fireRed}
        raycast={noopRaycast}
      />

      {/* 6. Crystalline hoarfrost rime patch clinging to folder corner */}
      <mesh
        position={[0.082, 0.0185, 0.114]}
        rotation={[-Math.PI / 2, 0, 0.24]}
        scale={[0.086, 0.096, 1]}
        geometry={SHARED_PLANE}
        material={customSuite.frostCornerMat}
        raycast={noopRaycast}
      />

      {/* 7. Recovered laminated #407 M. Hale ID badge + brushed metal clip */}
      <group position={[0.046, 0.021, -0.036]} rotation={[0, -0.28, 0]}>
        <mesh
          scale={[0.064, 0.003, 0.094]}
          geometry={SHARED_BOX}
          material={customSuite.badgeMat}
          raycast={noopRaycast}
          castShadow
        />
        <mesh
          position={[0, 0.003, -0.048]}
          scale={[0.018, 0.005, 0.014]}
          geometry={SHARED_BOX}
          material={materials.brushedAluminum}
          raycast={noopRaycast}
        />
        {/* 8. Dark woven security lanyard strap tail */}
        <mesh
          position={[-0.028, -0.001, -0.078]}
          rotation={[0, 0.42, 0]}
          scale={[0.014, 0.003, 0.075]}
          geometry={SHARED_BOX}
          material={materials.chairFabric}
          raycast={noopRaycast}
        />
      </group>

      {/* Invisible expanded raycast hit volume for effortless [E] / touch inspection */}
      {onRead && (
        <mesh
          position={[0, 0.045, 0]}
          scale={[0.36, 0.11, 0.42]}
          geometry={SHARED_BOX}
          material={SHARED_HIT_PROXY_MAT}
        />
      )}
    </group>
  );
}
