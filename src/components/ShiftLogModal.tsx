import { useState } from 'react';
import {
  Check,
  ClipboardList,
  FileText,
  FolderSearch,
  Lock,
  PhoneIncoming,
  Play,
  Radio,
  Users,
  X,
} from 'lucide-react';
import {
  ALL_STORY_MEMOS,
  formatShiftClock,
  formatZoneLabel,
  PATROL_CHECKPOINTS,
  PBX_VOICEMAILS,
  PERSONNEL_DOSSIERS,
  STORY_CLUES_CATALOG,
  useGameStore,
} from '../state/useGameStore';
import {
  countCoreEvidence,
  deriveHudObjective,
  formatDispositionLabel,
  getActLabel,
  getDispositionSummary,
  getKellermanDisposition,
  hasSuite1408VaultEvidence,
} from '../story/storyData';

interface ShiftLogModalProps {
  onCloseReturnToPlay: () => void;
}

type LogTab = 'objectives' | 'casefile' | 'memos' | 'voicemails';

export function ShiftLogModal({ onCloseReturnToPlay }: ShiftLogModalProps) {
  const [activeTab, setActiveTab] = useState<LogTab>('objectives');
  const [selectedMemoId, setSelectedMemoId] = useState<string>(ALL_STORY_MEMOS[0].id);

  const shiftMinutes = useGameStore((s) => s.shiftMinutes);
  const world = useGameStore((s) => s.world);
  const closeShiftLog = useGameStore((s) => s.closeShiftLog);
  const playPbxVoicemail = useGameStore((s) => s.playPbxVoicemail);

  const story = world.story;
  const readMemos = world.readMemos;
  const objective = deriveHudObjective(world);
  const coreEvidenceCount = countCoreEvidence(world);
  const disposition = getKellermanDisposition(story.kellermanSuspicion);

  const handleClose = () => {
    closeShiftLog();
    onCloseReturnToPlay();
  };

  const selectedMemo =
    ALL_STORY_MEMOS.find((m) => m.id === selectedMemoId) ?? ALL_STORY_MEMOS[0];
  const selectedMemoRead = readMemos.includes(selectedMemo.id);

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#080A0C]/86 p-3 sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          handleClose();
        }
      }}
    >
      <div className="flex h-[90dvh] max-h-[720px] w-full max-w-4xl flex-col overflow-hidden border border-white/15 bg-[#11151A] text-[#E6E8EA]">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-white/10 px-5 py-3.5 sm:px-6">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-[#D99B38]">
              <span>FLOOR 14 SHIFT LOG</span>
              <span className="text-white/30" aria-hidden="true">
                ·
              </span>
              <span className="text-[#9AA3AD]">{getActLabel(story.act)}</span>
              <span className="text-white/30" aria-hidden="true">
                ·
              </span>
              <span className="text-[#9AA3AD] tabular-nums">{formatShiftClock(shiftMinutes)}</span>
            </div>
            <h2 className="mt-0.5 truncate font-[var(--font-display)] text-2xl font-semibold tracking-wide text-[#ECEEF0]">
              Overnight Investigation Dossier — Officer #408
            </h2>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="flex min-h-[40px] items-center gap-1.5 border border-white/15 bg-[#191F26] px-3.5 py-1.5 text-xs font-medium text-[#E6E8EA] transition-colors hover:border-white/35"
          >
            <X className="h-3.5 w-3.5" />
            <span>Close</span>
          </button>
        </div>

        {/* Segmented Navigation Tabs */}
        <div className="flex shrink-0 overflow-x-auto border-b border-white/10 bg-[#0D1014] px-4 sm:px-6">
          <button
            type="button"
            onClick={() => setActiveTab('objectives')}
            className={`flex min-h-[44px] shrink-0 items-center gap-2 border-b-2 px-3.5 py-2.5 text-xs font-medium transition-colors sm:px-4 ${
              activeTab === 'objectives'
                ? 'border-[#D99B38] text-[#ECEEF0]'
                : 'border-transparent text-[#8F99A3] hover:text-[#D4DAE0]'
            }`}
          >
            <ClipboardList className="h-3.5 w-3.5" />
            <span>Objectives</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('casefile')}
            className={`flex min-h-[44px] shrink-0 items-center gap-2 border-b-2 px-3.5 py-2.5 text-xs font-medium transition-colors sm:px-4 ${
              activeTab === 'casefile'
                ? 'border-[#D99B38] text-[#ECEEF0]'
                : 'border-transparent text-[#8F99A3] hover:text-[#D4DAE0]'
            }`}
          >
            <FolderSearch className="h-3.5 w-3.5" />
            <span>
              Case File ({story.inspectedClues.length}/{STORY_CLUES_CATALOG.length})
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('memos')}
            className={`flex min-h-[44px] shrink-0 items-center gap-2 border-b-2 px-3.5 py-2.5 text-xs font-medium transition-colors sm:px-4 ${
              activeTab === 'memos'
                ? 'border-[#D99B38] text-[#ECEEF0]'
                : 'border-transparent text-[#8F99A3] hover:text-[#D4DAE0]'
            }`}
          >
            <FileText className="h-3.5 w-3.5" />
            <span>
              Memos ({readMemos.length}/{ALL_STORY_MEMOS.length})
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('voicemails')}
            className={`flex min-h-[44px] shrink-0 items-center gap-2 border-b-2 px-3.5 py-2.5 text-xs font-medium transition-colors sm:px-4 ${
              activeTab === 'voicemails'
                ? 'border-[#D99B38] text-[#ECEEF0]'
                : 'border-transparent text-[#8F99A3] hover:text-[#D4DAE0]'
            }`}
          >
            <PhoneIncoming className="h-3.5 w-3.5" />
            <span>
              PBX ({story.heardVoicemails.length}/{PBX_VOICEMAILS.length})
            </span>
          </button>
        </div>

        {/* Tab Body */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5 sm:p-6">
          {activeTab === 'objectives' && (
            <div className="space-y-6">
              {/* Active Priority Directive */}
              <div className="border border-[#D99B38]/35 bg-[#161B21] p-4">
                <div className="font-mono text-[11px] text-[#D99B38]">CURRENT OBJECTIVE</div>
                <p className="mt-1 text-sm font-medium text-[#ECEEF0]">{objective.primaryLine}</p>
                {objective.secondaryHint && (
                  <p className="mt-1 text-xs text-[#9AA3AD]">{objective.secondaryHint}</p>
                )}
              </div>

              {/* Three-Act Structured Checklist */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {/* Act I & II Progression */}
                <div className="space-y-4">
                  <div className="border border-white/10 bg-[#14191F] p-4">
                    <div className="flex items-center justify-between font-mono text-[11px] text-[#9AA3AD]">
                      <span>ACT I · ROUTINE ROUNDS</span>
                      <span className="tabular-nums">
                        {story.act > 1 ? 'COMPLETE' : 'IN PROGRESS'}
                      </span>
                    </div>
                    <ul className="mt-3 space-y-2 text-xs">
                      <ChecklistRow
                        done={readMemos.includes('memo-shift-handover')}
                        label="Review R. Vance’s handover memo on Security Desk 14-A"
                      />
                      {PATROL_CHECKPOINTS.map((cp) => (
                        <ChecklistRow
                          key={cp.id}
                          done={story.patrolCheckpoints.includes(cp.id)}
                          label={`${cp.code}: ${cp.zoneLabel}`}
                        />
                      ))}
                      <ChecklistRow
                        done={story.auxBreakerRestored}
                        label="Restore Auxiliary Breaker Panel inside Electrical Closet 14-U"
                      />
                      <ChecklistRow
                        done={coreEvidenceCount >= 1}
                        label="Uncover an initial #407 discrepancy record or PBX recording"
                      />
                    </ul>
                  </div>

                  <div className="border border-white/10 bg-[#14191F] p-4">
                    <div className="flex items-center justify-between font-mono text-[11px] text-[#9AA3AD]">
                      <span>ACT II · THE PAYROLL GHOST</span>
                      <span className="tabular-nums">
                        {story.act > 2
                          ? 'COMPLETE'
                          : story.act < 2
                            ? 'LOCKED'
                            : `${Math.min(coreEvidenceCount, 3)}/3 LEADS`}
                      </span>
                    </div>
                    {story.act < 2 ? (
                      <p className="mt-3 text-xs leading-relaxed text-[#7E8893]">
                        Complete all Act I patrol scans, restore the 14-U Auxiliary Breaker, and
                        uncover an initial #407 discrepancy to unlock Act II and Maintenance Wing
                        14-M.
                      </p>
                    ) : (
                      <ul className="mt-3 space-y-2 text-xs">
                        <ChecklistRow
                          done={coreEvidenceCount >= 3}
                          label={`Compile 3 corroborating #407 evidence leads (${Math.min(coreEvidenceCount, 3)}/3) to override Suite 1408 seal`}
                        />
                        <ChecklistRow
                          done={hasSuite1408VaultEvidence(world)}
                          label="Enter Suite 1408 Cold Archive & inspect Ext. 406 or Hale’s clipboard"
                        />
                      </ul>
                    )}
                  </div>
                </div>

                {/* Act III Climax Paths */}
                <div className="border border-white/10 bg-[#14191F] p-4">
                  <div className="flex items-center justify-between font-mono text-[11px] text-[#9AA3AD]">
                    <span>ACT III · CONTAINMENT OR EXPOSURE</span>
                    <span>
                      {story.endingReached
                        ? 'RESOLVED'
                        : story.act < 3
                          ? 'LOCKED'
                          : 'DECISION ACTIVE'}
                    </span>
                  </div>

                  {story.act < 3 ? (
                    <p className="mt-3 text-xs leading-relaxed text-[#7E8893]">
                      Uncover what really happened to Marcus Hale (#407) inside Suite 1408 to
                      confront Night Supervisor H. Kellerman’s containment order.
                    </p>
                  ) : (
                    <div className="mt-3 space-y-3.5">
                      {/* Path A */}
                      <div className="border border-[#79BFE8]/30 bg-[#101820] p-3">
                        <div className="font-mono text-[11px] text-[#8CCAEF]">
                          PATH A · EXPOSE THE COVER-UP (&ldquo;THE THAW&rdquo;)
                        </div>
                        <ul className="mt-2 space-y-1.5 text-xs">
                          <ChecklistRow
                            done={story.chillerShutdown}
                            label="Shut down the Glycol Chiller Master Valve in Maintenance 14-M"
                          />
                          <ChecklistRow
                            done={story.auxBreakerRestored}
                            label="Ensure Electrical Closet 14-U Auxiliary Bus is online"
                          />
                          <ChecklistRow
                            done={story.evidenceUploaded}
                            label="Transmit #407 dossier via Reception 1400 External Trunk Modem"
                          />
                          <ChecklistRow
                            done={story.endingReached === 'expose-coverup'}
                            label="Board unlocked Elevator Car 14-A to depart Floor 14"
                          />
                        </ul>
                      </div>

                      {/* Path B */}
                      <div className="border border-[#D99B38]/30 bg-[#1B1712] p-3">
                        <div className="font-mono text-[11px] text-[#E6B15C]">
                          PATH B · OBEY KELLERMAN (&ldquo;THE LAST EMPLOYEE&rdquo;)
                        </div>
                        <ul className="mt-2 space-y-1.5 text-xs">
                          <ChecklistRow
                            done={story.logsPurged}
                            label="Open SEC-OS at Security Desk 14-A & execute Directive 02-19 purge"
                          />
                          <ChecklistRow
                            done={story.logsPurged && !world.doors.vault1408DoorOpen}
                            label="Ensure Suite 1408 Cold-Storage Vault Door is latched shut"
                          />
                          <ChecklistRow
                            done={story.endingReached === 'obey-kellerman'}
                            label="Confirm permanent overnight compliance sign-off on SEC-OS"
                          />
                        </ul>
                      </div>

                      {/* Path C hint */}
                      {story.uncalledElevatorActive && (
                        <div className="border border-white/15 bg-[#12161B] p-3">
                          <div className="font-mono text-[11px] text-[#B3BDC7]">
                            ANOMALY · SERVICE ELEVATOR CAR 14-B
                          </div>
                          <p className="mt-1 text-xs leading-relaxed text-[#95A0AB]">
                            Car 14-B chimed uncalled in the Elevator Lobby. Remember R. Vance’s
                            warning—lingering past 06:00 AM or stepping into an unlit shaft carries
                            its own permanence.
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Chronological Shift Timeline */}
              <div className="border border-white/10 bg-[#14191F] p-4">
                <div className="font-mono text-[11px] text-[#9AA3AD]">
                  CHRONOLOGICAL SHIFT TIMELINE ({story.timeline.length})
                </div>
                <div className="mt-3 space-y-2">
                  {[...story.timeline].reverse().map((entry) => (
                    <div
                      key={entry.id}
                      className="flex items-baseline gap-3 border-b border-white/5 pb-2 text-xs last:border-b-0 last:pb-0"
                    >
                      <span className="shrink-0 font-mono text-[11px] text-[#D99B38] tabular-nums">
                        {entry.timestamp}
                      </span>
                      <span className="text-[#D4DAE0]">{entry.text}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'casefile' && (
            <div className="space-y-6">
              {/* Supervisor Disposition Card */}
              <div className="border border-white/12 bg-[#14191F] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-mono text-[11px] text-[#D99B38]">
                    <Radio className="h-3.5 w-3.5" />
                    <span>CHANNEL 04 SUPERVISOR STANCE · H. KELLERMAN</span>
                  </div>
                  <span
                    className={`border px-2.5 py-0.5 font-mono text-[10px] uppercase ${
                      disposition === 'hostile'
                        ? 'border-[#D96B52]/50 bg-[#261412] text-[#F09A86]'
                        : disposition === 'guarded'
                          ? 'border-[#D99B38]/50 bg-[#241B10] text-[#E9BE73]'
                          : 'border-[#73C794]/40 bg-[#112119] text-[#8CD9AA]'
                    }`}
                  >
                    {formatDispositionLabel(disposition)}
                  </span>
                </div>
                <div className="mt-3 h-1.5 w-full overflow-hidden bg-white/10">
                  <div
                    className={`h-full transition-all duration-300 ${
                      disposition === 'hostile'
                        ? 'bg-[#D96B52]'
                        : disposition === 'guarded'
                          ? 'bg-[#D99B38]'
                          : 'bg-[#73C794]'
                    }`}
                    style={{ width: `${Math.max(6, story.kellermanSuspicion)}%` }}
                  />
                </div>
                <p className="mt-2.5 text-xs leading-relaxed text-[#A7B1BC]">
                  {getDispositionSummary(disposition)}
                </p>
              </div>

              {/* Personnel Case File Grid */}
              <div>
                <div className="mb-3 flex items-center gap-2 font-mono text-[11px] text-[#9AA3AD]">
                  <Users className="h-3.5 w-3.5 text-[#D99B38]" />
                  <span>FLOOR 14 PERSONNEL DOSSIERS</span>
                </div>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {PERSONNEL_DOSSIERS.map((person) => {
                    const unlockedFacts = person.facts.filter((f) => f.unlockedBy(world));
                    return (
                      <div
                        key={person.id}
                        className="border border-white/10 bg-[#14191F] p-3.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="text-sm font-semibold text-[#ECEEF0]">{person.name}</h3>
                            <p className="text-[11px] text-[#8F99A3]">
                              {person.role} · {person.badgeOrSuite}
                            </p>
                          </div>
                          <span className="shrink-0 font-mono text-[10px] text-[#D99B38]">
                            {unlockedFacts.length}/{person.facts.length}
                          </span>
                        </div>
                        <div className="mt-2 font-mono text-[10px] text-[#8CCAEF]">
                          {person.statusLine(world)}
                        </div>
                        {unlockedFacts.length > 0 ? (
                          <ul className="mt-2.5 space-y-1.5 border-t border-white/8 pt-2.5 text-xs leading-relaxed text-[#CFD6DD]">
                            {unlockedFacts.map((fact, idx) => (
                              <li key={idx} className="flex items-start gap-2">
                                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#D99B38]" />
                                <span>{fact.text}</span>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="mt-2.5 border-t border-white/8 pt-2.5 text-xs italic text-[#737D87]">
                            No verified Floor 14 records uncovered yet.
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Physical Clues & Witnessed Anomalies */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div className="border border-white/10 bg-[#14191F] p-4">
                  <div className="flex items-center justify-between font-mono text-[11px] text-[#9AA3AD]">
                    <span>PHYSICAL CLUES</span>
                    <span className="tabular-nums">
                      {story.inspectedClues.length}/{STORY_CLUES_CATALOG.length}
                    </span>
                  </div>
                  <ul className="mt-3 space-y-2.5 text-xs">
                    {STORY_CLUES_CATALOG.map((clue) => {
                      const found = story.inspectedClues.includes(clue.id);
                      return (
                        <li
                          key={clue.id}
                          className="border-b border-white/6 pb-2.5 last:border-b-0 last:pb-0"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`font-medium ${found ? 'text-[#ECEEF0]' : 'text-[#848E98]'}`}
                            >
                              {found ? clue.title : `${clue.code} · Uninspected Trace`}
                            </span>
                            <span
                              className={`font-mono text-[10px] ${
                                found ? 'text-[#73C794]' : 'text-[#6A747E]'
                              }`}
                            >
                              {found ? clue.characterTag : 'UNLOGGED'}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[11px] text-[#8F99A3]">
                            {found ? clue.summary : `Search: ${clue.locationHint}`}
                          </p>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                <div className="border border-white/10 bg-[#14191F] p-4">
                  <div className="flex items-center justify-between font-mono text-[11px] text-[#9AA3AD]">
                    <span>WITNESSED ANOMALIES</span>
                    <span className="tabular-nums">{story.loggedAnomalies.length} LOGGED</span>
                  </div>
                  {story.loggedAnomalies.length === 0 ? (
                    <p className="mt-3 text-xs leading-relaxed text-[#7E8893]">
                      No Floor 14 anomalies witnessed yet. Observed electrical surges, cold drafts,
                      or corridor sightings are logged here and can be officially filed on SEC-OS at
                      Security Desk 14-A.
                    </p>
                  ) : (
                    <ul className="mt-3 space-y-2.5 text-xs">
                      {[...story.loggedAnomalies].reverse().map((anom) => (
                        <li
                          key={anom.id}
                          className="border-b border-white/6 pb-2.5 last:border-b-0 last:pb-0"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-medium text-[#ECEEF0]">{anom.title}</span>
                            <span
                              className={`font-mono text-[10px] ${
                                anom.filedAtTerminal ? 'text-[#73C794]' : 'text-[#D99B38]'
                              }`}
                            >
                              {anom.filedAtTerminal ? 'FILED AT SEC-OS' : 'UNFILED'}
                            </span>
                          </div>
                          <div className="mt-0.5 font-mono text-[10px] text-[#8A949E]">
                            {anom.timestamp} · {formatZoneLabel(anom.zone)}
                          </div>
                          <p className="mt-0.5 text-[11px] text-[#AEB7C0]">{anom.detail}</p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'memos' && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
              {/* Document Index List */}
              <div className="space-y-1.5 md:col-span-5">
                {ALL_STORY_MEMOS.map((memo) => {
                  const collected = readMemos.includes(memo.id);
                  const active = memo.id === selectedMemo.id;
                  return (
                    <button
                      key={memo.id}
                      type="button"
                      onClick={() => setSelectedMemoId(memo.id)}
                      className={`flex w-full flex-col gap-0.5 border px-3.5 py-2.5 text-left transition-colors ${
                        active
                          ? 'border-[#D99B38]/60 bg-[#1A2027]'
                          : 'border-white/10 bg-[#14191F] hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                        <span className={collected ? 'text-[#D99B38]' : 'text-[#6F7984]'}>
                          {memo.documentCode}
                        </span>
                        <span className={collected ? 'text-[#73C794]' : 'text-[#6F7984]'}>
                          {collected ? 'COLLECTED' : 'UNREAD'}
                        </span>
                      </div>
                      <span
                        className={`text-xs font-semibold ${
                          collected ? 'text-[#ECEEF0]' : 'text-[#8F99A3]'
                        }`}
                      >
                        {collected ? memo.title : 'Uncollected Floor 14 Document'}
                      </span>
                      {memo.locationHint && (
                        <span className="text-[11px] text-[#7D8792]">{memo.locationHint}</span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Document Reader Pane */}
              <div className="border border-white/10 bg-[#14191F] p-5 md:col-span-7">
                {selectedMemoRead ? (
                  <div>
                    <div className="font-mono text-[11px] text-[#D99B38]">
                      {selectedMemo.documentCode} · {selectedMemo.date}
                    </div>
                    <h3 className="mt-1 font-[var(--font-display)] text-2xl font-semibold text-[#ECEEF0]">
                      {selectedMemo.title}
                    </h3>
                    <div className="mt-2 space-y-0.5 border-y border-white/10 py-2 font-mono text-[11px] text-[#9AA3AD]">
                      <div>FROM: {selectedMemo.from}</div>
                      <div>TO: {selectedMemo.to}</div>
                    </div>
                    <div className="mt-4 space-y-3 text-xs leading-relaxed text-[#D8DEE4] sm:text-sm">
                      {selectedMemo.paragraphs.map((p, idx) => (
                        <p key={idx}>{p}</p>
                      ))}
                    </div>
                    <div className="mt-5 border-t border-white/10 pt-3 font-mono text-[10px] text-[#7B8590]">
                      {selectedMemo.footerNote}
                    </div>
                  </div>
                ) : (
                  <div className="flex h-full min-h-[220px] flex-col items-center justify-center text-center">
                    <Lock className="h-6 w-6 text-[#6F7984]" />
                    <p className="mt-3 text-sm font-medium text-[#CFD5DC]">
                      Document Not Yet Inspected
                    </p>
                    <p className="mt-1 max-w-sm text-xs text-[#8F99A3]">
                      Locate and inspect this record on Floor 14:{' '}
                      <span className="text-[#D99B38]">{selectedMemo.locationHint}</span>
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'voicemails' && (
            <div className="space-y-4">
              {PBX_VOICEMAILS.map((vm) => {
                const unlocked = story.heardVoicemails.includes(vm.id);
                return (
                  <div
                    key={vm.id}
                    className={`border p-4 ${
                      unlocked
                        ? 'border-white/15 bg-[#151B22]'
                        : 'border-white/8 bg-[#12161B]/70'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2 font-mono text-[11px]">
                          <span className={unlocked ? 'text-[#79BFE8]' : 'text-[#6F7984]'}>
                            {vm.extension}
                          </span>
                          <span className="text-white/30" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-[#9AA3AD]">{vm.recordedAt}</span>
                        </div>
                        <h3 className="mt-0.5 text-sm font-semibold text-[#ECEEF0]">
                          {unlocked ? vm.title : `Unplayed PBX Tape (${vm.extension})`}
                        </h3>
                        <p className="text-xs text-[#8F99A3]">{vm.locationHint}</p>
                      </div>

                      {unlocked ? (
                        <button
                          type="button"
                          onClick={() => {
                            closeShiftLog();
                            onCloseReturnToPlay();
                            playPbxVoicemail(vm.id);
                          }}
                          className="flex min-h-[38px] items-center gap-1.5 border border-[#79BFE8]/45 bg-[#12202B] px-3.5 py-1.5 text-xs font-medium text-[#A9DAF5] transition-colors hover:border-[#79BFE8]"
                        >
                          <Play className="h-3.5 w-3.5" />
                          <span>Replay Recording</span>
                        </button>
                      ) : (
                        <span className="flex items-center gap-1.5 font-mono text-[11px] text-[#6F7984]">
                          <Lock className="h-3.5 w-3.5" />
                          <span>INSPECT PHONE ON FLOOR 14</span>
                        </span>
                      )}
                    </div>

                    {unlocked && (
                      <div className="mt-3 space-y-1.5 border-t border-white/10 pt-3 text-xs leading-relaxed text-[#D8DEE4] sm:text-sm">
                        <div className="font-mono text-[11px] text-[#D99B38]">
                          {vm.speaker} · {vm.callsign}
                        </div>
                        {vm.lines.map((line, i) => (
                          <p key={i}>&ldquo;{line}&rdquo;</p>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ChecklistRow({ done, label }: { done: boolean; label: string }) {
  return (
    <li className="flex items-start gap-2.5">
      <span
        className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center border ${
          done
            ? 'border-[#67B887]/60 bg-[#15281F] text-[#7BE0A4]'
            : 'border-white/20 bg-[#0F1317] text-transparent'
        }`}
      >
        <Check className="h-3 w-3" />
      </span>
      <span className={done ? 'text-[#8F99A3] line-through' : 'text-[#E1E5EA]'}>{label}</span>
    </li>
  );
}
