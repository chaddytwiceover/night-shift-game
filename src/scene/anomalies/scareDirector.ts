/**
 * One shared pacing budget for every ambient Floor 14 scare, so separate systems cannot
 * stack up or repeat back to back. Time only advances while the player is in control.
 */
export type ScareKind = 'brownout' | 'watcher' | 'vestibule' | 'sweep' | 'encounter';

const OPENING_QUIET_SECONDS = 60;
export const RESUME_QUIET_SECONDS = 30;
const GAP_SECONDS_BY_ACT = { 1: 75, 2: 60, 3: 45 } as const;
/** One kind waits this many gaps before repeating, which gives the other kinds a turn. */
const SAME_KIND_GAPS = 2.5;
/** The one-time story encounter only needs clear air after the previous scare. */
const ENCOUNTER_GAP_SECONDS = 20;

let playSeconds = 0;
let lastScareAt = -Infinity;
const lastAtByKind = new Map<ScareKind, number>();
let quietUntil = OPENING_QUIET_SECONDS;

export function resetScareDirector(quietSeconds = OPENING_QUIET_SECONDS): void {
  playSeconds = 0;
  lastScareAt = -Infinity;
  lastAtByKind.clear();
  quietUntil = quietSeconds;
}

export function advanceScareDirector(deltaSeconds: number): void {
  playSeconds += deltaSeconds;
}

/** Claims the scare budget and returns true, or returns false when it is too soon. */
export function tryStartScare(kind: ScareKind, act: 1 | 2 | 3, suspicion = 0): boolean {
  if (playSeconds < quietUntil) return false;
  const suspicionScale = suspicion >= 70 ? 0.78 : suspicion >= 40 ? 0.88 : 1;
  const gap =
    kind === 'encounter' ? ENCOUNTER_GAP_SECONDS : GAP_SECONDS_BY_ACT[act] * suspicionScale;
  if (playSeconds - lastScareAt < gap) return false;
  if (playSeconds - (lastAtByKind.get(kind) ?? -Infinity) < gap * SAME_KIND_GAPS) return false;
  lastScareAt = playSeconds;
  lastAtByKind.set(kind, playSeconds);
  return true;
}
