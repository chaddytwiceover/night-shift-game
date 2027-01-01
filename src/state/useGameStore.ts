import { create } from 'zustand';
import { isTouchCapableDevice, resetTouchInput } from '../input/touchInput';
import {
  hallwayAnomalySignal,
  resetHallwayAnomalySignal,
} from '../scene/anomalies/anomalySignal';
import { audioEngine, type ProgressiveVoiceStreamSession } from '../services/audio';
import { storageService } from '../services/storage';
import {
  CHILLER_LOG_MEMO,
  CONFERENCE_BINDER_MEMO,
  COPIER_SPOOL_MEMO,
  VANCE_RESTROOM_NOTE_MEMO,
  countCoreEvidence,
  DEFAULT_STORY_PROGRESS,
  getVoicemailById,
  HALE_DOSSIER_MEMO,
  HANDOVER_MEMO,
  isAct1Complete,
  isAct2Complete,
  PATROL_CHECKPOINTS,
  PAYROLL_AUDIT_MEMO,
  RECEPTION_LOG_MEMO,
  VAULT_CLIPBOARD_MEMO,
} from '../story/storyData';
import type {
  ActiveSubtitle,
  ClockBeatId,
  ClueId,
  CutsceneId,
  LoggedAnomalyRecord,
  StoryEndingId,
  GameMode,
  InteractablePrompt,
  MemoDocument,
  ObstacleShiftId,
  PatrolCheckpointId,
  PerfMetrics,
  PlayerSettings,
  PlayerTransformState,
  RadioLogEntry,
  SaveSnapshot,
  SoundSurface,
  StoryProgressState,
  StoryTimelineEntry,
  TeleportRequest,
  VoicemailId,
  WorldDoorsState,
  WorldLightsState,
  WorldState,
  ZoneId,
} from '../types/game';
import { detectWebGLCapabilities } from '../utils/webgl';
import { getKellermanFallbackLine, getPaFallbackLine } from '../story/radioFallback';
import { RESUME_QUIET_SECONDS, resetScareDirector } from '../scene/anomalies/scareDirector';

export {
  ALL_STORY_MEMOS,
  CHILLER_LOG_MEMO,
  CONFERENCE_BINDER_MEMO,
  COPIER_SPOOL_MEMO,
  VANCE_RESTROOM_NOTE_MEMO,
  HALE_DOSSIER_MEMO,
  HANDOVER_MEMO,
  PATROL_CHECKPOINTS,
  PAYROLL_AUDIT_MEMO,
  PBX_VOICEMAILS,
  PERSONNEL_DOSSIERS,
  STORY_CLUES_CATALOG,
  RECEPTION_LOG_MEMO,
  VAULT_CLIPBOARD_MEMO,
} from '../story/storyData';

export const SPAWN_POSITION: [number, number, number] = [-0.65, 0.92, 1.35];
export const SPAWN_YAW = -0.72; // Facing northeast toward security desk, observation glass & door
export const SPAWN_PITCH = -0.04;

/**
 * High-frequency mutable telemetry synced every frame without triggering React/Zustand re-renders.
 * Read by saveCurrentShift() so sub-second player transform and shift clock are preserved accurately.
 */
export const livePlayerTelemetry = {
  shiftMinutes: 0,
  position: [...SPAWN_POSITION] as [number, number, number],
  yaw: SPAWN_YAW,
  pitch: SPAWN_PITCH,
};

export const DEFAULT_SETTINGS: PlayerSettings = {
  mouseSensitivity: 1.0,
  fov: 74,
  masterVolume: 0.72,
  headBobIntensity: 0.8,
  filmGrain: true,
  reduceFlashing:
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches),
  invertY: false,
  showPerfHud: false,
  touchControls: isTouchCapableDevice(),
  radioVoiceMode: 'fast',
};

function cloneDefaultStory(): StoryProgressState {
  return {
    ...DEFAULT_STORY_PROGRESS,
    patrolCheckpoints: [],
    heardVoicemails: [],
    inspectedClues: [],
    reportedTopics: [],
    loggedAnomalies: [],
    triggeredClockBeats: [],
    triggeredObstacleShifts: [],
    seenCutscenes: [],
    timeline: DEFAULT_STORY_PROGRESS.timeline.map((entry) => ({ ...entry })),
  };
}

interface ObstacleShiftSpec {
  id: ObstacleShiftId;
  requiredAct: 2 | 3;
  anchor: [number, number];
  forbiddenZones: ZoneId[];
  minDist: number;
  pan: number;
  hint: string;
}

const OBSTACLE_SHIFT_SPECS: ObstacleShiftSpec[] = [
  {
    id: 'act2-open-office-nw',
    requiredAct: 2,
    anchor: [4.6, 12.9],
    forbiddenZones: ['open-office', 'central-corridor'],
    minDist: 5.5,
    pan: -0.25,
    hint: 'A muffled metallic crash echoes from the Open Office ceiling grid...',
  },
  {
    id: 'act2-east-alcove-ceiling',
    requiredAct: 2,
    anchor: [17.2, 3.55],
    forbiddenZones: ['east-alcove', 'east-corridor'],
    minDist: 5.5,
    pan: 0.35,
    hint: 'Something heavy gives way back near the East Bulkhead alcove...',
  },
  {
    id: 'act3-central-corridor-barricade',
    requiredAct: 3,
    anchor: [9.55, 11.5],
    forbiddenZones: ['central-corridor', 'conference-room', 'restrooms'],
    minDist: 6.0,
    pan: 0.2,
    hint: 'Steel scrapes across corridor tile somewhere east of Maintenance 14-M...',
  },
  {
    id: 'act3-elevator-arch-cart',
    requiredAct: 3,
    anchor: [15.95, 12.25],
    forbiddenZones: ['elevator-lobby', 'reception-lobby'],
    minDist: 6.0,
    pan: 0.45,
    hint: 'A heavy rolling thud echoes from the Elevator Lobby archway...',
  },
];

export const DEFAULT_WORLD: WorldState = {
  lights: {
    officeOverhead: true,
    officeDeskLamp: true,
    corridorMain: true,
    corridorEnd: false,
    utilityCloset: false,
    elevatorLobby: true,
    reception: false,
    centralCorridor: true,
    openOfficeNorth: true,
    openOfficeSouth: false,
    conference: false,
    restrooms: false,
    maintenance: false,
  },
  doors: {
    securityDoorOpen: false,
    utilityDoorOpen: false,
    bulkheadDoorOpen: false,
    conferenceDoorOpen: false,
    restroomsDoorOpen: false,
    maintenanceDoorOpen: false,
    vault1408DoorOpen: false,
  },
  readMemos: [],
  story: cloneDefaultStory(),
};

export function formatShiftClock(shiftMinutes: number): string {
  const totalMins = Math.floor(shiftMinutes);
  const hours24 = Math.floor(totalMins / 60) % 24;
  const mins = totalMins % 60;
  const displayHour = hours24 === 0 ? 12 : hours24 > 12 ? hours24 - 12 : hours24;
  const suffix = hours24 < 12 ? 'AM' : 'PM';
  return `${String(displayHour).padStart(2, '0')}:${String(mins).padStart(2, '0')} ${suffix}`;
}

export function formatZoneLabel(zone: ZoneId): string {
  switch (zone) {
    case 'security-office':
      return 'Security Office 14-A';
    case 'east-corridor':
      return 'East Corridor';
    case 'east-alcove':
      return 'East Bulkhead Alcove';
    case 'utility-closet':
      return 'Electrical Closet 14-U';
    case 'elevator-lobby':
      return 'Elevator & Stairwell Lobby';
    case 'reception-lobby':
      return 'Meridian Reception · Suite 1400';
    case 'central-corridor':
      return 'Central Patrol Corridor';
    case 'open-office':
      return 'Open Cubicle Office · Suite 1402';
    case 'conference-room':
      return 'Conference Room · Suite 1404';
    case 'restrooms':
      return 'Floor 14 Restrooms · 14-R';
    case 'maintenance-wing':
      return 'Maintenance & Chiller Wing · 14-M';
    case 'cold-archive-1408':
      return 'Suite 1408 · Sub-Zero Vault';
  }
}

const caps = detectWebGLCapabilities();

interface GameStore {
  initialized: boolean;
  mode: GameMode;
  activeCutscene: CutsceneId | null;
  cutsceneReturnMode: 'playing' | 'ending';
  characterSheetReturnMode: 'title' | 'paused';
  pointerLocked: boolean;
  hasSavedShift: boolean;
  unlockedEndings: StoryEndingId[];
  lastSavedAt: number | null;
  statusBanner: string | null;
  shiftMinutes: number;
  settings: PlayerSettings;
  player: PlayerTransformState;
  world: WorldState;
  activePrompt: InteractablePrompt | null;
  activeMemo: MemoDocument | null;
  perf: PerfMetrics;
  teleportRequest: TeleportRequest | null;

  // Supervisor Radio (Gemini Text + Voiced TTS over Web Audio DSP)
  radioLoading: boolean;
  radioPlaying: boolean;
  radioError: string | null;
  radioLog: RadioLogEntry[];
  activeSubtitle: ActiveSubtitle | null;
  recentAnomaly: string | null;

  hydrateFromStorage: () => Promise<void>;
  setMode: (mode: GameMode) => void;
  playCutscene: (id: CutsceneId, returnMode?: 'playing' | 'ending') => void;
  finishCutscene: () => void;
  openCharacterSheet: (from: 'title' | 'paused') => void;
  closeCharacterSheet: () => void;
  setPointerLocked: (locked: boolean) => void;
  startNewShift: () => void;
  resumeSavedShift: () => Promise<void>;
  saveCurrentShift: (options?: { auto?: boolean }) => Promise<void>;
  resetPlayerPosition: () => void;
  updateSettings: (patch: Partial<PlayerSettings>) => void;
  toggleFlashlight: () => void;
  toggleLight: (lightKey: keyof WorldLightsState) => void;
  toggleDoor: (doorKey: keyof WorldDoorsState) => void;
  toggleSecurityDoor: () => void;
  toggleUtilityDoor: () => void;
  openMemo: (memo: MemoDocument) => void;
  closeMemo: () => void;
  openShiftLog: () => void;
  openTerminal: () => void;
  closeTerminal: () => void;
  fileAnomalyAtTerminal: (anomalyId: string) => void;
  triggerClockBeat: (beat: ClockBeatId) => void;
  triggerPermanentNightStaffEnding: (reason: 'shift-end' | 'uncalled-elevator') => void;
  closeShiftLog: () => void;
  openRadio: () => void;
  closeRadio: () => void;
  sendRadioTransmission: (message: string) => Promise<void>;
  triggerPaAnnouncement: () => Promise<void>;
  replayRadioEntry: (entry: RadioLogEntry) => Promise<void>;
  stopRadioPlayback: () => void;
  scanPatrolCheckpoint: (id: PatrolCheckpointId) => void;
  restoreAuxBreaker: () => void;
  playPbxVoicemail: (id: VoicemailId) => void;
  inspectStoryClue: (id: ClueId, summary: string, memo?: MemoDocument) => void;
  shutdownCryoChiller: () => void;
  uploadCoverUpEvidence: () => void;
  departElevatorEscape: () => void;
  executeCompliancePurge: () => void;
  continueAfterEnding: () => void;
  setActivePrompt: (prompt: InteractablePrompt | null) => void;
  setStatusBanner: (message: string | null) => void;
  recordAnomalyObservation: (note: string, title?: string) => void;
  markCorridorEncounterSeen: () => void;
  updatePlayerTelemetry: (
    position: [number, number, number],
    yaw: number,
    pitch: number,
    isCrouching: boolean,
    isSprinting: boolean,
    stamina: number,
    isExhausted: boolean,
    zone: ZoneId,
    surface: SoundSurface,
  ) => void;
  advanceShiftClock: (deltaSeconds: number) => void;
  updatePerfMetrics: (metrics: Partial<PerfMetrics>) => void;
  clearTeleportRequest: () => void;
}

let statusBannerTimer: number | null = null;
let settingsSaveTimer: number | null = null;
let autosaveFailureShown = false;
const LIVE_VOICE_TIMEOUT_MS = 15000;
let subtitleClearTimer: number | null = null;
let voicemailTimers: number[] = [];

function clearVoicemailTimers(): void {
  for (const id of voicemailTimers) {
    window.clearTimeout(id);
  }
  voicemailTimers = [];
}

function appendTimeline(
  story: StoryProgressState,
  text: string,
  timestamp: string,
  actOverride?: 1 | 2 | 3,
): StoryTimelineEntry[] {
  const act = actOverride ?? story.act;
  if (story.timeline.some((entry) => entry.text === text)) {
    return story.timeline;
  }
  return [
    ...story.timeline,
    {
      id: `tl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      act,
      timestamp,
      text,
    },
  ].slice(-28);
}

/**
 * Strictly sequential Act progression gate:
 * - Act 1 -> Act 2 requires ALL Act 1 tasks (Handover Memo, 3/3 Patrol Checkpoints,
 *   14-U Auxiliary Breaker restored, and >= 1 initial #407 lead).
 * - Act 2 -> Act 3 is ONLY evaluated while already in Act 2, and requires >= 3 #407 leads
 *   PLUS physical inspection inside Suite 1408 (Ext. 406 or Hale's Frozen Clipboard).
 */
function advanceStoryActIfReady(
  get: () => GameStore,
  set: (
    partial:
      | Partial<GameStore>
      | ((state: GameStore) => Partial<GameStore>),
  ) => void,
): boolean {
  const st = get();
  const currentAct = st.world.story.act;

  if (currentAct === 1 && isAct1Complete(st.world)) {
    const nextMins = Math.max(livePlayerTelemetry.shiftMinutes, 90);
    livePlayerTelemetry.shiftMinutes = nextMins;
    audioEngine.playActTransition(2);
    const ts = formatShiftClock(nextMins);
    set((s) => ({
      shiftMinutes: nextMins,
      world: {
        ...s.world,
        story: {
          ...s.world.story,
          act: 2,
          kellermanAlertUnread: true,
          kellermanAlertNote: 'Act II · Maintenance 14-M unlocked — Confront Kellerman (Press R)',
          timeline: appendTimeline(
            s.world.story,
            'ACT II — Completed Act I patrol rounds & 14-U breaker; Maintenance Wing 14-M magnetic latch unlocked. Investigate the #407 cover-up.',
            ts,
            2,
          ),
        },
      },
    }));
    get().setStatusBanner(
      'ACT II · The Payroll Ghost — Maintenance Wing 14-M unlocked (Press J for Shift Log)',
    );
    window.setTimeout(() => {
      if (useGameStore.getState().mode === 'playing') {
        useGameStore.getState().triggerClockBeat('beat-0214-entry');
      }
    }, 4500);
    return true;
  }

  if (currentAct === 2 && isAct2Complete(st.world)) {
    const nextMins = Math.max(livePlayerTelemetry.shiftMinutes, 210);
    livePlayerTelemetry.shiftMinutes = nextMins;
    audioEngine.playActTransition(3);
    const ts = formatShiftClock(nextMins);
    set((s) => ({
      shiftMinutes: nextMins,
      radioLog: [
        ...s.radioLog,
        {
          id: `pa-lockout-${Date.now()}`,
          role: 'pa' as const,
          speaker: 'Meridian Building PA',
          text: 'Attention Floor 14. Directive 02-19 containment lockout engaged. Elevator Cars A and B locked until Security Office 14-A confirms log clearance.',
          timestamp: ts,
          channelNote: 'Directive 02-19 Lockout',
        },
      ].slice(-14),
      world: {
        ...s.world,
        story: {
          ...s.world.story,
          act: 3,
          uncalledElevatorActive: true,
          kellermanAlertUnread: true,
          kellermanAlertNote: 'Priority Override · Kellerman locked down Floor 14 (Press R)',
          timeline: appendTimeline(
            s.world.story,
            'ACT III — Directive 02-19 containment lockout triggered across Floor 14. Shut down the 14-M chiller to expose the cover-up, or obey Kellerman at Desk 14-A.',
            ts,
            3,
          ),
        },
      },
    }));
    get().setStatusBanner(
      'ACT III · Containment Lockout — Press R for Kellerman or J for Shift Log',
    );
    return true;
  }

  return false;
}

interface StreamVoiceEvent {
  type: 'meta' | 'audio' | 'done' | 'error';
  speaker?: string;
  callsign?: string;
  transcript?: string;
  channelNote?: string;
  ttsModel?: string;
  pcmBase64?: string;
  audioWarning?: string | null;
  error?: string;
}

/** Gives up when the server does not answer, so the radio never stays stuck on "dialing". */
async function fetchLiveVoice(url: string, init: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), LIVE_VOICE_TIMEOUT_MS);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    window.clearTimeout(timer);
  }
}

/** Reads the next chunk, failing if the server goes silent partway through a reply. */
async function readWithTimeout(
  reader: ReadableStreamDefaultReader<Uint8Array<ArrayBuffer>>,
): Promise<ReadableStreamReadResult<Uint8Array<ArrayBuffer>>> {
  let timer = 0;
  const timeout = new Promise<never>((_, reject) => {
    timer = window.setTimeout(() => {
      reject(new Error('Voice stream stalled.'));
      void reader.cancel().catch(() => {});
    }, LIVE_VOICE_TIMEOUT_MS);
  });
  try {
    return await Promise.race([reader.read(), timeout]);
  } finally {
    window.clearTimeout(timer);
  }
}

/** Treats a stream that closed without any dialogue as a failed transmission. */
function requireVoiceEntry(entryId: string): void {
  if (!useGameStore.getState().radioLog.some((e) => e.id === entryId)) {
    throw new Error('Voice stream ended without a transmission.');
  }
}

interface RadioFallbackOptions {
  entryId: string;
  role: 'supervisor' | 'pa';
  speaker: string;
  callsign: string;
  channelNote: string;
  getText: (recentTexts: string[]) => string;
}

/** Plays static and a pre-written line. Keeps the live line if only its audio was lost. */
async function playFallback(options: RadioFallbackOptions): Promise<void> {
  const { getState: get, setState: set } = useGameStore;
  audioEngine.playRadioStatic(1.6);
  set({ radioPlaying: false, radioError: null });

  if (!get().radioLog.some((e) => e.id === options.entryId)) {
    await new Promise((resolve) => window.setTimeout(resolve, 1100));
    const text = options.getText(get().radioLog.map((e) => e.text));
    if (subtitleClearTimer) window.clearTimeout(subtitleClearTimer);
    set((s) => ({
      radioLoading: false,
      radioLog: [
        ...s.radioLog,
        {
          id: options.entryId,
          role: options.role,
          speaker: options.speaker,
          text,
          timestamp: formatShiftClock(s.shiftMinutes),
          channelNote: options.channelNote,
          audioBase64: null,
        },
      ].slice(-12),
      activeSubtitle: { speaker: options.speaker, callsign: options.callsign, text },
    }));
  }
  subtitleClearTimer = window.setTimeout(() => {
    set({ radioLoading: false, activeSubtitle: null });
  }, 6500);
}

async function consumeVoiceNdjsonStream(
  response: Response,
  handlers: {
    onMeta: (event: StreamVoiceEvent) => void;
    onAudioChunk: (pcmBase64: string) => void;
    onDone: (audioWarning: string | null) => void;
  },
): Promise<void> {
  if (!response.ok) {
    let errMsg = `Request failed (${response.status})`;
    try {
      const errJson = (await response.json()) as { error?: string };
      if (errJson?.error) errMsg = errJson.error;
    } catch {
      // Fallback to HTTP status message
    }
    throw new Error(errMsg);
  }

  if (!response.body) {
    throw new Error('Streaming response body unavailable.');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  const processLine = (rawLine: string) => {
    const line = rawLine.trim();
    if (!line) return;
    const ev = JSON.parse(line) as StreamVoiceEvent;
    if (ev.type === 'meta') {
      handlers.onMeta(ev);
    } else if (ev.type === 'audio' && ev.pcmBase64) {
      handlers.onAudioChunk(ev.pcmBase64);
    } else if (ev.type === 'done') {
      handlers.onDone(ev.audioWarning ?? null);
    } else if (ev.type === 'error') {
      throw new Error(ev.error || 'Voice transmission interrupted.');
    }
  };

  while (true) {
    const { value, done } = await readWithTimeout(reader);
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let newlineIdx = buffer.indexOf('\n');
    while (newlineIdx !== -1) {
      const line = buffer.slice(0, newlineIdx);
      buffer = buffer.slice(newlineIdx + 1);
      processLine(line);
      newlineIdx = buffer.indexOf('\n');
    }
  }

  const tail = (buffer + decoder.decode()).trim();
  if (tail) {
    processLine(tail);
  }
}

export const useGameStore = create<GameStore>((set, get) => ({
  initialized: false,
  mode: 'title',
  activeCutscene: null,
  cutsceneReturnMode: 'playing',
  characterSheetReturnMode: 'title',
  pointerLocked: false,
  hasSavedShift: false,
  unlockedEndings: [],
  lastSavedAt: null,
  statusBanner: null,
  shiftMinutes: 0,
  settings: { ...DEFAULT_SETTINGS },
  player: {
    position: [...SPAWN_POSITION],
    yaw: SPAWN_YAW,
    pitch: SPAWN_PITCH,
    isCrouching: false,
    isSprinting: false,
    stamina: 100,
    isExhausted: false,
    flashlightOn: true,
    currentZone: 'security-office',
    currentSurface: 'carpet',
  },
  world: {
    lights: { ...DEFAULT_WORLD.lights },
    doors: { ...DEFAULT_WORLD.doors },
    readMemos: [],
    story: cloneDefaultStory(),
  },
  activePrompt: null,
  activeMemo: null,
  perf: {
    fps: 0,
    frameTimeMs: 0,
    drawCalls: 0,
    triangles: 0,
    geometries: 0,
    textures: 0,
    isSoftwareGl: caps.isSoftwareGl,
    rendererName: caps.rendererName,
  },
  teleportRequest: null,
  radioLoading: false,
  radioPlaying: false,
  radioError: null,
  radioLog: [],
  activeSubtitle: null,
  recentAnomaly: null,

  hydrateFromStorage: async () => {
    const [savedSettings, savedShift, unlockedEndings] = await Promise.all([
      storageService.loadSettings(),
      storageService.loadShiftSave(),
      storageService.loadUnlockedEndings(),
    ]);

    const mergedSettings: PlayerSettings = {
      ...DEFAULT_SETTINGS,
      ...(savedSettings ?? {}),
    };

    audioEngine.setMasterVolume(mergedSettings.masterVolume);

    set({
      initialized: true,
      settings: mergedSettings,
      hasSavedShift: Boolean(savedShift),
      unlockedEndings,
      lastSavedAt: savedShift?.savedAt ?? null,
    });
  },

  setMode: (mode) => {
    if (mode !== 'playing') {
      resetTouchInput();
    }
    const { world } = get();
    const lightsActive = world.lights.officeOverhead || world.lights.corridorMain;
    audioEngine.setAmbientActive(mode === 'playing' || mode === 'cutscene', lightsActive);
    set(mode === 'cutscene' ? { mode } : { mode, activeCutscene: null });
  },

  playCutscene: (id, returnMode = 'playing') => {
    resetTouchInput();
    if (document.pointerLockElement) {
      document.exitPointerLock();
    }
    const { world, settings } = get();
    audioEngine.unlockAndStart(settings.masterVolume);
    const lightsActive = world.lights.officeOverhead || world.lights.corridorMain;
    audioEngine.setAmbientActive(true, lightsActive);
    audioEngine.playCutsceneTone(
      id === 'shift-intro' ? 'intro' : id === 'vault-1408-unseal' ? 'vault' : 'ending',
    );
    set((s) => ({
      mode: 'cutscene',
      activeCutscene: id,
      cutsceneReturnMode: returnMode,
      pointerLocked: false,
      activePrompt: null,
      world: {
        ...s.world,
        story: {
          ...s.world.story,
          seenCutscenes: s.world.story.seenCutscenes.includes(id)
            ? s.world.story.seenCutscenes
            : [...s.world.story.seenCutscenes, id],
        },
      },
    }));
  },

  finishCutscene: () => {
    const state = get();
    if (state.mode !== 'cutscene') return;
    const finishedId = state.activeCutscene;
    const returnMode = state.cutsceneReturnMode;
    const lightsActive = state.world.lights.officeOverhead || state.world.lights.corridorMain;
    audioEngine.setAmbientActive(returnMode === 'playing', lightsActive);
    set({
      mode: returnMode,
      activeCutscene: null,
      activePrompt: null,
    });
    if (finishedId === 'shift-intro' && returnMode === 'playing') {
      get().setStatusBanner(
        'Shift Started · Inspect the Handover Memo on Desk 14-A or press R for Channel 04',
      );
    } else if (finishedId === 'vault-1408-unseal' && returnMode === 'playing') {
      get().setStatusBanner(
        'Suite 1408 Sub-Zero Vault Unsealed — Inspect the clipboard & Extension 406 inside',
      );
    }
  },

  openCharacterSheet: (from) => {
    resetTouchInput();
    audioEngine.setAmbientActive(false, false);
    set({
      mode: 'character-sheet',
      characterSheetReturnMode: from,
      pointerLocked: false,
    });
  },

  closeCharacterSheet: () => {
    const returnMode = get().characterSheetReturnMode;
    set({ mode: returnMode });
  },

  setPointerLocked: (locked) => {
    const state = get();
    if (!locked && state.mode === 'playing' && !state.settings.touchControls) {
      audioEngine.setAmbientActive(false, false);
      set({ pointerLocked: false, mode: 'paused', activePrompt: null });
      return;
    }
    set({ pointerLocked: locked });
  },

  startNewShift: () => {
    const { settings } = get();
    clearVoicemailTimers();
    resetHallwayAnomalySignal();
    resetScareDirector();
    audioEngine.unlockAndStart(settings.masterVolume);
    audioEngine.setAmbientActive(true, true);
    audioEngine.playCutsceneTone('intro');
    if (document.pointerLockElement) {
      document.exitPointerLock();
    }

    livePlayerTelemetry.shiftMinutes = 0;
    livePlayerTelemetry.position = [...SPAWN_POSITION];
    livePlayerTelemetry.yaw = SPAWN_YAW;
    livePlayerTelemetry.pitch = SPAWN_PITCH;

    const freshStory = cloneDefaultStory();
    freshStory.seenCutscenes = ['shift-intro'];

    set({
      mode: 'cutscene',
      activeCutscene: 'shift-intro',
      cutsceneReturnMode: 'playing',
      pointerLocked: false,
      shiftMinutes: 0,
      activeMemo: null,
      activePrompt: null,
      activeSubtitle: null,
      radioLog: [],
      radioError: null,
      recentAnomaly: null,
      player: {
        position: [...SPAWN_POSITION],
        yaw: SPAWN_YAW,
        pitch: SPAWN_PITCH,
        isCrouching: false,
        isSprinting: false,
        stamina: 100,
        isExhausted: false,
        flashlightOn: true,
        currentZone: 'security-office',
        currentSurface: 'carpet',
      },
      world: {
        lights: { ...DEFAULT_WORLD.lights },
        doors: { ...DEFAULT_WORLD.doors },
        readMemos: [],
        story: freshStory,
      },
      teleportRequest: {
        position: [...SPAWN_POSITION],
        yaw: SPAWN_YAW,
        pitch: SPAWN_PITCH,
        isCrouching: false,
        nonce: Date.now(),
      },
    });
  },

  resumeSavedShift: async () => {
    const snapshot = await storageService.loadShiftSave();
    if (!snapshot) {
      get().startNewShift();
      return;
    }

    const { settings } = get();
    clearVoicemailTimers();
    resetHallwayAnomalySignal();
    audioEngine.unlockAndStart(settings.masterVolume);
    const lightsActive =
      snapshot.world.lights.officeOverhead || snapshot.world.lights.corridorMain;
    audioEngine.setAmbientActive(true, lightsActive);

    const restoredShiftMinutes = snapshot.shiftMinutes ?? 0;
    livePlayerTelemetry.shiftMinutes = restoredShiftMinutes;
    livePlayerTelemetry.position = [...snapshot.player.position];
    livePlayerTelemetry.yaw = snapshot.player.yaw;
    livePlayerTelemetry.pitch = snapshot.player.pitch;

    const restoredStory: StoryProgressState = {
      ...cloneDefaultStory(),
      ...(snapshot.world.story ?? {}),
      patrolCheckpoints: [...(snapshot.world.story?.patrolCheckpoints ?? [])],
      heardVoicemails: [...(snapshot.world.story?.heardVoicemails ?? [])],
      inspectedClues: [...(snapshot.world.story?.inspectedClues ?? [])],
      reportedTopics: [...(snapshot.world.story?.reportedTopics ?? [])],
      loggedAnomalies: (snapshot.world.story?.loggedAnomalies ?? []).map((a) => ({ ...a })),
      triggeredClockBeats: [...(snapshot.world.story?.triggeredClockBeats ?? [])],
      triggeredObstacleShifts: [...(snapshot.world.story?.triggeredObstacleShifts ?? [])],
      seenCutscenes: [...(snapshot.world.story?.seenCutscenes ?? [])],
      kellermanSuspicion:
        typeof snapshot.world.story?.kellermanSuspicion === 'number'
          ? snapshot.world.story.kellermanSuspicion
          : 0,
      uncalledElevatorActive: Boolean(snapshot.world.story?.uncalledElevatorActive),
      timeline:
        snapshot.world.story?.timeline && snapshot.world.story.timeline.length > 0
          ? snapshot.world.story.timeline.map((e) => ({ ...e }))
          : cloneDefaultStory().timeline,
    };
    hallwayAnomalySignal.chillerShutdown = restoredStory.chillerShutdown;
    resetScareDirector(RESUME_QUIET_SECONDS);

    set({
      mode: 'playing',
      activeCutscene: null,
      shiftMinutes: restoredShiftMinutes,
      activeMemo: null,
      activePrompt: null,
      player: {
        position: [...snapshot.player.position],
        yaw: snapshot.player.yaw,
        pitch: snapshot.player.pitch,
        isCrouching: snapshot.player.isCrouching,
        isSprinting: false,
        stamina: 100,
        isExhausted: false,
        flashlightOn: snapshot.player.flashlightOn,
        currentZone: snapshot.player.position[0] > 3.2 ? 'east-corridor' : 'security-office',
        currentSurface: snapshot.player.position[0] > 3.2 ? 'tile' : 'carpet',
      },
      world: {
        lights: { ...DEFAULT_WORLD.lights, ...snapshot.world.lights },
        doors: { ...DEFAULT_WORLD.doors, ...snapshot.world.doors },
        readMemos: [...(snapshot.world.readMemos ?? [])],
        story: restoredStory,
      },
      teleportRequest: {
        position: [...snapshot.player.position],
        yaw: snapshot.player.yaw,
        pitch: snapshot.player.pitch,
        isCrouching: snapshot.player.isCrouching,
        nonce: Date.now(),
      },
    });

    get().setStatusBanner('Shift state restored from local storage');
  },

  saveCurrentShift: async ({ auto = false } = {}) => {
    const { player, world } = get();
    const snapshot: SaveSnapshot = {
      schemaVersion: 2,
      savedAt: Date.now(),
      shiftMinutes: livePlayerTelemetry.shiftMinutes,
      player: {
        position: [...livePlayerTelemetry.position],
        yaw: livePlayerTelemetry.yaw,
        pitch: livePlayerTelemetry.pitch,
        isCrouching: player.isCrouching,
        flashlightOn: player.flashlightOn,
      },
      world: {
        lights: { ...world.lights },
        doors: { ...world.doors },
        readMemos: [...world.readMemos],
        story: {
          ...world.story,
          patrolCheckpoints: [...world.story.patrolCheckpoints],
          heardVoicemails: [...world.story.heardVoicemails],
          inspectedClues: [...world.story.inspectedClues],
          reportedTopics: [...world.story.reportedTopics],
          loggedAnomalies: world.story.loggedAnomalies.map((a) => ({ ...a })),
          triggeredClockBeats: [...world.story.triggeredClockBeats],
          triggeredObstacleShifts: [...world.story.triggeredObstacleShifts],
          seenCutscenes: [...world.story.seenCutscenes],
          timeline: world.story.timeline.map((e) => ({ ...e })),
        },
      },
    };

    const ok = await storageService.saveShift(snapshot);
    if (ok) {
      set({ hasSavedShift: true, lastSavedAt: snapshot.savedAt });
      // Autosaves stay quiet: the HUD shows its own small marker and keeps story banners visible
      if (!auto) get().setStatusBanner('Shift progress saved');
    } else if (!auto || !autosaveFailureShown) {
      if (auto) autosaveFailureShown = true;
      get().setStatusBanner('Local storage unavailable in this browser context');
    }
  },

  resetPlayerPosition: () => {
    livePlayerTelemetry.position = [...SPAWN_POSITION];
    livePlayerTelemetry.yaw = SPAWN_YAW;
    livePlayerTelemetry.pitch = SPAWN_PITCH;

    set((state) => ({
      player: {
        ...state.player,
        position: [...SPAWN_POSITION],
        yaw: SPAWN_YAW,
        pitch: SPAWN_PITCH,
        isCrouching: false,
        stamina: 100,
        isExhausted: false,
      },
      teleportRequest: {
        position: [...SPAWN_POSITION],
        yaw: SPAWN_YAW,
        pitch: SPAWN_PITCH,
        isCrouching: false,
        nonce: Date.now(),
      },
    }));
    get().setStatusBanner('Returned to Security Office starting point');
  },

  updateSettings: (patch) => {
    const nextSettings: PlayerSettings = {
      ...get().settings,
      ...patch,
    };

    if (typeof patch.masterVolume === 'number') {
      audioEngine.setMasterVolume(patch.masterVolume);
    }

    set({ settings: nextSettings });

    if (settingsSaveTimer) {
      window.clearTimeout(settingsSaveTimer);
    }
    settingsSaveTimer = window.setTimeout(() => {
      void storageService.saveSettings(nextSettings);
    }, 200);
  },

  toggleFlashlight: () => {
    const nextOn = !get().player.flashlightOn;
    audioEngine.playFlashlightClick(nextOn);
    set((state) => ({
      player: {
        ...state.player,
        flashlightOn: nextOn,
      },
    }));
  },

  toggleLight: (lightKey) => {
    const current = get().world.lights[lightKey];
    const next = !current;
    audioEngine.playSwitchToggle(next);
    set((state) => {
      const nextLights = {
        ...state.world.lights,
        [lightKey]: next,
      };
      const fluoLit = nextLights.officeOverhead || nextLights.corridorMain;
      audioEngine.setAmbientActive(state.mode === 'playing', fluoLit);
      return {
        world: {
          ...state.world,
          lights: nextLights,
        },
      };
    });
  },

  toggleDoor: (doorKey) => {
    const state = get();
    const currentlyOpen = state.world.doors[doorKey];

    // Gate Maintenance Wing 14-M entry behind Act I completion (Act II+)
    if (doorKey === 'maintenanceDoorOpen' && !currentlyOpen && state.world.story.act < 2) {
      audioEngine.playDoorLocked();
      get().setStatusBanner(
        'Maintenance Wing 14-M — Magnetic fire latch locked. Finish Act I patrol scans (3/3), handover memo, and 14-U breaker first.',
      );
      return;
    }

    // Gate Suite 1408 Sub-Zero Vault entry behind Act II + 3 corroborating #407 evidence leads
    if (doorKey === 'vault1408DoorOpen' && !currentlyOpen) {
      const core = countCoreEvidence(state.world);
      if (state.world.story.act < 2 || core < 3) {
        audioEngine.playDoorLocked();
        get().setStatusBanner(
          state.world.story.act < 2
            ? 'Suite 1408 Cold Vault — Complete Act I routine rounds before overriding vault access.'
            : `Suite 1408 Cold Vault — Time-lock seal active. Compile 3 corroborating #407 evidence leads (${core}/3) to override.`,
        );
        return;
      }
    }

    const nextOpen = !currentlyOpen;
    audioEngine.playDoorOperate(nextOpen);
    set((s) => ({
      world: {
        ...s.world,
        doors: {
          ...s.world.doors,
          [doorKey]: nextOpen,
        },
      },
    }));

    if (
      doorKey === 'vault1408DoorOpen' &&
      nextOpen &&
      !state.world.story.seenCutscenes.includes('vault-1408-unseal')
    ) {
      get().playCutscene('vault-1408-unseal', 'playing');
    }
  },

  toggleSecurityDoor: () => {
    get().toggleDoor('securityDoorOpen');
  },

  toggleUtilityDoor: () => {
    get().toggleDoor('utilityDoorOpen');
  },

  openMemo: (memo) => {
    audioEngine.playPaperRustle();
    if (document.pointerLockElement) {
      document.exitPointerLock();
    }
    const clockText = formatShiftClock(get().shiftMinutes);
    set((state) => {
      const alreadyRead = state.world.readMemos.includes(memo.id);
      const nextReadMemos = alreadyRead ? state.world.readMemos : [...state.world.readMemos, memo.id];
      const nextTimeline = alreadyRead
        ? state.world.story.timeline
        : appendTimeline(state.world.story, `Recovered document: ${memo.title}`, clockText);
      return {
        mode: 'inspecting',
        pointerLocked: false,
        activeMemo: memo,
        activePrompt: null,
        world: {
          ...state.world,
          readMemos: nextReadMemos,
          story: {
            ...state.world.story,
            timeline: nextTimeline,
          },
        },
      };
    });
  },

  closeMemo: () => {
    audioEngine.playPaperRustle();
    set({
      activeMemo: null,
      mode: 'playing',
    });
    advanceStoryActIfReady(get, set);
  },

  openShiftLog: () => {
    audioEngine.playPaperRustle();
    if (document.pointerLockElement) {
      document.exitPointerLock();
    }
    set({
      mode: 'log',
      pointerLocked: false,
      activePrompt: null,
    });
  },

  closeShiftLog: () => {
    audioEngine.playPaperRustle();
    set({
      mode: 'playing',
    });
  },

  openTerminal: () => {
    audioEngine.unlockAndStart(get().settings.masterVolume);
    audioEngine.playSwitchToggle(true);
    if (document.pointerLockElement) {
      document.exitPointerLock();
    }
    set({
      mode: 'terminal',
      pointerLocked: false,
      activePrompt: null,
    });
  },

  closeTerminal: () => {
    audioEngine.playSwitchToggle(false);
    set({
      mode: 'playing',
    });
  },

  fileAnomalyAtTerminal: (anomalyId) => {
    const state = get();
    const target = state.world.story.loggedAnomalies.find((a) => a.id === anomalyId);
    if (!target || target.filedAtTerminal) return;

    audioEngine.unlockAndStart(state.settings.masterVolume);
    audioEngine.playPrinterCheck();
    const clockText = formatShiftClock(state.shiftMinutes);
    const raisesSuspicion = /407|hale|frost|cold|figure|shadow|watcher|elevator|ring/i.test(
      `${target.title} ${target.detail}`,
    );
    const nextSuspicion = Math.min(
      100,
      state.world.story.kellermanSuspicion + (raisesSuspicion ? 6 : 2),
    );

    set((s) => ({
      world: {
        ...s.world,
        story: {
          ...s.world.story,
          kellermanSuspicion: nextSuspicion,
          loggedAnomalies: s.world.story.loggedAnomalies.map((a) =>
            a.id === anomalyId ? { ...a, filedAtTerminal: true } : a,
          ),
          timeline: appendTimeline(
            s.world.story,
            `Filed SEC-OS incident report: ${target.title} (${formatZoneLabel(target.zone)}).`,
            clockText,
          ),
        },
      },
    }));
    get().setStatusBanner(`SEC-OS Incident Filed — ${target.title}`);
  },

  triggerClockBeat: (beat) => {
    const state = get();
    if (state.world.story.endingReached) return;
    if (state.world.story.triggeredClockBeats.includes(beat)) return;

    const clockText = formatShiftClock(state.shiftMinutes);
    let timelineText = '';
    let bannerText = '';

    if (beat === 'beat-0214-entry') {
      audioEngine.playShadowDreadSting(0.55, 0);
      timelineText =
        '02:14 AM echo — A sudden sub-zero draft swept Floor 14, matching the exact minute M. Hale (#407) signed into Suite 1408.';
      bannerText = '02:14 AM — A sudden freezing draft sweeps across Floor 14…';
    } else if (beat === 'beat-0217-latch') {
      audioEngine.playDoorLocked();
      timelineText =
        '02:17 AM echo — A heavy magnetic latch thud echoed from the West Containment Wing, matching the vault lockout timestamp.';
      bannerText = '02:17 AM — Distant heavy magnetic latch echoes from Wing 14-M…';
    } else if (beat === 'beat-0223-ring') {
      audioEngine.playPbxVoicemailCue('distress');
      timelineText =
        '02:23 AM echo — Security Desk Extension 408 chimed on its own from Suite 1408’s internal line.';
      bannerText = '02:23 AM — Extension 408 is ringing inside Security Office 14-A…';
    }

    set((s) => ({
      world: {
        ...s.world,
        story: {
          ...s.world.story,
          triggeredClockBeats: [...s.world.story.triggeredClockBeats, beat],
          timeline: timelineText
            ? appendTimeline(s.world.story, timelineText, clockText)
            : s.world.story.timeline,
        },
      },
    }));

    if (bannerText) {
      get().setStatusBanner(bannerText);
    }
  },

  triggerPermanentNightStaffEnding: (reason) => {
    const state = get();
    if (state.world.story.endingReached) return;

    clearVoicemailTimers();
    audioEngine.playElevatorChime();
    audioEngine.playShadowDreadSting(0.75, 0);
    audioEngine.playCutsceneTone('ending');
    if (document.pointerLockElement) {
      document.exitPointerLock();
    }

    const clockText = '06:01 AM';
    const timelineEntry =
      reason === 'uncalled-elevator'
        ? 'Stepped toward uncalled Elevator Car 14-B at the end of the shift. Badge #408 appended to Floor 14 Permanent Night Staff.'
        : 'Shift clock reached 06:00 AM under containment lockout without resolution. Badge #408 appended to Floor 14 Permanent Night Staff.';

    void storageService.saveUnlockedEnding('permanent-night-staff').then((unlockedEndings) => {
      set({ unlockedEndings });
    });

    set((s) => ({
      mode: 'cutscene',
      activeCutscene: 'ending-permanent',
      cutsceneReturnMode: 'ending',
      pointerLocked: false,
      activePrompt: null,
      activeSubtitle: null,
      world: {
        ...s.world,
        story: {
          ...s.world.story,
          endingReached: 'permanent-night-staff',
          seenCutscenes: s.world.story.seenCutscenes.includes('ending-permanent')
            ? s.world.story.seenCutscenes
            : [...s.world.story.seenCutscenes, 'ending-permanent'],
          timeline: appendTimeline(s.world.story, timelineEntry, clockText, 3),
        },
      },
    }));
  },

  openRadio: () => {
    audioEngine.unlockAndStart(get().settings.masterVolume);
    audioEngine.playRadioSquelch(true);
    if (document.pointerLockElement) {
      document.exitPointerLock();
    }
    set((state) => ({
      mode: 'radio',
      pointerLocked: false,
      activePrompt: null,
      radioError: null,
      world: {
        ...state.world,
        story: {
          ...state.world.story,
          kellermanAlertUnread: false,
        },
      },
    }));
  },

  closeRadio: () => {
    set({
      mode: 'playing',
    });
  },

  scanPatrolCheckpoint: (id) => {
    const state = get();
    const meta = PATROL_CHECKPOINTS.find((c) => c.id === id);
    if (!meta) return;

    audioEngine.unlockAndStart(state.settings.masterVolume);
    audioEngine.playCheckpointSwipe();

    if (state.world.story.patrolCheckpoints.includes(id)) {
      get().setStatusBanner(`${meta.code} (${meta.zoneLabel}) — Already logged this shift`);
      return;
    }

    const clockText = formatShiftClock(state.shiftMinutes);
    const nextCheckpoints: PatrolCheckpointId[] = [...state.world.story.patrolCheckpoints, id];
    set((s) => ({
      world: {
        ...s.world,
        story: {
          ...s.world.story,
          patrolCheckpoints: nextCheckpoints,
          timeline: appendTimeline(
            s.world.story,
            `Scanned guard-tour checkpoint ${meta.code} (${meta.zoneLabel}).`,
            clockText,
          ),
        },
      },
    }));

    if (!advanceStoryActIfReady(get, set)) {
      get().setStatusBanner(
        `${meta.code} Scanned (${nextCheckpoints.length}/3) — ${meta.zoneLabel}`,
      );
    }
  },

  restoreAuxBreaker: () => {
    const state = get();
    audioEngine.unlockAndStart(state.settings.masterVolume);

    if (state.world.story.auxBreakerRestored) {
      audioEngine.playBreakerThrow(true);
      get().setStatusBanner('Auxiliary Floor Breaker (14-U) — Circuit locked nominal');
      return;
    }

    audioEngine.playBreakerThrow(true);
    const clockText = formatShiftClock(state.shiftMinutes);
    set((s) => ({
      world: {
        ...s.world,
        lights: {
          ...s.world.lights,
          corridorMain: true,
          corridorEnd: true,
          reception: true,
        },
        story: {
          ...s.world.story,
          auxBreakerRestored: true,
          timeline: appendTimeline(
            s.world.story,
            'Restored Auxiliary Floor Breaker inside Electrical Closet 14-U; East Wing lighting stabilized.',
            clockText,
          ),
        },
      },
    }));
    if (!advanceStoryActIfReady(get, set)) {
      get().setStatusBanner(
        'Auxiliary Breaker Restored — East Corridor & Reception circuits stabilized',
      );
    }
  },

  playPbxVoicemail: (id) => {
    const vm = getVoicemailById(id);
    const state = get();
    audioEngine.unlockAndStart(state.settings.masterVolume);
    clearVoicemailTimers();

    const variant =
      id === 'vm-406-final' ? 'final' : id === 'vm-404-containment' ? 'containment' : 'distress';
    audioEngine.playPbxVoicemailCue(variant);
    if (id === 'vm-406-final') {
      audioEngine.playShadowDreadSting(0.8, 0);
    }

    const clockText = formatShiftClock(state.shiftMinutes);
    const alreadyHeard = state.world.story.heardVoicemails.includes(id);
    const nextHeard: VoicemailId[] = alreadyHeard
      ? state.world.story.heardVoicemails
      : [...state.world.story.heardVoicemails, id];

    set((s) => ({
      world: {
        ...s.world,
        story: {
          ...s.world.story,
          heardVoicemails: nextHeard,
          timeline: alreadyHeard
            ? s.world.story.timeline
            : appendTimeline(
                s.world.story,
                `Recovered PBX recording (${vm.extension}): ${vm.title}`,
                clockText,
              ),
        },
      },
      activeSubtitle: {
        speaker: vm.speaker,
        callsign: vm.callsign,
        text: vm.lines[0],
      },
    }));

    // Step through each line of the voicemail cleanly on the HUD subtitle bar
    vm.lines.slice(1).forEach((line, idx) => {
      const timerId = window.setTimeout(() => {
        set({
          activeSubtitle: {
            speaker: vm.speaker,
            callsign: vm.callsign,
            text: line,
          },
        });
      }, (idx + 1) * 4200);
      voicemailTimers.push(timerId);
    });

    const clearId = window.setTimeout(() => {
      set({ activeSubtitle: null });
    }, vm.lines.length * 4200 + 800);
    voicemailTimers.push(clearId);

    if (!advanceStoryActIfReady(get, set) && !alreadyHeard) {
      get().setStatusBanner(
        `PBX Voicemail Logged (${vm.extension}) — Transcript saved in Shift Log (J)`,
      );
    }
  },

  inspectStoryClue: (id, summary, memo) => {
    const state = get();
    const clockText = formatShiftClock(state.shiftMinutes);
    const already = state.world.story.inspectedClues.includes(id);
    if (!already) {
      set((s) => ({
        world: {
          ...s.world,
          story: {
            ...s.world.story,
            inspectedClues: [...s.world.story.inspectedClues, id],
            timeline: appendTimeline(s.world.story, summary, clockText),
          },
        },
      }));
    }
    if (memo) {
      get().openMemo(memo);
      return;
    }
    get().setStatusBanner(summary);
  },


  shutdownCryoChiller: () => {
    const state = get();
    audioEngine.unlockAndStart(state.settings.masterVolume);

    if (state.world.story.act < 3) {
      audioEngine.playDoorLocked();
      get().setStatusBanner(
        'Suite 1408 Glycol Chiller Master Valve — Handwheel padlocked under Supervisor seal until Act III.',
      );
      return;
    }

    if (state.world.story.chillerShutdown) {
      get().setStatusBanner('14-M Glycol Cryo-Chiller Master Valve — Depressurized & Offline');
      return;
    }

    audioEngine.playValveShutdown();
    hallwayAnomalySignal.chillerShutdown = true;
    const clockText = formatShiftClock(state.shiftMinutes);

    set((s) => ({
      world: {
        ...s.world,
        story: {
          ...s.world.story,
          chillerShutdown: true,
          kellermanAlertUnread: true,
          kellermanAlertNote: 'Urgent Ch. 04 · Kellerman reacting to 14-M chiller shutdown',
          timeline: appendTimeline(
            s.world.story,
            'Shut off the Maintenance 14-M Glycol Cryo-Chiller Master Valve — Suite 1408 is thawing.',
            clockText,
            3,
          ),
        },
      },
    }));

    get().setStatusBanner(
      'Cryo-Chiller Offline — Floor 14 thawing. Transmit #407 evidence from Reception 1400 Uplink!',
    );
  },

  uploadCoverUpEvidence: () => {
    const state = get();
    audioEngine.unlockAndStart(state.settings.masterVolume);

    if (state.world.story.evidenceUploaded) {
      get().setStatusBanner(
        'External Compliance Transmission Complete — Proceed to Elevator Car 14-A to depart',
      );
      return;
    }

    if (state.world.story.act < 3) {
      audioEngine.playPrinterCheck();
      get().setStatusBanner(
        'Reception 1400 External Uplink — Gather #407 evidence across Floor 14 before transmitting',
      );
      return;
    }

    if (!state.world.story.chillerShutdown) {
      audioEngine.playPrinterCheck();
      get().setStatusBanner(
        'Thermal Lockout Interlock — Shut down the 14-M Glycol Cryo-Chiller Valve first to clear line',
      );
      return;
    }

    audioEngine.playModemUplink();
    window.setTimeout(() => {
      audioEngine.playElevatorChime();
    }, 950);

    const clockText = formatShiftClock(state.shiftMinutes);
    set((s) => ({
      world: {
        ...s.world,
        story: {
          ...s.world.story,
          evidenceUploaded: true,
          kellermanAlertUnread: true,
          kellermanAlertNote: 'Carrier Lost · Kellerman panicked over external OSHA upload',
          timeline: appendTimeline(
            s.world.story,
            'Transmitted #407 Dossier, Payroll Audit & PBX tapes off-site from Reception 1400 — Elevator Car 14-A unlocked!',
            clockText,
            3,
          ),
        },
      },
    }));

    get().setStatusBanner(
      'Evidence Transmitted Off-Site! Elevator Car 14-A emergency override unlocked — Head to Elevator Lobby',
    );
  },

  departElevatorEscape: () => {
    const state = get();
    audioEngine.unlockAndStart(state.settings.masterVolume);

    if (!state.world.story.evidenceUploaded) {
      audioEngine.playSwitchToggle(false);
      get().setStatusBanner(
        state.world.story.act === 3
          ? 'Elevator Car 14-A — Locked under Directive 02-19. Shut down 14-M chiller & transmit evidence from Reception 1400.'
          : 'Elevator Car 14-A — Overnight night-lock active until 06:00 AM.',
      );
      return;
    }

    clearVoicemailTimers();
    audioEngine.playElevatorChime();
    audioEngine.playCutsceneTone('ending');
    if (document.pointerLockElement) {
      document.exitPointerLock();
    }
    const clockText = '05:54 AM';
    void storageService.saveUnlockedEnding('expose-coverup').then((unlockedEndings) => {
      set({ unlockedEndings });
    });
    set((s) => ({
      mode: 'cutscene',
      activeCutscene: 'ending-expose',
      cutsceneReturnMode: 'ending',
      pointerLocked: false,
      activePrompt: null,
      activeSubtitle: null,
      world: {
        ...s.world,
        story: {
          ...s.world.story,
          endingReached: 'expose-coverup',
          seenCutscenes: s.world.story.seenCutscenes.includes('ending-expose')
            ? s.world.story.seenCutscenes
            : [...s.world.story.seenCutscenes, 'ending-expose'],
          timeline: appendTimeline(
            s.world.story,
            'Departed Floor 14 aboard Elevator Car 14-A as Marcus Hale (#407) was finally signed out.',
            clockText,
            3,
          ),
        },
      },
    }));
  },

  executeCompliancePurge: () => {
    const state = get();
    audioEngine.unlockAndStart(state.settings.masterVolume);

    if (state.world.story.act < 3) {
      audioEngine.playPrinterCheck();
      get().setStatusBanner(
        'Security Desk Terminal (14-A) — Normal patrol buffer active. Complete Floor 14 sweep first.',
      );
      return;
    }

    if (state.world.story.evidenceUploaded) {
      audioEngine.playSwitchToggle(false);
      get().setStatusBanner(
        'Security Desk Terminal — External transmission already sent. Proceed to Elevator Car 14-A.',
      );
      return;
    }

    if (!state.world.story.logsPurged) {
      audioEngine.playBreakerThrow(false);
      const clockText = formatShiftClock(state.shiftMinutes);
      set((s) => ({
        world: {
          ...s.world,
          story: {
            ...s.world.story,
            logsPurged: true,
            kellermanAlertUnread: true,
            kellermanAlertNote: 'Ch. 04 · Kellerman awaiting final Directive 02-19 confirmation',
            timeline: appendTimeline(
              s.world.story,
              'Purged Floor 14 PBX recordings and anomaly buffer at Security Desk 14-A under Directive 02-19.',
              clockText,
              3,
            ),
          },
        },
      }));
      get().setStatusBanner(
        state.world.doors.vault1408DoorOpen
          ? 'Logs Purged — Close Suite 1408 Vault Door, then interact again to sign off Directive 02-19'
          : 'Logs Purged — Interact with Security Desk Terminal again to confirm Directive 02-19 Sign-Off',
      );
      return;
    }

    if (state.world.doors.vault1408DoorOpen) {
      audioEngine.playSwitchToggle(false);
      get().setStatusBanner(
        'Directive 02-19 Incomplete — Suite 1408 Vault Door is still open! Close it before signing off.',
      );
      return;
    }

    clearVoicemailTimers();
    audioEngine.playActTransition(3);
    audioEngine.playCutsceneTone('ending');
    if (document.pointerLockElement) {
      document.exitPointerLock();
    }
    const clockText = '06:00 AM';
    void storageService.saveUnlockedEnding('obey-kellerman').then((unlockedEndings) => {
      set({ unlockedEndings });
    });
    set((s) => ({
      mode: 'cutscene',
      activeCutscene: 'ending-obey',
      cutsceneReturnMode: 'ending',
      pointerLocked: false,
      activePrompt: null,
      activeSubtitle: null,
      world: {
        ...s.world,
        doors: {
          ...s.world.doors,
          securityDoorOpen: false,
        },
        story: {
          ...s.world.story,
          endingReached: 'obey-kellerman',
          seenCutscenes: s.world.story.seenCutscenes.includes('ending-obey')
            ? s.world.story.seenCutscenes
            : [...s.world.story.seenCutscenes, 'ending-obey'],
          timeline: appendTimeline(
            s.world.story,
            'Confirmed Directive 02-19 compliance at Security Office 14-A. Accepted permanent overnight post.',
            clockText,
            3,
          ),
        },
      },
    }));
  },

  continueAfterEnding: () => {
    set({
      mode: 'playing',
    });
  },

  stopRadioPlayback: () => {
    audioEngine.stopRadioTransmission();
    if (subtitleClearTimer) {
      window.clearTimeout(subtitleClearTimer);
      subtitleClearTimer = null;
    }
    set({ radioPlaying: false, activeSubtitle: null });
  },

  replayRadioEntry: async (entry) => {
    if (!entry.audioBase64) return;
    if (subtitleClearTimer) {
      window.clearTimeout(subtitleClearTimer);
      subtitleClearTimer = null;
    }
    const isPa = entry.role === 'pa';
    set({
      radioPlaying: true,
      activeSubtitle: {
        speaker: entry.speaker,
        callsign: isPa ? 'INTERCOM · FLOOR 14' : 'DISPATCH · CH-04',
        text: entry.text,
      },
    });
    try {
      const onEnd = () => {
        set({ radioPlaying: false });
        subtitleClearTimer = window.setTimeout(() => {
          set({ activeSubtitle: null });
        }, 2400);
      };
      if (isPa) {
        await audioEngine.playPaAnnouncement(entry.audioBase64, onEnd);
      } else {
        await audioEngine.playRadioTransmission(entry.audioBase64, onEnd);
      }
    } catch {
      set({ radioPlaying: false });
    }
  },

  sendRadioTransmission: async (message: string) => {
    const trimmed = message.trim();
    if (!trimmed || get().radioLoading) return;

    const state = get();
    const clockText = formatShiftClock(state.shiftMinutes);
    const officerEntry: RadioLogEntry = {
      id: `tx-${Date.now()}`,
      role: 'officer',
      speaker: 'Officer #408',
      text: trimmed,
      timestamp: clockText,
    };

    audioEngine.unlockAndStart(state.settings.masterVolume);
    audioEngine.playRadioSquelch(true);

    // Update Kellerman suspicion based on whether Officer #408 presses restricted topics or keeps it routine
    const evidenceMatch = trimmed.match(
      /407|hale|1408|payroll|escrow|chiller|vault|dossier|tape|register|mercer|alvarez|sato|binder|copier|spool|vance|directive/i,
    );
    const anomalyMatch = trimmed.match(/anomaly|shadow|figure|freez|frost|breath|cold|elevator|ring/i);
    const routineMatch = trimmed.match(/all clear|quiet|routine|copy|patrol|comply|purge|latched/i);
    const topicKey = evidenceMatch
      ? evidenceMatch[0].toLowerCase()
      : anomalyMatch
        ? anomalyMatch[0].toLowerCase()
        : null;
    const isRepeatTopic = Boolean(topicKey && state.world.story.reportedTopics.includes(topicKey));
    const suspicionDelta = evidenceMatch
      ? isRepeatTopic
        ? 8
        : 16
      : anomalyMatch
        ? isRepeatTopic
          ? 4
          : 9
        : routineMatch
          ? -4
          : 0;
    const nextSuspicion = Math.max(
      0,
      Math.min(100, state.world.story.kellermanSuspicion + suspicionDelta),
    );
    const nextTopics =
      topicKey && !state.world.story.reportedTopics.includes(topicKey)
        ? [...state.world.story.reportedTopics, topicKey]
        : state.world.story.reportedTopics;

    set((s) => ({
      radioLoading: true,
      radioError: null,
      radioLog: [...s.radioLog, officerEntry].slice(-12),
      world: {
        ...s.world,
        story: {
          ...s.world.story,
          kellermanSuspicion: nextSuspicion,
          reportedTopics: nextTopics,
        },
      },
    }));

    const entryId = `rx-${Date.now()}`;
    let voiceSession = null as ProgressiveVoiceStreamSession | null;

    try {
      const response = await fetchLiveVoice('/api/radio/transmit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          shiftClock: clockText,
          zone: formatZoneLabel(state.player.currentZone),
          voiceMode: state.settings.radioVoiceMode,
          lights: state.world.lights,
          doorOpen: state.world.doors.securityDoorOpen,
          bulkheadDoorOpen: state.world.doors.bulkheadDoorOpen,
          vault1408DoorOpen: state.world.doors.vault1408DoorOpen,
          memoRead: state.world.readMemos.includes(HANDOVER_MEMO.id),
          haleDossierRead: state.world.readMemos.includes(HALE_DOSSIER_MEMO.id),
          receptionLogRead: state.world.readMemos.includes(RECEPTION_LOG_MEMO.id),
          payrollAuditRead: state.world.readMemos.includes(PAYROLL_AUDIT_MEMO.id),
          chillerLogRead: state.world.readMemos.includes(CHILLER_LOG_MEMO.id),
          vaultClipboardRead: state.world.readMemos.includes(VAULT_CLIPBOARD_MEMO.id),
          copierSpoolRead: state.world.readMemos.includes(COPIER_SPOOL_MEMO.id),
          conferenceBinderRead: state.world.readMemos.includes(CONFERENCE_BINDER_MEMO.id),
          vanceNoteRead: state.world.readMemos.includes(VANCE_RESTROOM_NOTE_MEMO.id),
          kellermanSuspicion: nextSuspicion,
          storyAct: state.world.story.act,
          patrolCount: state.world.story.patrolCheckpoints.length,
          auxBreakerRestored: state.world.story.auxBreakerRestored,
          voicemailsHeard: state.world.story.heardVoicemails,
          chillerShutdown: state.world.story.chillerShutdown,
          evidenceUploaded: state.world.story.evidenceUploaded,
          logsPurged: state.world.story.logsPurged,
          ambientTempF: Math.round(hallwayAnomalySignal.ambientTempF),
          recentAnomaly: state.recentAnomaly ?? undefined,
          history: state.radioLog.slice(-3).map((e) => ({
            role: e.role,
            text: e.text,
          })),
        }),
      });

      await consumeVoiceNdjsonStream(response, {
        onMeta: (ev) => {
          if (subtitleClearTimer) {
            window.clearTimeout(subtitleClearTimer);
            subtitleClearTimer = null;
          }
          const supervisorEntry: RadioLogEntry = {
            id: entryId,
            role: 'supervisor',
            speaker: ev.speaker || 'H. Kellerman',
            text: ev.transcript || 'Copy, Officer #408. Stay on Floor 14.',
            timestamp: formatShiftClock(get().shiftMinutes),
            channelNote: ev.channelNote,
            ttsModel: ev.ttsModel,
            audioBase64: null,
          };
          set((s) => ({
            radioLoading: false,
            radioLog: [...s.radioLog, supervisorEntry].slice(-12),
            activeSubtitle: {
              speaker: supervisorEntry.speaker,
              callsign: ev.callsign || 'DISPATCH · CH-04',
              text: supervisorEntry.text,
            },
          }));
        },
        onAudioChunk: (pcmBase64) => {
          if (!voiceSession) {
            set({ radioPlaying: true });
            voiceSession = audioEngine.startProgressiveVoiceStream('radio', () => {
              set({ radioPlaying: false });
              subtitleClearTimer = window.setTimeout(() => {
                set({ activeSubtitle: null });
              }, 3000);
            });
          }
          voiceSession.pushPcmChunk(pcmBase64);
        },
        onDone: (audioWarning) => {
          if (audioWarning) console.warn('[Radio] Voice unavailable:', audioWarning);
          const wavBase64 = voiceSession ? voiceSession.finalize() : null;
          set((s) => ({
            radioLoading: false,
            radioError: null,
            radioLog: wavBase64
              ? s.radioLog.map((e) => (e.id === entryId ? { ...e, audioBase64: wavBase64 } : e))
              : s.radioLog,
          }));
          if (!voiceSession) {
            audioEngine.playRadioStatic(1.4);
            subtitleClearTimer = window.setTimeout(() => {
              set({ activeSubtitle: null });
            }, 6500);
          }
        },
      });
      requireVoiceEntry(entryId);
    } catch (err) {
      voiceSession?.cancel();
      console.warn('[Radio] Live dispatch unavailable, using a stock line:', err);
      await playFallback({
        entryId,
        role: 'supervisor',
        speaker: 'H. Kellerman',
        callsign: get().world.story.act === 3 ? 'CONTAINMENT · CH-04' : 'DISPATCH · CH-04',
        channelNote: 'Weak Signal',
        getText: (recent) => getKellermanFallbackLine(trimmed, get().world.story, recent),
      });
    }
  },

  triggerPaAnnouncement: async () => {
    if (get().radioLoading) return;
    const state = get();
    const clockText = formatShiftClock(state.shiftMinutes);

    audioEngine.unlockAndStart(state.settings.masterVolume);
    audioEngine.playSwitchToggle(true);
    set({ radioLoading: true, radioError: null });
    get().setStatusBanner('Testing Floor 14 Building PA Intercom...');

    const entryId = `pa-${Date.now()}`;
    let voiceSession = null as ProgressiveVoiceStreamSession | null;

    try {
      const response = await fetchLiveVoice('/api/pa/announce', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          shiftClock: clockText,
          zone: formatZoneLabel(state.player.currentZone),
          lights: state.world.lights,
          storyAct: state.world.story.act,
          haleDossierRead: state.world.readMemos.includes(HALE_DOSSIER_MEMO.id),
          chillerShutdown: state.world.story.chillerShutdown,
          evidenceUploaded: state.world.story.evidenceUploaded,
          kellermanSuspicion: state.world.story.kellermanSuspicion,
          ambientTempF: Math.round(hallwayAnomalySignal.ambientTempF),
        }),
      });

      await consumeVoiceNdjsonStream(response, {
        onMeta: (ev) => {
          if (subtitleClearTimer) {
            window.clearTimeout(subtitleClearTimer);
            subtitleClearTimer = null;
          }
          const paEntry: RadioLogEntry = {
            id: entryId,
            role: 'pa',
            speaker: ev.speaker || 'Meridian Building PA',
            text: ev.transcript || 'Floor 14 overnight lockdown active.',
            timestamp: formatShiftClock(get().shiftMinutes),
            channelNote: 'Automated PA Test',
            ttsModel: ev.ttsModel || 'gemini-3.8-flash-lite-tts',
            audioBase64: null,
          };
          set((s) => ({
            radioLoading: false,
            radioLog: [...s.radioLog, paEntry].slice(-12),
            activeSubtitle: {
              speaker: paEntry.speaker,
              callsign: ev.callsign || 'INTERCOM · FLOOR 14',
              text: paEntry.text,
            },
          }));
        },
        onAudioChunk: (pcmBase64) => {
          if (!voiceSession) {
            set({ radioPlaying: true });
            voiceSession = audioEngine.startProgressiveVoiceStream('pa', () => {
              set({ radioPlaying: false });
              subtitleClearTimer = window.setTimeout(() => {
                set({ activeSubtitle: null });
              }, 3000);
            });
          }
          voiceSession.pushPcmChunk(pcmBase64);
        },
        onDone: (audioWarning) => {
          if (audioWarning) console.warn('[Radio] Voice unavailable:', audioWarning);
          const wavBase64 = voiceSession ? voiceSession.finalize() : null;
          set((s) => ({
            radioLoading: false,
            radioError: null,
            radioLog: wavBase64
              ? s.radioLog.map((e) => (e.id === entryId ? { ...e, audioBase64: wavBase64 } : e))
              : s.radioLog,
          }));
          if (!voiceSession) {
            audioEngine.playRadioStatic(1.4);
            subtitleClearTimer = window.setTimeout(() => {
              set({ activeSubtitle: null });
            }, 6500);
          }
        },
      });
      requireVoiceEntry(entryId);
    } catch (err) {
      voiceSession?.cancel();
      console.warn('[PA] Live announcement unavailable, using a stock line:', err);
      await playFallback({
        entryId,
        role: 'pa',
        speaker: 'Meridian Building PA',
        callsign: 'INTERCOM · FLOOR 14',
        channelNote: 'Automated PA Test',
        getText: (recent) => getPaFallbackLine(get().world.story, recent),
      });
    }
  },

  setActivePrompt: (prompt) => {
    const prev = get().activePrompt;
    if (
      prev?.id === prompt?.id &&
      prev?.label === prompt?.label &&
      prev?.actionText === prompt?.actionText
    ) {
      return;
    }
    set({ activePrompt: prompt });
  },

  setStatusBanner: (message) => {
    if (statusBannerTimer) {
      window.clearTimeout(statusBannerTimer);
      statusBannerTimer = null;
    }
    set({ statusBanner: message });
    if (message) {
      statusBannerTimer = window.setTimeout(() => {
        set({ statusBanner: null });
      }, 3200);
    }
  },

  recordAnomalyObservation: (note, title) => {
    const state = get();
    const trimmed = note.trim();
    const inferredTitle =
      title ??
      (/407|overcoat|figure|eyes|officer/i.test(trimmed)
        ? 'Apparition Sighting (#407)'
        : /frost|cold|freez|breath|vapor/i.test(trimmed)
          ? 'Sub-Zero Thermal Anomaly'
          : /brownout|flicker|ballast|strobe/i.test(trimmed)
            ? 'Electrical Surge / Blackout'
            : 'Unexplained Floor 14 Anomaly');
    const alreadyLogged = state.world.story.loggedAnomalies.some(
      (entry) => entry.detail === trimmed,
    );
    if (alreadyLogged || !trimmed) {
      set({ recentAnomaly: note });
      return;
    }
    const record: LoggedAnomalyRecord = {
      id: `anom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: inferredTitle,
      zone: state.player.currentZone,
      timestamp: formatShiftClock(state.shiftMinutes),
      detail: trimmed,
      filedAtTerminal: false,
    };
    set((s) => ({
      recentAnomaly: note,
      world: {
        ...s.world,
        story: {
          ...s.world.story,
          loggedAnomalies: [...s.world.story.loggedAnomalies, record].slice(-12),
        },
      },
    }));
  },

  markCorridorEncounterSeen: () => {
    set((s) => ({
      world: { ...s.world, story: { ...s.world.story, corridorEncounterSeen: true } },
    }));
  },

  updatePlayerTelemetry: (
    position,
    yaw,
    pitch,
    isCrouching,
    isSprinting,
    stamina,
    isExhausted,
    zone,
    surface,
  ) => {
    livePlayerTelemetry.position[0] = position[0];
    livePlayerTelemetry.position[1] = position[1];
    livePlayerTelemetry.position[2] = position[2];
    livePlayerTelemetry.yaw = yaw;
    livePlayerTelemetry.pitch = pitch;

    const state = get();

    // Evaluate off-screen Act II/III structural obstacle shifts safely away from the player
    if (
      state.mode === 'playing' &&
      !state.world.story.endingReached &&
      state.world.story.act >= 2 &&
      state.world.story.triggeredObstacleShifts.length < OBSTACLE_SHIFT_SPECS.length
    ) {
      const triggered = state.world.story.triggeredObstacleShifts;
      let nextShift: ObstacleShiftSpec | null = null;
      for (let i = 0; i < OBSTACLE_SHIFT_SPECS.length; i++) {
        const spec = OBSTACLE_SHIFT_SPECS[i];
        if (state.world.story.act < spec.requiredAct) continue;
        if (triggered.includes(spec.id)) continue;
        if (spec.forbiddenZones.includes(zone)) continue;
        const dist = Math.hypot(position[0] - spec.anchor[0], position[2] - spec.anchor[1]);
        if (dist >= spec.minDist) {
          nextShift = spec;
          break;
        }
      }
      if (nextShift) {
        audioEngine.playDistantShiftCrash(nextShift.pan);
        set((s) => ({
          world: {
            ...s.world,
            story: {
              ...s.world.story,
              triggeredObstacleShifts: [...s.world.story.triggeredObstacleShifts, nextShift!.id],
            },
          },
          statusBanner: s.statusBanner ?? nextShift!.hint,
        }));
      }
    }

    const p = state.player;
    const hudChanged =
      p.currentZone !== zone ||
      p.currentSurface !== surface ||
      p.isCrouching !== isCrouching ||
      p.isSprinting !== isSprinting ||
      p.isExhausted !== isExhausted ||
      p.stamina !== stamina;

    const perfCoordsNeeded =
      state.settings.showPerfHud &&
      (Math.abs(p.position[0] - position[0]) > 0.005 ||
        Math.abs(p.position[1] - position[1]) > 0.005 ||
        Math.abs(p.position[2] - position[2]) > 0.005);

    if (!hudChanged && !perfCoordsNeeded) {
      return;
    }

    set({
      player: {
        ...p,
        position,
        yaw,
        pitch,
        isCrouching,
        isSprinting,
        stamina,
        isExhausted,
        currentZone: zone,
        currentSurface: surface,
      },
    });

    if (p.currentZone !== zone && !state.world.story.endingReached && state.world.story.act >= 2) {
      if (
        zone === 'maintenance-wing' &&
        !state.world.story.triggeredClockBeats.includes('beat-0217-latch')
      ) {
        get().triggerClockBeat('beat-0217-latch');
      } else if (
        (zone === 'security-office' || zone === 'east-corridor') &&
        !state.world.story.heardVoicemails.includes('vm-408-distress') &&
        !state.world.story.triggeredClockBeats.includes('beat-0223-ring')
      ) {
        get().triggerClockBeat('beat-0223-ring');
      }
    }
  },

  advanceShiftClock: (deltaSeconds) => {
    const next = Math.min(360, livePlayerTelemetry.shiftMinutes + deltaSeconds * 0.1);
    livePlayerTelemetry.shiftMinutes = next;
    if (Math.floor(next) !== Math.floor(get().shiftMinutes)) {
      set({ shiftMinutes: next });
    }
    const st = get();
    if (!st.world.story.endingReached) {
      if (next >= 134 && !st.world.story.triggeredClockBeats.includes('beat-0214-entry')) {
        st.triggerClockBeat('beat-0214-entry');
      } else if (next >= 137 && !st.world.story.triggeredClockBeats.includes('beat-0217-latch')) {
        st.triggerClockBeat('beat-0217-latch');
      } else if (
        next >= 143 &&
        !st.world.story.triggeredClockBeats.includes('beat-0223-ring') &&
        !st.world.story.heardVoicemails.includes('vm-408-distress')
      ) {
        st.triggerClockBeat('beat-0223-ring');
      }
      if (
        next >= 360 &&
        st.world.story.act === 3 &&
        !st.world.story.evidenceUploaded &&
        !st.world.story.logsPurged
      ) {
        st.triggerPermanentNightStaffEnding('shift-end');
      }
    }
  },

  updatePerfMetrics: (metrics) => {
    set((state) => ({
      perf: {
        ...state.perf,
        ...metrics,
      },
    }));
  },

  clearTeleportRequest: () => set({ teleportRequest: null }),
}));

/** Counts completed story steps; rises whenever the player makes progress worth keeping. */
function countProgress(world: WorldState): number {
  const { story } = world;
  return (
    story.act +
    story.patrolCheckpoints.length +
    story.heardVoicemails.length +
    story.inspectedClues.length +
    world.readMemos.length +
    Number(story.auxBreakerRestored) +
    Number(story.chillerShutdown) +
    Number(story.evidenceUploaded) +
    Number(story.logsPurged) +
    Number(story.corridorEncounterSeen) +
    story.loggedAnomalies.length +
    story.triggeredClockBeats.length
  );
}

// Autosave on every step of progress. Leaving the title or ending screen loads or resets a
// shift rather than advancing one, so those transitions never overwrite the saved shift.
useGameStore.subscribe((state, prev) => {
  if (state.world === prev.world) return;
  if (prev.mode === 'title' || prev.mode === 'ending' || state.mode === 'ending') return;
  if (countProgress(state.world) > countProgress(prev.world)) {
    void state.saveCurrentShift({ auto: true });
  }
});
