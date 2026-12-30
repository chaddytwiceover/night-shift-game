import {
  DOOR_CLEAR_HEIGHT,
  DOOR_CLEAR_WIDTH,
  PARTITION_THICKNESS,
  type ArchitectureKit,
} from './constants';
import { ThresholdStrip } from './FloorModule';

export interface DoorFrameModuleProps {
  kit: ArchitectureKit;
  /** Bottom-center anchor of doorway opening at y=0 */
  position: [number, number, number];
  rotationY?: number;
  clearWidth?: number;
  clearHeight?: number;
  wallThickness?: number;
  withThreshold?: boolean;
  /** Show subtle anodized room placard beside strike jamb */
  withSidePlacard?: boolean;
}

/**
 * Reusable commercial hollow-metal steel door frame with jamb posts,
 * top lintel, recessed door-stop rebates, dual-face casing trim,
 * and optional brushed aluminum threshold strip.
 */
export function DoorFrameModule({
  kit,
  position,
  rotationY = 0,
  clearWidth = DOOR_CLEAR_WIDTH,
  clearHeight = DOOR_CLEAR_HEIGHT,
  wallThickness = PARTITION_THICKNESS,
  withThreshold = true,
  withSidePlacard = false,
}: DoorFrameModuleProps) {
  const jambW = 0.05;
  const frameDepth = wallThickness + 0.03;
  const casingDepth = frameDepth + 0.022;
  const halfClearW = clearWidth / 2;

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Left jamb */}
      <mesh
        position={[-halfClearW + jambW / 2, clearHeight / 2, 0]}
        scale={[jambW, clearHeight, frameDepth]}
        geometry={kit.geo.unitBox}
        material={kit.materials.darkSteel}
        castShadow
        receiveShadow
      />
      {/* Right jamb */}
      <mesh
        position={[halfClearW - jambW / 2, clearHeight / 2, 0]}
        scale={[jambW, clearHeight, frameDepth]}
        geometry={kit.geo.unitBox}
        material={kit.materials.darkSteel}
        castShadow
        receiveShadow
      />
      {/* Top lintel jamb */}
      <mesh
        position={[0, clearHeight - 0.025, 0]}
        scale={[clearWidth, 0.05, frameDepth]}
        geometry={kit.geo.unitBox}
        material={kit.materials.darkSteel}
        castShadow
        receiveShadow
      />

      {/* Recessed door-stop rebate strips along interior perimeter */}
      <mesh
        position={[-halfClearW + jambW + 0.008, clearHeight / 2, -0.028]}
        scale={[0.016, clearHeight - 0.04, 0.02]}
        geometry={kit.geo.unitBox}
        material={kit.materials.baseboard}
      />
      <mesh
        position={[halfClearW - jambW - 0.008, clearHeight / 2, -0.028]}
        scale={[0.016, clearHeight - 0.04, 0.02]}
        geometry={kit.geo.unitBox}
        material={kit.materials.baseboard}
      />
      <mesh
        position={[0, clearHeight - 0.056, -0.028]}
        scale={[clearWidth - jambW * 2, 0.016, 0.02]}
        geometry={kit.geo.unitBox}
        material={kit.materials.baseboard}
      />

      {/* Outer casing flange strips framing both faces of the wall opening */}
      {[-1, 1].map((faceSign) => {
        const z = faceSign * (casingDepth / 2 - 0.006);
        return (
          <group key={`cas-${faceSign}`}>
            <mesh
              position={[-halfClearW - 0.012, clearHeight / 2, z]}
              scale={[0.036, clearHeight + 0.03, 0.012]}
              geometry={kit.geo.unitBox}
              material={kit.materials.darkSteel}
            />
            <mesh
              position={[halfClearW + 0.012, clearHeight / 2, z]}
              scale={[0.036, clearHeight + 0.03, 0.012]}
              geometry={kit.geo.unitBox}
              material={kit.materials.darkSteel}
            />
            <mesh
              position={[0, clearHeight + 0.015, z]}
              scale={[clearWidth + 0.06, 0.038, 0.012]}
              geometry={kit.geo.unitBox}
              material={kit.materials.darkSteel}
            />
          </group>
        );
      })}

      {/* Optional brushed aluminum room number placard beside frame */}
      {withSidePlacard && (
        <mesh
          position={[halfClearW + 0.14, 1.54, wallThickness / 2 + 0.008]}
          scale={[0.16, 0.09, 0.012]}
          geometry={kit.geo.unitBox}
          material={kit.materials.brushedAluminum}
        />
      )}

      {/* Brushed aluminum threshold floor strip */}
      {withThreshold && (
        <ThresholdStrip
          kit={kit}
          position={[0, 0, 0]}
          length={clearWidth + 0.04}
          width={wallThickness + 0.02}
        />
      )}
    </group>
  );
}
