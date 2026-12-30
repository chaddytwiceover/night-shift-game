import { useGameStore } from '../state/useGameStore';

interface MemoModalProps {
  onCloseReturnToPlay: () => void;
}

export function MemoModal({ onCloseReturnToPlay }: MemoModalProps) {
  const activeMemo = useGameStore((s) => s.activeMemo);
  const closeMemo = useGameStore((s) => s.closeMemo);

  if (!activeMemo) return null;

  const handleClose = () => {
    closeMemo();
    onCloseReturnToPlay();
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#080A0C]/84 p-4 sm:p-6">
      <div className="max-h-[90dvh] w-full max-w-xl overflow-y-auto border border-[#C6C1B2]/35 bg-[#E8E4D8] p-5 text-[#1C2126] shadow-2xl sm:p-8">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#1C2126]/20 pb-3">
          <span className="font-[var(--font-display)] text-base font-bold tracking-wide text-[#1C2126] sm:text-lg">
            MERIDIAN ACTUARIAL &amp; RECORDS CORP.
          </span>
          <span className="font-mono text-xs text-[#4C555E]">{activeMemo.documentCode}</span>
        </div>

        <h2 className="mt-4 font-[var(--font-display)] text-2xl font-bold text-[#14181C]">
          {activeMemo.title}
        </h2>

        <dl className="mt-3 grid grid-cols-1 gap-2 border-y border-[#1C2126]/15 py-2.5 text-xs sm:grid-cols-3">
          <div>
            <dt className="font-mono text-[10px] text-[#5B646E]">FROM</dt>
            <dd className="font-medium text-[#1C2126]">{activeMemo.from}</dd>
          </div>
          <div>
            <dt className="font-mono text-[10px] text-[#5B646E]">TO</dt>
            <dd className="font-medium text-[#1C2126]">{activeMemo.to}</dd>
          </div>
          <div>
            <dt className="font-mono text-[10px] text-[#5B646E]">DATE</dt>
            <dd className="font-medium text-[#1C2126]">{activeMemo.date}</dd>
          </div>
        </dl>

        <div className="mt-4 space-y-3.5 text-sm leading-relaxed text-[#252B32] sm:mt-5">
          {activeMemo.paragraphs.map((p, idx) => (
            <p key={idx}>{p}</p>
          ))}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#1C2126]/15 pt-4">
          <span className="font-mono text-[10px] text-[#5C646C]">{activeMemo.footerNote}</span>
          <button
            type="button"
            onClick={handleClose}
            className="min-h-[44px] bg-[#1C2126] px-5 py-2.5 text-xs font-semibold text-[#E8E4D8] transition-colors hover:bg-[#2C343B]"
          >
            Put Down
          </button>
        </div>
      </div>
    </div>
  );
}
