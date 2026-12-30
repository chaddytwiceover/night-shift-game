import { useState } from 'react';
import { useGameStore } from '../state/useGameStore';

interface TitleOverlayProps {
  onEnterPlay: () => void;
}

export function TitleOverlay({ onEnterPlay }: TitleOverlayProps) {
  const hasSavedShift = useGameStore((s) => s.hasSavedShift);
  const lastSavedAt = useGameStore((s) => s.lastSavedAt);
  const startNewShift = useGameStore((s) => s.startNewShift);
  const resumeSavedShift = useGameStore((s) => s.resumeSavedShift);
  const setMode = useGameStore((s) => s.setMode);
  const openModelStudio = useGameStore((s) => s.openModelStudio);
  const customModelsCount = useGameStore((s) => s.customModels.length);

  const [showControls, setShowControls] = useState(false);

  const handleStart = () => {
    startNewShift();
    onEnterPlay();
  };

  const handleResume = async () => {
    await resumeSavedShift();
    onEnterPlay();
  };

  const touchControls = useGameStore((s) => s.settings.touchControls);

  const formattedSave = lastSavedAt
    ? new Date(lastSavedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : null;

  return (
    <div
      className="fixed inset-0 z-20 flex items-start overflow-y-auto bg-gradient-to-r from-[#090B0E]/94 via-[#090B0E]/74 to-[#090B0E]/30 px-6 py-8 sm:items-center sm:p-14"
      style={{
        paddingTop: 'max(2rem, env(safe-area-inset-top))',
        paddingBottom: 'max(2rem, env(safe-area-inset-bottom))',
      }}
    >
      <div className="my-auto w-full max-w-lg">
        <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-[#9AA3AD]">
          <span>Meridian Actuarial &amp; Records Corp.</span>
          <span aria-hidden="true">·</span>
          <span>Floor 14</span>
          <span aria-hidden="true">·</span>
          <span>Phases 0–1 Build</span>
        </div>

        <h1 className="mt-3 font-[var(--font-display)] text-5xl font-bold leading-[0.95] tracking-tight text-[#ECEEF0] sm:mt-4 sm:text-7xl">
          NIGHT SHIFT
        </h1>
        <p className="mt-1.5 font-[var(--font-display)] text-xl font-medium tracking-wide text-[#D99B38] sm:text-2xl">
          The Last Employee
        </p>

        <p className="mt-4 max-w-md text-sm leading-relaxed text-[#B6BEC7] sm:mt-5">
          Overnight relief post inside Floor 14 Security Station 14-A. Patrol the East Corridor,
          test building lighting and door access, review the handover memo, and check in with Night
          Supervisor H. Kellerman on Channel 04.
        </p>

        <div className="mt-6 flex flex-col gap-3 sm:mt-8 sm:max-w-xs">
          {hasSavedShift && (
            <button
              type="button"
              onClick={handleResume}
              className="flex min-h-[48px] items-center justify-between bg-[#D99B38] px-5 py-3 text-left text-sm font-semibold text-[#0B0D0F] transition-colors hover:bg-[#E4AA4B]"
            >
              <span>Resume Shift</span>
              {formattedSave && (
                <span className="font-mono text-xs font-medium text-[#0B0D0F]/75 tabular-nums">
                  Saved {formattedSave}
                </span>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={handleStart}
            className={`min-h-[48px] px-5 py-3 text-left text-sm font-semibold transition-colors ${
              hasSavedShift
                ? 'border border-white/15 bg-[#15191E] text-[#E6E8EA] hover:border-white/30 hover:bg-[#1C2229]'
                : 'bg-[#D99B38] text-[#0B0D0F] hover:bg-[#E4AA4B]'
            }`}
          >
            {hasSavedShift ? 'Start New Shift' : 'Start Shift'}
          </button>

          <div className="flex items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => setMode('paused')}
              className="min-h-[44px] flex-1 border border-white/12 bg-[#111519]/90 px-4 py-2.5 text-sm font-medium text-[#CFD5DC] transition-colors hover:border-white/25 hover:text-white"
            >
              Settings
            </button>
            <button
              type="button"
              onClick={() => setShowControls((v) => !v)}
              className="min-h-[44px] flex-1 border border-white/12 bg-[#111519]/90 px-4 py-2.5 text-sm font-medium text-[#CFD5DC] transition-colors hover:border-white/25 hover:text-white"
            >
              {showControls ? 'Hide Controls' : 'Controls'}
            </button>
          </div>

          <button
            type="button"
            onClick={openModelStudio}
            className="flex min-h-[44px] items-center justify-between border border-white/12 bg-[#111519]/90 px-4 py-2.5 text-left text-sm font-medium text-[#CFD5DC] transition-colors hover:border-[#D99B38]/60 hover:text-white"
          >
            <span>Custom 3D Models (.glb)</span>
            {customModelsCount > 0 && (
              <span className="font-mono text-xs text-[#D99B38] tabular-nums">
                {customModelsCount} wired
              </span>
            )}
          </button>
        </div>

        {showControls && (
          <div className="mt-5 border border-white/12 bg-[#101418]/95 p-5">
            <h2 className="text-xs font-semibold tracking-wide text-[#D99B38]">
              {touchControls ? 'Touch & Desktop Controls' : 'Controls Reference'}
            </h2>
            {touchControls ? (
              <dl className="mt-3 space-y-2 text-xs">
                <div className="flex justify-between gap-4">
                  <dt className="text-[#9AA3AD]">Move</dt>
                  <dd className="font-mono text-[#E6E8EA]">Left Joystick</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[#9AA3AD]">Look Around</dt>
                  <dd className="font-mono text-[#E6E8EA]">Drag Right Screen</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[#9AA3AD]">Interact</dt>
                  <dd className="font-mono text-[#E6E8EA]">Tap Action Prompt</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[#9AA3AD]">Light / Crouch / Sprint</dt>
                  <dd className="font-mono text-[#E6E8EA]">Bottom-Right Pad</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[#9AA3AD]">Radio &amp; Pause</dt>
                  <dd className="font-mono text-[#E6E8EA]">Top-Right Buttons</dd>
                </div>
              </dl>
            ) : (
              <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-2 text-xs">
                <div className="flex justify-between gap-2">
                  <dt className="text-[#9AA3AD]">Move</dt>
                  <dd className="font-mono text-[#E6E8EA]">W A S D</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#9AA3AD]">Look</dt>
                  <dd className="font-mono text-[#E6E8EA]">Mouse</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#9AA3AD]">Sprint</dt>
                  <dd className="font-mono text-[#E6E8EA]">Shift</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#9AA3AD]">Crouch</dt>
                  <dd className="font-mono text-[#E6E8EA]">C / Ctrl</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#9AA3AD]">Flashlight</dt>
                  <dd className="font-mono text-[#E6E8EA]">F</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#9AA3AD]">Interact</dt>
                  <dd className="font-mono text-[#E6E8EA]">E</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#9AA3AD]">Dispatch Radio</dt>
                  <dd className="font-mono text-[#E6E8EA]">R</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#9AA3AD]">Performance HUD</dt>
                  <dd className="font-mono text-[#E6E8EA]">P</dd>
                </div>
              </dl>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
