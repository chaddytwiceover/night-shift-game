import { create } from 'zustand';
import { isTouchCapableDevice, resetTouchInput } from '../input/touchInput';
import {
  hallwayAnomalySignal,
  resetHallwayAnomalySignal,
} from '../scene/anomalies/anomalySignal';
import { audioEngine, type ProgressiveVoiceStreamSession } from '../services/audio';
import { storageService } from '../services/storage';
import type {
  ActiveSubtitle,
  GameMode,
  InteractablePrompt,
  MemoDocument,
  PerfMetrics,
  PlayerSettings,
  PlayerTransformState,
  RadioLogEntry,
  SaveSnapshot,
  SoundSurface,
  TeleportRequest,
  WorldDoorsState,
  WorldLightsState,
  WorldState,
  ZoneId,
} from '../types/game';
import { detectWebGLCapabilities } from '../utils/webgl';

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
  invertY: false,
  showPerfHud: false,
  touchControls: isTouchCapableDevice(),
  radioVoiceMode: 'fast',
};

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
};

export const HANDOVER_MEMO: MemoDocument = {
  id: 'memo-shift-handover',
  documentCode: 'MARC-F14-OPS-0408',
  title: 'Night Operations Handover — Floor 14',
  from: 'R. Vance (Second Shift Security)',
  to: 'Officer #408 (Overnight Relief)',
  date: 'Tuesday, 11:48 PM',
  paragraphs: [
    'All day staff cleared the floor by 7:15 PM. Maintenance left an overhead ductwork support rig hanging in the East Corridor while replacing a damper near the stairwell bulkhead—duck beneath it if you head down the hall.',
    'The middle fluorescent ballast in the East Corridor has been humming and cycling since last week. Facilities tagged it low priority, so use the wall switch outside the security door or rely on your flashlight if it gets on your nerves.',
    'Use the Channel 04 dispatch radio on the desk (or press R) to check in with Night Supervisor H. Kellerman. Keep the Security Office door latched when seated, and push through the far East Bulkhead to sweep Reception, Open Office 1402, Conference 1404, Restrooms, and Maintenance Wing 14-M.',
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
  paragraphs: [
    '06:42 PM — D. Mercer (Actuarial Claims, Suite 1402) — Signed Out. Elevator Car 14-A.',
    '07:04 PM — E. Sato (Records Compliance, Suite 1404) — Signed Out. Conference Room lights switched off; glass doors latched.',
    '07:15 PM — P. Alvarez (Floor Manager, Suite 1400) — Final Day Staff Departure. East Wing Fire Bulkhead unlocked for overnight patrol sweep; elevators placed on night-lock.',
    '02:14 AM — [Ink heavily blurred by damp frost ring] M. HALE (#407) — Destination: SUITE 1408 CHILLER CHECK — Sign-Out Time: [BLANK].',
  ],
  footerNote: 'MERIDIAN ACTUARIAL & RECORDS CORP. · FLOOR 14 VISITOR & AFTER-HOURS REGISTER',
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
  pointerLocked: boolean;
  hasSavedShift: boolean;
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
  setPointerLocked: (locked: boolean) => void;
  startNewShift: () => void;
  resumeSavedShift: () => Promise<void>;
  saveCurrentShift: () => Promise<void>;
  resetPlayerPosition: () => void;
  updateSettings: (patch: Partial<PlayerSettings>) => void;
  toggleFlashlight: () => void;
  toggleLight: (lightKey: keyof WorldLightsState) => void;
  toggleDoor: (doorKey: keyof WorldDoorsState) => void;
  toggleSecurityDoor: () => void;
  toggleUtilityDoor: () => void;
  openMemo: (memo: MemoDocument) => void;
  closeMemo: () => void;
  openRadio: () => void;
  closeRadio: () => void;
  sendRadioTransmission: (message: string) => Promise<void>;
  triggerPaAnnouncement: () => Promise<void>;
  replayRadioEntry: (entry: RadioLogEntry) => Promise<void>;
  stopRadioPlayback: () => void;
  setActivePrompt: (prompt: InteractablePrompt | null) => void;
  setStatusBanner: (message: string | null) => void;
  recordAnomalyObservation: (note: string) => void;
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
let subtitleClearTimer: number | null = null;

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
    const { value, done } = await reader.read();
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
  pointerLocked: false,
  hasSavedShift: false,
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
    const [savedSettings, savedShift] = await Promise.all([
      storageService.loadSettings(),
      storageService.loadShiftSave(),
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
      lastSavedAt: savedShift?.savedAt ?? null,
    });
  },

  setMode: (mode) => {
    if (mode !== 'playing') {
      resetTouchInput();
    }
    const { world } = get();
    const lightsActive = world.lights.officeOverhead || world.lights.corridorMain;
    audioEngine.setAmbientActive(mode === 'playing', lightsActive);
    set({ mode });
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
    resetHallwayAnomalySignal();
    audioEngine.unlockAndStart(settings.masterVolume);
    audioEngine.setAmbientActive(true, true);

    livePlayerTelemetry.shiftMinutes = 0;
    livePlayerTelemetry.position = [...SPAWN_POSITION];
    livePlayerTelemetry.yaw = SPAWN_YAW;
    livePlayerTelemetry.pitch = SPAWN_PITCH;

    set({
      mode: 'playing',
      shiftMinutes: 0,
      activeMemo: null,
      activePrompt: null,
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
    audioEngine.unlockAndStart(settings.masterVolume);
    const lightsActive =
      snapshot.world.lights.officeOverhead || snapshot.world.lights.corridorMain;
    audioEngine.setAmbientActive(true, lightsActive);

    const restoredShiftMinutes = snapshot.shiftMinutes ?? 0;
    livePlayerTelemetry.shiftMinutes = restoredShiftMinutes;
    livePlayerTelemetry.position = [...snapshot.player.position];
    livePlayerTelemetry.yaw = snapshot.player.yaw;
    livePlayerTelemetry.pitch = snapshot.player.pitch;

    set({
      mode: 'playing',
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

  saveCurrentShift: async () => {
    const { player, world } = get();
    const snapshot: SaveSnapshot = {
      schemaVersion: 1,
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
      },
    };

    const ok = await storageService.saveShift(snapshot);
    if (ok) {
      set({ hasSavedShift: true, lastSavedAt: snapshot.savedAt });
      get().setStatusBanner('Shift progress saved to IndexedDB');
    } else {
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
    const nextOpen = !get().world.doors[doorKey];
    audioEngine.playDoorOperate(nextOpen);
    set((state) => ({
      world: {
        ...state.world,
        doors: {
          ...state.world.doors,
          [doorKey]: nextOpen,
        },
      },
    }));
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
    set((state) => ({
      mode: 'inspecting',
      pointerLocked: false,
      activeMemo: memo,
      activePrompt: null,
      world: {
        ...state.world,
        readMemos: state.world.readMemos.includes(memo.id)
          ? state.world.readMemos
          : [...state.world.readMemos, memo.id],
      },
    }));
  },

  closeMemo: () => {
    audioEngine.playPaperRustle();
    set({
      activeMemo: null,
      mode: 'playing',
    });
  },

  openRadio: () => {
    audioEngine.unlockAndStart(get().settings.masterVolume);
    audioEngine.playRadioSquelch(true);
    if (document.pointerLockElement) {
      document.exitPointerLock();
    }
    set({
      mode: 'radio',
      pointerLocked: false,
      activePrompt: null,
      radioError: null,
    });
  },

  closeRadio: () => {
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

    set((s) => ({
      radioLoading: true,
      radioError: null,
      radioLog: [...s.radioLog, officerEntry].slice(-12),
    }));

    const entryId = `rx-${Date.now()}`;
    let voiceSession = null as ProgressiveVoiceStreamSession | null;

    try {
      const response = await fetch('/api/radio/transmit', {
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
          const wavBase64 = voiceSession ? voiceSession.finalize() : null;
          set((s) => ({
            radioLoading: false,
            radioError: audioWarning ? `Voice audio note: ${audioWarning}` : null,
            radioLog: wavBase64
              ? s.radioLog.map((e) => (e.id === entryId ? { ...e, audioBase64: wavBase64 } : e))
              : s.radioLog,
          }));
          if (!voiceSession) {
            subtitleClearTimer = window.setTimeout(() => {
              set({ activeSubtitle: null });
            }, 6500);
          }
        },
      });
    } catch (err) {
      voiceSession?.cancel();
      const msg = err instanceof Error ? err.message : 'Unable to reach Night Dispatch.';
      set({
        radioLoading: false,
        radioPlaying: false,
        radioError: msg,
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
      const response = await fetch('/api/pa/announce', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          shiftClock: clockText,
          zone: formatZoneLabel(state.player.currentZone),
          lights: state.world.lights,
          haleDossierRead: state.world.readMemos.includes(HALE_DOSSIER_MEMO.id),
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
          const wavBase64 = voiceSession ? voiceSession.finalize() : null;
          set((s) => ({
            radioLoading: false,
            radioError: audioWarning ? `PA audio note: ${audioWarning}` : null,
            radioLog: wavBase64
              ? s.radioLog.map((e) => (e.id === entryId ? { ...e, audioBase64: wavBase64 } : e))
              : s.radioLog,
          }));
          if (!voiceSession) {
            subtitleClearTimer = window.setTimeout(() => {
              set({ activeSubtitle: null });
            }, 6500);
          }
        },
      });
    } catch (err) {
      voiceSession?.cancel();
      const msg = err instanceof Error ? err.message : 'Unable to reach Building PA.';
      set({
        radioLoading: false,
        radioPlaying: false,
        radioError: msg,
      });
      get().setStatusBanner(msg);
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

  recordAnomalyObservation: (note) => {
    set({ recentAnomaly: note });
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
  },

  advanceShiftClock: (deltaSeconds) => {
    const next = Math.min(360, livePlayerTelemetry.shiftMinutes + deltaSeconds * 0.1);
    livePlayerTelemetry.shiftMinutes = next;
    if (Math.floor(next) !== Math.floor(get().shiftMinutes)) {
      set({ shiftMinutes: next });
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
