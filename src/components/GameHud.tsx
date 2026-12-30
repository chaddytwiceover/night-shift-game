import { useEffect, useRef, useState } from 'react';
import { touchInput } from '../input/touchInput';
import { hallwayAnomalySignal } from '../scene/anomalies/anomalySignal';
import { formatShiftClock, formatZoneLabel, useGameStore } from '../state/useGameStore';
import { deriveHudObjective } from '../story/storyData';

let hudOverlayTilesInstalled = false;

/**
 * Generates lightweight cached Canvas2D PNG noise & hoarfrost tiles once at startup,
 * eliminating live full-screen SVG <feTurbulence> rasterization and mix-blend-mode readback.
 */
function ensureHudOverlayTiles(): void {
  if (hudOverlayTilesInstalled || typeof document === 'undefined') return;
  hudOverlayTilesInstalled = true;

  let seed = 0x1408408;
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // 1. 128x128 monochrome optical film-grain tile
  const grainCanvas = document.createElement('canvas');
  grainCanvas.width = 128;
  grainCanvas.height = 128;
  const gCtx = grainCanvas.getContext('2d');
  if (gCtx) {
    const img = gCtx.createImageData(128, 128);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const lum = Math.floor(nextRand() * 255);
      d[i] = lum;
      d[i + 1] = lum;
      d[i + 2] = lum;
      d[i + 3] = 175;
    }
    gCtx.putImageData(img, 0, 0);
    document.documentElement.style.setProperty(
      '--meridian-grain-url',
      `url("${grainCanvas.toDataURL('image/png')}")`,
    );
  }

  // 2. 128x128 crystalline hoarfrost perimeter rime tile
  const frostCanvas = document.createElement('canvas');
  frostCanvas.width = 128;
  frostCanvas.height = 128;
  const fCtx = frostCanvas.getContext('2d');
  if (fCtx) {
    const img = fCtx.createImageData(128, 128);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const n = nextRand();
      d[i] = 198;
      d[i + 1] = 232;
      d[i + 2] = 252;
      d[i + 3] = n > 0.42 ? Math.floor((n - 0.42) * 320) : 0;
    }
    fCtx.putImageData(img, 0, 0);
    document.documentElement.style.setProperty(
      '--meridian-frost-url',
      `url("${frostCanvas.toDataURL('image/png')}")`,
    );
  }
}

interface GameHudProps {
  onRequestPointerLock: () => void;
}

export function GameHud({ onRequestPointerLock }: GameHudProps) {
  const mode = useGameStore((s) => s.mode);
  const pointerLocked = useGameStore((s) => s.pointerLocked);
  const shiftMinutes = useGameStore((s) => s.shiftMinutes);
  const currentZone = useGameStore((s) => s.player.currentZone);
  const stamina = useGameStore((s) => s.player.stamina);
  const isExhausted = useGameStore((s) => s.player.isExhausted);
  const isCrouching = useGameStore((s) => s.player.isCrouching);
  const flashlightOn = useGameStore((s) => s.player.flashlightOn);
  const activePrompt = useGameStore((s) => s.activePrompt);
  const statusBanner = useGameStore((s) => s.statusBanner);
  const activeSubtitle = useGameStore((s) => s.activeSubtitle);
  const radioLoading = useGameStore((s) => s.radioLoading);
  const radioPlaying = useGameStore((s) => s.radioPlaying);
  const filmGrain = useGameStore((s) => s.settings.filmGrain);
  const touchControls = useGameStore((s) => s.settings.touchControls);
  const world = useGameStore((s) => s.world);

  const lastSavedAt = useGameStore((s) => s.lastSavedAt);
  const [showSaved, setShowSaved] = useState(false);
  const seenSaveRef = useRef(lastSavedAt);

  const frostOverlayRef = useRef<HTMLDivElement>(null);
  const tempReadoutRef = useRef<HTMLSpanElement>(null);
  const staminaFillRef = useRef<HTMLDivElement>(null);

  const showGameplayHud = mode === 'playing';
  const showStamina = stamina < 99 || isExhausted;
  const hudObjective = deriveHudObjective(world);

  // Brief marker after each save made during play (not for the save found at startup)
  useEffect(() => {
    if (lastSavedAt === seenSaveRef.current) return;
    // A save made while a document is open is announced once the player is back in the game
    if (!lastSavedAt || !showGameplayHud) return;
    seenSaveRef.current = lastSavedAt;
    setShowSaved(true);
    const timer = window.setTimeout(() => setShowSaved(false), 2200);
    return () => {
      window.clearTimeout(timer);
      setShowSaved(false);
    };
  }, [lastSavedAt, showGameplayHud]);

  useEffect(() => {
    ensureHudOverlayTiles();
  }, []);

  useEffect(() => {
    if (staminaFillRef.current) {
      staminaFillRef.current.style.width = `${stamina}%`;
    }
  }, [stamina, showStamina]);

  useEffect(() => {
    if (!showGameplayHud) {
      if (frostOverlayRef.current) {
        frostOverlayRef.current.style.opacity = '0';
      }
      return;
    }

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frameId = 0;
    let lastOpacity = -1;
    let lastTempTenths = -9999;
    let lastColdTint = false;

    const syncThermalHud = () => {
      const chill = hallwayAnomalySignal.chillIntensity;
      const tempF = hallwayAnomalySignal.ambientTempF;

      if (frostOverlayRef.current) {
        const maxOpacity = reducedMotion ? 0.42 : 0.84;
        const targetOpacity =
          chill < 0.03 ? 0 : Math.min(maxOpacity, (chill - 0.03) * (reducedMotion ? 0.5 : 0.92));
        if (Math.abs(targetOpacity - lastOpacity) > 0.005) {
          lastOpacity = targetOpacity;
          frostOverlayRef.current.style.opacity = targetOpacity.toFixed(3);
        }
      }

      if (tempReadoutRef.current) {
        const tempTenths = Math.round(tempF * 10);
        if (tempTenths !== lastTempTenths) {
          lastTempTenths = tempTenths;
          const formatted = (tempTenths / 10).toFixed(1);
          tempReadoutRef.current.textContent =
            tempTenths < 360 ? `${formatted}°F · FROST` : `${formatted}°F`;
        }
        const isCold = tempTenths < 480;
        if (isCold !== lastColdTint) {
          lastColdTint = isCold;
          tempReadoutRef.current.className = isCold
            ? 'font-mono tabular-nums text-[#9CC8E0] transition-colors duration-200'
            : 'font-mono tabular-nums text-[#9AA3AD] transition-colors duration-200';
        }
      }

      frameId = window.requestAnimationFrame(syncThermalHud);
    };

    frameId = window.requestAnimationFrame(syncThermalHud);
    return () => {
      window.cancelAnimationFrame(frameId);
    };
  }, [showGameplayHud]);

  return (
    <div className="pointer-events-none fixed inset-0 z-10 select-none">
      {/* Subtle early-2000s optical vignette, perimeter frost rime & toggleable grain veil */}
      <div className="vignette-overlay fixed inset-0" />
      <div ref={frostOverlayRef} className="frost-rime-overlay fixed inset-0" />
      {filmGrain && <div className="film-grain-overlay fixed inset-0" />}

      {showGameplayHud && (
        <>
          {/* Top-left quiet shift clock, current zone & ambient thermal readout (safe-area aware) */}
          <div className="safe-top-left fixed top-4 left-4 flex flex-col gap-0.5 sm:top-5 sm:left-6">
            <div className="flex items-center gap-2 font-mono text-sm font-medium text-[#E6E8EA] tabular-nums">
              <span>{formatShiftClock(shiftMinutes)}</span>
              <span className="text-white/30" aria-hidden="true">
                /
              </span>
              <span className="text-xs text-[#9AA3AD]">06:00 AM</span>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#9AA3AD]">
              <span>{formatZoneLabel(currentZone)}</span>
              <span className="text-white/30" aria-hidden="true">
                ·
              </span>
              <span ref={tempReadoutRef} className="font-mono tabular-nums text-[#9AA3AD]">
                68.0°F
              </span>
            </div>
            {/* Subtle narrative objective line (unobstructed center viewport) */}
            <div className="mt-2 max-w-[270px] border-l border-[#D99B38]/45 pl-2.5 sm:max-w-[330px]">
              <div className="font-mono text-[10px] tracking-wide text-[#D99B38]/90 uppercase">
                {hudObjective.actTitle}
              </div>
              <p className="mt-0.5 text-xs leading-snug text-[#DDE1E6]">
                {hudObjective.primaryLine}
              </p>
              {world.story.kellermanAlertUnread && world.story.kellermanAlertNote && (
                <p className="mt-0.5 font-mono text-[10px] leading-snug text-[#E5AD52]">
                  {world.story.kellermanAlertNote}
                </p>
              )}
            </div>
          </div>

          {/* Click-to-lock reminder for desktop mouse/keyboard mode only */}
          {!touchControls && !pointerLocked && (
            <div className="pointer-events-auto fixed top-5 left-1/2 -translate-x-1/2">
              <button
                type="button"
                onClick={onRequestPointerLock}
                className="min-h-[40px] border border-[#D99B38]/40 bg-[#101418]/92 px-4 py-2 text-xs font-medium text-[#E6E8EA] transition-colors hover:border-[#D99B38] hover:text-white"
              >
                Click viewport to lock mouse look · Press Esc to pause
              </button>
            </div>
          )}

          {/* Subtle center reticle */}
          <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
            <div
              className={`rounded-full transition-transform duration-150 ${
                activePrompt
                  ? 'h-2.5 w-2.5 border border-[#D99B38] bg-[#D99B38]/25 scale-110'
                  : 'h-1.5 w-1.5 bg-white/65'
              }`}
            />
          </div>

          {/* Contextual interaction prompt (clickable on touch too) */}
          {activePrompt && (
            <div className="fixed top-[55%] left-1/2 -translate-x-1/2 px-4">
              <button
                type="button"
                onClick={() => {
                  if (touchControls) {
                    touchInput.interactNonce += 1;
                  }
                }}
                className={`flex items-center gap-2.5 border border-white/15 bg-[#0F1317]/90 px-3.5 py-2 text-xs ${
                  touchControls ? 'pointer-events-auto min-h-[44px]' : 'pointer-events-none'
                }`}
              >
                {!touchControls && (
                  <span className="border border-[#D99B38]/70 px-1.5 py-0.5 font-mono text-[11px] font-medium text-[#D99B38]">
                    E
                  </span>
                )}
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                  <span className="font-medium text-[#ECEEF0]">{activePrompt.actionText}</span>
                  <span className="text-[#9AA3AD]">{activePrompt.label}</span>
                  {!touchControls && activePrompt.detailText && (
                    <span className="font-mono text-[11px] text-[#7D8792]">
                      · {activePrompt.detailText}
                    </span>
                  )}
                </div>
              </button>
            </div>
          )}

          {/* Stamina meter & desktop equipment legend (positioned cleanly clear of mobile joystick) */}
          <div
            className={`fixed left-5 flex flex-col gap-2 sm:left-6 ${
              touchControls ? 'bottom-44' : 'bottom-5'
            }`}
          >
            {showStamina && (
              <div className="w-36 sm:w-40">
                <div className="flex items-center justify-between font-mono text-[11px] text-[#9AA3AD] tabular-nums">
                  <span>{isExhausted ? 'Recovering' : 'Stamina'}</span>
                  <span>{stamina}%</span>
                </div>
                <div className="mt-1 h-1 w-full bg-white/15">
                  <div
                    ref={staminaFillRef}
                    className={`h-full transition-all duration-100 ${
                      isExhausted ? 'bg-[#C94A3F]' : 'bg-[#D99B38]'
                    }`}
                  />
                </div>
              </div>
            )}

            {!touchControls && (
              <div className="flex items-center gap-2.5 font-mono text-[11px] text-[#8F99A3]">
                <span>Flashlight {flashlightOn ? 'On' : 'Off'} (F)</span>
                <span aria-hidden="true">·</span>
                <span>{isCrouching ? 'Crouching' : 'Standing'} (C)</span>
                <span aria-hidden="true">·</span>
                <span>
                  Radio {radioLoading ? 'Dialing' : radioPlaying ? 'Active' : 'Ch. 04'} (R)
                </span>
                <span aria-hidden="true">·</span>
                <span>Shift Log (J)</span>
              </div>
            )}
          </div>
        </>
      )}

      {showSaved && showGameplayHud && (
        <div className="fixed right-4 bottom-4 font-mono text-[11px] text-[#9AA3AD] sm:right-6">
          Progress saved
        </div>
      )}

      {/* Quiet status banner notification */}
      {statusBanner && (
        <div className="fixed top-16 left-1/2 w-[calc(100vw-2rem)] max-w-md -translate-x-1/2 text-center">
          <div className="inline-block border border-white/15 bg-[#101418]/94 px-4 py-2 text-xs font-medium text-[#E6E8EA]">
            {statusBanner}
          </div>
        </div>
      )}

      {/* Live spoken Dispatch Radio subtitles (lifted above thumb controls on touch devices) */}
      {activeSubtitle && mode === 'playing' && (
        <div
          className={`fixed left-1/2 w-full max-w-xl -translate-x-1/2 px-4 ${
            touchControls ? 'bottom-44 sm:bottom-36' : 'bottom-12'
          }`}
        >
          <div className="border border-[#D99B38]/30 bg-[#0D1115]/92 px-4 py-3 sm:px-5 sm:py-3.5">
            <div className="flex items-center gap-2 font-mono text-[11px] text-[#D99B38]">
              <span>{activeSubtitle.speaker}</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#9AA3AD]">{activeSubtitle.callsign}</span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#ECEEF0] sm:mt-1.5 sm:text-sm">
              &ldquo;{activeSubtitle.text}&rdquo;
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
