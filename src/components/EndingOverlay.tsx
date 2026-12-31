import { Check, Compass, Lock, RotateCcw } from 'lucide-react';
import { hallwayAnomalySignal } from '../scene/anomalies/anomalySignal';
import {
  ALL_STORY_MEMOS,
  PATROL_CHECKPOINTS,
  PBX_VOICEMAILS,
  STORY_CLUES_CATALOG,
  useGameStore,
} from '../state/useGameStore';
import {
  ENDING_CONTENT,
  formatDispositionLabel,
  getEpilogueStanceAddendum,
  getKellermanDisposition,
} from '../story/storyData';
import type { StoryEndingId } from '../types/game';

interface EndingOverlayProps {
  onContinueExploring: () => void;
}

const ALL_ENDING_BADGES: Array<{ id: StoryEndingId; code: string; label: string }> = [
  { id: 'expose-coverup', code: 'A', label: 'The Thaw' },
  { id: 'obey-kellerman', code: 'B', label: 'The Last Employee' },
  { id: 'permanent-night-staff', code: 'C', label: 'Permanent Night Staff' },
];

export function EndingOverlay({ onContinueExploring }: EndingOverlayProps) {
  const world = useGameStore((s) => s.world);
  const unlockedEndings = useGameStore((s) => s.unlockedEndings);
  const continueAfterEnding = useGameStore((s) => s.continueAfterEnding);
  const startNewShift = useGameStore((s) => s.startNewShift);

  const endingId = world.story.endingReached;
  if (!endingId) return null;

  const content = ENDING_CONTENT[endingId];
  const accent = content.accent;
  const tempDisplay = `${hallwayAnomalySignal.ambientTempF.toFixed(1)}°F`;
  const disposition = getKellermanDisposition(world.story.kellermanSuspicion);
  const collectedAllMemos = world.readMemos.length >= ALL_STORY_MEMOS.length;
  const heardAllVoicemails = world.story.heardVoicemails.length >= PBX_VOICEMAILS.length;
  const stanceAddendum = getEpilogueStanceAddendum(
    endingId,
    world.story.kellermanSuspicion,
    collectedAllMemos,
    heardAllVoicemails,
  );
  const effectiveUnlocked = unlockedEndings.includes(endingId)
    ? unlockedEndings
    : [...unlockedEndings, endingId];

  const borderClass =
    accent === 'cryo'
      ? 'border-[#79BFE8]/45'
      : accent === 'amber'
        ? 'border-[#D99B38]/45'
        : 'border-[#9AA8B6]/45';
  const ruleClass =
    accent === 'cryo' ? 'bg-[#79BFE8]' : accent === 'amber' ? 'bg-[#D99B38]' : 'bg-[#9AA8B6]';
  const kickerClass =
    accent === 'cryo'
      ? 'text-[#8ECDF0]'
      : accent === 'amber'
        ? 'text-[#E3AA4D]'
        : 'text-[#BAC6D2]';
  const primaryBtnClass =
    accent === 'cryo'
      ? 'bg-[#79BFE8] text-[#081016] hover:bg-[#93CEEF]'
      : accent === 'amber'
        ? 'bg-[#D99B38] text-[#0B0D0F] hover:bg-[#E4AC4E]'
        : 'bg-[#C4CFD9] text-[#0A0E12] hover:bg-[#D7E0E8]';

  const handleContinue = () => {
    continueAfterEnding();
    onContinueExploring();
  };

  const handleRestart = () => {
    startNewShift();
    onContinueExploring();
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#06080A]/94 p-4 sm:p-6">
      <div
        className={`flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-y-auto border bg-[#0E1216] text-[#E6E8EA] ${borderClass}`}
      >
        {/* Top Accent Rule */}
        <div className={`h-1 w-full ${ruleClass}`} />

        <div className="p-6 sm:p-8">
          <div className={`font-mono text-xs tracking-wider uppercase ${kickerClass}`}>
            {content.kicker}
          </div>

          <h1 className="mt-2 font-[var(--font-display)] text-4xl font-bold tracking-wide text-[#F3F5F7] sm:text-5xl">
            {content.title}
          </h1>

          <p className="mt-1 font-mono text-xs text-[#8F99A3]">{content.subtitle}</p>

          <div className="mt-6 space-y-4 text-sm leading-relaxed text-[#D7DDE3]">
            {content.paragraphs.map((p, idx) => (
              <p key={idx}>{p}</p>
            ))}
            <p className="border-l-2 border-white/20 pl-3.5 text-xs leading-relaxed text-[#B6C0CA] italic sm:text-sm">
              {stanceAddendum}
            </p>
          </div>

          {/* Institutional Shift Summary Metrics */}
          <div className="mt-6 grid grid-cols-2 gap-3 border-y border-white/10 py-4 font-mono text-xs sm:grid-cols-3">
            <div>
              <div className="text-[10px] text-[#7F8994]">CHECKPOINTS</div>
              <div className="mt-0.5 text-sm font-semibold text-[#ECEEF0] tabular-nums">
                {world.story.patrolCheckpoints.length}/{PATROL_CHECKPOINTS.length}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-[#7F8994]">EVIDENCE MEMOS</div>
              <div className="mt-0.5 text-sm font-semibold text-[#ECEEF0] tabular-nums">
                {world.readMemos.length}/{ALL_STORY_MEMOS.length}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-[#7F8994]">PHYSICAL CLUES</div>
              <div className="mt-0.5 text-sm font-semibold text-[#ECEEF0] tabular-nums">
                {world.story.inspectedClues.length}/{STORY_CLUES_CATALOG.length}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-[#7F8994]">PBX RECORDINGS</div>
              <div className="mt-0.5 text-sm font-semibold text-[#ECEEF0] tabular-nums">
                {world.story.heardVoicemails.length}/{PBX_VOICEMAILS.length}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-[#7F8994]">ANOMALIES LOGGED</div>
              <div className="mt-0.5 text-sm font-semibold text-[#ECEEF0] tabular-nums">
                {world.story.loggedAnomalies.length}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-[#7F8994]">SUPERVISOR / TEMP</div>
              <div className="mt-0.5 text-sm font-semibold text-[#ECEEF0] tabular-nums">
                {formatDispositionLabel(disposition)} ·{' '}
                {world.story.chillerShutdown ? `${tempDisplay} (Thawed)` : tempDisplay}
              </div>
            </div>
          </div>

          {/* Persistent Ending Archive Tracker */}
          <div className="mt-4 border border-white/10 bg-[#12171D] p-3">
            <div className="flex items-center justify-between font-mono text-[10px] text-[#8F99A3]">
              <span>FLOOR 14 ARCHIVE ENDINGS UNLOCKED</span>
              <span className="tabular-nums text-[#D99B38]">
                {effectiveUnlocked.length}/{ALL_ENDING_BADGES.length}
              </span>
            </div>
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
              {ALL_ENDING_BADGES.map((badge) => {
                const unlocked = effectiveUnlocked.includes(badge.id);
                const isCurrent = badge.id === endingId;
                return (
                  <div
                    key={badge.id}
                    className={`flex items-center gap-2 border px-2.5 py-1.5 font-mono text-[11px] ${
                      isCurrent
                        ? 'border-[#D99B38]/60 bg-[#1E1A13] text-[#F1D298]'
                        : unlocked
                          ? 'border-[#73C794]/40 bg-[#122019] text-[#9BE0B6]'
                          : 'border-white/8 bg-[#0D1115] text-[#6B7580]'
                    }`}
                  >
                    {unlocked ? (
                      <Check className="h-3 w-3 shrink-0" />
                    ) : (
                      <Lock className="h-3 w-3 shrink-0" />
                    )}
                    <span className="truncate">
                      {badge.code}: {unlocked ? badge.label : 'Locked'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-4 font-mono text-[11px] text-[#8A949E]">
            {content.finalLogEntry}
          </div>

          {/* Actions */}
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={handleContinue}
              className={`flex min-h-[46px] flex-1 items-center justify-center gap-2 px-5 py-2.5 text-xs font-semibold transition-colors ${primaryBtnClass}`}
            >
              <Compass className="h-4 w-4" />
              <span>Continue Exploring Floor 14</span>
            </button>

            <button
              type="button"
              onClick={handleRestart}
              className="flex min-h-[46px] items-center justify-center gap-2 border border-white/18 bg-[#161B21] px-5 py-2.5 text-xs font-medium text-[#E6E8EA] transition-colors hover:border-white/35 hover:bg-[#1C222A]"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Start New Shift</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
