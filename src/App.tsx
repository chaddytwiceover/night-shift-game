import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { Physics } from '@react-three/rapier';
import { CustomModelsDrawer } from './components/CustomModelsDrawer';
import { EndingOverlay } from './components/EndingOverlay';
import { GameHud } from './components/GameHud';
import { MemoModal } from './components/MemoModal';
import { PauseSettingsModal } from './components/PauseSettingsModal';
import { PerfOverlay } from './components/PerfOverlay';
import { RadioModal } from './components/RadioModal';
import { ShiftLogModal } from './components/ShiftLogModal';
import { TitleOverlay } from './components/TitleOverlay';
import { TouchControls } from './components/TouchControls';
import { WebGLErrorBoundary } from './components/WebGLErrorBoundary';
import { EnvironmentSetup } from './scene/EnvironmentSetup';
import { FirstPersonController } from './scene/FirstPersonController';
import { SecuritySliceEnvironment } from './scene/SecuritySliceEnvironment';
import { useGameStore } from './state/useGameStore';
import { detectWebGLCapabilities } from './utils/webgl';

export default function App() {
  const mode = useGameStore((s) => s.mode);
  const fov = useGameStore((s) => s.settings.fov);
  const touchControls = useGameStore((s) => s.settings.touchControls);
  const hydrateFromStorage = useGameStore((s) => s.hydrateFromStorage);

  const canvasElRef = useRef<HTMLCanvasElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const caps = useMemo(() => detectWebGLCapabilities(), []);

  useEffect(() => {
    void hydrateFromStorage();
  }, [hydrateFromStorage]);

  const requestPointerLock = useCallback(() => {
    if (useGameStore.getState().settings.touchControls) return;
    const el = canvasElRef.current;
    if (!el || typeof el.requestPointerLock !== 'function') return;
    try {
      const maybePromise = el.requestPointerLock() as unknown as Promise<void> | undefined;
      if (maybePromise && typeof maybePromise.catch === 'function') {
        maybePromise.catch(() => {
          // Pointer lock can be cancelled by user or iframe focus state; HUD keeps a click button ready.
        });
      }
    } catch {
      // Safe no-op if browser blocks pointer lock outside gesture
    }
  }, []);

  const handleCanvasCreated = useCallback((state: { gl: THREE.WebGLRenderer }) => {
    const dom = state.gl.domElement;
    canvasElRef.current = dom;

    const onLost = (event: Event) => {
      event.preventDefault();
      setContextLost(true);
    };
    const onRestored = () => {
      setContextLost(false);
    };

    dom.addEventListener('webglcontextlost', onLost, false);
    dom.addEventListener('webglcontextrestored', onRestored, false);
  }, []);

  if (!caps.supported) {
    return (
      <div className="flex h-[100dvh] w-[100dvw] items-center justify-center bg-[#0B0D0F] p-6 text-[#E6E8EA]">
        <div className="max-w-md border border-white/15 bg-[#12161B] p-8">
          <p className="font-mono text-xs text-[#9AA3AD]">Meridian Floor 14 · WebGL Required</p>
          <h1 className="mt-2 font-[var(--font-display)] text-3xl font-bold">
            WebGL Context Unavailable
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#9AA3AD]">
            NIGHT SHIFT: The Last Employee requires hardware or software WebGL2 support to render
            Floor 14 in real time. Enable WebGL in your browser settings and reload.
          </p>
        </div>
      </div>
    );
  }

  return (
    <WebGLErrorBoundary>
      <div
        className="relative h-[100dvh] w-[100dvw] overflow-hidden bg-[#07090B]"
        onPointerDown={(e) => {
          if (e.pointerType === 'touch' && !useGameStore.getState().settings.touchControls) {
            useGameStore.getState().updateSettings({ touchControls: true });
          }
        }}
      >
        {/* Full-viewport 3D R3F + Rapier Canvas */}
        <div
          className="touch-gameplay-surface h-full w-full"
          onClick={() => {
            const st = useGameStore.getState();
            if (st.mode === 'playing' && !st.settings.touchControls && !document.pointerLockElement) {
              requestPointerLock();
            }
          }}
        >
          <Canvas
            shadows={!caps.isSoftwareGl}
            dpr={caps.isSoftwareGl ? 1 : touchControls ? [1, 1.5] : [1, 2]}
            gl={{
              antialias: !caps.isSoftwareGl,
              powerPreference: 'high-performance',
              toneMapping: THREE.ACESFilmicToneMapping,
            }}
            camera={{
              fov,
              near: 0.08,
              far: 38,
              position: [-1.35, 1.56, 1.65],
            }}
            onCreated={handleCanvasCreated}
          >
            <EnvironmentSetup />
            <Suspense fallback={null}>
              <Physics gravity={[0, -18, 0]} timeStep="vary" paused={mode !== 'playing'}>
                <FirstPersonController isSoftwareGl={caps.isSoftwareGl} />
                <SecuritySliceEnvironment isSoftwareGl={caps.isSoftwareGl} />
              </Physics>
            </Suspense>
          </Canvas>
        </div>

        {/* Semantic DOM HUD, Touch Controls & Overlays */}
        <GameHud onRequestPointerLock={requestPointerLock} />
        <TouchControls />
        <PerfOverlay />

        {mode === 'title' && <TitleOverlay onEnterPlay={requestPointerLock} />}
        {mode === 'paused' && <PauseSettingsModal onResumePlay={requestPointerLock} />}
        {mode === 'models' && <CustomModelsDrawer onResumePlay={requestPointerLock} />}
        {mode === 'inspecting' && <MemoModal onCloseReturnToPlay={requestPointerLock} />}
        {mode === 'radio' && <RadioModal onCloseReturnToPlay={requestPointerLock} />}
        {mode === 'log' && <ShiftLogModal onCloseReturnToPlay={requestPointerLock} />}
        {mode === 'ending' && <EndingOverlay onContinueExploring={requestPointerLock} />}

        {contextLost && (
          <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#080A0C]/95 p-6 text-[#E6E8EA]">
            <div className="max-w-sm border border-white/15 bg-[#12161B] p-6">
              <h2 className="font-[var(--font-display)] text-2xl font-semibold">
                Graphics Context Paused
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-[#9AA3AD]">
                The browser temporarily reclaimed the WebGL context. Waiting for automatic recovery
                or reload to continue your shift.
              </p>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="mt-4 min-h-[44px] bg-[#D99B38] px-4 py-2 text-xs font-semibold text-[#0B0D0F]"
              >
                Reload
              </button>
            </div>
          </div>
        )}
      </div>
    </WebGLErrorBoundary>
  );
}
