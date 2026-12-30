import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { useGameStore } from '../state/useGameStore';

/**
 * Configures procedural RoomEnvironment IBL reflections, dark atmospheric fog,
 * tone mapping, upfront shader compilation, and on-demand WebGL performance telemetry.
 */
export function EnvironmentSetup() {
  const { gl, scene, camera } = useThree();

  const frameCountRef = useRef(0);
  const accumTimeRef = useRef(0);

  useEffect(() => {
    gl.outputColorSpace = THREE.SRGBColorSpace;
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.05;

    const pmrem = new THREE.PMREMGenerator(gl);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.24;
    roomEnv.dispose();
    pmrem.dispose();

    scene.background = new THREE.Color('#07090b');
    scene.fog = new THREE.FogExp2('#07090b', 0.052);

    // Pre-warm all PBR shaders on hardware GPUs right after scene tree commits
    let compileFrame = 0;
    if (!useGameStore.getState().perf.isSoftwareGl) {
      compileFrame = window.requestAnimationFrame(() => {
        gl.compile(scene, camera);
      });
    }

    return () => {
      if (compileFrame) {
        window.cancelAnimationFrame(compileFrame);
      }
      scene.environment = null;
      envTarget.dispose();
    };
  }, [gl, scene, camera]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.25);
    frameCountRef.current += 1;
    accumTimeRef.current += dt;

    if (accumTimeRef.current >= 0.3) {
      const st = useGameStore.getState();
      if (st.settings.showPerfHud) {
        const fps = Math.round(frameCountRef.current / accumTimeRef.current);
        const frameTimeMs = Number(
          ((accumTimeRef.current / frameCountRef.current) * 1000).toFixed(1),
        );
        st.updatePerfMetrics({
          fps,
          frameTimeMs,
          drawCalls: gl.info.render.calls,
          triangles: gl.info.render.triangles,
          geometries: gl.info.memory.geometries,
          textures: gl.info.memory.textures,
        });
      }
      frameCountRef.current = 0;
      accumTimeRef.current = 0;
    }
  });

  return null;
}
