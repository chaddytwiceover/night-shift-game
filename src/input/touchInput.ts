/**
 * Zero-allocation mutable touch input state shared between the DOM touch controls
 * and FirstPersonController's per-frame Rapier loop.
 */
export const touchInput = {
  /** Normalized virtual joystick X (-1 = left, +1 = right) */
  moveX: 0,
  /** Normalized virtual joystick Y (+1 = forward, -1 = backward) */
  moveY: 0,
  /** Accumulated look delta in pixels since last frame (consumed in useFrame) */
  lookDeltaX: 0,
  lookDeltaY: 0,
  /** Sprint toggle state for touch players */
  sprintActive: false,
  /** Incremented whenever touch Crouch button is pressed */
  crouchToggleNonce: 0,
  /** Incremented whenever touch Interact button is pressed */
  interactNonce: 0,
};

export function resetTouchInput(): void {
  touchInput.moveX = 0;
  touchInput.moveY = 0;
  touchInput.lookDeltaX = 0;
  touchInput.lookDeltaY = 0;
  touchInput.sprintActive = false;
}

export function isTouchCapableDevice(): boolean {
  if (typeof window === 'undefined') return false;
  const coarsePointer =
    typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
  const finePointer =
    typeof window.matchMedia === 'function' && window.matchMedia('(pointer: fine)').matches;
  if (coarsePointer) return true;
  if (finePointer) return false;
  return 'ontouchstart' in window || navigator.maxTouchPoints > 0;
}
