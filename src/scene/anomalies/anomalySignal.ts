/**
 * Zero-allocation shared runtime signal coordinating Floor 14 hallway
 * power brownouts, flickering emergency lights, shadow-figure shifts,
 * and Marcus Hale (#407) cryogenic thermal chill fields across Three.js
 * useFrame loops and ref-driven HUD elements without React re-renders.
 */
export interface HallwayAnomalySignal {
  /** Multiplier applied to East Corridor overhead fluorescent troffers (0.08..1.0). */
  corridorPowerFactor: number;
  /** True while an active voltage brownout / emergency surge window is underway. */
  brownoutActive: boolean;
  /** Live flickered brightness of battery-backed emergency floodlights (0..1.4). */
  emergencyOutput: number;
  /** Live flickered brightness of the bulkhead crimson strobe beacon (0..1.4). */
  beaconOutput: number;
  /** Elapsed clock time of the most recent sharp dark-frame dip (triggers shadow shifts). */
  lastDarkDipTime: number;
  /** Combined normalized cold presence intensity around the player (0..1). */
  chillIntensity: number;
  /** Smoothed ambient air temperature at player position in degrees Fahrenheit (68.0 down to ~27.4). */
  ambientTempF: number;
  /** Per-source chill contributions merged each frame by CorridorThermalController. */
  watcherChill: number;
  vestibuleChill: number;
  sweepChill: number;
  vault1408Chill: number;
  entityFlickerChill: number;
  /** True while the sudden East Wing corridor entity flicker sequence is active. */
  entityFlickerActive: boolean;
  /** Hard strobe multiplier override for East Corridor troffers (-1 when inactive, 0..1.45 active). */
  entityFlickerLightOverride: number;
  /** Electromagnetic interference multiplier for Officer #408's flashlight (0..1, default 1). */
  flashlightInterference: number;
  /** Restrained psychological tension pulse (0..1) for subtle FOV tighten & micro-tremor. */
  cameraTensionPulse: number;
  /** True once Officer #408 shuts down the 14-M Glycol Cryo-Chiller Master Valve (thaws Floor 14). */
  chillerShutdown: boolean;
}

export const hallwayAnomalySignal: HallwayAnomalySignal = {
  corridorPowerFactor: 1,
  brownoutActive: false,
  emergencyOutput: 0.12,
  beaconOutput: 0.35,
  lastDarkDipTime: -10,
  chillIntensity: 0,
  ambientTempF: 68.0,
  watcherChill: 0,
  vestibuleChill: 0,
  sweepChill: 0,
  vault1408Chill: 0,
  entityFlickerChill: 0,
  entityFlickerActive: false,
  entityFlickerLightOverride: -1,
  flashlightInterference: 1,
  cameraTensionPulse: 0,
  chillerShutdown: false,
};

export function resetHallwayAnomalySignal(): void {
  hallwayAnomalySignal.corridorPowerFactor = 1;
  hallwayAnomalySignal.brownoutActive = false;
  hallwayAnomalySignal.emergencyOutput = 0.12;
  hallwayAnomalySignal.beaconOutput = 0.35;
  hallwayAnomalySignal.lastDarkDipTime = -10;
  hallwayAnomalySignal.chillIntensity = 0;
  hallwayAnomalySignal.ambientTempF = 68.0;
  hallwayAnomalySignal.watcherChill = 0;
  hallwayAnomalySignal.vestibuleChill = 0;
  hallwayAnomalySignal.sweepChill = 0;
  hallwayAnomalySignal.vault1408Chill = 0;
  hallwayAnomalySignal.entityFlickerChill = 0;
  hallwayAnomalySignal.entityFlickerActive = false;
  hallwayAnomalySignal.entityFlickerLightOverride = -1;
  hallwayAnomalySignal.flashlightInterference = 1;
  hallwayAnomalySignal.cameraTensionPulse = 0;
  hallwayAnomalySignal.chillerShutdown = false;
}
