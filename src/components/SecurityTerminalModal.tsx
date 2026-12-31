import { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Check,
  FileWarning,
  Lock,
  Monitor,
  Power,
  ShieldAlert,
  X,
} from 'lucide-react';
import { hallwayAnomalySignal } from '../scene/anomalies/anomalySignal';
import {
  COPIER_SPOOL_MEMO,
  formatShiftClock,
  formatZoneLabel,
  HALE_DOSSIER_MEMO,
  PATROL_CHECKPOINTS,
  PAYROLL_AUDIT_MEMO,
  useGameStore,
} from '../state/useGameStore';
import {
  formatDispositionLabel,
  getActLabel,
  getKellermanDisposition,
} from '../story/storyData';
import type { WorldLightsState } from '../types/game';

interface SecurityTerminalModalProps {
  onCloseReturnToPlay: () => void;
}

type TerminalTab = 'status' | 'incidents' | 'directive';

const REMOTE_LIGHT_CIRCUITS: Array<{ key: keyof WorldLightsState; label: string; zone: string }> = [
  { key: 'officeOverhead', label: 'Security Office Overhead', zone: '14-A' },
  { key: 'corridorMain', label: 'East Corridor Main Bay', zone: 'EAST' },
  { key: 'corridorEnd', label: 'East Alcove / Bulkhead', zone: 'EAST' },
  { key: 'reception', label: 'Reception Lobby Suite', zone: '1400' },
  { key: 'centralCorridor', label: 'Central Patrol Corridor', zone: 'CORE' },
  { key: 'openOfficeNorth', label: 'Open Office Bullpen N', zone: '1402' },
  { key: 'conference', label: 'Executive Boardroom', zone: '1404' },
  { key: 'maintenance', label: 'Maintenance & Chiller Bay', zone: '14-M' },
];

export function SecurityTerminalModal({ onCloseReturnToPlay }: SecurityTerminalModalProps) {
  const story = useGameStore((s) => s.world.story);
  const lights = useGameStore((s) => s.world.lights);
  const doors = useGameStore((s) => s.world.doors);
  const readMemos = useGameStore((s) => s.world.readMemos);
  const shiftMinutes = useGameStore((s) => s.shiftMinutes);
  const closeTerminal = useGameStore((s) => s.closeTerminal);
  const toggleLight = useGameStore((s) => s.toggleLight);
  const fileAnomalyAtTerminal = useGameStore((s) => s.fileAnomalyAtTerminal);
  const executeCompliancePurge = useGameStore((s) => s.executeCompliancePurge);

  const [activeTab, setActiveTab] = useState<TerminalTab>(
    story.act === 3 && !story.endingReached ? 'directive' : 'status',
  );
  const [liveTempF, setLiveTempF] = useState(() => hallwayAnomalySignal.ambientTempF);

  useEffect(() => {
    const id = window.setInterval(() => {
      setLiveTempF(hallwayAnomalySignal.ambientTempF);
    }, 500);
    return () => window.clearInterval(id);
  }, []);

  const disposition = getKellermanDisposition(story.kellermanSuspicion);
  const unfiledCount = story.loggedAnomalies.filter((a) => !a.filedAtTerminal).length;
  const knowsEscrowDetails =
    readMemos.includes(PAYROLL_AUDIT_MEMO.id) ||
    readMemos.includes(COPIER_SPOOL_MEMO.id) ||
    readMemos.includes(HALE_DOSSIER_MEMO.id);

  const handleClose = () => {
    closeTerminal();
    onCloseReturnToPlay();
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#070A0D]/88 p-3 sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          handleClose();
        }
      }}
    >
      <div className="flex h-[90dvh] max-h-[720px] w-full max-w-4xl flex-col overflow-hidden border border-[#73C794]/30 bg-[#0D1216] text-[#E6E8EA] shadow-2xl">
        {/* CRT Phosphor Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-white/10 bg-[#0A0E12] px-5 py-3.5 sm:px-6">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-[#73C794]">
              <Monitor className="h-3.5 w-3.5" />
              <span>MERIDIAN SEC-OS v2.1 · DESK 14-A</span>
              <span className="text-white/25" aria-hidden="true">
                ·
              </span>
              <span className="text-[#9AA3AD]">{getActLabel(story.act)}</span>
              <span className="text-white/25" aria-hidden="true">
                ·
              </span>
              <span className="text-[#D99B38] tabular-nums">{formatShiftClock(shiftMinutes)}</span>
            </div>
            <h2 className="mt-0.5 truncate font-[var(--font-display)] text-2xl font-semibold tracking-wide text-[#ECEEF0]">
              Floor 14 Security Operations Terminal
            </h2>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="flex min-h-[40px] items-center gap-1.5 border border-white/15 bg-[#151C22] px-3.5 py-1.5 text-xs font-medium text-[#E6E8EA] transition-colors hover:border-white/35"
          >
            <X className="h-3.5 w-3.5" />
            <span>Close</span>
          </button>
        </div>

        {/* 3 Focused Tabs */}
        <div className="flex shrink-0 border-b border-white/10 bg-[#0B0F13] px-4 sm:px-6">
          <button
            type="button"
            onClick={() => setActiveTab('status')}
            className={`flex min-h-[44px] items-center gap-2 border-b-2 px-3.5 py-2.5 text-xs font-medium transition-colors sm:px-4 ${
              activeTab === 'status'
                ? 'border-[#73C794] text-[#ECEEF0]'
                : 'border-transparent text-[#8F99A3] hover:text-[#D4DAE0]'
            }`}
          >
            <Activity className="h-3.5 w-3.5" />
            <span>Floor 14 Status</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('incidents')}
            className={`flex min-h-[44px] items-center gap-2 border-b-2 px-3.5 py-2.5 text-xs font-medium transition-colors sm:px-4 ${
              activeTab === 'incidents'
                ? 'border-[#73C794] text-[#ECEEF0]'
                : 'border-transparent text-[#8F99A3] hover:text-[#D4DAE0]'
            }`}
          >
            <FileWarning className="h-3.5 w-3.5" />
            <span>
              Incidents &amp; #407 Escrow
              {unfiledCount > 0 ? ` (${unfiledCount} new)` : ''}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('directive')}
            className={`flex min-h-[44px] items-center gap-2 border-b-2 px-3.5 py-2.5 text-xs font-medium transition-colors sm:px-4 ${
              activeTab === 'directive'
                ? 'border-[#D99B38] text-[#ECEEF0]'
                : 'border-transparent text-[#8F99A3] hover:text-[#D4DAE0]'
            }`}
          >
            <ShieldAlert className="h-3.5 w-3.5" />
            <span>Directive 02-19</span>
          </button>
        </div>

        {/* Body */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5 sm:p-6">
          {activeTab === 'status' && (
            <div className="space-y-5">
              {/* Key Telemetry Cards */}
              <div className="grid grid-cols-2 gap-3 font-mono sm:grid-cols-4">
                <div className="border border-white/10 bg-[#12181E] p-3">
                  <div className="text-[10px] text-[#7E8893]">AMBIENT AIR</div>
                  <div
                    className={`mt-1 text-base font-semibold tabular-nums ${
                      liveTempF < 48 ? 'text-[#8CCAEF]' : 'text-[#ECEEF0]'
                    }`}
                  >
                    {liveTempF.toFixed(1)}°F
                  </div>
                </div>
                <div className="border border-white/10 bg-[#12181E] p-3">
                  <div className="text-[10px] text-[#7E8893]">AUX BUS (14-U)</div>
                  <div
                    className={`mt-1 text-base font-semibold ${
                      story.auxBreakerRestored ? 'text-[#73C794]' : 'text-[#E39A4A]'
                    }`}
                  >
                    {story.auxBreakerRestored ? 'ONLINE' : 'TRIPPED'}
                  </div>
                </div>
                <div className="border border-white/10 bg-[#12181E] p-3">
                  <div className="text-[10px] text-[#7E8893]">14-M CRYO LOOP</div>
                  <div
                    className={`mt-1 text-base font-semibold ${
                      story.chillerShutdown ? 'text-[#73C794]' : 'text-[#8CCAEF]'
                    }`}
                  >
                    {story.chillerShutdown ? 'THAWING' : '-18.4°C'}
                  </div>
                </div>
                <div className="border border-white/10 bg-[#12181E] p-3">
                  <div className="text-[10px] text-[#7E8893]">PATROL SCANS</div>
                  <div className="mt-1 text-base font-semibold text-[#ECEEF0] tabular-nums">
                    {story.patrolCheckpoints.length}/{PATROL_CHECKPOINTS.length}
                  </div>
                </div>
              </div>

              {/* Remote Lighting Bus */}
              <div className="border border-white/10 bg-[#11171D] p-4">
                <div className="flex items-center justify-between font-mono text-[11px] text-[#73C794]">
                  <span>FLOOR 14 LIGHTING RELAY BUS (REMOTE TOGGLE)</span>
                  <span className="text-[#7E8893]">OPERATOR: #408</span>
                </div>
                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {REMOTE_LIGHT_CIRCUITS.map((circuit) => {
                    const isOn = lights[circuit.key];
                    return (
                      <button
                        key={circuit.key}
                        type="button"
                        onClick={() => toggleLight(circuit.key)}
                        className={`flex min-h-[42px] items-center justify-between border px-3 py-2 text-left text-xs transition-colors ${
                          isOn
                            ? 'border-[#73C794]/35 bg-[#12201B] text-[#E6E8EA] hover:border-[#73C794]/65'
                            : 'border-white/10 bg-[#0E1318] text-[#8F99A3] hover:border-white/25'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <Power
                            className={`h-3.5 w-3.5 ${isOn ? 'text-[#73C794]' : 'text-[#616B75]'}`}
                          />
                          <span>{circuit.label}</span>
                        </span>
                        <span className="font-mono text-[10px] uppercase">
                          {circuit.zone} · {isOn ? 'ON' : 'OFF'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Containment & Door Latch Readout */}
              <div className="border border-white/10 bg-[#11171D] p-4">
                <div className="font-mono text-[11px] text-[#9AA3AD]">
                  MAGNETIC LATCH &amp; ELEVATOR LOCKOUT MATRIX
                </div>
                <div className="mt-3 grid grid-cols-1 gap-2 font-mono text-xs sm:grid-cols-2">
                  <StatusPill
                    label="Security Office Door (14-A)"
                    value={doors.securityDoorOpen ? 'OPEN' : 'LATCHED'}
                    ok={!doors.securityDoorOpen}
                  />
                  <StatusPill
                    label="East Wing Fire Bulkhead"
                    value={doors.bulkheadDoorOpen ? 'OPEN' : 'CLOSED'}
                    ok
                  />
                  <StatusPill
                    label="Maintenance Wing (14-M)"
                    value={
                      story.act < 2
                        ? 'SEALED (ACT I)'
                        : doors.maintenanceDoorOpen
                          ? 'OPEN'
                          : 'UNLOCKED'
                    }
                    ok={story.act >= 2}
                  />
                  <StatusPill
                    label="Suite 1408 Cold Vault"
                    value={doors.vault1408DoorOpen ? 'UNLATCHED' : 'SEALED'}
                    ok={!doors.vault1408DoorOpen}
                  />
                  <StatusPill
                    label="Elevator Car 14-A"
                    value={story.evidenceUploaded ? 'OVERRIDE OPEN' : 'NIGHT-LOCKED'}
                    ok={story.evidenceUploaded}
                  />
                  <StatusPill
                    label="Service Car 14-B"
                    value={story.uncalledElevatorActive ? 'DOORS AJAR · UNCALLED' : 'NIGHT-LOCKED'}
                    ok={!story.uncalledElevatorActive}
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'incidents' && (
            <div className="space-y-5">
              {/* #407 Payroll Escrow Live Buffer */}
              <div className="border border-[#D99B38]/35 bg-[#161512] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
                  <span className="text-[#D99B38]">MERIDIAN OVERNIGHT PAYROLL ESCROW FEED</span>
                  <span className="text-[#9AA3AD]">
                    SUPERVISOR STANCE: {formatDispositionLabel(disposition).toUpperCase()}
                  </span>
                </div>
                <div className="mt-3 space-y-2 font-mono text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 border border-white/10 bg-[#0F1215] px-3 py-2">
                    <span className="text-[#ECEEF0]">BADGE #408 · OVERNIGHT RELIEF (YOU)</span>
                    <span className="text-[#73C794]">ON-CLOCK · 12:00 AM – 06:00 AM</span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 border border-[#D99B38]/30 bg-[#181410] px-3 py-2">
                    <span className="text-[#E9BE73]">BADGE #407 · HALE, MARCUS</span>
                    <span className="text-[#E9BE73]">
                      {story.endingReached === 'expose-coverup'
                        ? 'ESCROW TERMINATED · SIGNED OUT'
                        : knowsEscrowDetails
                          ? 'ACTIVE CONTINUOUS (10,128 HRS · 0 EXIT SWIPES)'
                          : 'ACTIVE ESCROW · OVERRIDE BY H. KELLERMAN'}
                    </span>
                  </div>
                </div>
                <p className="mt-2.5 text-xs leading-relaxed text-[#9AA3AD]">
                  {knowsEscrowDetails
                    ? 'Manual counter-signatures originate from off-floor Dispatch Terminal at 06:01 AM daily. Remote spooler cancel log #8819 matches Suite 1402 MFP-4402.'
                    : 'Payroll override records are masked at relief-officer clearance. Inspect Floor 14 audit files to cross-check Badge #407.'}
                </p>
              </div>

              {/* Witnessed Anomaly Log & Filing */}
              <div className="border border-white/10 bg-[#11171D] p-4">
                <div className="flex items-center justify-between font-mono text-[11px] text-[#73C794]">
                  <span>FLOOR 14 INCIDENT &amp; ANOMALY BUFFER ({story.loggedAnomalies.length})</span>
                  <span className="text-[#8F99A3]">MIRRORED TO DISPATCH LOG</span>
                </div>

                {story.loggedAnomalies.length === 0 ? (
                  <p className="mt-3 text-xs leading-relaxed text-[#8A949E]">
                    No Floor 14 anomalies recorded yet. Electrical surges, freezing drafts, or
                    corridor sightings witnessed during patrol automatically buffer here for
                    official filing.
                  </p>
                ) : (
                  <div className="mt-3 space-y-2.5">
                    {[...story.loggedAnomalies].reverse().map((anom) => (
                      <div
                        key={anom.id}
                        className="flex flex-col justify-between gap-3 border border-white/10 bg-[#0D1217] p-3 sm:flex-row sm:items-center"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] text-[#9AA3AD]">
                            <span className="text-[#D99B38]">{anom.timestamp}</span>
                            <span>·</span>
                            <span>{formatZoneLabel(anom.zone)}</span>
                          </div>
                          <div className="mt-0.5 text-xs font-semibold text-[#ECEEF0]">
                            {anom.title}
                          </div>
                          <p className="mt-0.5 text-xs leading-relaxed text-[#AEB7C0]">
                            {anom.detail}
                          </p>
                        </div>

                        {anom.filedAtTerminal ? (
                          <span className="inline-flex shrink-0 items-center gap-1.5 border border-[#73C794]/40 bg-[#12241C] px-3 py-1.5 font-mono text-[10px] text-[#73C794]">
                            <Check className="h-3 w-3" />
                            <span>FILED</span>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => fileAnomalyAtTerminal(anom.id)}
                            className="min-h-[38px] shrink-0 border border-[#D99B38]/55 bg-[#201A11] px-3.5 py-1.5 font-mono text-[11px] font-medium text-[#E9BE73] transition-colors hover:border-[#D99B38] hover:bg-[#2B2215]"
                          >
                            File Incident Report
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'directive' && (
            <div className="space-y-4">
              {story.act < 3 ? (
                <div className="flex min-h-[260px] flex-col items-center justify-center border border-white/10 bg-[#10151A] p-6 text-center">
                  <Lock className="h-7 w-7 text-[#D99B38]/80" />
                  <div className="mt-3 font-mono text-xs tracking-wider text-[#D99B38]">
                    EXECUTIVE CONTAINMENT DIRECTIVE 02-19 — LOCKED
                  </div>
                  <p className="mt-2 max-w-md text-xs leading-relaxed text-[#9AA3AD]">
                    Supervisor override authority is inactive during normal patrol sweeps. Complete
                    your Floor 14 investigation into Badge #407 and Suite 1408 before containment
                    commands unlock on SEC-OS.
                  </p>
                </div>
              ) : story.evidenceUploaded ? (
                <div className="border border-[#79BFE8]/40 bg-[#101A22] p-5">
                  <div className="font-mono text-xs text-[#8CCAEF]">
                    DIRECTIVE 02-19 OVERRIDDEN · EXTERNAL UPLINK COMPLETE
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#D4DAE0]">
                    The #407 evidence archive has already cleared Reception 1400’s external modem
                    line. Local log purging is locked out. Proceed to the Elevator Lobby and board
                    unlocked Elevator Car 14-A to depart Floor 14.
                  </p>
                </div>
              ) : (
                <div className="space-y-4 border border-[#D99B38]/40 bg-[#171410] p-5">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#E6B15C]" />
                    <div>
                      <div className="font-mono text-xs text-[#E6B15C]">
                        SUPERVISOR ORDER · EXECUTIVE CONTAINMENT DIRECTIVE 02-19
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[#D8DEE4]">
                        Executing this command permanently erases all local Floor 14 PBX distress
                        recordings, payroll variance alerts, and anomaly logs, upholding H.
                        Kellerman’s containment order.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2 border-y border-white/10 py-3 font-mono text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-[#C8D0D8]">1. Purge Floor 14 Local Buffer</span>
                      <span className={story.logsPurged ? 'text-[#73C794]' : 'text-[#D99B38]'}>
                        {story.logsPurged ? 'PURGED' : 'PENDING'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[#C8D0D8]">2. Suite 1408 Vault Door Latched</span>
                      <span
                        className={!doors.vault1408DoorOpen ? 'text-[#73C794]' : 'text-[#E39A4A]'}
                      >
                        {!doors.vault1408DoorOpen ? 'SEALED' : 'STILL OPEN'}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-[11px] leading-relaxed text-[#9AA3AD]">
                      To expose the cover-up instead, leave this terminal and shut down the 14-M
                      Glycol Chiller Valve before transmitting from Reception 1400.
                    </p>
                    <button
                      type="button"
                      disabled={Boolean(story.endingReached)}
                      onClick={() => executeCompliancePurge()}
                      className="min-h-[44px] shrink-0 bg-[#D99B38] px-5 py-2.5 text-xs font-semibold text-[#0B0D0F] transition-colors hover:bg-[#E5AE52] disabled:opacity-50"
                    >
                      {!story.logsPurged
                        ? 'Execute Buffer Purge (Step 1)'
                        : doors.vault1408DoorOpen
                          ? 'Close Vault 1408 First'
                          : 'Confirm Directive 02-19 Sign-Off'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function StatusPill({ label, value, ok }: { label: string; value: string; ok: boolean }) {
  return (
    <div className="flex items-center justify-between border border-white/8 bg-[#0D1217] px-3 py-2">
      <span className="text-[#AEB7C0]">{label}</span>
      <span className={ok ? 'text-[#73C794]' : 'text-[#E5AD52]'}>{value}</span>
    </div>
  );
}
