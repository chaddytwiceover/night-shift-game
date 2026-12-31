import { useGameStore } from '../state/useGameStore';

interface PauseSettingsModalProps {
  onResumePlay: () => void;
}

export function PauseSettingsModal({ onResumePlay }: PauseSettingsModalProps) {
  const settings = useGameStore((s) => s.settings);
  const lastSavedAt = useGameStore((s) => s.lastSavedAt);
  const updateSettings = useGameStore((s) => s.updateSettings);
  const saveCurrentShift = useGameStore((s) => s.saveCurrentShift);
  const resetPlayerPosition = useGameStore((s) => s.resetPlayerPosition);
  const setMode = useGameStore((s) => s.setMode);
  const openCharacterSheet = useGameStore((s) => s.openCharacterSheet);

  const handleResume = () => {
    setMode('playing');
    onResumePlay();
  };

  const handleReturnToTitle = () => {
    setMode('title');
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#080A0C]/84 p-4 sm:p-6">
      <div className="max-h-[90dvh] w-full max-w-xl overflow-y-auto border border-white/15 bg-[#12161B] p-5 text-[#E6E8EA] sm:p-7">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-white/10 pb-4">
          <div>
            <p className="font-mono text-xs text-[#9AA3AD]">Meridian Floor 14 · Shift Paused</p>
            <h2 className="mt-1 font-[var(--font-display)] text-2xl font-semibold tracking-wide sm:text-3xl">
              Settings &amp; Shift Controls
            </h2>
          </div>
          {lastSavedAt && (
            <span className="font-mono text-xs text-[#9AA3AD] tabular-nums">
              Saved {new Date(lastSavedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
          )}
        </div>

        <div className="mt-5 space-y-5">
          {/* Mouse / Touch Look Sensitivity */}
          <div>
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="setting-sens" className="font-medium text-[#CFD5DC]">
                Look Sensitivity
              </label>
              <span className="font-mono text-[#D99B38] tabular-nums">
                {settings.mouseSensitivity.toFixed(2)}×
              </span>
            </div>
            <input
              id="setting-sens"
              type="range"
              min={0.3}
              max={2.0}
              step={0.05}
              value={settings.mouseSensitivity}
              onChange={(e) => updateSettings({ mouseSensitivity: Number(e.target.value) })}
              className="meridian-slider mt-3 w-full"
            />
          </div>

          {/* Field of View */}
          <div>
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="setting-fov" className="font-medium text-[#CFD5DC]">
                Field of View
              </label>
              <span className="font-mono text-[#D99B38] tabular-nums">{settings.fov}°</span>
            </div>
            <input
              id="setting-fov"
              type="range"
              min={65}
              max={90}
              step={1}
              value={settings.fov}
              onChange={(e) => updateSettings({ fov: Number(e.target.value) })}
              className="meridian-slider mt-3 w-full"
            />
          </div>

          {/* Master Volume */}
          <div>
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="setting-vol" className="font-medium text-[#CFD5DC]">
                Master Audio Volume
              </label>
              <span className="font-mono text-[#D99B38] tabular-nums">
                {Math.round(settings.masterVolume * 100)}%
              </span>
            </div>
            <input
              id="setting-vol"
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={settings.masterVolume}
              onChange={(e) => updateSettings({ masterVolume: Number(e.target.value) })}
              className="meridian-slider mt-3 w-full"
            />
          </div>

          {/* Head-Bob Intensity */}
          <div>
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="setting-bob" className="font-medium text-[#CFD5DC]">
                Camera Head-Bob Intensity
              </label>
              <span className="font-mono text-[#D99B38] tabular-nums">
                {Math.round(settings.headBobIntensity * 100)}%
              </span>
            </div>
            <input
              id="setting-bob"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.headBobIntensity}
              onChange={(e) => updateSettings({ headBobIntensity: Number(e.target.value) })}
              className="meridian-slider mt-3 w-full"
            />
          </div>

          {/* Toggle switches (>= 44px touch rows) */}
          <div className="grid grid-cols-1 gap-1 border-t border-white/10 pt-3 sm:grid-cols-2">
            <label className="flex min-h-[44px] cursor-pointer items-center gap-3 text-xs text-[#CFD5DC]">
              <input
                type="checkbox"
                checked={settings.touchControls}
                onChange={(e) => updateSettings({ touchControls: e.target.checked })}
                className="h-5 w-5 accent-[#D99B38]"
              />
              <span>On-Screen Touch Controls</span>
            </label>

            <label className="flex min-h-[44px] cursor-pointer items-center gap-3 text-xs text-[#CFD5DC]">
              <input
                type="checkbox"
                checked={settings.filmGrain}
                onChange={(e) => updateSettings({ filmGrain: e.target.checked })}
                className="h-5 w-5 accent-[#D99B38]"
              />
              <span>Atmospheric Grain</span>
            </label>

            <label className="flex min-h-[44px] cursor-pointer items-center gap-3 text-xs text-[#CFD5DC]">
              <input
                type="checkbox"
                checked={settings.reduceFlashing}
                onChange={(e) => updateSettings({ reduceFlashing: e.target.checked })}
                className="h-5 w-5 accent-[#D99B38]"
              />
              <span>Reduce Flashing Lights</span>
            </label>

            <label className="flex min-h-[44px] cursor-pointer items-center gap-3 text-xs text-[#CFD5DC]">
              <input
                type="checkbox"
                checked={settings.invertY}
                onChange={(e) => updateSettings({ invertY: e.target.checked })}
                className="h-5 w-5 accent-[#D99B38]"
              />
              <span>Invert Look Y</span>
            </label>

            <label className="flex min-h-[44px] cursor-pointer items-center gap-3 text-xs text-[#CFD5DC]">
              <input
                type="checkbox"
                checked={settings.showPerfHud}
                onChange={(e) => updateSettings({ showPerfHud: e.target.checked })}
                className="h-5 w-5 accent-[#D99B38]"
              />
              <span>Performance HUD (P)</span>
            </label>
          </div>

          {/* Radio Voice Synthesis Mode */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-4">
            <div>
              <p className="text-xs font-medium text-[#CFD5DC]">Dispatch Radio Voice Engine</p>
              <p className="mt-0.5 text-[11px] text-[#8F99A3]">
                Switch between expressive Voice Design and faster low-latency replies
              </p>
            </div>
            <div className="inline-flex border border-white/12 bg-[#161B21] p-0.5">
              <button
                type="button"
                onClick={() => updateSettings({ radioVoiceMode: 'expressive' })}
                className={`min-h-[38px] px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                  settings.radioVoiceMode === 'expressive'
                    ? 'bg-[#D99B38] text-[#0B0D0F]'
                    : 'text-[#A8B1BA] hover:text-white'
                }`}
              >
                Expressive
              </button>
              <button
                type="button"
                onClick={() => updateSettings({ radioVoiceMode: 'fast' })}
                className={`min-h-[38px] px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                  settings.radioVoiceMode === 'fast'
                    ? 'bg-[#D99B38] text-[#0B0D0F]'
                    : 'text-[#A8B1BA] hover:text-white'
                }`}
              >
                Fast
              </button>
            </div>
          </div>
        </div>

        {/* Action row */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void saveCurrentShift()}
              className="min-h-[44px] border border-white/15 bg-[#191F26] px-4 py-2 text-xs font-semibold text-[#E6E8EA] transition-colors hover:border-white/30 hover:bg-[#222A33]"
            >
              Save Progress
            </button>
            <button
              type="button"
              onClick={() => {
                resetPlayerPosition();
                handleResume();
              }}
              className="min-h-[44px] border border-white/15 bg-[#191F26] px-4 py-2 text-xs font-medium text-[#CFD5DC] transition-colors hover:border-white/30 hover:text-white"
            >
              Reset Position
            </button>
            <button
              type="button"
              onClick={() => openCharacterSheet('paused')}
              className="min-h-[44px] border border-[#89B4D4]/30 bg-[#141D25] px-3.5 py-2 text-xs font-medium text-[#CFE0EF] transition-colors hover:border-[#89B4D4]/60 hover:text-white"
            >
              Marcus #407 Sheet
            </button>
            <button
              type="button"
              onClick={handleReturnToTitle}
              className="min-h-[44px] px-3 py-2 text-xs font-medium text-[#9AA3AD] transition-colors hover:text-[#E6E8EA]"
            >
              Title Screen
            </button>
          </div>

          <button
            type="button"
            onClick={handleResume}
            className="min-h-[48px] bg-[#D99B38] px-5 py-2.5 text-sm font-semibold text-[#0B0D0F] transition-colors hover:bg-[#E5AC4E]"
          >
            Resume Shift
          </button>
        </div>
      </div>
    </div>
  );
}
