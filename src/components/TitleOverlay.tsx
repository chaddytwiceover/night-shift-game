import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ChevronRight,
  FileText,
  Gamepad2,
  Headphones,
  Keyboard,
  Monitor,
  Play,
  RotateCcw,
  Settings,
  Smartphone,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { audioEngine } from '../services/audio';
import { useGameStore } from '../state/useGameStore';

interface TitleOverlayProps {
  isReady: boolean;
  onEnterPlay: () => void;
}

type MenuActionId = 'resume' | 'start' | 'settings' | 'controls' | 'character-sheet';

export function TitleOverlay({ isReady, onEnterPlay }: TitleOverlayProps) {
  const hasSavedShift = useGameStore((s) => s.hasSavedShift);
  const lastSavedAt = useGameStore((s) => s.lastSavedAt);
  const startNewShift = useGameStore((s) => s.startNewShift);
  const resumeSavedShift = useGameStore((s) => s.resumeSavedShift);
  const setMode = useGameStore((s) => s.setMode);
  const openCharacterSheet = useGameStore((s) => s.openCharacterSheet);
  const touchControls = useGameStore((s) => s.settings.touchControls);
  const masterVolume = useGameStore((s) => s.settings.masterVolume);
  const updateSettings = useGameStore((s) => s.updateSettings);

  const [showControls, setShowControls] = useState(false);
  const [controlsTab, setControlsTab] = useState<'desktop' | 'touch'>(
    touchControls ? 'touch' : 'desktop',
  );
  const [confirmOverwrite, setConfirmOverwrite] = useState(false);
  const [ambientUnlocked, setAmbientUnlocked] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState(0);

  useEffect(() => {
    setControlsTab(touchControls ? 'touch' : 'desktop');
  }, [touchControls]);

  const menuItems = useMemo<MenuActionId[]>(() => {
    return hasSavedShift
      ? ['resume', 'start', 'settings', 'controls', 'character-sheet']
      : ['start', 'settings', 'controls', 'character-sheet'];
  }, [hasSavedShift]);

  const formattedSave = lastSavedAt
    ? new Date(lastSavedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : null;

  const toggleTitleAmbient = useCallback(() => {
    if (!ambientUnlocked) {
      audioEngine.unlockAndStart(masterVolume > 0 ? masterVolume : 0.72);
      audioEngine.setAmbientActive(true, true);
      audioEngine.playSwitchToggle(true);
      if (masterVolume === 0) {
        updateSettings({ masterVolume: 0.72 });
      }
      setAmbientUnlocked(true);
      return;
    }
    const nextMuted = masterVolume > 0;
    const nextVol = nextMuted ? 0 : 0.72;
    updateSettings({ masterVolume: nextVol });
    audioEngine.setMasterVolume(nextVol);
    if (!nextMuted) {
      audioEngine.setAmbientActive(true, true);
    }
  }, [ambientUnlocked, masterVolume, updateSettings]);

  const launchNewShift = useCallback(() => {
    setConfirmOverwrite(false);
    startNewShift();
    onEnterPlay();
  }, [startNewShift, onEnterPlay]);

  const handleStartClick = useCallback(() => {
    if (hasSavedShift && !confirmOverwrite) {
      setConfirmOverwrite(true);
      return;
    }
    launchNewShift();
  }, [hasSavedShift, confirmOverwrite, launchNewShift]);

  const handleResumeClick = useCallback(async () => {
    setConfirmOverwrite(false);
    await resumeSavedShift();
    onEnterPlay();
  }, [resumeSavedShift, onEnterPlay]);

  const triggerMenuAction = useCallback(
    (action: MenuActionId) => {
      if (action === 'resume') {
        void handleResumeClick();
      } else if (action === 'start') {
        handleStartClick();
      } else if (action === 'settings') {
        setMode('paused');
      } else if (action === 'controls') {
        setShowControls(true);
      } else if (action === 'character-sheet') {
        openCharacterSheet('title');
      }
    },
    [handleResumeClick, handleStartClick, setMode, openCharacterSheet],
  );

  // Full PC keyboard menu navigation (ArrowUp/Down, W/S, Enter, Escape)
  useEffect(() => {
    if (!isReady) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (showControls) {
        if (event.code === 'Escape' || event.code === 'Enter') {
          event.preventDefault();
          setShowControls(false);
        }
        return;
      }
      if (confirmOverwrite) {
        if (event.code === 'Escape') {
          event.preventDefault();
          setConfirmOverwrite(false);
        } else if (event.code === 'Enter') {
          event.preventDefault();
          launchNewShift();
        }
        return;
      }
      if (event.code === 'ArrowDown' || event.code === 'KeyS') {
        event.preventDefault();
        setFocusedIndex((idx) => (idx + 1) % menuItems.length);
      } else if (event.code === 'ArrowUp' || event.code === 'KeyW') {
        event.preventDefault();
        setFocusedIndex((idx) => (idx - 1 + menuItems.length) % menuItems.length);
      } else if (event.code === 'Enter' || event.code === 'Space') {
        // Avoid hijacking Space/Enter when focus is already on an interactive button
        if (document.activeElement instanceof HTMLButtonElement) return;
        event.preventDefault();
        const target = menuItems[focusedIndex] ?? menuItems[0];
        triggerMenuAction(target);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    isReady,
    showControls,
    confirmOverwrite,
    menuItems,
    focusedIndex,
    triggerMenuAction,
    launchNewShift,
  ]);

  const audioIsOn = ambientUnlocked && masterVolume > 0;

  return (
    <div
      className={`fixed inset-0 z-20 flex flex-col justify-between overflow-hidden select-none transition-opacity duration-500 ${
        isReady ? 'opacity-100' : 'pointer-events-none opacity-0'
      }`}
    >
      {/* Responsive atmospheric scrim: bottom-heavy on mobile portrait so the 3D desk shines above, left-heavy on desktop */}
      <div
        className="pointer-events-none absolute inset-0 md:hidden"
        style={{
          background:
            'linear-gradient(180deg, rgba(7,9,11,0.72) 0%, rgba(7,9,11,0.08) 28%, rgba(7,9,11,0.22) 48%, rgba(7,9,11,0.88) 70%, rgba(7,9,11,0.97) 100%)',
        }}
      />
      <div
        className="pointer-events-none absolute inset-0 hidden md:block"
        style={{
          background:
            'linear-gradient(95deg, rgba(7,9,11,0.94) 0%, rgba(7,9,11,0.78) 34%, rgba(7,9,11,0.28) 58%, rgba(7,9,11,0.06) 82%, rgba(7,9,11,0.42) 100%)',
        }}
      />
      <div className="vignette-overlay pointer-events-none absolute inset-0 opacity-75" />
      <div className="title-scanlines pointer-events-none absolute inset-0 opacity-20" />

      {/* Top Security Feed / CCTV Corner Bar */}
      <header
        className="relative z-10 flex items-center justify-between px-5 pt-4 sm:px-10 sm:pt-7"
        style={{
          paddingTop: 'max(1rem, env(safe-area-inset-top))',
          paddingLeft: 'max(1.25rem, env(safe-area-inset-left))',
          paddingRight: 'max(1.25rem, env(safe-area-inset-right))',
        }}
      >
        <div className="flex items-center gap-2.5 font-mono text-[10px] tracking-[0.2em] text-[#A8B2BC] uppercase sm:text-[11px]">
          <span className="inline-flex items-center gap-1.5 border border-[#C94A3F]/45 bg-[#190D0D]/80 px-2 py-0.5 text-[#F1847A]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#E54D42] animate-pulse" />
            <span>REC</span>
          </span>
          <span className="hidden sm:inline text-[#D5DCE3]">CAM 01 · STATION 14-A</span>
          <span className="sm:hidden text-[#D5DCE3]">CAM 01 · 14-A</span>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <div className="hidden items-center gap-2 font-mono text-[11px] tracking-[0.16em] text-[#8E99A4] tabular-nums sm:flex">
            <span>00:00:00</span>
            <span className="text-white/25">|</span>
            <span>68.0°F</span>
          </div>

          <button
            type="button"
            onClick={toggleTitleAmbient}
            className={`inline-flex min-h-[36px] items-center gap-1.5 border px-2.5 py-1 font-mono text-[10px] tracking-[0.14em] uppercase transition-colors sm:px-3 sm:text-[11px] ${
              audioIsOn
                ? 'border-[#D99B38]/55 bg-[#1B1710]/85 text-[#F0C16B]'
                : 'border-white/15 bg-[#0D1116]/80 text-[#9AA3AD] hover:border-white/30 hover:text-[#E6E8EA]'
            }`}
            title={audioIsOn ? 'Mute ambient room tone' : 'Enable ambient room tone'}
          >
            {audioIsOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            <span>{audioIsOn ? 'Sound On' : 'Sound'}</span>
          </button>
        </div>
      </header>

      {/* Main Title & Action Dock: anchored bottom on mobile portrait, centered-left on desktop */}
      <main
        className="relative z-10 flex flex-1 flex-col justify-end px-5 pb-3 md:justify-center md:px-12 md:pb-0 lg:px-16"
        style={{
          paddingLeft: 'max(1.25rem, env(safe-area-inset-left))',
          paddingRight: 'max(1.25rem, env(safe-area-inset-right))',
        }}
      >
        <div
          className={`w-full max-w-md md:max-w-lg ${isReady ? 'animate-title-enter' : ''}`}
        >
          {/* Corporate Kicker */}
          <div className="flex items-center gap-2.5 font-mono text-[10px] tracking-[0.22em] text-[#9AA3AD] uppercase sm:text-[11px]">
            <span className="h-px w-5 bg-[#D99B38]/80" />
            <span>Meridian Actuarial &amp; Records · Floor 14</span>
          </div>

          {/* Primary Display Title */}
          <h1 className="title-text-glow mt-2.5 font-[var(--font-display)] text-[3.25rem] font-bold leading-[0.9] tracking-[0.04em] text-[#F1F3F5] sm:mt-3.5 sm:text-7xl lg:text-[5.25rem]">
            NIGHT SHIFT
          </h1>
          <div className="mt-1.5 flex items-center gap-3 sm:mt-2">
            <span className="h-[2px] w-8 bg-[#D99B38]" />
            <p className="font-[var(--font-display)] text-lg font-medium tracking-[0.22em] text-[#E0A645] uppercase sm:text-2xl">
              The Last Employee
            </p>
          </div>

          {/* Concise Atmospheric Hook */}
          <p className="mt-3 max-w-sm text-xs leading-relaxed text-[#B2BBC5] sm:mt-4 sm:max-w-md sm:text-sm">
            Midnight to 6:00 AM relief security post. Complete your Floor 14 rounds, log anomalies,
            and stay on Channel 04—no matter what the corridors show.
          </p>

          {/* Primary & Utility Menu Stack */}
          <nav
            aria-label="Main Menu"
            className="mt-5 flex flex-col gap-2.5 sm:mt-7 sm:max-w-[340px]"
          >
            {hasSavedShift && (
              <button
                type="button"
                onClick={() => void handleResumeClick()}
                onMouseEnter={() => setFocusedIndex(menuItems.indexOf('resume'))}
                className={`group relative flex min-h-[52px] w-full items-center justify-between border-l-[3px] px-4 py-3 text-left transition-all ${
                  menuItems[focusedIndex] === 'resume'
                    ? 'border-[#FFE1A8] bg-[#E3A845] text-[#0B0D0F] shadow-[0_0_28px_rgba(217,155,56,0.28)]'
                    : 'border-[#F0C16B] bg-[#D99B38] text-[#0B0D0F] hover:bg-[#E3A845]'
                }`}
              >
                <span className="flex items-center gap-2.5 text-sm font-bold tracking-[0.12em] uppercase">
                  <Play className="h-4 w-4 fill-current" />
                  <span>Resume Shift</span>
                </span>
                <span className="flex items-center gap-1.5 font-mono text-[11px] font-semibold text-[#0B0D0F]/75 tabular-nums">
                  {formattedSave && <span>{formattedSave}</span>}
                  <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={handleStartClick}
              onMouseEnter={() => setFocusedIndex(menuItems.indexOf('start'))}
              className={`group relative flex min-h-[52px] w-full items-center justify-between border-l-[3px] px-4 py-3 text-left transition-all ${
                hasSavedShift
                  ? menuItems[focusedIndex] === 'start'
                    ? 'border-[#D99B38] bg-[#192028]/95 text-white ring-1 ring-white/20'
                    : 'border-white/25 bg-[#11161C]/90 text-[#E6E8EA] ring-1 ring-white/10 hover:border-[#D99B38]/80 hover:bg-[#181F27]'
                  : menuItems[focusedIndex] === 'start'
                    ? 'border-[#FFE1A8] bg-[#E3A845] text-[#0B0D0F] shadow-[0_0_28px_rgba(217,155,56,0.28)]'
                    : 'border-[#F0C16B] bg-[#D99B38] text-[#0B0D0F] hover:bg-[#E3A845]'
              }`}
            >
              <span className="flex items-center gap-2.5 text-sm font-bold tracking-[0.12em] uppercase">
                {hasSavedShift ? (
                  <RotateCcw className="h-4 w-4" />
                ) : (
                  <Play className="h-4 w-4 fill-current" />
                )}
                <span>{hasSavedShift ? 'Start New Shift' : 'Begin Shift'}</span>
              </span>
              <span
                className={`flex items-center gap-1.5 font-mono text-[10px] tracking-wider uppercase ${
                  hasSavedShift ? 'text-[#9AA3AD]' : 'text-[#0B0D0F]/75'
                }`}
              >
                {!touchControls && !hasSavedShift && (
                  <span className="hidden border border-[#0B0D0F]/25 px-1.5 py-0.5 text-[10px] font-semibold sm:inline">
                    ENTER
                  </span>
                )}
                <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </span>
            </button>

            {/* Safe inline confirmation before overwriting an existing saved shift */}
            {confirmOverwrite && hasSavedShift && (
              <div className="flex items-center justify-between gap-2 border border-[#D99B38]/40 bg-[#17130D]/95 px-3.5 py-2.5 text-xs">
                <span className="text-[#E6D5B8]">Replace saved shift?</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmOverwrite(false)}
                    className="min-h-[34px] border border-white/15 px-2.5 font-mono text-[11px] text-[#B6BEC7] hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={launchNewShift}
                    className="min-h-[34px] bg-[#C94A3F] px-3 font-mono text-[11px] font-semibold text-white hover:bg-[#D85A4F]"
                  >
                    Overwrite
                  </button>
                </div>
              </div>
            )}

            {/* Utility Actions Row */}
            <div className="grid grid-cols-2 gap-2.5 pt-0.5">
              <button
                type="button"
                onClick={() => setMode('paused')}
                onMouseEnter={() => setFocusedIndex(menuItems.indexOf('settings'))}
                className={`flex min-h-[46px] items-center justify-center gap-2 border px-3.5 py-2.5 text-xs font-semibold tracking-[0.12em] uppercase transition-colors ${
                  menuItems[focusedIndex] === 'settings'
                    ? 'border-[#D99B38]/70 bg-[#171D24]/95 text-white'
                    : 'border-white/14 bg-[#0F1419]/88 text-[#CFD5DC] hover:border-white/28 hover:text-white'
                }`}
              >
                <Settings className="h-3.5 w-3.5 text-[#D99B38]" />
                <span>Settings</span>
              </button>

              <button
                type="button"
                onClick={() => setShowControls(true)}
                onMouseEnter={() => setFocusedIndex(menuItems.indexOf('controls'))}
                className={`flex min-h-[46px] items-center justify-center gap-2 border px-3.5 py-2.5 text-xs font-semibold tracking-[0.12em] uppercase transition-colors ${
                  menuItems[focusedIndex] === 'controls'
                    ? 'border-[#D99B38]/70 bg-[#171D24]/95 text-white'
                    : 'border-white/14 bg-[#0F1419]/88 text-[#CFD5DC] hover:border-white/28 hover:text-white'
                }`}
              >
                {touchControls ? (
                  <Smartphone className="h-3.5 w-3.5 text-[#D99B38]" />
                ) : (
                  <Gamepad2 className="h-3.5 w-3.5 text-[#D99B38]" />
                )}
                <span>Controls</span>
              </button>
            </div>

            {/* Production Art & 3D Rig Dossier */}
            <button
              type="button"
              onClick={() => openCharacterSheet('title')}
              onMouseEnter={() => setFocusedIndex(menuItems.indexOf('character-sheet'))}
              className={`group flex min-h-[44px] w-full items-center justify-between border px-3.5 py-2 text-left transition-colors ${
                menuItems[focusedIndex] === 'character-sheet'
                  ? 'border-[#89B4D4]/75 bg-[#131C24]/95 text-white'
                  : 'border-white/12 bg-[#0D1217]/82 text-[#B8C4D0] hover:border-[#89B4D4]/45 hover:bg-[#121A22]/90 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.11em] uppercase">
                <FileText className="h-3.5 w-3.5 text-[#89B4D4]" />
                <span>Marcus Hale (#407) Character Sheet</span>
              </span>
              <span className="flex items-center gap-1.5 font-mono text-[10px] tracking-wider text-[#7F95AA] uppercase">
                <span className="hidden sm:inline">3D + Specs</span>
                <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </button>
          </nav>
        </div>
      </main>

      {/* Bottom Production Footer Strip */}
      <footer
        className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-t border-white/8 bg-[#07090B]/65 px-5 py-3 font-mono text-[10px] tracking-[0.14em] text-[#838E99] uppercase backdrop-blur-[2px] sm:px-10 sm:py-3.5 sm:text-[11px]"
        style={{
          paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))',
          paddingLeft: 'max(1.25rem, env(safe-area-inset-left))',
          paddingRight: 'max(1.25rem, env(safe-area-inset-right))',
        }}
      >
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 text-[#AEB8C2]">
            <Headphones className="h-3.5 w-3.5 text-[#D99B38]" />
            <span className="hidden sm:inline">Headphones Recommended</span>
            <span className="sm:hidden">Audio Recommended</span>
          </span>
          <span className="hidden text-white/20 md:inline">·</span>
          <span className="hidden md:inline">Auto-Save Active</span>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => updateSettings({ touchControls: !touchControls })}
            className="inline-flex items-center gap-1.5 border border-white/12 bg-white/[0.03] px-2 py-0.5 text-[10px] text-[#C5CDD6] transition-colors hover:border-[#D99B38]/55 hover:text-white"
            title="Switch between PC Keyboard/Mouse and Mobile Touch controls"
          >
            {touchControls ? (
              <>
                <Smartphone className="h-3 w-3 text-[#D99B38]" />
                <span>Touch</span>
              </>
            ) : (
              <>
                <Monitor className="h-3 w-3 text-[#D99B38]" />
                <span>PC · KB/Mouse</span>
              </>
            )}
          </button>
          <span className="hidden text-white/20 sm:inline">·</span>
          <span className="hidden text-[#6E7882] sm:inline">Meridian Floor 14</span>
        </div>
      </footer>

      {/* Dedicated Responsive Controls Modal Sheet (never pushes buttons off-screen on mobile) */}
      {showControls && (
        <div
          className="fixed inset-0 z-30 flex items-end justify-center bg-[#040608]/82 p-4 backdrop-blur-[3px] sm:items-center sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Controls Reference"
          onClick={() => setShowControls(false)}
        >
          <div
            className="w-full max-w-md border border-white/16 bg-[#0F1419]/98 p-5 shadow-2xl sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
              <div>
                <p className="font-mono text-[10px] tracking-[0.2em] text-[#D99B38] uppercase">
                  Station 14-A Field Guide
                </p>
                <h2 className="mt-0.5 font-[var(--font-display)] text-2xl font-bold tracking-wide text-[#ECEEF0]">
                  CONTROLS
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowControls(false)}
                className="flex h-10 w-10 items-center justify-center border border-white/12 bg-white/[0.03] text-[#B6BEC7] hover:border-white/30 hover:text-white"
                aria-label="Close Controls"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* PC / Mobile Tab Switcher */}
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setControlsTab('desktop')}
                className={`flex min-h-[38px] items-center justify-center gap-2 border font-mono text-[11px] uppercase transition-colors ${
                  controlsTab === 'desktop'
                    ? 'border-[#D99B38] bg-[#D99B38]/15 text-[#F0C16B]'
                    : 'border-white/10 bg-white/[0.02] text-[#9AA3AD] hover:text-white'
                }`}
              >
                <Keyboard className="h-3.5 w-3.5" />
                <span>PC / Keyboard</span>
              </button>
              <button
                type="button"
                onClick={() => setControlsTab('touch')}
                className={`flex min-h-[38px] items-center justify-center gap-2 border font-mono text-[11px] uppercase transition-colors ${
                  controlsTab === 'touch'
                    ? 'border-[#D99B38] bg-[#D99B38]/15 text-[#F0C16B]'
                    : 'border-white/10 bg-white/[0.02] text-[#9AA3AD] hover:text-white'
                }`}
              >
                <Smartphone className="h-3.5 w-3.5" />
                <span>Mobile / Touch</span>
              </button>
            </div>

            {controlsTab === 'touch' ? (
              <dl className="mt-4 space-y-2.5 text-xs">
                {[
                  ['Move', 'Left Virtual Joystick'],
                  ['Look Around', 'Drag Right Side of Screen'],
                  ['Interact / Swipe', 'Tap Center Prompt'],
                  ['Flashlight / Crouch / Sprint', 'Bottom-Right Action Pad'],
                  ['Dispatch Radio & Pause', 'Top-Right HUD Buttons'],
                ].map(([label, binding]) => (
                  <div
                    key={label}
                    className="flex items-center justify-between gap-4 border-b border-white/6 pb-2"
                  >
                    <dt className="text-[#9AA3AD]">{label}</dt>
                    <dd className="meridian-kbd">{binding}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <dl className="mt-4 grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-2 sm:gap-x-5">
                {[
                  ['Move', 'W A S D'],
                  ['Look', 'Mouse'],
                  ['Sprint', 'Shift'],
                  ['Crouch', 'C / Ctrl'],
                  ['Flashlight', 'F'],
                  ['Interact', 'E'],
                  ['Dispatch Radio', 'R'],
                  ['Shift Log', 'J / Tab'],
                  ['Pause / Menu', 'Esc'],
                  ['Perf HUD', 'P'],
                ].map(([label, binding]) => (
                  <div
                    key={label}
                    className="flex items-center justify-between gap-2 border-b border-white/6 pb-1.5"
                  >
                    <dt className="text-[#9AA3AD]">{label}</dt>
                    <dd className="meridian-kbd">{binding}</dd>
                  </div>
                ))}
              </dl>
            )}

            <button
              type="button"
              onClick={() => setShowControls(false)}
              className="mt-5 min-h-[44px] w-full bg-[#D99B38] text-xs font-bold tracking-[0.14em] text-[#0B0D0F] uppercase transition-colors hover:bg-[#E4AA4B]"
            >
              Back to Title
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
