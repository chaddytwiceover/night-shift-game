import type { CutsceneId } from '../types/game';

export interface CutsceneCaption {
  kicker: string;
  title: string;
  subtitle?: string;
}

export interface CutsceneHaleActorSpec {
  position: [number, number, number];
  rotationY: number;
  /** Visible time window in seconds relative to the start of the cutscene */
  startTime: number;
  endTime: number;
  /** Peak opacity (0..1) for subtle spectral presence */
  peakOpacity: number;
  /** Optional subtle cold rim light at Hale's position */
  coldLightIntensity?: number;
}

export interface CutsceneShot {
  id: string;
  duration: number;
  fromPos: [number, number, number];
  toPos: [number, number, number];
  fromLook: [number, number, number];
  toLook: [number, number, number];
  fromFov?: number;
  toFov?: number;
  /** Subtle handheld breathing amplitude (0 = locked tripod) */
  drift?: number;
  /** Camera feed tag shown in top-left telemetry */
  camTag: string;
  caption?: CutsceneCaption;
}

export interface CutsceneDefinition {
  id: CutsceneId;
  totalDuration: number;
  /** Tint accent for telemetry hairline & framing */
  accent: 'amber' | 'ice' | 'crimson';
  shots: CutsceneShot[];
  haleActor?: CutsceneHaleActorSpec;
}

/**
 * Shared frame-synced playback state written by CutsceneDirector inside useFrame
 * and read by CutsceneOverlay via lightweight rAF polling (zero Zustand churn).
 */
export const cutsceneRuntime = {
  activeId: null as CutsceneId | null,
  elapsed: 0,
  totalDuration: 1,
  shotIndex: 0,
};

// Exact Officer #408 spawn eye position (SPAWN_POSITION + STAND_EYE_OFFSET = [-0.65, 1.64, 1.35])
// and 2.4m look target along SPAWN_YAW (-0.72) / SPAWN_PITCH (-0.04) for a zero-jump handoff.
const SPAWN_EYE_POS: [number, number, number] = [-0.65, 1.64, 1.35];
const SPAWN_EYE_LOOK: [number, number, number] = [0.931, 1.544, -0.453];

export const CUTSCENES: Record<CutsceneId, CutsceneDefinition> = {
  'shift-intro': {
    id: 'shift-intro',
    totalDuration: 8.6,
    accent: 'amber',
    shots: [
      {
        id: 'intro-corridor',
        duration: 3.1,
        fromPos: [4.1, 1.52, -0.35],
        toPos: [6.4, 1.36, -0.25],
        fromLook: [13.8, 1.28, -0.22],
        toLook: [13.8, 1.22, -0.22],
        fromFov: 56,
        toFov: 60,
        drift: 0.012,
        camTag: 'CAM-14E · EAST CORRIDOR · 12:00 AM',
        caption: {
          kicker: 'MERIDIAN ACTUARIAL & RECORDS CORP.',
          title: 'Floor 14 — Overnight Relief',
          subtitle: 'All day personnel cleared at 7:15 PM. Maintain patrol log until 06:00 AM.',
        },
      },
      {
        id: 'intro-desk',
        duration: 2.7,
        fromPos: [1.35, 1.34, 1.55],
        toPos: [0.82, 1.39, 1.18],
        fromLook: [1.15, 0.96, -0.62],
        toLook: [1.02, 1.04, -0.58],
        fromFov: 58,
        toFov: 62,
        drift: 0.008,
        camTag: 'OFFICE 14-A · SECURITY DESK',
        caption: {
          kicker: 'BADGE #408 · OVERNIGHT RELIEF',
          title: 'Security Office 14-A',
          subtitle: 'Handover memo on desk. Supervisor H. Kellerman standing by on Channel 04.',
        },
      },
      {
        id: 'intro-handoff',
        duration: 2.8,
        fromPos: [-1.22, 1.67, 1.78],
        toPos: SPAWN_EYE_POS,
        fromLook: [0.58, 1.32, -0.52],
        toLook: SPAWN_EYE_LOOK,
        fromFov: 64,
        toFov: 74,
        drift: 0.004,
        camTag: 'POST 14-A · SHIFT ACTIVE',
        caption: {
          kicker: 'DIRECTIVE STANDING ORDER',
          title: 'Keep the Office Door Latched',
          subtitle: 'Complete the Floor 14 patrol sweep. Do not tamper with Extension 408.',
        },
      },
    ],
  },

  'vault-1408-unseal': {
    id: 'vault-1408-unseal',
    totalDuration: 7.4,
    accent: 'ice',
    haleActor: {
      position: [-4.75, 0, 20.15],
      rotationY: 0.35,
      startTime: 2.2,
      endTime: 6.9,
      peakOpacity: 0.72,
      coldLightIntensity: 1.4,
    },
    shots: [
      {
        id: 'vault-threshold',
        duration: 3.4,
        fromPos: [-3.35, 1.48, 14.85],
        toPos: [-3.35, 1.4, 17.15],
        fromLook: [-3.45, 1.24, 20.5],
        toLook: [-3.65, 1.26, 20.4],
        fromFov: 60,
        toFov: 56,
        drift: 0.015,
        camTag: 'SUITE 1408 · SUB-ZERO VAULT · -18.4°C',
        caption: {
          kicker: 'MAGNETIC TIME-LOCK OVERRIDDEN',
          title: 'Suite 1408 — Microfilm Cold Storage',
          subtitle: 'Glycol vapor spills across the threshold. Extension 406 is frozen off-hook.',
        },
      },
      {
        id: 'vault-interior',
        duration: 4.0,
        fromPos: [-2.25, 1.32, 17.65],
        toPos: [-3.85, 1.42, 18.15],
        fromLook: [-4.65, 1.38, 20.15],
        toLook: [-4.75, 1.46, 20.15],
        fromFov: 54,
        toFov: 50,
        drift: 0.018,
        camTag: 'ARCHIVE BAY 1408 · 02:17 AM RECORD',
        caption: {
          kicker: 'BADGE #407 · LAST KNOWN POST',
          title: 'He Never Signed Out',
          subtitle: 'Search the vault clipboard and Extension 406 before the chill closes in.',
        },
      },
    ],
  },

  'ending-expose': {
    id: 'ending-expose',
    totalDuration: 6.4,
    accent: 'amber',
    shots: [
      {
        id: 'expose-pullback',
        duration: 3.4,
        fromPos: [15.5, 1.56, 8.35],
        toPos: [18.55, 1.54, 8.35],
        fromLook: [9.8, 1.44, 8.35],
        toLook: [11.2, 1.42, 8.35],
        fromFov: 62,
        toFov: 58,
        drift: 0.01,
        camTag: 'ELEVATOR CAR 14-A · 05:54 AM',
        caption: {
          kicker: 'EXTERNAL TRANSMISSION CONFIRMED',
          title: 'Floor 14 Releases Its Latch',
          subtitle: 'The glycol chiller is down. The archive record is already off-site.',
        },
      },
      {
        id: 'expose-doors',
        duration: 3.0,
        fromPos: [18.2, 1.52, 9.55],
        toPos: [18.75, 1.62, 8.75],
        fromLook: [20.22, 1.68, 8.35],
        toLook: [20.22, 1.72, 8.35],
        fromFov: 56,
        toFov: 52,
        drift: 0.006,
        camTag: 'CAR 14-A · DESCENDING TO LOBBY',
        caption: {
          kicker: 'SHIFT COMPLETE · BADGE #407 CLEARED',
          title: 'First Light Ahead',
          subtitle: 'Somewhere behind the closing steel doors, the frost finally begins to thaw.',
        },
      },
    ],
  },

  'ending-obey': {
    id: 'ending-obey',
    totalDuration: 6.6,
    accent: 'crimson',
    haleActor: {
      position: [4.18, 0, -0.08],
      rotationY: -Math.PI / 2,
      startTime: 1.4,
      endTime: 6.6,
      peakOpacity: 0.85,
      coldLightIntensity: 1.2,
    },
    shots: [
      {
        id: 'obey-terminal',
        duration: 3.1,
        fromPos: [0.62, 1.32, 0.35],
        toPos: [-0.45, 1.46, 1.15],
        fromLook: [1.35, 1.04, -0.58],
        toLook: [2.8, 1.35, -0.18],
        fromFov: 58,
        toFov: 60,
        drift: 0.009,
        camTag: 'SEC-OS TERMINAL · DIRECTIVE 02-19',
        caption: {
          kicker: 'BUFFER PURGED · SIGN-OFF ACCEPTED',
          title: 'Compliance Recorded',
          subtitle: 'PBX tapes cleared. Suite 1408 sealed. Office 14-A door locked from outside.',
        },
      },
      {
        id: 'obey-glass',
        duration: 3.5,
        fromPos: [-0.45, 1.46, 1.15],
        toPos: [-1.18, 1.54, 1.48],
        fromLook: [3.2, 1.44, -0.08],
        toLook: [4.18, 1.5, -0.08],
        fromFov: 60,
        toFov: 50,
        drift: 0.012,
        camTag: 'OFFICE 14-A · 06:00 AM',
        caption: {
          kicker: 'SUPERVISOR COMMENDATION',
          title: 'Welcome to Permanent Night Staff',
          subtitle: 'Through the observation glass, Badge #407 watches you take his chair.',
        },
      },
    ],
  },

  'ending-permanent': {
    id: 'ending-permanent',
    totalDuration: 6.4,
    accent: 'ice',
    haleActor: {
      position: [15.4, 0, 8.15],
      rotationY: Math.PI / 2,
      startTime: 2.0,
      endTime: 6.4,
      peakOpacity: 0.78,
      coldLightIntensity: 1.35,
    },
    shots: [
      {
        id: 'perm-lobby',
        duration: 3.2,
        fromPos: [16.15, 1.48, 9.65],
        toPos: [18.45, 1.5, 9.15],
        fromLook: [20.22, 1.45, 9.1],
        toLook: [20.22, 1.48, 9.1],
        fromFov: 60,
        toFov: 54,
        drift: 0.014,
        camTag: 'ELEVATOR CAR 14-B · UNCALLED ARRIVAL',
        caption: {
          kicker: '06:01 AM · ROSTER APPENDED',
          title: 'The Shift Never Ends',
          subtitle: 'Car 14-B opens onto an empty shaft of freezing fluorescent light.',
        },
      },
      {
        id: 'perm-turn',
        duration: 3.2,
        fromPos: [18.45, 1.5, 9.15],
        toPos: [17.75, 1.52, 8.65],
        fromLook: [15.4, 1.46, 8.15],
        toLook: [15.4, 1.52, 8.15],
        fromFov: 54,
        toFov: 48,
        drift: 0.016,
        camTag: 'FLOOR 14 · PERMANENT NIGHT STAFF',
        caption: {
          kicker: 'PAYROLL ESCROW · BADGE #408',
          title: 'You Are Now Relieving #407',
          subtitle: 'Someone else will sign onto Desk 14-A tomorrow at midnight.',
        },
      },
    ],
  },
};

export function getShotAtTime(
  def: CutsceneDefinition,
  elapsed: number,
): { shot: CutsceneShot; shotIndex: number; localProgress: number } {
  let cursor = 0;
  for (let i = 0; i < def.shots.length; i++) {
    const shot = def.shots[i];
    if (elapsed <= cursor + shot.duration || i === def.shots.length - 1) {
      const localProgress = Math.max(0, Math.min(1, (elapsed - cursor) / shot.duration));
      return { shot, shotIndex: i, localProgress };
    }
    cursor += shot.duration;
  }
  const last = def.shots[def.shots.length - 1];
  return { shot: last, shotIndex: def.shots.length - 1, localProgress: 1 };
}
