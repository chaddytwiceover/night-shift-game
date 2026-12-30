import type {
  MemoDocument,
  PatrolCheckpointId,
  PbxVoicemailRecord,
  StoryAct,
  StoryEndingId,
  StoryProgressState,
  VoicemailId,
  WorldState,
} from '../types/game';

export const DEFAULT_STORY_PROGRESS: StoryProgressState = {
  act: 1,
  patrolCheckpoints: [],
  auxBreakerRestored: false,
  heardVoicemails: [],
  inspectedClues: [],
  chillerShutdown: false,
  evidenceUploaded: false,
  logsPurged: false,
  kellermanAlertUnread: false,
  kellermanAlertNote: null,
  endingReached: null,
  corridorEncounterSeen: false,
  timeline: [
    {
      id: 'tl-shift-start',
      act: 1,
      timestamp: '12:00 AM',
      text: 'Signed onto Floor 14 overnight relief as Officer #408 inside Security Office 14-A.',
    },
  ],
};

// =============================================================================
// FLOOR 14 DISCOVERABLE MEMOS & EVIDENCE ARCHIVE (6 TOTAL)
// =============================================================================

export const HANDOVER_MEMO: MemoDocument = {
  id: 'memo-shift-handover',
  documentCode: 'MARC-F14-OPS-0408',
  title: 'Night Operations Handover — Floor 14',
  from: 'R. Vance (Second Shift Security)',
  to: 'Officer #408 (Overnight Relief)',
  date: 'Tuesday, 11:48 PM',
  locationHint: 'Security Office 14-A · Main Desk',
  isCoreEvidence: false,
  paragraphs: [
    'All day staff cleared the floor by 7:15 PM. Maintenance left an overhead ductwork support rig hanging in the East Corridor while replacing a damper near the stairwell bulkhead—duck beneath it if you head down the hall.',
    'Complete your three guard-tour keycard scans beyond the East Bulkhead: Reception 1400, Open Office 1402, and outside Conference Room 1404. If the East Wing auxiliary breaker trips again, reset the panel inside Electrical Closet 14-U.',
    'Use Channel 04 on the desk radio (or press R) to check in with Night Supervisor H. Kellerman. Keep the Security Office door latched when seated, and do not tamper with the old PBX message tape on Extension 408.',
  ],
  footerNote: 'MERIDIAN ACTUARIAL & RECORDS CORP. · INTERNAL FACILITIES MEMORANDUM · FLOOR 14',
};

export const HALE_DOSSIER_MEMO: MemoDocument = {
  id: 'memo-hale-dossier-407',
  documentCode: 'MARC-HR-CONF-0407',
  title: 'Sealed Incident File — Officer M. Hale (#407)',
  from: 'Internal Risk & Facilities Containment',
  to: 'H. Kellerman (Night Operations Supervisor)',
  date: 'December 19, 2002 — RESTRICTED',
  locationHint: 'Electrical Closet 14-U · Filing Cabinet',
  isCoreEvidence: true,
  paragraphs: [
    'At 02:14 AM on December 18, 2002, Night Security Officer Marcus Hale (Badge #407) entered Suite 1408’s Sub-Zero Microfilm & Actuarial Cold-Storage Vault (-18.4°C) to inspect a tripped glycol-chiller pressure alarm. At 02:17 AM, the vault’s magnetic time-lock dropped ahead of schedule and failed to release on manual keycard override.',
    'PBX switchboard logs confirm three unanswered internal calls from Vault Extension 406 to Security Desk Extension 408 between 02:23 AM and 02:41 AM while Night Dispatch operated off-floor. Auxiliary cryo-compressors continued running at full load until engineering unlocked the vestibule at 06:30 AM.',
    'Per Executive Containment Directive 02-19, Suite 1408 has been plated behind the East Wing fire bulkhead, and Badge #407 remains active in payroll escrow to defer external OSHA filing. Secure Hale’s recovered winter overcoat inventory tag, laminated ID lanyard, and this jacket inside Electrical Closet 14-U.',
    'SUPERVISOR ADDENDUM (H. Kellerman): Relief Officer #408 is not to be briefed on Suite 1408 or Marcus Hale. If #408 reports sudden corridor hoarfrost, breath mist, or sub-freezing drafts near the frosted alcove glass, log it strictly as auxiliary glycol damper condensation.',
  ],
  footerNote:
    'MERIDIAN ACTUARIAL & RECORDS CORP. · SUITE 1408 CONTAINMENT RECORD · DO NOT DUPLICATE',
};

export const RECEPTION_LOG_MEMO: MemoDocument = {
  id: 'memo-reception-visitor-log',
  documentCode: 'MARC-F14-REC-LOG',
  title: 'Floor 14 Reception — Evening Sign-Out Register',
  from: 'Suite 1400 Front Desk',
  to: 'Overnight Security Audit',
  date: 'Tuesday Evening — Active Sheet',
  locationHint: 'Meridian Reception · Suite 1400 Counter',
  isCoreEvidence: true,
  paragraphs: [
    '06:42 PM — D. Mercer (Actuarial Claims, Suite 1402) — Signed Out. Elevator Car 14-A.',
    '07:04 PM — E. Sato (Records Compliance, Suite 1404) — Signed Out. Conference Room lights switched off; glass doors latched.',
    '07:15 PM — P. Alvarez (Floor Manager, Suite 1400) — Final Day Staff Departure. East Wing Fire Bulkhead unlocked for overnight patrol sweep; elevators placed on night-lock.',
    '02:14 AM — [Ink heavily blurred by damp frost ring] M. HALE (#407) — Destination: SUITE 1408 CHILLER CHECK — Sign-Out Time: [BLANK].',
  ],
  footerNote: 'MERIDIAN ACTUARIAL & RECORDS CORP. · FLOOR 14 VISITOR & AFTER-HOURS REGISTER',
};

export const PAYROLL_AUDIT_MEMO: MemoDocument = {
  id: 'memo-payroll-audit-1402',
  documentCode: 'MARC-FIN-AUD-1402',
  title: 'Flagged Variance — Overnight Escrow Badge #407',
  from: 'D. Mercer (Senior Actuarial Auditor, Suite 1402)',
  to: 'P. Alvarez (Floor Manager)',
  date: 'Monday, 04:12 PM — UNSENT DRAFT',
  locationHint: 'Open Cubicle Office · Suite 1402 Workstation',
  isCoreEvidence: true,
  paragraphs: [
    'Pat, I pulled the Q4 security vendor ledger for Floor 14 and found an impossible overlap. Badge #407 (Marcus Hale) has been billed 40 overnight hours every single week for the past fourteen months—even though HR told us he transferred to the Newark annex last winter.',
    'Every timecard entry for #407 is manually counter-signed from Supervisor H. Kellerman’s terminal at 06:01 AM with zero corresponding Elevator Lobby badge swipes. Meanwhile the building chiller utility draw for Suite 1408 has never dropped below sub-zero load.',
    'I printed the ledger copies on the Suite 1402 MFP copier, then somebody canceled the spool job remotely from Security Dispatch. If Legal doesn’t explain this by Friday, I’m faxing the full variance packet straight to state labor compliance from Reception.',
  ],
  footerNote: 'MERIDIAN ACTUARIAL & RECORDS CORP. · ACTUARIAL AUDIT WORKPAPER · SUITE 1402',
};

export const CHILLER_LOG_MEMO: MemoDocument = {
  id: 'memo-chiller-maintenance-14m',
  documentCode: 'MARC-ENG-GLY-1408',
  title: 'Glycol Chiller Service Sheet — Wing 14-M',
  from: 'Building Engineering (Third-Party HVAC)',
  to: 'Meridian Facilities / H. Kellerman',
  date: 'Last Service: December 20, 2002',
  locationHint: 'Maintenance & Chiller Wing · 14-M Rack',
  isCoreEvidence: true,
  paragraphs: [
    'WORK ORDER #8841: Inspected Suite 1408 Microfilm Cold-Storage Vault evaporator coils after December 18 lockout incident. Magnetic door latch relay showed manual remote override from Security Dispatch terminal at 02:17 AM—NOT an accidental timer fault.',
    'Recommended permanent de-energizing of the Suite 1408 glycol loop, since all salvageable microfilm reels were already relocated to basement storage. Floor 14 Night Supervisor H. Kellerman refused shutdown and ordered the valve locked open at -18.4°C indefinitely.',
    'WARNING TO MAINTENANCE STAFF: Shutting off the Master Glycol Isolation Valve in Wing 14-M will immediately depressurize Suite 1408, thaw the evaporator manifold, and restore normal thermal stability across Floor 14.',
  ],
  footerNote: 'MERIDIAN FACILITIES ENGINEERING · CHILLER LOOP 14-M · DO NOT REMOVE',
};

export const VAULT_CLIPBOARD_MEMO: MemoDocument = {
  id: 'memo-hale-vault-clipboard',
  documentCode: 'MARC-PATROL-407-FINAL',
  title: 'Frost-Crusted Patrol Sheet — Officer M. Hale (#407)',
  from: 'Marcus Hale (Badge #407)',
  to: 'Whoever Opens Suite 1408 Next',
  date: 'December 18, 2002 — 02:38 AM',
  locationHint: 'Suite 1408 · Sub-Zero Microfilm Vault',
  isCoreEvidence: true,
  paragraphs: [
    '02:14 AM — Chiller alarm tripped on 14-M. Kellerman told me over Channel 04 to step inside Suite 1408 and read the rear evaporator gauge. Said he’d hold the magnetic latch from Security Desk.',
    '02:17 AM — Heavy click behind me. The door didn’t malfunction—the green bypass lamp died the second I crossed the threshold. Extension 406 rings straight through to Security Office 14-A, and I can hear the desk phone ringing in the distance. Nobody picks up.',
    '02:38 AM — Fingers barely hold the pen. Breath is freezing onto my coat collar. Kellerman knew I found the empty microfilm boxes—they weren’t preserving records in here, they were burying the audit trail. Shut off the 14-M glycol valve. Send my file out from Reception. Don’t let him keep me on the clock forever.',
  ],
  footerNote: 'RECOVERED FROM SUITE 1408 SUB-ZERO ARCHIVE · INK PARTIALLY CRYSTALLIZED',
};

export const ALL_STORY_MEMOS: readonly MemoDocument[] = [
  HANDOVER_MEMO,
  RECEPTION_LOG_MEMO,
  HALE_DOSSIER_MEMO,
  PAYROLL_AUDIT_MEMO,
  CHILLER_LOG_MEMO,
  VAULT_CLIPBOARD_MEMO,
];

// =============================================================================
// RECOVERABLE PBX VOICEMAIL RECORDINGS (3 TOTAL)
// =============================================================================

export const PBX_VOICEMAILS: readonly PbxVoicemailRecord[] = [
  {
    id: 'vm-408-distress',
    extension: 'Ext. 408',
    title: 'Unanswered Distress Call — 02:23 AM',
    recordedAt: 'Dec 18, 2002 · 02:23 AM',
    locationHint: 'Security Office 14-A · Desk PBX Telephone (Ext. 408)',
    speaker: 'Marcus Hale (#407)',
    callsign: 'PBX ARCHIVE · EXT. 406 → 408',
    summary: 'Archived unanswered call from Suite 1408 pleading for the magnetic lock override.',
    lines: [
      'Kellerman? Desk 408, pick up—this is Hale, Badge 407, calling from Vault Extension 406.',
      'The magnetic latch dropped while I was checking the rear pressure gauge and my keycard won’t trip the strike plate.',
      'The glycol fans just kicked into high load... it’s dropping fast in here. Please, override Suite 1408 from the desk!',
    ],
  },
  {
    id: 'vm-404-containment',
    extension: 'Ext. 404',
    title: 'Executive Containment Bridge — Dec 19',
    recordedAt: 'Dec 19, 2002 · 07:45 AM',
    locationHint: 'Conference Room · Suite 1404 Speakerphone (Ext. 404)',
    speaker: 'P. Alvarez & H. Kellerman',
    callsign: 'PBX ARCHIVE · CONF. BRIDGE 404',
    summary: 'Recorded executive call ordering Directive 02-19 and keeping relief officer #408 blind.',
    lines: [
      'Alvarez: Legal signed off on Directive 02-19, Harold. Badge 407 stays active in payroll escrow—no OSHA report, no building shutdown.',
      'Kellerman: Understood. I sealed Hale’s file inside Closet 14-U and left the 1408 glycol loop running so nobody enters the vault.',
      'Alvarez: And the new overnight relief—408? Kellerman: Completely in the dark. If 408 starts poking around 1408, I’ll drop the elevator night-lock and purge the PBX myself.',
    ],
  },
  {
    id: 'vm-406-final',
    extension: 'Ext. 406',
    title: 'Frozen Vault Line Fragment — 02:41 AM',
    recordedAt: 'Dec 18, 2002 · 02:41 AM',
    locationHint: 'Suite 1408 Sub-Zero Vault · Iced Wall Handset (Ext. 406)',
    speaker: 'Marcus Hale (#407)',
    callsign: 'PBX ARCHIVE · SUITE 1408 EXT. 406',
    summary: 'Final frost-distorted transmission recorded moments before Ext. 406 froze off-hook.',
    lines: [
      'Still... no answer on 408. Can’t feel my hands anymore. My badge cord froze stiff to my collar.',
      'If another night officer ever hears this tape... shut off the glycol valve in 14-M. Don’t trust Kellerman on Channel 4.',
      'Sign me out... please... let the floor warm up.',
    ],
  },
];

export function getVoicemailById(id: VoicemailId): PbxVoicemailRecord {
  return PBX_VOICEMAILS.find((v) => v.id === id) ?? PBX_VOICEMAILS[0];
}

// =============================================================================
// PATROL CHECKPOINTS (3 STATIONS)
// =============================================================================

export interface PatrolCheckpointMeta {
  id: PatrolCheckpointId;
  code: string;
  title: string;
  zoneLabel: string;
}

export const PATROL_CHECKPOINTS: readonly PatrolCheckpointMeta[] = [
  {
    id: 'cp-reception',
    code: 'CP-01',
    title: 'Reception Front Desk Scanner',
    zoneLabel: 'Meridian Reception · Suite 1400',
  },
  {
    id: 'cp-open-office',
    code: 'CP-02',
    title: 'Open Cubicle Floor Scanner',
    zoneLabel: 'Open Cubicle Office · Suite 1402',
  },
  {
    id: 'cp-conference',
    code: 'CP-03',
    title: 'Central Patrol & Boardroom Scanner',
    zoneLabel: 'Central Patrol Corridor · Outside 1404',
  },
];

// =============================================================================
// DYNAMIC OBJECTIVE & ACT COMPUTATION
// =============================================================================

export function countCoreEvidence(world: WorldState): number {
  const coreMemoIds = ALL_STORY_MEMOS.filter((m) => m.isCoreEvidence).map((m) => m.id);
  let count = 0;
  for (const id of coreMemoIds) {
    if (world.readMemos.includes(id)) count += 1;
  }
  count += world.story.heardVoicemails.length;
  return count;
}

/**
 * Act I routine security duties: Handover memo read, all 3 patrol checkpoints scanned,
 * and Electrical Closet 14-U auxiliary floor breaker restored.
 */
export function isAct1RoutineComplete(world: WorldState): boolean {
  return (
    world.readMemos.includes(HANDOVER_MEMO.id) &&
    world.story.patrolCheckpoints.length >= PATROL_CHECKPOINTS.length &&
    world.story.auxBreakerRestored
  );
}

/**
 * Act I is strictly complete only after all routine rounds/breaker tasks are finished
 * AND Officer #408 has uncovered at least one #407 discrepancy lead.
 */
export function isAct1Complete(world: WorldState): boolean {
  return isAct1RoutineComplete(world) && countCoreEvidence(world) >= 1;
}

export function hasSuite1408VaultEvidence(world: WorldState): boolean {
  return (
    world.readMemos.includes(VAULT_CLIPBOARD_MEMO.id) ||
    world.story.heardVoicemails.includes('vm-406-final')
  );
}

/**
 * Act II is strictly complete only after Act I is complete, at least 3 corroborating
 * #407 leads are compiled, AND Officer #408 enters Suite 1408 to inspect Ext. 406 or Hale's clipboard.
 */
export function isAct2Complete(world: WorldState): boolean {
  return (
    isAct1Complete(world) &&
    countCoreEvidence(world) >= 3 &&
    hasSuite1408VaultEvidence(world)
  );
}

export function getActLabel(act: StoryAct): string {
  switch (act) {
    case 1:
      return 'Act I · Routine Rounds';
    case 2:
      return 'Act II · The Payroll Ghost';
    case 3:
      return 'Act III · Containment or Exposure';
  }
}

export interface HudObjectiveSummary {
  actTitle: string;
  primaryLine: string;
  secondaryHint?: string;
}

export function deriveHudObjective(world: WorldState): HudObjectiveSummary {
  const s = world.story;
  const cpCount = s.patrolCheckpoints.length;
  const coreEvidence = countCoreEvidence(world);

  if (s.endingReached === 'expose-coverup') {
    return {
      actTitle: 'Shift Complete · The Thaw',
      primaryLine: 'Cover-up transmitted off-site — Floor 14 free roam active',
    };
  }
  if (s.endingReached === 'obey-kellerman') {
    return {
      actTitle: 'Shift Complete · Directive 02-19',
      primaryLine: 'Logs purged per Kellerman — Floor 14 free roam active',
    };
  }

  if (s.act === 1) {
    if (!world.readMemos.includes(HANDOVER_MEMO.id)) {
      return {
        actTitle: getActLabel(1),
        primaryLine: 'Read R. Vance’s handover memo on the Security Desk',
        secondaryHint: 'Press R to check in with Supervisor Kellerman',
      };
    }
    if (!s.auxBreakerRestored) {
      return {
        actTitle: getActLabel(1),
        primaryLine: 'Restore the Auxiliary Breaker inside Electrical Closet 14-U',
        secondaryHint: `Patrol checkpoints scanned: ${cpCount}/3`,
      };
    }
    if (cpCount < PATROL_CHECKPOINTS.length) {
      return {
        actTitle: getActLabel(1),
        primaryLine: `Scan all 3 Floor 14 patrol checkpoints (${cpCount}/3) beyond the East Bulkhead`,
        secondaryHint: 'Reception 1400 · Open Office 1402 · Conference 1404',
      };
    }
    return {
      actTitle: getActLabel(1),
      primaryLine: 'Investigate the #407 discrepancy in Closet 14-U, Reception, or Ext. 408',
      secondaryHint: 'Routine rounds & 14-U breaker complete (3/3)',
    };
  }

  if (s.act === 2) {
    if (coreEvidence < 3) {
      return {
        actTitle: getActLabel(2),
        primaryLine: `Compile 3 corroborating #407 evidence leads across Floor 14 (${coreEvidence}/3)`,
        secondaryHint: 'Check Closet 14-U, Reception, Suite 1402, Ext. 404, or Maintenance 14-M',
      };
    }
    return {
      actTitle: getActLabel(2),
      primaryLine: 'Unlatch Suite 1408 Cold Vault in 14-M and inspect Ext. 406 or Hale’s clipboard',
      secondaryHint: '3/3 #407 leads compiled — Vault time-lock ready to open',
    };
  }

  // Act III — Two parallel physical endings
  if (s.evidenceUploaded) {
    return {
      actTitle: getActLabel(3),
      primaryLine: 'Elevator Car 14-A unlocked — proceed to the Elevator Lobby to depart',
    };
  }
  if (s.chillerShutdown) {
    return {
      actTitle: getActLabel(3),
      primaryLine: 'Transmit the #407 evidence archive from Reception 1400 Uplink Terminal',
      secondaryHint: 'Or return to Security Desk 14-A to purge logs for Kellerman',
    };
  }
  if (s.logsPurged) {
    return {
      actTitle: getActLabel(3),
      primaryLine: world.doors.vault1408DoorOpen
        ? 'Close Suite 1408 Vault Door, then confirm Directive 02-19 at Security Desk 14-A'
        : 'Confirm Directive 02-19 shift sign-off at Security Desk 14-A',
    };
  }

  return {
    actTitle: getActLabel(3),
    primaryLine: 'Choose: Shut down 14-M Cryo-Chiller to expose, or purge logs at Desk 14-A',
    secondaryHint: s.kellermanAlertUnread
      ? 'Priority Ch. 04 radio directive from H. Kellerman (R)'
      : 'Open Shift Log (J) to review both paths',
  };
}

// =============================================================================
// DUAL ENDING EPILOGUE CONTENT
// =============================================================================

export interface EndingScreenContent {
  id: StoryEndingId;
  kicker: string;
  title: string;
  subtitle: string;
  accent: 'cryo' | 'amber';
  paragraphs: string[];
  finalLogEntry: string;
}

export const ENDING_CONTENT: Record<StoryEndingId, EndingScreenContent> = {
  'expose-coverup': {
    id: 'expose-coverup',
    kicker: 'Ending A · Cover-Up Exposed',
    title: 'The Thaw',
    subtitle: '05:54 AM · Elevator Car 14-A · Meridian Tower',
    accent: 'cryo',
    paragraphs: [
      'As the 14-M glycol manifold depressurized, the frost lining Floor 14’s corridors wept back into harmless condensation. Upstairs in Reception 1400, the external fax modem screamed through Kellerman’s containment lockout, pushing Marcus Hale’s sealed #407 file, Mercer’s payroll variance, and all recovered PBX distress recordings straight to state labor compliance and city dispatch.',
      'Channel 04 went dead mid-sentence while Kellerman shouted about Directive 02-19. Behind you in the Elevator Lobby, the persistent sub-zero draft dissolved completely—leaving only the quiet hum of dawn city traffic beyond the glass as Car 14-A’s brass doors slid open.',
      'At 06:00 AM, the lobby reception ledger updated with one final dry-ink line beneath December 18: Officer M. Hale (#407) — Signed Out.',
    ],
    finalLogEntry: 'MERIDIAN PAYROLL ESCROW #407 TERMINATED · EXTERNAL AUDIT OPENED · OFFICER #408 DEPARTED FLOOR 14',
  },
  'obey-kellerman': {
    id: 'obey-kellerman',
    kicker: 'Ending B · Directive 02-19 Upheld',
    title: 'The Last Employee',
    subtitle: '06:00 AM · Security Office 14-A · Meridian Tower',
    accent: 'amber',
    paragraphs: [
      'The Security Desk terminal flashed green as every PBX distress tape, payroll variance, and anomaly log vanished from Floor 14’s local buffer. Behind Maintenance Wing 14-M, the heavy vault door sat shut while the glycol compressors hummed steadily at minus eighteen degrees.',
      'Over Channel 04, H. Kellerman’s voice returned to its smooth, polite corporate cadence. He praised your discretion, authorized an immediate permanent transfer to Floor 14 overnight security, and noted that your relief badge would remain active indefinitely—just like the officer before you.',
      'When you glance up from the desk at 06:01 AM, the elevator hall remains dark. Pale crystalline rime blooms across the outside of the observation glass as Extension 406 begins ringing on your console once more.',
    ],
    finalLogEntry: 'DIRECTIVE 02-19 CONFIRMED · INCIDENT BUFFER PURGED · OFFICER #408 ASSIGNED PERMANENT OVERNIGHT POST',
  },
};
