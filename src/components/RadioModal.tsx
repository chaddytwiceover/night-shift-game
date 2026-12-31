import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Megaphone,
  Radio,
  Send,
  Square,
  Volume2,
} from 'lucide-react';
import { hallwayAnomalySignal } from '../scene/anomalies/anomalySignal';
import {
  CHILLER_LOG_MEMO,
  CONFERENCE_BINDER_MEMO,
  COPIER_SPOOL_MEMO,
  formatShiftClock,
  VANCE_RESTROOM_NOTE_MEMO,
  formatShiftClock,
  formatZoneLabel,
  HALE_DOSSIER_MEMO,
  HANDOVER_MEMO,
  PAYROLL_AUDIT_MEMO,
  RECEPTION_LOG_MEMO,
  useGameStore,
  VAULT_CLIPBOARD_MEMO,
} from '../state/useGameStore';
import {
  formatDispositionLabel,
  getActLabel,
  getKellermanDisposition,
} from '../story/storyData';
import type { ZoneId } from '../types/game';

interface RadioModalProps {
  onCloseReturnToPlay: () => void;
}

interface SupervisorReportOption {
  id: string;
  tag: 'Alert' | 'Evidence' | 'Patrol' | 'Routine';
  title: string;
  transmission: string;
}

function buildZonePatrolReport(zone: ZoneId, bulkheadOpen: boolean): SupervisorReportOption {
  switch (zone) {
    case 'east-corridor':
    case 'east-alcove':
      return {
        id: 'patrol-east-corridor',
        tag: 'Patrol',
        title: 'East Corridor Ballast & Lights',
        transmission:
          'Checking in from the East Corridor. The fluorescent ballast is flickering heavily near the bulkhead alcove.',
      };
    case 'utility-closet':
      return {
        id: 'patrol-utility-closet',
        tag: 'Patrol',
        title: 'Electrical Closet 14-U Check',
        transmission:
          'Inspecting Electrical Closet 14-U. Breakers look intact, though the storage cabinet feels unusually cold.',
      };
    case 'elevator-lobby':
      return {
        id: 'patrol-elevator-lobby',
        tag: 'Patrol',
        title: 'Elevator & Stairwell Lockout',
        transmission:
          'Past the bulkhead in the Elevator Lobby. Cars A and B are night-locked and Stairwell B is magnetically sealed.',
      };
    case 'reception-lobby':
      return {
        id: 'patrol-reception',
        tag: 'Patrol',
        title: 'Reception Suite 1400 Sweep',
        transmission:
          'Sweeping Meridian Reception in Suite 1400. Front desk is empty and exterior skyline windows are secure.',
      };
    case 'open-office':
      return {
        id: 'patrol-open-office',
        tag: 'Patrol',
        title: 'Open Cubicle Office Sweep',
        transmission:
          'Patrolling the Open Cubicle Office in Suite 1402. Half the overhead light banks are off and workstations are idle.',
      };
    case 'conference-room':
      return {
        id: 'patrol-conference',
        tag: 'Patrol',
        title: 'Conference Suite 1404 Check',
        transmission:
          'Checking Executive Conference Room 1404. Boardroom is vacant and the glass partition line is clear.',
      };
    case 'restrooms':
      return {
        id: 'patrol-restrooms',
        tag: 'Patrol',
        title: 'Floor 14 Restrooms Check',
        transmission:
          'Finished checking Floor 14 Restrooms (14-R). No personnel found; one overhead fixture is flickering.',
      };
    case 'central-corridor':
      return {
        id: 'patrol-central-corridor',
        tag: 'Patrol',
        title: 'Central Patrol Corridor Sweep',
        transmission:
          'Walking the Central Patrol Corridor toward Maintenance Wing 14-M. Everything is dark past the conference glass.',
      };
    case 'maintenance-wing':
      return {
        id: 'patrol-maintenance',
        tag: 'Patrol',
        title: 'Maintenance 14-M Chiller Wing',
        transmission:
          'Inside Maintenance Wing 14-M. The glycol chiller pipes are frosted over and there is a freezing draft coming off Suite 1408.',
      };
    case 'cold-archive-1408':
      return {
        id: 'patrol-vault-1408',
        tag: 'Alert',
        title: 'Vault Door & Chiller Running',
        transmission:
          'Kellerman, the Suite 1408 cold-storage evaporator is still running below freezing. Should I shut down the glycol line?',
      };
    case 'security-office':
    default:
      return bulkheadOpen
        ? {
            id: 'patrol-bulkhead-open',
            tag: 'Patrol',
            title: 'East Wing Sweep Update',
            transmission:
              'Back at Security Office 14-A. I opened the East Wing bulkhead to patrol the rest of Floor 14.',
          }
        : {
            id: 'patrol-east-flicker',
            tag: 'Patrol',
            title: 'Report East Corridor Flicker',
            transmission:
              'Reporting a flickering fluorescent ballast down in the East Corridor. Should I leave that bank off?',
          };
  }
}

export function RadioModal({ onCloseReturnToPlay }: RadioModalProps) {
  const [inputText, setInputText] = useState('');
  const [reportsOpen, setReportsOpen] = useState(true);

  const logScrollRef = useRef<HTMLDivElement | null>(null);

  const shiftMinutes = useGameStore((s) => s.shiftMinutes);
  const currentZone = useGameStore((s) => s.player.currentZone);
  const bulkheadDoorOpen = useGameStore((s) => s.world.doors.bulkheadDoorOpen);
  const radioVoiceMode = useGameStore((s) => s.settings.radioVoiceMode);
  const radioLoading = useGameStore((s) => s.radioLoading);
  const radioPlaying = useGameStore((s) => s.radioPlaying);
  const radioError = useGameStore((s) => s.radioError);
  const radioLog = useGameStore((s) => s.radioLog);
  const recentAnomaly = useGameStore((s) => s.recentAnomaly);
  const readMemos = useGameStore((s) => s.world.readMemos);
  const story = useGameStore((s) => s.world.story);
  const updateSettings = useGameStore((s) => s.updateSettings);
  const sendRadioTransmission = useGameStore((s) => s.sendRadioTransmission);
  const triggerPaAnnouncement = useGameStore((s) => s.triggerPaAnnouncement);
  const replayRadioEntry = useGameStore((s) => s.replayRadioEntry);
  const stopRadioPlayback = useGameStore((s) => s.stopRadioPlayback);
  const closeRadio = useGameStore((s) => s.closeRadio);

  const hasReadHandover = readMemos.includes(HANDOVER_MEMO.id);
  const hasReadHaleDossier = readMemos.includes(HALE_DOSSIER_MEMO.id);
  const hasReadReceptionLog = readMemos.includes(RECEPTION_LOG_MEMO.id);
  const hasReadPayrollAudit = readMemos.includes(PAYROLL_AUDIT_MEMO.id);
  const hasReadChillerLog = readMemos.includes(CHILLER_LOG_MEMO.id);
  const hasReadVaultClipboard = readMemos.includes(VAULT_CLIPBOARD_MEMO.id);
  const hasReadCopierSpool = readMemos.includes(COPIER_SPOOL_MEMO.id);
  const hasReadConferenceBinder = readMemos.includes(CONFERENCE_BINDER_MEMO.id);
  const hasReadVanceNote = readMemos.includes(VANCE_RESTROOM_NOTE_MEMO.id);
  const disposition = getKellermanDisposition(story.kellermanSuspicion);
  const heard404 = story.heardVoicemails.includes('vm-404-containment');
  const heard406 = story.heardVoicemails.includes('vm-406-final');
  const feltSubZeroDrop = hallwayAnomalySignal.ambientTempF < 54;
  const zoneLabel = formatZoneLabel(currentZone);

  const sentTransmissions = useMemo(() => {
    const set = new Set<string>();
    for (const entry of radioLog) {
      if (entry.role === 'officer') {
        set.add(entry.text.trim());
      }
    }
    return set;
  }, [radioLog]);

  const supervisorReports = useMemo<SupervisorReportOption[]>(() => {
    const reports: SupervisorReportOption[] = [];

    if (story.act === 3 && !story.endingReached) {
      if (story.chillerShutdown) {
        reports.push({
          id: 'act3-chiller-off',
          tag: 'Alert',
          title: 'Report 14-M Chiller Shut Down',
          transmission:
            'I shut down the Suite 1408 glycol chiller, Kellerman. The vault is thawing and I’m sending everything out from Reception.',
        });
      } else {
        reports.push({
          id: 'act3-confront-lockout',
          tag: 'Alert',
          title: 'Confront Directive 02-19 Lockout',
          transmission:
            'You locked the elevators and left Marcus Hale in Suite 1408 on purpose. Explain Directive 02-19 right now.',
        });
      }
      reports.push({
        id: 'act3-comply-terms',
        tag: 'Evidence',
        title: 'Ask About Compliance Sign-Off',
        transmission:
          'If I purge the Floor 14 incident logs at Security Desk 14-A like you ordered, do I walk out at 06:00 AM?',
      });
    }

    if (heard406 || hasReadVaultClipboard) {
      reports.push({
        id: 'evidence-vault-406',
        tag: 'Evidence',
        title: 'Confront Suite 1408 Final Call',
        transmission:
          'I listened to Marcus Hale’s final Ext. 406 call inside Suite 1408. You remotely dropped the magnetic latch from Dispatch.',
      });
    }

    if (hasReadPayrollAudit) {
      reports.push({
        id: 'evidence-payroll-audit',
        tag: 'Evidence',
        title: 'Question #407 Payroll Escrow',
        transmission:
          'D. Mercer’s audit in Suite 1402 shows you’ve been signing off 40 hours a week for Badge #407 for fourteen months.',
      });
    }

    if (hasReadCopierSpool) {
      reports.push({
        id: 'evidence-copier-spool',
        tag: 'Evidence',
        title: 'Confront Aborted MFP-4402 Spool',
        transmission:
          'I pulled the half-printed escrow sheet out of Suite 1402’s copier—your terminal killed Mercer’s print job remotely.',
      });
    }

    if (hasReadConferenceBinder) {
      reports.push({
        id: 'evidence-conference-binder',
        tag: 'Evidence',
        title: 'Challenge Q1 Charter Redline',
        transmission:
          'Sato and Alvarez’s binder in Conference 1404 admits you buried #407 in payroll escrow until Q1 charter renewal.',
      });
    }

    if (hasReadVanceNote) {
      reports.push({
        id: 'evidence-vance-note',
        tag: 'Alert',
        title: 'Ask Why R. Vance Really Quit',
        transmission:
          'R. Vance left a note in Restrooms 14-R saying he heard Ext. 408 ring at 02:23 AM and saw Car 14-B open onto a dark shaft.',
      });
    }

    if (story.uncalledElevatorActive && !story.endingReached) {
      reports.push({
        id: 'alert-uncalled-elevator',
        tag: 'Alert',
        title: 'Report Uncalled Car 14-B Chime',
        transmission:
          'Elevator Car 14-B just arrived on Floor 14 without anyone calling it—the cab lights are dead.',
      });
    }

    if (hasReadChillerLog || heard404) {
      reports.push({
        id: 'evidence-chiller-override',
        tag: 'Evidence',
        title: 'Challenge Chiller & Ext. 404 Tape',
        transmission:
          'Maintenance work orders and the Conference 1404 bridge tape prove the 1408 lockout wasn’t an accident—you kept the cryo loop running.',
      });
    }

    if (currentZone === 'cold-archive-1408') {
      reports.push({
        id: 'alert-suite-1408',
        tag: 'Alert',
        title: 'Suite 1408 & Iced Ext. 406',
        transmission:
          'Kellerman, I’m inside Suite 1408. The sub-zero archive is freezing and Extension 406 is iced over.',
      });
    }

    if (hasReadHaleDossier) {
      reports.push({
        id: 'evidence-hale-dossier',
        tag: 'Evidence',
        title: 'Confront Sealed #407 File',
        transmission:
          'Kellerman, I found Marcus Hale’s sealed #407 file in Closet 14-U. What happened in Suite 1408?',
      });
    }

    if (hasReadReceptionLog) {
      reports.push({
        id: 'evidence-reception-log',
        tag: 'Evidence',
        title: '02:14 M. Hale Sign-Out Entry',
        transmission:
          'The Reception sign-out register has a frost-ringed 02:14 AM entry for M. Hale heading to Suite 1408 with no sign-out time.',
      });
    }

    if (recentAnomaly) {
      const compactNote =
        recentAnomaly.length > 155 ? `${recentAnomaly.slice(0, 152).trim()}...` : recentAnomaly;
      reports.push({
        id: 'alert-recent-anomaly',
        tag: 'Alert',
        title: 'Report Observed Anomaly',
        transmission: `Dispatch, reporting a Floor 14 anomaly: ${compactNote}`,
      });
    } else if (feltSubZeroDrop && currentZone !== 'cold-archive-1408') {
      reports.push({
        id: 'alert-thermal-drop',
        tag: 'Alert',
        title: 'Report Sub-Freezing Air Drop',
        transmission: `The temperature just plunged toward freezing here in ${zoneLabel}—I can see my breath in the air.`,
      });
    }

    if (hasReadHandover && story.act === 1) {
      reports.push({
        id: 'evidence-handover-memo',
        tag: 'Evidence',
        title: 'Ask About Vance’s Handover',
        transmission:
          'I read R. Vance’s handover memo on the desk. Did anything unusual happen on second shift?',
      });
    }

    reports.push(buildZonePatrolReport(currentZone, bulkheadDoorOpen));

    reports.push({
      id: 'routine-checkin',
      tag: 'Routine',
      title: 'Routine Shift Check-In',
      transmission: `Routine check-in from ${zoneLabel}. Patrol checkpoints logged: ${story.patrolCheckpoints.length}/3.`,
    });

    return reports.slice(0, 6);
  }, [
    bulkheadDoorOpen,
    currentZone,
    feltSubZeroDrop,
    hasReadChillerLog,
    hasReadHaleDossier,
    hasReadHandover,
    hasReadPayrollAudit,
    hasReadReceptionLog,
    hasReadVaultClipboard,
    hasReadCopierSpool,
    hasReadConferenceBinder,
    hasReadVanceNote,
    story.uncalledElevatorActive,
    heard404,
    heard406,
    recentAnomaly,
    story.act,
    story.chillerShutdown,
    story.endingReached,
    story.patrolCheckpoints.length,
    zoneLabel,
  ]);

  // Keep transcript smoothly scrolled to the newest message or loading status
  useEffect(() => {
    const el = logScrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [radioLog.length, radioLoading, radioError]);

  const handleClose = () => {
    closeRadio();
    onCloseReturnToPlay();
  };

  const handleQuickReport = (report: SupervisorReportOption) => {
    if (radioLoading) return;
    // On compact screens, collapse the quick-report drawer right after sending so the reply is fully visible
    if (window.innerHeight < 740) {
      setReportsOpen(false);
    }
    void sendRadioTransmission(report.transmission);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || radioLoading) return;
    const msg = inputText;
    setInputText('');
    if (window.innerHeight < 740) {
      setReportsOpen(false);
    }
    void sendRadioTransmission(msg);
  };

  const tagStyle = (tag: SupervisorReportOption['tag']) => {
    switch (tag) {
      case 'Alert':
        return 'border-[#C94A3F]/50 bg-[#C94A3F]/15 text-[#F0A39C]';
      case 'Evidence':
        return 'border-[#79BFE8]/50 bg-[#79BFE8]/14 text-[#A9D7F2]';
      case 'Patrol':
        return 'border-[#D99B38]/45 bg-[#D99B38]/12 text-[#E9BE73]';
      case 'Routine':
      default:
        return 'border-white/15 bg-white/5 text-[#A5AEB8]';
    }
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#080A0C]/84 p-2.5 sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          handleClose();
        }
      }}
    >
      <div className="flex h-[90dvh] max-h-[700px] w-full max-w-2xl flex-col overflow-hidden border border-white/15 bg-[#11151A] text-[#E6E8EA]">
        {/* Header */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-b border-white/10 px-4 py-3 sm:px-6 sm:py-3.5">
          <div className="flex min-w-0 items-center gap-3">
            <Radio className="h-5 w-5 shrink-0 text-[#D99B38]" />
            <div className="min-w-0">
              <h2 className="truncate font-[var(--font-display)] text-xl font-semibold tracking-wide text-[#ECEEF0] sm:text-2xl">
                Dispatch Radio · Channel 04
              </h2>
              <p className="truncate font-mono text-[11px] text-[#9AA3AD] tabular-nums sm:text-xs">
                Supervisor H. Kellerman · {getActLabel(story.act)} · {formatShiftClock(shiftMinutes)}{' '}
                ·{' '}
                <span
                  className={
                    disposition === 'hostile'
                      ? 'text-[#F09A86]'
                      : disposition === 'guarded'
                        ? 'text-[#E9BE73]'
                        : 'text-[#8CD9AA]'
                  }
                >
                  {formatDispositionLabel(disposition)}
                </span>
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {radioPlaying && (
              <button
                type="button"
                onClick={stopRadioPlayback}
                className="flex min-h-[40px] items-center gap-1.5 border border-[#C94A3F]/40 bg-[#C94A3F]/15 px-3 py-1.5 text-xs font-medium text-[#F0A39C] transition-colors hover:bg-[#C94A3F]/25"
              >
                <Square className="h-3 w-3" />
                <span>Stop</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleClose}
              className="min-h-[40px] border border-white/15 bg-[#191F26] px-3.5 py-1.5 text-xs font-medium text-[#E6E8EA] transition-colors hover:border-white/30"
            >
              Close
            </button>
          </div>
        </div>

        {/* Voice Synthesis Engine selector & Building PA trigger */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#0D1014] px-4 py-2 sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[11px] text-[#8F99A3]">Voice</span>
            <div className="inline-flex border border-white/12 bg-[#14191F] p-0.5">
              <button
                type="button"
                onClick={() => updateSettings({ radioVoiceMode: 'expressive' })}
                className={`min-h-[32px] px-2.5 py-1 text-[11px] font-medium whitespace-nowrap transition-colors ${
                  radioVoiceMode === 'expressive'
                    ? 'bg-[#D99B38] text-[#0B0D0F]'
                    : 'text-[#A8B1BA] hover:text-white'
                }`}
              >
                Expressive
              </button>
              <button
                type="button"
                onClick={() => updateSettings({ radioVoiceMode: 'fast' })}
                className={`min-h-[32px] px-2.5 py-1 text-[11px] font-medium whitespace-nowrap transition-colors ${
                  radioVoiceMode === 'fast'
                    ? 'bg-[#D99B38] text-[#0B0D0F]'
                    : 'text-[#A8B1BA] hover:text-white'
                }`}
              >
                Fast
              </button>
            </div>
          </div>

          <button
            type="button"
            disabled={radioLoading}
            onClick={() => void triggerPaAnnouncement()}
            className="flex min-h-[34px] items-center gap-1.5 border border-[#67B887]/35 bg-[#13201A] px-3 py-1 text-xs font-medium text-[#8BE0AC] whitespace-nowrap transition-colors hover:border-[#67B887]/60 hover:bg-[#192A22] disabled:opacity-45"
          >
            <Megaphone className="h-3.5 w-3.5" />
            <span>Test Floor 14 PA</span>
          </button>
        </div>

        {/* Scrollable Dispatch Transcript Log (min-h-0 guarantees clean flexbox scrolling) */}
        <div
          ref={logScrollRef}
          className="min-h-0 flex-1 space-y-2.5 overflow-y-auto overscroll-contain px-4 py-3.5 sm:px-6 sm:py-4"
        >
          {radioLog.length === 0 ? (
            <div className="border border-white/10 bg-[#151A20] p-3.5 text-xs leading-relaxed text-[#9AA3AD] sm:text-sm">
              Channel 04 open. Select a supervisor check-in report below or type a custom
              transmission to speak with Supervisor H. Kellerman. You can close this panel while
              spoken audio plays aloud.
            </div>
          ) : (
            radioLog.map((entry) => (
              <div
                key={entry.id}
                className={`border p-3 ${
                  entry.role === 'supervisor'
                    ? 'border-[#D99B38]/30 bg-[#171C21]'
                    : entry.role === 'pa'
                      ? 'border-[#67B887]/30 bg-[#121C18]'
                      : 'border-white/10 bg-[#13171C]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
                  <span
                    className={
                      entry.role === 'supervisor'
                        ? 'font-medium text-[#D99B38]'
                        : entry.role === 'pa'
                          ? 'font-medium text-[#67B887]'
                          : 'text-[#9AA3AD]'
                    }
                  >
                    {entry.speaker}
                    {entry.channelNote ? ` · ${entry.channelNote}` : ''}
                  </span>
                  <div className="flex items-center gap-3">
                    {entry.audioBase64 && (
                      <button
                        type="button"
                        onClick={() => void replayRadioEntry(entry)}
                        className="flex min-h-[28px] items-center gap-1 text-[#67B887] transition-colors hover:text-[#8BE0AC]"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                        <span>Replay</span>
                      </button>
                    )}
                    <span className="text-[#78828C] tabular-nums">{entry.timestamp}</span>
                  </div>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#E6E8EA] sm:text-sm">
                  {entry.text}
                </p>
              </div>
            ))
          )}

          {radioLoading && (
            <div className="border border-[#D99B38]/25 bg-[#151A1F] px-3.5 py-2.5 font-mono text-xs text-[#D99B38]">
              Receiving carrier — waiting for dispatch...
            </div>
          )}

          {radioError && (
            <div className="border border-[#C94A3F]/40 bg-[#261414] px-3.5 py-2.5 text-xs text-[#F2B5AF]">
              {radioError}
            </div>
          )}
        </div>

        {/* Collapsible Supervisor Check-In Reports Tray + Custom Transmission Bar */}
        <div className="shrink-0 border-t border-white/10 bg-[#0E1216] px-4 py-3 sm:px-6 sm:py-3.5">
          <button
            type="button"
            onClick={() => setReportsOpen((prev) => !prev)}
            className="flex w-full items-center justify-between py-0.5 text-left font-mono text-[11px] text-[#9AA3AD] transition-colors hover:text-[#ECEEF0]"
          >
            <span>Supervisor Check-In Reports ({supervisorReports.length})</span>
            <span className="flex items-center gap-1 text-[#D99B38]">
              <span>{reportsOpen ? 'Hide' : 'Show'}</span>
              {reportsOpen ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronUp className="h-3.5 w-3.5" />
              )}
            </span>
          </button>

          {reportsOpen && (
            <div className="mt-2 grid max-h-[34dvh] grid-cols-1 gap-1.5 overflow-y-auto overscroll-contain pr-0.5 sm:max-h-[210px] sm:grid-cols-2">
              {supervisorReports.map((report) => {
                const alreadySent = sentTransmissions.has(report.transmission.trim());
                return (
                  <button
                    key={report.id}
                    type="button"
                    disabled={radioLoading}
                    onClick={() => handleQuickReport(report)}
                    className={`flex min-h-[46px] flex-col justify-between gap-1 border px-3 py-2 text-left transition-colors disabled:opacity-45 ${
                      alreadySent
                        ? 'border-white/8 bg-[#13171C]/80 text-[#9AA3AD] hover:border-white/20 hover:text-[#E6E8EA]'
                        : 'border-white/12 bg-[#161B21] text-[#E6E8EA] hover:border-[#D99B38]/60 hover:bg-[#1A2028]'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="truncate text-xs font-semibold">{report.title}</span>
                      <span
                        className={`shrink-0 border px-1.5 py-0.5 font-mono text-[10px] uppercase ${tagStyle(report.tag)}`}
                      >
                        {alreadySent ? (
                          <span className="inline-flex items-center gap-0.5">
                            <Check className="h-2.5 w-2.5" />
                            Sent
                          </span>
                        ) : (
                          report.tag
                        )}
                      </span>
                    </div>
                    <p className="line-clamp-2 text-[11px] leading-snug text-[#9AA3AD]">
                      {report.transmission}
                    </p>
                  </button>
                );
              })}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-2.5 flex gap-2">
            <input
              type="text"
              value={inputText}
              maxLength={240}
              disabled={radioLoading}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Transmit custom report to H. Kellerman..."
              className="min-h-[42px] flex-1 border border-white/15 bg-[#151A20] px-3 py-2 text-sm text-[#ECEEF0] placeholder:text-[#727C86] focus:border-[#D99B38] focus:outline-none"
            />
            <button
              type="submit"
              disabled={radioLoading || !inputText.trim()}
              className="flex min-h-[42px] shrink-0 items-center gap-2 bg-[#D99B38] px-4 py-2 text-xs font-semibold text-[#0B0D0F] transition-colors hover:bg-[#E4AC4E] disabled:opacity-45"
            >
              <Send className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Transmit</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
