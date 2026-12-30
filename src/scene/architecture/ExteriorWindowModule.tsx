import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { noopRaycast } from '../../three/sharedPropAssets';
import {
  BASEBOARD_HEIGHT,
  CROWN_TRIM_HEIGHT,
  FLOOR_HEIGHT,
  WALL_THICKNESS,
  resolveWallMaterial,
  type ArchitectureKit,
  type WallFinish,
} from './constants';

export interface ExteriorWindowModuleProps {
  kit: ArchitectureKit;
  /** Bottom-center anchor of window bay at y=0. Local +Z faces interior; local -Z faces exterior night skyline. */
  position: [number, number, number];
  rotationY?: number;
  /** Total bay width along local X */
  width?: number;
  /** Full floor-to-ceiling height */
  height?: number;
  /** Wall depth along local Z */
  thickness?: number;
  sillHeight?: number;
  headHeight?: number;
  /** Number of vertical glazed curtain-wall panes (2 or 3) */
  panes?: number;
  /** Portion of top opening covered by lowered/bunched venetian blind slats (0 = none, 0.35 = upper third) */
  blindDropRatio?: number;
  finish?: WallFinish;
  withBaseboard?: boolean;
  withCrownTrim?: boolean;
}

const _dummy = new THREE.Object3D();

/**
 * Recessed Floor 14 exterior office curtain-wall window bay.
 * Features drywall return jambs, a deep laminate interior windowsill,
 * anodized aluminum mullions and transom bar, instanced venetian blind slats,
 * reflective night glass, and a recessed nocturnal high-rise skyline backdrop.
 */
export function ExteriorWindowModule({
  kit,
  position,
  rotationY = 0,
  width = 2.6,
  height = FLOOR_HEIGHT,
  thickness = WALL_THICKNESS,
  sillHeight = 0.88,
  headHeight = 2.34,
  panes = 2,
  blindDropRatio = 0.28,
  finish = 'drywall',
  withBaseboard = true,
  withCrownTrim = true,
}: ExteriorWindowModuleProps) {
  const blindMeshRef = useRef<THREE.InstancedMesh | null>(null);

  const wallMat = resolveWallMaterial(kit, finish);
  const jambW = 0.14;
  const openW = Math.max(0.6, width - jambW * 2);
  const openH = Math.max(0.6, headHeight - sillHeight);
  const openCenterY = sillHeight + openH / 2;
  const headerH = Math.max(0.05, height - headHeight);
  const halfT = thickness / 2;

  const sillWallGeo = useMemo(
    () => kit.geo.getWorldUVBox(width, sillHeight, thickness, 2.85),
    [kit.geo, width, sillHeight, thickness],
  );
  const headWallGeo = useMemo(
    () => kit.geo.getWorldUVBox(width, headerH, thickness, 2.85),
    [kit.geo, width, headerH, thickness],
  );
  const jambGeo = useMemo(
    () => kit.geo.getWorldUVBox(jambW, openH, thickness, 2.85),
    [kit.geo, jambW, openH, thickness],
  );

  // Compute instanced venetian blind slats in upper section of window opening
  const slatOffsetsY = useMemo(() => {
    if (blindDropRatio <= 0.02) return [];
    const dropMeters = openH * Math.min(0.85, blindDropRatio);
    const pitch = 0.036;
    const count = Math.max(2, Math.floor(dropMeters / pitch));
    const list: number[] = [];
    for (let i = 0; i < count; i++) {
      list.push(headHeight - 0.055 - i * pitch);
    }
    return list;
  }, [openH, headHeight, blindDropRatio]);

  useEffect(() => {
    const mesh = blindMeshRef.current;
    if (!mesh || slatOffsetsY.length === 0) return;
    for (let i = 0; i < slatOffsetsY.length; i++) {
      _dummy.position.set(0, slatOffsetsY[i], halfT - 0.055);
      _dummy.rotation.set(0.32, 0, 0);
      _dummy.scale.set(openW - 0.06, 0.004, 0.028);
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [slatOffsetsY, halfT, openW]);

  // Vertical mullion X positions
  const mullionXs = useMemo(() => {
    const xs: number[] = [];
    const clampedPanes = Math.max(1, Math.min(4, Math.round(panes)));
    for (let i = 0; i <= clampedPanes; i++) {
      xs.push(-openW / 2 + (openW * i) / clampedPanes);
    }
    return xs;
  }, [openW, panes]);

  const transomY = sillHeight + openH * 0.74;

  return (
    <RigidBody type="fixed" colliders={false} position={position} rotation={[0, rotationY, 0]}>
      {/* Single simplified solid window-wall collider */}
      <CuboidCollider args={[width / 2, height / 2, halfT]} position={[0, height / 2, 0]} />

      {/* Lower sill kneewall */}
      <mesh
        position={[0, sillHeight / 2, 0]}
        geometry={sillWallGeo}
        material={wallMat}
        receiveShadow
        raycast={noopRaycast}
      />

      {/* Upper header wall */}
      <mesh
        position={[0, headHeight + headerH / 2, 0]}
        geometry={headWallGeo}
        material={wallMat}
        receiveShadow
        raycast={noopRaycast}
      />

      {/* Left & right drywall return jamb piers */}
      <mesh
        position={[-(width / 2 - jambW / 2), openCenterY, 0]}
        geometry={jambGeo}
        material={wallMat}
        receiveShadow
        raycast={noopRaycast}
      />
      <mesh
        position={[width / 2 - jambW / 2, openCenterY, 0]}
        geometry={jambGeo}
        material={wallMat}
        receiveShadow
        raycast={noopRaycast}
      />

      {/* Interior baseboard & crown trim */}
      {withBaseboard && (
        <mesh
          position={[0, BASEBOARD_HEIGHT / 2, halfT + 0.008]}
          scale={[width, BASEBOARD_HEIGHT, 0.016]}
          geometry={kit.geo.unitBox}
          material={kit.materials.baseboard}
          raycast={noopRaycast}
        />
      )}
      {withCrownTrim && (
        <mesh
          position={[0, height - CROWN_TRIM_HEIGHT / 2, halfT + 0.007]}
          scale={[width, CROWN_TRIM_HEIGHT, 0.014]}
          geometry={kit.geo.unitBox}
          material={kit.materials.darkSteel}
          raycast={noopRaycast}
        />
      )}

      {/* Deep interior laminate windowsill ledge protruding slightly into the room */}
      <mesh
        position={[0, sillHeight + 0.016, 0.032]}
        scale={[openW + 0.08, 0.032, thickness + 0.08]}
        geometry={kit.geo.unitBox}
        material={kit.materials.darkLaminate}
        receiveShadow
        raycast={noopRaycast}
      />

      {/* Anodized aluminum perimeter curtain-wall frame (sill track + head track + horizontal transom) */}
      <mesh
        position={[0, sillHeight + 0.044, -halfT + 0.055]}
        scale={[openW, 0.042, 0.065]}
        geometry={kit.geo.unitBox}
        material={kit.materials.darkSteel}
        raycast={noopRaycast}
      />
      <mesh
        position={[0, headHeight - 0.022, -halfT + 0.055]}
        scale={[openW, 0.044, 0.065]}
        geometry={kit.geo.unitBox}
        material={kit.materials.darkSteel}
        raycast={noopRaycast}
      />
      <mesh
        position={[0, transomY, -halfT + 0.055]}
        scale={[openW, 0.04, 0.06]}
        geometry={kit.geo.unitBox}
        material={kit.materials.brushedAluminum}
        raycast={noopRaycast}
      />

      {/* Vertical curtain-wall mullions */}
      {mullionXs.map((mx, idx) => (
        <mesh
          key={`wm-${idx}`}
          position={[mx, openCenterY, -halfT + 0.055]}
          scale={[0.048, openH, 0.068]}
          geometry={kit.geo.unitBox}
          material={kit.materials.brushedAluminum}
          raycast={noopRaycast}
        />
      ))}

      {/* Top mini-blind valance headrail + instanced venetian blind slats */}
      {slatOffsetsY.length > 0 && (
        <>
          <mesh
            position={[0, headHeight - 0.024, halfT - 0.052]}
            scale={[openW - 0.02, 0.034, 0.042]}
            geometry={kit.geo.unitBox}
            material={kit.materials.crtBeige}
            raycast={noopRaycast}
          />
          <instancedMesh
            ref={blindMeshRef}
            args={[kit.geo.unitBox, kit.materials.blindSlat, slatOffsetsY.length]}
            raycast={noopRaycast}
          />
        </>
      )}

      {/* Inner reflective low-roughness night glass pane */}
      <mesh
        position={[0, openCenterY, -halfT + 0.052]}
        scale={[openW - 0.02, openH - 0.04, 0.016]}
        geometry={kit.geo.unitBox}
        material={kit.materials.observationGlass}
        renderOrder={2}
        raycast={noopRaycast}
      />

      {/* Recessed Floor 14 nocturnal city skyline exterior backdrop behind glass */}
      <mesh
        position={[0, openCenterY, -halfT + 0.012]}
        scale={[openW - 0.02, openH - 0.02, 1]}
        geometry={kit.geo.unitPlane}
        material={kit.materials.nightSkylineBackdrop}
        raycast={noopRaycast}
      />
    </RigidBody>
  );
}
