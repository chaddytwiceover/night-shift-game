import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { ArrowDownToLine, ClipboardList, Flashlight, Hand, Pause, Radio, Zap } from 'lucide-react';
import { resetTouchInput, touchInput } from '../input/touchInput';
import { useGameStore } from '../state/useGameStore';

const JOYSTICK_RADIUS = 46;
const DEADZONE_PX = 5.5;

/**
 * Dual-thumb mobile & tablet touch controls for NIGHT SHIFT: The Last Employee.
 * - Left thumb: multi-touch virtual analog joystick with window-level pointer tracking,
 *   radial deadzone rescaling, zero-React-render puck updates, and automatic modal/capture cleanup
 * - Right canvas area: non-overlapping smooth drag-to-look surface
 * - Right thumb cluster: >= 48px tactile buttons for Interact, Flashlight, Crouch, Sprint
 * - Top-right utility buttons (>= 44px): Dispatch Radio (Ch. 04) & Pause/Settings
 */
export function TouchControls() {
  const mode = useGameStore((s) => s.mode);
  const touchEnabled = useGameStore((s) => s.settings.touchControls);
  const isExhausted = useGameStore((s) => s.player.isExhausted);
  const isCrouching = useGameStore((s) => s.player.isCrouching);
  const flashlightOn = useGameStore((s) => s.player.flashlightOn);
  const activePrompt = useGameStore((s) => s.activePrompt);
  const toggleFlashlight = useGameStore((s) => s.toggleFlashlight);
  const openRadio = useGameStore((s) => s.openRadio);
  const openShiftLog = useGameStore((s) => s.openShiftLog);
  const setMode = useGameStore((s) => s.setMode);

  const [sprintOn, setSprintOn] = useState(false);
  const [stickActive, setStickActive] = useState(false);

  const stickRingRef = useRef<HTMLDivElement | null>(null);
  const knobElRef = useRef<HTMLDivElement | null>(null);
  const stickPointerIdRef = useRef<number | null>(null);
  const stickOriginRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const lookPointerIdRef = useRef<number | null>(null);
  const lookLastRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const setPuckPosition = useCallback((x: number, y: number) => {
    if (knobElRef.current) {
      knobElRef.current.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    }
  }, []);

  const releaseStick = useCallback(() => {
    stickPointerIdRef.current = null;
    touchInput.moveX = 0;
    touchInput.moveY = 0;
    setPuckPosition(0, 0);
    setStickActive(false);
  }, [setPuckPosition]);

  const releaseLook = useCallback(() => {
    lookPointerIdRef.current = null;
  }, []);

  const updateStickFromPoint = useCallback(
    (clientX: number, clientY: number) => {
      const dx = clientX - stickOriginRef.current.x;
      const dy = clientY - stickOriginRef.current.y;
      const dist = Math.hypot(dx, dy);

      if (dist <= DEADZONE_PX) {
        setPuckPosition(0, 0);
        touchInput.moveX = 0;
        touchInput.moveY = 0;
        return;
      }

      const clampedDist = Math.min(dist, JOYSTICK_RADIUS);
      const invDist = 1 / dist;
      const dirX = dx * invDist;
      const dirY = dy * invDist;

      // Visual puck offset follows thumb up to rim radius
      const visualX = dirX * clampedDist;
      const visualY = dirY * clampedDist;
      setPuckPosition(visualX, visualY);

      // Smooth radial deadzone rescaling (0..1 from deadzone edge to rim)
      const normalizedMag = (clampedDist - DEADZONE_PX) / (JOYSTICK_RADIUS - DEADZONE_PX);
      touchInput.moveX = dirX * normalizedMag;
      // Screen Y down is backward (-1); up is forward (+1)
      touchInput.moveY = -(dirY * normalizedMag);
    },
    [setPuckPosition],
  );

  // Guarantee clean release whenever gameplay pauses, modals open, orcontrols toggle off
  useEffect(() => {
    if (mode !== 'playing' || !touchEnabled) {
      releaseStick();
      releaseLook();
      resetTouchInput();
      setSprintOn(false);
    }
  }, [mode, touchEnabled, releaseStick, releaseLook]);

  // Global window pointer tracking so dragging outside the joystick circle or inside mobile iframes
  // never drops pointermove or misses pointerup/pointercancel
  useEffect(() => {
    if (mode !== 'playing' || !touchEnabled) return;

    const onWindowPointerMove = (e: PointerEvent) => {
      if (stickPointerIdRef.current === e.pointerId) {
        updateStickFromPoint(e.clientX, e.clientY);
      } else if (lookPointerIdRef.current === e.pointerId) {
        const dx = e.clientX - lookLastRef.current.x;
        const dy = e.clientY - lookLastRef.current.y;
        lookLastRef.current = { x: e.clientX, y: e.clientY };
        touchInput.lookDeltaX += dx;
        touchInput.lookDeltaY += dy;
      }
    };

    const onWindowPointerEnd = (e: PointerEvent) => {
      if (stickPointerIdRef.current === e.pointerId) {
        releaseStick();
      }
      if (lookPointerIdRef.current === e.pointerId) {
        releaseLook();
      }
    };

    const onResetAll = () => {
      releaseStick();
      releaseLook();
      touchInput.lookDeltaX = 0;
      touchInput.lookDeltaY = 0;
    };

    const onVisibilityChange = () => {
      if (document.visibilityState !== 'visible') {
        onResetAll();
      }
    };

    window.addEventListener('pointermove', onWindowPointerMove, { passive: true });
    window.addEventListener('pointerup', onWindowPointerEnd, { passive: true });
    window.addEventListener('pointercancel', onWindowPointerEnd, { passive: true });
    window.addEventListener('blur', onResetAll);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      window.removeEventListener('pointermove', onWindowPointerMove);
      window.removeEventListener('pointerup', onWindowPointerEnd);
      window.removeEventListener('pointercancel', onWindowPointerEnd);
      window.removeEventListener('blur', onResetAll);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [mode, touchEnabled, updateStickFromPoint, releaseStick, releaseLook]);

  if (mode !== 'playing' || !touchEnabled) return null;

  // --- Virtual Left Analog Joystick ---
  const handleStickDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (stickPointerIdRef.current !== null && stickPointerIdRef.current !== e.pointerId) {
      return;
    }

    stickPointerIdRef.current = e.pointerId;
    setStickActive(true);

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Window-level pointer listeners remain active if iframe blocks pointer capture
    }

    const ringEl = stickRingRef.current ?? e.currentTarget;
    const rect = ringEl.getBoundingClientRect();
    stickOriginRef.current = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    };
    updateStickFromPoint(e.clientX, e.clientY);
  };

  const handleStickMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (stickPointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    updateStickFromPoint(e.clientX, e.clientY);
  };

  const handleStickEnd = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (stickPointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Safe no-op
    }
    releaseStick();
  };

  // --- Right-Side Drag-to-Look Surface ---
  const handleLookDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (lookPointerIdRef.current !== null && lookPointerIdRef.current !== e.pointerId) return;
    if (stickPointerIdRef.current === e.pointerId) return;

    lookPointerIdRef.current = e.pointerId;
    lookLastRef.current = { x: e.clientX, y: e.clientY };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Window-level fallback handles look move/up
    }
  };

  const handleLookMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (lookPointerIdRef.current !== e.pointerId) return;
    const dx = e.clientX - lookLastRef.current.x;
    const dy = e.clientY - lookLastRef.current.y;
    lookLastRef.current = { x: e.clientX, y: e.clientY };
    touchInput.lookDeltaX += dx;
    touchInput.lookDeltaY += dy;
  };

  const handleLookEnd = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (lookPointerIdRef.current !== e.pointerId) return;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Safe no-op
    }
    releaseLook();
  };

  const handleToggleSprint = () => {
    const next = !sprintOn;
    setSprintOn(next);
    touchInput.sprintActive = next;
  };

  const handleToggleCrouch = () => {
    touchInput.crouchToggleNonce += 1;
    if (sprintOn) {
      setSprintOn(false);
      touchInput.sprintActive = false;
    }
  };

  const handleInteract = () => {
    touchInput.interactNonce += 1;
  };

  return (
    <div className="touch-gameplay-surface pointer-events-none fixed inset-0 z-15">
      {/* Right-side drag-to-look surface (non-overlapping with left joystick on portrait phones) */}
      <div
        onPointerDown={handleLookDown}
        onPointerMove={handleLookMove}
        onPointerUp={handleLookEnd}
        onPointerCancel={handleLookEnd}
        onLostPointerCapture={handleLookEnd}
        className="touch-control-zone pointer-events-auto fixed top-0 right-0 bottom-0 left-[45%] z-10 sm:left-[36%]"
        aria-label="Touch and drag to look around"
      />

      {/* Top-right compact mobile utility actions (>= 44x44px hitboxes) */}
      <div className="safe-top-right pointer-events-auto fixed top-4 right-4 z-20 flex items-center gap-2">
        <button
          type="button"
          onClick={openShiftLog}
          className="touch-control-zone flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 border border-white/18 bg-[#101418]/88 px-3 text-xs font-medium text-[#E6E8EA] active:bg-[#1D242C]"
          aria-label="Open Shift Log"
        >
          <ClipboardList className="h-4 w-4 text-[#79BFE8]" />
          <span className="hidden sm:inline">Log</span>
        </button>

        <button
          type="button"
          onClick={openRadio}
          className="touch-control-zone flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 border border-white/18 bg-[#101418]/88 px-3 text-xs font-medium text-[#E6E8EA] active:bg-[#1D242C]"
          aria-label="Open Dispatch Radio"
        >
          <Radio className="h-4 w-4 text-[#D99B38]" />
          <span className="hidden sm:inline">Radio</span>
        </button>

        <button
          type="button"
          onClick={() => setMode('paused')}
          className="touch-control-zone flex min-h-[44px] min-w-[44px] items-center justify-center border border-white/18 bg-[#101418]/88 px-3 text-xs font-medium text-[#E6E8EA] active:bg-[#1D242C]"
          aria-label="Pause and Settings"
        >
          <Pause className="h-4 w-4" />
        </button>
      </div>

      {/* Bottom-left Virtual Movement Joystick with generous Forgiving Touch Capture Zone */}
      <div className="safe-bottom-left pointer-events-auto fixed bottom-4 left-3 z-20">
        <div
          onPointerDown={handleStickDown}
          onPointerMove={handleStickMove}
          onPointerUp={handleStickEnd}
          onPointerCancel={handleStickEnd}
          onLostPointerCapture={handleStickEnd}
          className="touch-control-zone flex h-40 w-40 items-center justify-center"
          aria-label="Movement joystick"
        >
          <div
            ref={stickRingRef}
            className={`pointer-events-none relative flex h-32 w-32 items-center justify-center rounded-full border transition-colors ${
              stickActive
                ? 'border-[#D99B38]/65 bg-[#0E1216]/84'
                : 'border-white/22 bg-[#0E1216]/72'
            }`}
          >
            {/* Subtle inner deadzone/guide ring */}
            <div className="pointer-events-none h-16 w-16 rounded-full border border-white/10" />
            {/* Movable thumb puck (transform driven directly via ref for zero-lag 120Hz tracking) */}
            <div
              ref={knobElRef}
              className={`pointer-events-none absolute h-12 w-12 rounded-full border shadow-lg will-change-transform ${
                stickActive
                  ? 'border-[#D99B38] bg-[#252D36]'
                  : 'border-[#D99B38]/80 bg-[#1B2128]/95'
              }`}
            />
          </div>
        </div>
      </div>

      {/* Bottom-right Tactile Action Cluster (all buttons >= 48x48px) */}
      <div className="safe-bottom-right pointer-events-auto fixed right-5 bottom-6 z-20 flex flex-col items-end gap-2.5">
        {/* Contextual Interact CTA when looking at an interactable */}
        {activePrompt && (
          <button
            type="button"
            onClick={handleInteract}
            className="touch-control-zone flex min-h-[52px] items-center gap-2.5 border border-[#D99B38] bg-[#D99B38] px-4 py-2.5 text-left text-xs font-semibold text-[#0B0D0F] shadow-lg active:scale-[0.98]"
          >
            <Hand className="h-4 w-4 shrink-0" />
            <span className="max-w-[170px] truncate">{activePrompt.actionText}</span>
          </button>
        )}

        {/* 3-button ergonomic row: Sprint, Crouch, Flashlight */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleToggleSprint}
            className={`touch-control-zone flex min-h-[52px] min-w-[52px] flex-col items-center justify-center gap-0.5 border px-2 text-[10px] font-medium transition-colors active:scale-95 ${
              sprintOn && !isExhausted
                ? 'border-[#D99B38] bg-[#D99B38]/22 text-[#F5D08A]'
                : 'border-white/18 bg-[#101418]/85 text-[#CFD5DC]'
            }`}
            aria-label="Toggle Sprint"
          >
            <Zap className="h-4 w-4" />
            <span>Sprint</span>
          </button>

          <button
            type="button"
            onClick={handleToggleCrouch}
            className={`touch-control-zone flex min-h-[52px] min-w-[52px] flex-col items-center justify-center gap-0.5 border px-2 text-[10px] font-medium transition-colors active:scale-95 ${
              isCrouching
                ? 'border-[#D99B38] bg-[#D99B38]/22 text-[#F5D08A]'
                : 'border-white/18 bg-[#101418]/85 text-[#CFD5DC]'
            }`}
            aria-label="Toggle Crouch"
          >
            <ArrowDownToLine className="h-4 w-4" />
            <span>{isCrouching ? 'Stand' : 'Crouch'}</span>
          </button>

          <button
            type="button"
            onClick={toggleFlashlight}
            className={`touch-control-zone flex min-h-[52px] min-w-[52px] flex-col items-center justify-center gap-0.5 border px-2 text-[10px] font-medium transition-colors active:scale-95 ${
              flashlightOn
                ? 'border-[#D99B38] bg-[#D99B38]/22 text-[#F5D08A]'
                : 'border-white/18 bg-[#101418]/85 text-[#CFD5DC]'
            }`}
            aria-label="Toggle Flashlight"
          >
            <Flashlight className="h-4 w-4" />
            <span>Light</span>
          </button>
        </div>
      </div>
    </div>
  );
}
