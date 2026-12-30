import { RotateCcw, Compass } from 'lucide-react';
import { hallwayAnomalySignal } from '../scene/anomalies/anomalySignal';
import {
  ALL_STORY_MEMOS,
  PATROL_CHECKPOINTS,
  PBX_VOICEMAILS,
  useGameStore,
} from '../state/useGameStore';
import { ENDING_CONTENT } from '../story/storyData';

interface EndingOverlayProps {
  onContinueExploring: () => void;
}

export function EndingOverlay({ onContinueExploring }: EndingOverlayProps) {
  const world = useGameStore((s) => s.world);
  const continueAfterEnding = useGameStore((s) => s.continueAfterEnding);
  const startNewShift = useGameStore((s) => s.startNewShift);

  const endingId = world.story.endingReached;
  if (!endingId) return null;

  const content = ENDING_CONTENT[endingId];
  const isCryo = content.accent === 'cryo';
  const tempDisplay = `${hallwayAnomalySignal.ambientTempF.toFixed(1)}°F`;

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
        className={`flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-y-auto border bg-[#0E1216] text-[#E6E8EA] ${
          isCryo ? 'border-[#79BFE8]/45' : 'border-[#D99B38]/45'
        }`}
      >
        {/* Top Accent Rule */}
        <div className={`h-1 w-full ${isCryo ? 'bg-[#79BFE8]' : 'bg-[#D99B38]'}`} />

        <div className="p-6 sm:p-8">
          <div
            className={`font-mono text-xs tracking-wider uppercase ${
              isCryo ? 'text-[#8ECDF0]' : 'text-[#E3AA4D]'
            }`}
          >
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
          </div>

          {/* Institutional Shift Summary Metrics */}
          <div className="mt-6 grid grid-cols-2 gap-3 border-y border-white/10 py-4 font-mono text-xs sm:grid-cols-4">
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
              <div className="text-[10px] text-[#7F8994]">PBX RECORDINGS</div>
              <div className="mt-0.5 text-sm font-semibold text-[#ECEEF0] tabular-nums">
                {world.story.heardVoicemails.length}/{PBX_VOICEMAILS.length}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-[#7F8994]">FLOOR 14 TEMP</div>
              <div className="mt-0.5 text-sm font-semibold text-[#ECEEF0] tabular-nums">
                {world.story.chillerShutdown ? `${tempDisplay} (Thawed)` : tempDisplay}
              </div>
            </div>
          </div>

          <div className="mt-4 font-mono text-[11px] text-[#8A949E]">
            {content.finalLogEntry}
          </div>

          {/* Actions */}
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={handleContinue}
              className={`flex min-h-[46px] flex-1 items-center justify-center gap-2 px-5 py-2.5 text-xs font-semibold transition-colors ${
                isCryo
                  ? 'bg-[#79BFE8] text-[#081016] hover:bg-[#93CEEF]'
                  : 'bg-[#D99B38] text-[#0B0D0F] hover:bg-[#E4AC4E]'
              }`}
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
