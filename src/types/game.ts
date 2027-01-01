export type SoundSurface = 'carpet' | 'tile';

export type ZoneId =
  | 'security-office'
  | 'east-corridor'
  | 'east-alcove'
  | 'utility-closet'
  | 'elevator-lobby'
  | 'reception-lobby'
  | 'central-corridor'
  | 'open-office'
  | 'conference-room'
  | 'restrooms'
  | 'maintenance-wing'
  | 'cold-archive-1408';

export type RadioVoiceMode = 'expressive' | 'fast';

export interface PlayerSettings {
  mouseSensitivity: number; // 0.3 .. 2.0
  fov: number; // 65 .. 90
  masterVolume: number; // 0 .. 1
  headBobIntensity: number; // 0 .. 1
  filmGrain: boolean;
  /** Replaces light flicker and strobing with slow dimming */
  reduceFlashing: boolean;
  invertY: boolean;
  showPerfHud: boolean;
  touchControls: boolean;
  radioVoiceMode: RadioVoiceMode;
}

export interface WorldLightsState {
  officeOverhead: boolean;
  officeDeskLamp: boolean;
  corridorMain: boolean;
  corridorEnd: boolean;
  utilityCloset: boolean;
  elevatorLobby: boolean;
  reception: boolean;
  centralCorridor: boolean;
  openOfficeNorth: boolean;
  openOfficeSouth: boolean;
  conference: boolean;
  restrooms: boolean;
  maintenance: boolean;
}

export interface WorldDoorsState {
  securityDoorOpen: boolean;
  utilityDoorOpen: boolean;
  bulkheadDoorOpen: boolean;
  conferenceDoorOpen: boolean;
  restroomsDoorOpen: boolean;
  maintenanceDoorOpen: boolean;
  vault1408DoorOpen: boolean;
}

export type StoryAct = 1 | 2 | 3;

export type StoryEndingId = 'expose-coverup' | 'obey-kellerman' | 'permanent-night-staff';

export type KellermanDisposition = 'routine' | 'guarded' | 'hostile';

export type PatrolCheckpointId = 'cp-reception' | 'cp-open-office' | 'cp-conference';

export type VoicemailId = 'vm-408-distress' | 'vm-404-containment' | 'vm-406-final';

export type ClueId =
  | 'clue-chiller-log'
  | 'clue-locker-407'
  | 'clue-vault-clipboard'
  | 'clue-copier-spool'
  | 'clue-conference-binder'
  | 'clue-vance-note';

export type ClockBeatId = 'beat-0214-entry' | 'beat-0217-latch' | 'beat-0223-ring';

export type ObstacleShiftId =
  | 'act2-open-office-nw'
  | 'act2-east-alcove-ceiling'
  | 'act3-central-corridor-barricade'
  | 'act3-elevator-arch-cart';

export type CutsceneId =
  | 'shift-intro'
  | 'vault-1408-unseal'
  | 'ending-expose'
  | 'ending-obey'
  | 'ending-permanent';

export interface LoggedAnomalyRecord {
  id: string;
  title: string;
  zone: ZoneId;
  timestamp: string;
  detail: string;
  filedAtTerminal: boolean;
}

export interface PbxVoicemailRecord {
  id: VoicemailId;
  extension: string;
  title: string;
  recordedAt: string;
  locationHint: string;
  speaker: string;
  callsign: string;
  summary: string;
  lines: string[];
}

export interface StoryTimelineEntry {
  id: string;
  act: StoryAct;
  timestamp: string;
  text: string;
}

export interface StoryProgressState {
  act: StoryAct;
  patrolCheckpoints: PatrolCheckpointId[];
  auxBreakerRestored: boolean;
  heardVoicemails: VoicemailId[];
  inspectedClues: ClueId[];
  chillerShutdown: boolean;
  evidenceUploaded: boolean;
  logsPurged: boolean;
  kellermanAlertUnread: boolean;
  kellermanAlertNote: string | null;
  endingReached: StoryEndingId | null;
  /** The one-time corridor encounter has already played this shift */
  corridorEncounterSeen: boolean;
  /** Supervisor H. Kellerman suspicion meter (0..100), driving atmospheric & dialogue shifts */
  kellermanSuspicion: number;
  /** Distinct evidence/anomaly topics raised on Channel 04 */
  reportedTopics: string[];
  /** Environmental & apparition anomalies witnessed on Floor 14 */
  loggedAnomalies: LoggedAnomalyRecord[];
  /** Signature historical timestamp beats already triggered this shift */
  triggeredClockBeats: ClockBeatId[];
  /** Off-screen Act II/III structural obstacle shifts already triggered this shift */
  triggeredObstacleShifts: ObstacleShiftId[];
  /** In-engine cutscenes already played during this shift */
  seenCutscenes: CutsceneId[];
  /** True when Elevator Car 14-B has arrived uncalled in Act III for Ending C */
  uncalledElevatorActive: boolean;
  timeline: StoryTimelineEntry[];
}

export interface WorldState {
  lights: WorldLightsState;
  doors: WorldDoorsState;
  readMemos: string[];
  story: StoryProgressState;
}

export interface PlayerTransformState {
  position: [number, number, number];
  yaw: number;
  pitch: number;
  isCrouching: boolean;
  isSprinting: boolean;
  stamina: number; // 0 .. 100
  isExhausted: boolean;
  flashlightOn: boolean;
  currentZone: ZoneId;
  currentSurface: SoundSurface;
}

export interface InteractablePrompt {
  id: string;
  label: string;
  actionText: string;
  detailText?: string;
}

export interface MemoDocument {
  id: string;
  documentCode: string;
  title: string;
  from: string;
  to: string;
  date: string;
  locationHint?: string;
  isCoreEvidence?: boolean;
  paragraphs: string[];
  footerNote: string;
}

export interface SaveSnapshot {
  schemaVersion: number;
  savedAt: number;
  shiftMinutes: number;
  player: {
    position: [number, number, number];
    yaw: number;
    pitch: number;
    isCrouching: boolean;
    flashlightOn: boolean;
  };
  world: WorldState;
}

export interface PerfMetrics {
  fps: number;
  frameTimeMs: number;
  drawCalls: number;
  triangles: number;
  geometries: number;
  textures: number;
  isSoftwareGl: boolean;
  rendererName: string;
}

export type GameMode =
  | 'title'
  | 'cutscene'
  | 'playing'
  | 'paused'
  | 'inspecting'
  | 'radio'
  | 'log'
  | 'terminal'
  | 'ending'
  | 'character-sheet';

export interface RadioLogEntry {
  id: string;
  role: 'officer' | 'supervisor' | 'pa';
  speaker: string;
  text: string;
  timestamp: string;
  channelNote?: string;
  ttsModel?: string;
  audioBase64?: string | null;
}

export interface ActiveSubtitle {
  speaker: string;
  callsign: string;
  text: string;
}

export interface TeleportRequest {
  position: [number, number, number];
  yaw: number;
  pitch: number;
  isCrouching: boolean;
  nonce: number;
}

