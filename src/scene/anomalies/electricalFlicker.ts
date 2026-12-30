import { useGameStore } from '../../state/useGameStore';
import { hallwayAnomalySignal } from './anomalySignal';

/**
 * Photosensitivity guard: WCAG 2.3.1 allows at most three flashes in any one second.
 * Every fixture steps on this one shared clock, so lights change level together and even
 * strict bright/dark alternation peaks at 1 / (2 * 0.3 s), about 1.7 flashes per second.
 */
const FLICKER_HOLD_SECONDS = 0.3;

export function isReduceFlashing(): boolean {
  return useGameStore.getState().settings.reduceFlashing;
}

function hashStep(step: number, seed: number): number {
  const x = Math.sin(step * 127.1 + seed * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/** Irregular failing-ballast brightness. `severe` is used while a brownout is underway. */
export function sampleElectricalFlicker(t: number, seed: number, severe: boolean): number {
  if (isReduceFlashing()) {
    return severe ? 0.55 + 0.08 * Math.sin(t * 0.9 + seed) : 0.92;
  }
  // The corridor encounter flashes the lights itself; hold steady so the two never add up
  if (hallwayAnomalySignal.entityFlickerActive) {
    return 0.7;
  }

  const r = hashStep(Math.floor(t / FLICKER_HOLD_SECONDS), seed);
  if (severe) {
    if (r < 0.22) return 0.1;
    if (r < 0.4) return 0.34;
    if (r > 0.9) return 1.15;
    return 0.6 + r * 0.3;
  }
  if (r < 0.05) return 0.35;
  return 0.94;
}

/** Slow red alarm pulse: under one flash per second, or a gentle swell when flashing is reduced. */
export function sampleAlarmPulse(t: number): number {
  if (isReduceFlashing()) return 0.45 + 0.2 * Math.sin(t * 1.3);
  return 0.08 + 1.1 * Math.pow(Math.max(0, Math.sin((t * Math.PI * 2) / 1.2)), 4);
}
