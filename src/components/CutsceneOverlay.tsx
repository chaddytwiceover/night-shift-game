import { useCallback, useEffect, useRef, useState } from 'react';
import { CUTSCENES, cutsceneRuntime } from '../data/cutscenes';
import { useGameStore } from '../state/useGameStore';

interface CutsceneOverlayProps {
  onReturnToPlay?: () => void;
}

const ACCENT_STYLES = {
  amber: {
    dot: 'bg-amber-400',
    kicker: 'text-amber-300/85',
    bar: 'bg-amber-400/80',
  },
  ice: {
    dot: 'bg-sky-300',
    kicker: 'text-sky-300/85',
    bar: 'bg-sky-300/80',
  },
  crimson: {
    dot: 'bg-rose-400',
    kicker: 'text-rose-300/85',
    bar: 'bg-rose-400/80',
  },
} as const;

export function CutsceneOverlay({ onReturnToPlay }: CutsceneOverlayProps) {
  const mode = useGameStore((s) => s.mode);
  const activeCutscene = useGameStore((s) => s.activeCutscene);
  const cutsceneReturnMode = useGameStore((s) => s.cutsceneReturnMode);
  const reduceFlashing = useGameStore((s) => s.settings.reduceFlashing);
  const touchControls = useGameStore((s) => s.settings.touchControls);
  const finishCutscene = useGameStore((s) => s.finishCutscene);

  const [shotIndex, setShotIndex] = useState(0);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const fadeVeilRef = useRef<HTMLDivElement>(null);

  const def = mode === 'cutscene' && activeCutscene ? CUTSCENES[activeCutscene] : null;

  const handleSkip = useCallback(() => {
    const returnMode = useGameStore.getState().cutsceneReturnMode;
    finishCutscene();
    if (returnMode === 'playing' && !touchControls && onReturnToPlay) {
      onReturnToPlay();
    }
  }, [finishCutscene, onReturnToPlay, touchControls]);

  // Keyboard skip (Space / Escape / Enter)
  useEffect(() => {
    if (!def) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) return;
      if (event.code === 'Space' || event.code === 'Escape' || event.code === 'Enter') {
        event.preventDefault();
        handleSkip();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [def, handleSkip]);

  // Frame-synced progress bar + shot index watcher (minimal React updates)
  useEffect(() => {
    if (!def) return;
    setShotIndex(0);
    let rafId = 0;
    let lastShot = 0;

    const tick = () => {
      const elapsed = cutsceneRuntime.elapsed;
      const total = Math.max(0.01, def.totalDuration);
      const pct = Math.max(0, Math.min(1, elapsed / total));

      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${pct.toFixed(4)})`;
      }

      if (fadeVeilRef.current) {
        // Brief 0.4s fade-in from dark at start, plus 0.55s fade-out into ending card
        const inAlpha = elapsed < 0.4 ? 1 - elapsed / 0.4 : 0;
        const outAlpha =
          cutsceneReturnMode === 'ending' && elapsed > total - 0.55
            ? Math.min(1, (elapsed - (total - 0.55)) / 0.55)
            : 0;
        fadeVeilRef.current.style.opacity = Math.max(inAlpha, outAlpha).toFixed(3);
      }

      if (cutsceneRuntime.shotIndex !== lastShot) {
        lastShot = cutsceneRuntime.shotIndex;
        setShotIndex(lastShot);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [def, cutsceneReturnMode]);

  if (!def) return null;

  const currentShot = def.shots[Math.min(shotIndex, def.shots.length - 1)];
  const accent = ACCENT_STYLES[def.accent];

  return (
    <div
      className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-between select-none"
      role="region"
      aria-label="In-engine cutscene"
    >
      {/* Subtle entry/exit veil */}
      <div
        ref={fadeVeilRef}
        className="pointer-events-none absolute inset-0 bg-[#050608] transition-none"
        style={{ opacity: 0.95 }}
      />

      {/* Top cinema letterbox bar */}
      <div className="relative z-10 flex h-11 sm:h-14 w-full items-center justify-between border-b border-white/[0.06] bg-[#040507]/95 px-4 sm:px-7">
        <div className="flex items-center gap-2.5 font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.22em] text-zinc-300/80">
          <span
            className={`inline-block h-1.5 w-1.5 rounded-full ${accent.dot} ${
              reduceFlashing ? '' : 'animate-pulse'
            }`}
          />
          <span className="truncate">{currentShot.camTag}</span>
        </div>
        <div className="hidden sm:block font-mono text-[10px] uppercase tracking-[0.24em] text-zinc-500">
          MERIDIAN ARCHIVE · FLOOR 14
        </div>
      </div>

      {/* Bottom caption + cinema letterbox bar */}
      <div className="relative z-10 w-full">
        {currentShot.caption && (
          <div className="mx-auto max-w-4xl px-5 pb-4 sm:px-8 sm:pb-6">
            <div className="max-w-xl rounded-sm border-l-2 border-white/20 bg-[#06070a]/72 px-4 py-3 backdrop-blur-sm">
              <p
                className={`font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.24em] ${accent.kicker}`}
              >
                {currentShot.caption.kicker}
              </p>
              <h2 className="mt-1 text-base sm:text-xl font-medium tracking-wide text-zinc-100">
                {currentShot.caption.title}
              </h2>
              {currentShot.caption.subtitle && (
                <p className="mt-1 text-xs sm:text-sm leading-relaxed text-zinc-300/85">
                  {currentShot.caption.subtitle}
                </p>
              )}
            </div>
          </div>
        )}

        {/* Thin cinema progress hairline */}
        <div className="h-[2px] w-full bg-white/[0.08] overflow-hidden">
          <div
            ref={progressBarRef}
            className={`h-full w-full origin-left ${accent.bar}`}
            style={{ transform: 'scaleX(0)' }}
          />
        </div>

        {/* Bottom bar with Skip button */}
        <div className="flex h-12 sm:h-14 w-full items-center justify-between border-t border-white/[0.06] bg-[#040507]/95 px-4 sm:px-7">
          <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-zinc-500">
            SEC-OS · NIGHT LOG
          </div>

          <button
            type="button"
            onClick={handleSkip}
            className="pointer-events-auto inline-flex items-center gap-2 rounded border border-white/15 bg-white/[0.05] px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.18em] text-zinc-200 transition hover:border-amber-300/50 hover:bg-amber-400/10 hover:text-amber-200 focus:outline-none focus:ring-1 focus:ring-amber-400/60"
          >
            <span>Skip</span>
            {!touchControls && (
              <span className="hidden sm:inline text-[10px] text-zinc-400">[Space / Esc]</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
