import { useEffect, useState } from 'react';
import * as THREE from 'three';
import { Headphones } from 'lucide-react';

export interface BootProgressState {
  /** 0..1 overall readiness across GLB assets, physics mount, and WebGL shader warm-up */
  progress: number;
  /** Human-readable current boot step */
  stageLabel: string;
  /** Loaded / total asset count from THREE.DefaultLoadingManager */
  itemsLoaded: number;
  itemsTotal: number;
  /** True once 3D scene has compiled shaders and rendered initial warm frames */
  sceneReady: boolean;
}

interface BootLoadingScreenProps {
  bootState: BootProgressState;
  onFadeComplete: () => void;
}

/**
 * Production-grade PC/Mobile boot loader styled after Meridian SEC-OS v2.14.
 * Stays opaque until GLB assets, Rapier physics, procedural PBR textures, and initial
 * WebGL frames are warm—preventing any empty-canvas pop-in on startup.
 */
export function BootLoadingScreen({ bootState, onFadeComplete }: BootLoadingScreenProps) {
  const [fadingOut, setFadingOut] = useState(false);

  // Remove the pre-JS HTML curtain the moment React's BootLoadingScreen mounts
  useEffect(() => {
    const preboot = document.getElementById('preboot-curtain');
    if (preboot) {
      preboot.remove();
    }
  }, []);

  useEffect(() => {
    if (!bootState.sceneReady || fadingOut) return;
    // Brief settle so the progress bar visibly reaches 100% before lifting smoothly
    const holdTimer = window.setTimeout(() => {
      setFadingOut(true);
    }, 220);
    const doneTimer = window.setTimeout(() => {
      onFadeComplete();
    }, 840);
    return () => {
      window.clearTimeout(holdTimer);
      window.clearTimeout(doneTimer);
    };
  }, [bootState.sceneReady, fadingOut, onFadeComplete]);

  const pct = Math.min(100, Math.max(4, Math.round(bootState.progress * 100)));

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col justify-between overflow-hidden bg-[#07090B] px-6 py-7 text-[#E6E8EA] transition-opacity duration-600 ease-out sm:px-12 sm:py-10 ${
        fadingOut ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
      style={{
        backgroundImage:
          'radial-gradient(ellipse at 50% 42%, rgba(22, 31, 38, 0.72) 0%, rgba(7, 9, 11, 0.98) 72%)',
        paddingTop: 'max(1.75rem, env(safe-area-inset-top))',
        paddingBottom: 'max(1.75rem, env(safe-area-inset-bottom))',
      }}
      role="status"
      aria-live="polite"
      aria-label={`Loading NIGHT SHIFT: ${pct}%`}
    >
      {/* Subtle CRT scanline texture */}
      <div className="title-scanlines pointer-events-none absolute inset-0 opacity-35" />

      {/* Top Terminal Telemetry Bar */}
      <div className="relative z-10 flex items-center justify-between font-mono text-[10px] tracking-[0.2em] text-[#7F8B96] uppercase sm:text-[11px]">
        <div className="flex items-center gap-2.5">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#D99B38] animate-pulse" />
          <span>MERIDIAN SEC-OS v2.14</span>
        </div>
        <span className="tabular-nums">FLOOR 14 · STATION 14-A</span>
      </div>

      {/* Center Emblem & Progress Core */}
      <div className="relative z-10 mx-auto flex w-full max-w-md flex-col items-center text-center">
        <div className="flex items-center gap-3 font-mono text-[10px] tracking-[0.26em] text-[#9AA3AD] uppercase sm:text-[11px]">
          <span className="h-px w-6 bg-white/15" />
          <span>Meridian Actuarial &amp; Records</span>
          <span className="h-px w-6 bg-white/15" />
        </div>

        <h1 className="mt-3 font-[var(--font-display)] text-5xl font-bold tracking-[0.06em] text-[#ECEEF0] sm:text-7xl">
          NIGHT SHIFT
        </h1>
        <p className="mt-1 font-[var(--font-display)] text-lg font-medium tracking-[0.22em] text-[#D99B38] uppercase sm:text-xl">
          The Last Employee
        </p>

        {/* Progress Bar */}
        <div className="mt-8 w-full max-w-xs sm:mt-10 sm:max-w-sm">
          <div className="flex items-center justify-between font-mono text-[11px] text-[#9AA3AD]">
            <span className="truncate pr-3 tracking-wide">{bootState.stageLabel}</span>
            <span className="shrink-0 font-semibold text-[#E6E8EA] tabular-nums">{pct}%</span>
          </div>
          <div className="mt-2 h-[3px] w-full overflow-hidden bg-white/10">
            <div
              className="h-full bg-gradient-to-r from-[#B87D24] via-[#D99B38] to-[#F0C16B] transition-[width] duration-200 ease-out"
              style={{ width: `${pct}%` }}
            />
          </div>
          <div className="mt-2.5 flex items-center justify-between font-mono text-[10px] tracking-wider text-[#6E7882] uppercase">
            <span>
              {bootState.itemsTotal > 0
                ? `FLOOR 14 SYSTEMS ${Math.min(bootState.itemsLoaded, bootState.itemsTotal)}/${bootState.itemsTotal}`
                : 'ESTABLISHING SHIFT LINK'}
            </span>
            <span>{bootState.sceneReady ? 'READY' : 'LOADING'}</span>
          </div>
        </div>
      </div>

      {/* Bottom Audio Advisory */}
      <div className="relative z-10 flex flex-col items-center justify-center gap-1.5 text-center font-mono text-[10px] tracking-[0.16em] text-[#7D8791] uppercase sm:text-[11px]">
        <div className="flex items-center gap-2 text-[#A7B0B9]">
          <Headphones className="h-3.5 w-3.5 text-[#D99B38]" />
          <span>Headphones Recommended for Spatial Audio</span>
        </div>
        <span className="text-[9px] tracking-[0.18em] text-[#5F6973]">
          Meridian Actuarial &amp; Records · Floor 14 · Auto-Save Enabled
        </span>
      </div>
    </div>
  );
}

/**
 * Hooks THREE.DefaultLoadingManager to report real GLB & texture load counts to App.tsx.
 */
export function useAssetLoadingTracker(
  sceneMounted: boolean,
  framesWarmed: boolean,
): BootProgressState {
  const [counts, setCounts] = useState({ loaded: 0, total: 0 });

  useEffect(() => {
    const manager = THREE.DefaultLoadingManager;
    const prevStart = manager.onStart;
    const prevProgress = manager.onProgress;
    const prevLoad = manager.onLoad;

    manager.onStart = (url, loaded, total) => {
      setCounts((prev) => ({ loaded: Math.max(prev.loaded, loaded), total: Math.max(prev.total, total) }));
      prevStart?.(url, loaded, total);
    };
    manager.onProgress = (url, loaded, total) => {
      setCounts((prev) => ({ loaded: Math.max(prev.loaded, loaded), total: Math.max(prev.total, total) }));
      prevProgress?.(url, loaded, total);
    };
    manager.onLoad = () => {
      setCounts((prev) => ({ loaded: Math.max(prev.loaded, prev.total), total: prev.total }));
      prevLoad?.();
    };

    return () => {
      manager.onStart = prevStart;
      manager.onProgress = prevProgress;
      manager.onLoad = prevLoad;
    };
  }, []);

  const assetFrac =
    counts.total > 0 ? Math.min(1, counts.loaded / counts.total) : sceneMounted ? 1 : 0.15;

  let progress = assetFrac * 0.62;
  let stageLabel =
    counts.total > 0
      ? `Loading Floor 14 Props (${Math.min(counts.loaded, counts.total)}/${counts.total})`
      : 'Booting Meridian SEC-OS...';

  if (sceneMounted && !framesWarmed) {
    progress = Math.max(progress, 0.84);
    stageLabel = 'Compiling Lighting & Shaders...';
  }
  if (sceneMounted && framesWarmed) {
    progress = 1;
    stageLabel = 'Station 14-A Online';
  }

  return {
    progress,
    stageLabel,
    itemsLoaded: counts.loaded,
    itemsTotal: counts.total,
    sceneReady: sceneMounted && framesWarmed,
  };
}
