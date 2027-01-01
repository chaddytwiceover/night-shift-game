import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useLoader, useThree } from '@react-three/fiber';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import marcusHaleGlbUrl from '../assets/models/NS_MarcusHale_407.glb?url';
import {
  CUTSCENES,
  cutsceneRuntime,
  getShotAtTime,
  type CutsceneHaleActorSpec,
} from '../data/cutscenes';
import { useGameStore } from '../state/useGameStore';

// Zero-GC scratch vectors for per-frame camera interpolation
const _pos = new THREE.Vector3();
const _fromPos = new THREE.Vector3();
const _toPos = new THREE.Vector3();
const _look = new THREE.Vector3();
const _fromLook = new THREE.Vector3();
const _toLook = new THREE.Vector3();

function smoothstep(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

interface CutsceneHaleActorProps {
  spec: CutsceneHaleActorSpec;
  elapsedRef: React.MutableRefObject<number>;
}

/**
 * Lightweight cloned instance of rigged Marcus Hale (#407) used strictly during
 * scripted cutscenes (Suite 1408 unseal & Ending B/C silhouettes).
 */
function CutsceneHaleActor({ spec, elapsedRef }: CutsceneHaleActorProps) {
  const gltf = useLoader(GLTFLoader, marcusHaleGlbUrl);
  const groupRef = useRef<THREE.Group>(null);
  const lightRef = useRef<THREE.PointLight>(null);

  const { clonedScene, materials, mixer } = useMemo(() => {
    const clone = SkeletonUtils.clone(gltf.scene);
    const mats: THREE.MeshStandardMaterial[] = [];

    clone.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.castShadow = false;
        mesh.receiveShadow = false;
        const srcMat = mesh.material;
        const cloneOne = (m: THREE.Material) => {
          const c = m.clone();
          if (c instanceof THREE.MeshStandardMaterial) {
            c.transparent = true;
            c.opacity = 0;
            c.depthWrite = true;
            mats.push(c);
          }
          return c;
        };
        mesh.material = Array.isArray(srcMat) ? srcMat.map(cloneOne) : cloneOne(srcMat);
      }
    });

    const animMixer = new THREE.AnimationMixer(clone);
    const idleClip =
      gltf.animations.find((a) => a.name.toLowerCase().includes('stalk')) ??
      gltf.animations[0];
    if (idleClip) {
      const action = animMixer.clipAction(idleClip);
      action.play();
    }

    return { clonedScene: clone, materials: mats, mixer: animMixer };
  }, [gltf]);

  useEffect(() => {
    return () => {
      mixer.stopAllAction();
      for (const m of materials) {
        m.dispose();
      }
    };
  }, [mixer, materials]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    mixer.update(dt);

    const t = elapsedRef.current;
    const fadeIn = smoothstep((t - spec.startTime) / 0.85);
    const fadeOut = 1 - smoothstep((t - (spec.endTime - 0.85)) / 0.85);
    const vis = t >= spec.startTime && t <= spec.endTime ? Math.min(fadeIn, fadeOut) : 0;
    const opacity = vis * spec.peakOpacity;

    if (groupRef.current) {
      groupRef.current.visible = opacity > 0.01;
    }
    for (const m of materials) {
      m.opacity = opacity;
    }
    if (lightRef.current) {
      lightRef.current.intensity = (spec.coldLightIntensity ?? 1.0) * vis;
    }
  });

  return (
    <group
      ref={groupRef}
      position={spec.position}
      rotation={[0, spec.rotationY, 0]}
      visible={false}
    >
      <primitive object={clonedScene} />
      <pointLight
        ref={lightRef}
        position={[0, 1.55, 0.55]}
        color="#8ec5ff"
        intensity={0}
        distance={4.2}
        decay={2}
      />
    </group>
  );
}

/**
 * In-engine real-time 3D Cutscene Director mounted inside the main R3F <Canvas>.
 * Takes exclusive camera ownership while `mode === 'cutscene'`, interpolates
 * choreographed dolly shots across the live Floor 14 geometry, and cleanly
 * restores the player's configured FOV when handing back to FirstPersonController.
 */
export function CutsceneDirector() {
  const mode = useGameStore((s) => s.mode);
  const activeCutscene = useGameStore((s) => s.activeCutscene);
  const { camera } = useThree();

  const elapsedRef = useRef(0);
  const completedRef = useRef(false);

  const def = mode === 'cutscene' && activeCutscene ? CUTSCENES[activeCutscene] : null;

  // Reset timeline whenever a new cutscene starts, and restore player FOV on exit
  useEffect(() => {
    elapsedRef.current = 0;
    completedRef.current = false;

    if (def) {
      cutsceneRuntime.activeId = def.id;
      cutsceneRuntime.elapsed = 0;
      cutsceneRuntime.totalDuration = def.totalDuration;
      cutsceneRuntime.shotIndex = 0;
    } else {
      cutsceneRuntime.activeId = null;
      cutsceneRuntime.elapsed = 0;
      const persp = camera as THREE.PerspectiveCamera;
      const targetFov = useGameStore.getState().settings.fov;
      if (Math.abs(persp.fov - targetFov) > 0.05) {
        persp.fov = targetFov;
        persp.updateProjectionMatrix();
      }
    }
  }, [def, camera]);

  useFrame((_, rawDelta) => {
    if (!def) return;
    const dt = Math.min(rawDelta, 0.05);
    elapsedRef.current += dt;
    const elapsed = elapsedRef.current;

    const { shot, shotIndex, localProgress } = getShotAtTime(def, elapsed);
    cutsceneRuntime.elapsed = Math.min(elapsed, def.totalDuration);
    cutsceneRuntime.shotIndex = shotIndex;

    const eased = smoothstep(localProgress);
    const store = useGameStore.getState();
    const driftScale = store.settings.reduceFlashing ? 0 : (shot.drift ?? 0);

    _fromPos.set(shot.fromPos[0], shot.fromPos[1], shot.fromPos[2]);
    _toPos.set(shot.toPos[0], shot.toPos[1], shot.toPos[2]);
    _pos.lerpVectors(_fromPos, _toPos, eased);

    if (driftScale > 0) {
      _pos.x += Math.sin(elapsed * 1.05) * driftScale;
      _pos.y += Math.sin(elapsed * 1.45 + 0.7) * driftScale * 0.65;
    }

    _fromLook.set(shot.fromLook[0], shot.fromLook[1], shot.fromLook[2]);
    _toLook.set(shot.toLook[0], shot.toLook[1], shot.toLook[2]);
    _look.lerpVectors(_fromLook, _toLook, eased);

    camera.position.copy(_pos);
    camera.lookAt(_look);

    const persp = camera as THREE.PerspectiveCamera;
    const fromFov = shot.fromFov ?? store.settings.fov;
    const toFov = shot.toFov ?? store.settings.fov;
    const nextFov = THREE.MathUtils.lerp(fromFov, toFov, eased);
    if (Math.abs(persp.fov - nextFov) > 0.02) {
      persp.fov = nextFov;
      persp.updateProjectionMatrix();
    }

    if (elapsed >= def.totalDuration && !completedRef.current) {
      completedRef.current = true;
      store.finishCutscene();
    }
  });

  if (!def || !def.haleActor) return null;
  return <CutsceneHaleActor spec={def.haleActor} elapsedRef={elapsedRef} />;
}
