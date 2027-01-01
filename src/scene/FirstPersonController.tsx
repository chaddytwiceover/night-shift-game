import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { CapsuleCollider, RigidBody, useRapier, type RapierRigidBody } from '@react-three/rapier';
import { touchInput } from '../input/touchInput';
import { audioEngine } from '../services/audio';
import { SPAWN_PITCH, SPAWN_POSITION, SPAWN_YAW, useGameStore } from '../state/useGameStore';
import type { InteractablePrompt, SoundSurface, ZoneId } from '../types/game';
import { hallwayAnomalySignal } from './anomalies/anomalySignal';

export interface InteractableUserData {
  id: string;
  getPrompt: () => InteractablePrompt;
  onInteract: () => void;
}

const WALK_SPEED = 2.75;
const SPRINT_SPEED = 4.65;
const CROUCH_SPEED = 1.52;
const STAND_EYE_OFFSET = 0.72; // Relative to capsule center (center ~0.82 => eye ~1.54m)
const CROUCH_EYE_OFFSET = 0.34; // Relative to crouch capsule center (center ~0.56 => eye ~0.90m)
const INTERACT_RANGE = 2.55;
const PITCH_LIMIT = 1.46; // ~83.6 degrees

// Pre-allocated zero-GC math scratch objects
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _wishDir = new THREE.Vector3();
const _camEuler = new THREE.Euler(0, 0, 0, 'YXZ');
const _camPos = new THREE.Vector3();
const _flashPos = new THREE.Vector3();
const _flashLookTarget = new THREE.Vector3();
const _flashDir = new THREE.Vector3();
const _flashRight = new THREE.Vector3();
const _flashUp = new THREE.Vector3();
const _centerNdc = new THREE.Vector2(0, 0);

function detectZoneAndSurface(x: number, z: number): { zone: ZoneId; surface: SoundSurface } {
  // North Slice (Zones 1 & 2)
  if (z < 5.9) {
    if (x <= 3.15) {
      return { zone: 'security-office', surface: 'carpet' };
    }
    if (x >= 4.7 && x <= 7.1 && z > 0.92) {
      return { zone: 'utility-closet', surface: 'tile' };
    }
    if (z > 1.85) {
      return { zone: 'east-alcove', surface: 'tile' };
    }
    return { zone: 'east-corridor', surface: 'tile' };
  }

  // West Containment Wing (Zone 8: Maintenance & Suite 1408 Freezing Vault)
  if (x < 0.8) {
    if (z >= 15.9) {
      return { zone: 'cold-archive-1408', surface: 'tile' };
    }
    return { zone: 'maintenance-wing', surface: 'tile' };
  }

  // East Public Wing (Zones 3 & 4: Elevator Lobby & Reception Suite 1400)
  if (x >= 14.2 && z < 12.9) {
    return { zone: 'elevator-lobby', surface: 'tile' };
  }
  if (x >= 12.4 && z >= 12.9) {
    return { zone: 'reception-lobby', surface: 'carpet' };
  }

  // South-Central Open Cubicle Office (Zone 5: Suite 1402)
  if (z >= 12.9) {
    return { zone: 'open-office', surface: 'carpet' };
  }

  // North-Central Core Suites (Zones 6 & 7: Conference 1404 & Restrooms 14-R)
  if (z < 10.1) {
    if (x < 7.6) {
      return { zone: 'conference-room', surface: 'carpet' };
    }
    return { zone: 'restrooms', surface: 'tile' };
  }

  // Central Patrol Corridor Spine
  return { zone: 'central-corridor', surface: 'tile' };
}

function findInteractable(obj: THREE.Object3D | null): InteractableUserData | null {
  let curr: THREE.Object3D | null = obj;
  while (curr) {
    if (curr.userData && curr.userData.interactable) {
      return curr.userData.interactable as InteractableUserData;
    }
    curr = curr.parent;
  }
  return null;
}

interface FirstPersonControllerProps {
  isSoftwareGl: boolean;
}

export function FirstPersonController({ isSoftwareGl }: FirstPersonControllerProps) {
  const { camera, scene, gl } = useThree();
  const { rapier, world } = useRapier();

  const bodyRef = useRef<RapierRigidBody | null>(null);
  const spotLightRef = useRef<THREE.SpotLight | null>(null);
  const spotTarget = useMemo(() => new THREE.Object3D(), []);
  const raycaster = useMemo(() => {
    const r = new THREE.Raycaster();
    r.far = INTERACT_RANGE;
    return r;
  }, []);

  const keysRef = useRef<Record<string, boolean>>({});
  const titlePointerRef = useRef({ targetX: 0, targetY: 0, curX: 0, curY: 0 });
  const yawRef = useRef(SPAWN_YAW);
  const pitchRef = useRef(SPAWN_PITCH);
  const crouchWantedRef = useRef(false);
  const isCrouchingRef = useRef(false);
  const eyeOffsetRef = useRef(STAND_EYE_OFFSET);
  const staminaRef = useRef(100);
  const exhaustedRef = useRef(false);
  const exhaustPauseRef = useRef(0);
  const bobPhaseRef = useRef(0);
  const bobBlendRef = useRef(0);
  const rollRef = useRef(0);
  const stepDistanceRef = useRef(0);
  const velXRef = useRef(0);
  const velZRef = useRef(0);
  const raycastCooldownRef = useRef(0);
  const rayForceTimerRef = useRef(0.5);
  const lastRayCamPosRef = useRef(new THREE.Vector3(999, 999, 999));
  const lastRayYawRef = useRef(999);
  const lastRayPitchRef = useRef(999);
  const storeSyncCooldownRef = useRef(0);
  const activeInteractableRef = useRef<InteractableUserData | null>(null);
  const flashTargetPosRef = useRef(new THREE.Vector3(0, 1.4, -2));
  const lastTouchCrouchNonceRef = useRef(touchInput.crouchToggleNonce);
  const lastTouchInteractNonceRef = useRef(touchInput.interactNonce);

  const mode = useGameStore((s) => s.mode);
  const flashlightOn = useGameStore((s) => s.player.flashlightOn);
  const isCrouchingStore = useGameStore((s) => s.player.isCrouching);
  const teleportRequest = useGameStore((s) => s.teleportRequest);
  const worldDoors = useGameStore((s) => s.world.doors);
  const worldLights = useGameStore((s) => s.world.lights);

  // Keep raycast active briefly whenever doors swing or switches/modes change
  useEffect(() => {
    rayForceTimerRef.current = 0.85;
  }, [worldDoors, worldLights, mode]);

  // Add flashlight target to scene cleanly
  useEffect(() => {
    scene.add(spotTarget);
    return () => {
      scene.remove(spotTarget);
    };
  }, [scene, spotTarget]);

  // Apply explicit teleport requests (Start Shift, Resume Save, Reset Position)
  useEffect(() => {
    if (!teleportRequest) return;
    const body = bodyRef.current;
    if (body) {
      body.setTranslation(
        {
          x: teleportRequest.position[0],
          y: teleportRequest.position[1],
          z: teleportRequest.position[2],
        },
        true,
      );
      body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    }
    yawRef.current = teleportRequest.yaw;
    pitchRef.current = teleportRequest.pitch;
    crouchWantedRef.current = teleportRequest.isCrouching;
    isCrouchingRef.current = teleportRequest.isCrouching;
    eyeOffsetRef.current = teleportRequest.isCrouching ? CROUCH_EYE_OFFSET : STAND_EYE_OFFSET;
    staminaRef.current = 100;
    exhaustedRef.current = false;
    velXRef.current = 0;
    velZRef.current = 0;
    useGameStore.getState().clearTeleportRequest();
  }, [teleportRequest]);

  // Pointer lock & keyboard listeners
  useEffect(() => {
    const onPointerLockChange = () => {
      const locked = document.pointerLockElement === gl.domElement;
      useGameStore.getState().setPointerLocked(locked);
    };

    const onMouseMove = (event: MouseEvent) => {
      const state = useGameStore.getState();
      if (state.mode !== 'playing' || document.pointerLockElement !== gl.domElement) return;
      const sens = 0.0021 * state.settings.mouseSensitivity;
      const invertMult = state.settings.invertY ? -1 : 1;
      yawRef.current -= event.movementX * sens;
      pitchRef.current = THREE.MathUtils.clamp(
        pitchRef.current - event.movementY * sens * invertMult,
        -PITCH_LIMIT,
        PITCH_LIMIT,
      );
    };

    const onKeyDown = (event: KeyboardEvent) => {
      // Ignore movement shortcuts while typing inside the radio text input
      const tag = (event.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') {
        if (event.code === 'Escape') {
          useGameStore.getState().closeRadio();
        }
        return;
      }

      keysRef.current[event.code] = true;
      const state = useGameStore.getState();

      if (event.code === 'KeyP' && !event.repeat) {
        state.updateSettings({ showPerfHud: !state.settings.showPerfHud });
        return;
      }

      if (state.mode === 'inspecting' && (event.code === 'KeyE' || event.code === 'Escape')) {
        event.preventDefault();
        state.closeMemo();
        return;
      }

      if (state.mode === 'terminal' && event.code === 'Escape') {
        event.preventDefault();
        state.closeTerminal();
        return;
      }

      if (state.mode === 'radio' && event.code === 'Escape') {
        event.preventDefault();
        state.closeRadio();
        return;
      }

      if (
        state.mode === 'log' &&
        (event.code === 'Escape' ||
          ((event.code === 'KeyJ' || event.code === 'Tab') && !event.repeat))
      ) {
        event.preventDefault();
        state.closeShiftLog();
        return;
      }

      if (state.mode !== 'playing') return;

      if (event.code === 'KeyF' && !event.repeat) {
        state.toggleFlashlight();
      } else if (event.code === 'KeyC' && !event.repeat) {
        crouchWantedRef.current = !crouchWantedRef.current;
      } else if (event.code === 'KeyE' && !event.repeat) {
        if (activeInteractableRef.current) {
          activeInteractableRef.current.onInteract();
          rayForceTimerRef.current = 0.85;
        }
      } else if (event.code === 'KeyR' && !event.repeat) {
        state.openRadio();
      } else if ((event.code === 'KeyJ' || event.code === 'Tab') && !event.repeat) {
        event.preventDefault();
        state.openShiftLog();
      }
    };

    const onKeyUp = (event: KeyboardEvent) => {
      keysRef.current[event.code] = false;
    };

    const onBlur = () => {
      keysRef.current = {};
      titlePointerRef.current.targetX = 0;
      titlePointerRef.current.targetY = 0;
    };

    const onTitlePointerMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      if (useGameStore.getState().mode !== 'title') return;
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      titlePointerRef.current.targetX = (event.clientX / w - 0.5) * 2;
      titlePointerRef.current.targetY = (event.clientY / h - 0.5) * 2;
    };

    document.addEventListener('pointerlockchange', onPointerLockChange);
    document.addEventListener('mousemove', onMouseMove);
    window.addEventListener('pointermove', onTitlePointerMove, { passive: true });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);

    return () => {
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      document.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('pointermove', onTitlePointerMove);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [gl]);

  useFrame((frameState, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const store = useGameStore.getState();
    const perspCam = camera as THREE.PerspectiveCamera;

    // Cinematic atmospheric framing while on Title Screen (responsive for desktop & mobile portrait)
    if (store.mode === 'title') {
      const t = frameState.clock.elapsedTime;
      const ptr = titlePointerRef.current;
      ptr.curX = THREE.MathUtils.damp(ptr.curX, ptr.targetX, 3.2, dt);
      ptr.curY = THREE.MathUtils.damp(ptr.curY, ptr.targetY, 3.2, dt);

      const isPortrait = perspCam.aspect < 1.0;
      const baseX = isPortrait ? -0.92 : -1.14;
      const baseY = isPortrait ? 1.52 : 1.46;
      const baseZ = isPortrait ? 2.02 : 1.72;
      const lookX = isPortrait ? 0.92 : 1.18;
      const lookY = isPortrait ? 0.92 : 1.04;
      const lookZ = isPortrait ? -0.22 : -0.34;

      const driftX = Math.sin(t * 0.16) * 0.065 + ptr.curX * 0.085;
      const driftY = Math.sin(t * 0.24 + 0.8) * 0.022 - ptr.curY * 0.04;
      const driftZ = Math.cos(t * 0.12) * 0.035;

      camera.position.set(baseX + driftX, baseY + driftY, baseZ + driftZ);
      camera.lookAt(lookX + ptr.curX * 0.05, lookY - ptr.curY * 0.035, lookZ);
      if (spotLightRef.current) {
        spotLightRef.current.intensity = 0;
      }
      return;
    }

    // Yield exclusive camera ownership to CutsceneDirector during in-engine cutscenes
    if (store.mode === 'cutscene') {
      if (spotLightRef.current) {
        spotLightRef.current.intensity = 0;
      }
      touchInput.lookDeltaX = 0;
      touchInput.lookDeltaY = 0;
      return;
    }

    const body = bodyRef.current;
    if (!body) return;

    // Pause horizontal physics cleanly when not actively playing
    if (store.mode !== 'playing') {
      const curVel = body.linvel();
      body.setLinvel({ x: 0, y: Math.min(curVel.y, 0), z: 0 }, true);
      touchInput.lookDeltaX = 0;
      touchInput.lookDeltaY = 0;
      return;
    }

    // Consume accumulated touch drag-to-look deltas
    if (touchInput.lookDeltaX !== 0 || touchInput.lookDeltaY !== 0) {
      const touchSens = 0.0046 * store.settings.mouseSensitivity;
      const invertMult = store.settings.invertY ? -1 : 1;
      yawRef.current -= touchInput.lookDeltaX * touchSens;
      pitchRef.current = THREE.MathUtils.clamp(
        pitchRef.current - touchInput.lookDeltaY * touchSens * invertMult,
        -PITCH_LIMIT,
        PITCH_LIMIT,
      );
      touchInput.lookDeltaX = 0;
      touchInput.lookDeltaY = 0;
    }

    // Consume touch crouch toggle button
    if (touchInput.crouchToggleNonce !== lastTouchCrouchNonceRef.current) {
      lastTouchCrouchNonceRef.current = touchInput.crouchToggleNonce;
      crouchWantedRef.current = !crouchWantedRef.current;
    }

    // Consume touch interact button
    if (touchInput.interactNonce !== lastTouchInteractNonceRef.current) {
      lastTouchInteractNonceRef.current = touchInput.interactNonce;
      if (activeInteractableRef.current) {
        activeInteractableRef.current.onInteract();
        rayForceTimerRef.current = 0.85;
      }
    }

    // Advance in-game shift clock while actively playing
    store.advanceShiftClock(dt);

    const keys = keysRef.current;
    const holdCrouch = Boolean(keys['ControlLeft'] || keys['ControlRight']);
    const wantsCrouch = crouchWantedRef.current || holdCrouch;

    const pos = body.translation();

    // 5-point capsule-ring ceiling clearance check before standing up from crouch
    if (isCrouchingRef.current && !wantsCrouch) {
      let blockedAbove = false;
      const offsets: [number, number][] = [
        [0, 0],
        [0.24, 0],
        [-0.24, 0],
        [0, 0.24],
        [0, -0.24],
      ];
      for (let i = 0; i < offsets.length; i++) {
        const ray = new rapier.Ray(
          { x: pos.x + offsets[i][0], y: pos.y + 0.15, z: pos.z + offsets[i][1] },
          { x: 0, y: 1, z: 0 },
        );
        if (world.castRay(ray, 1.04, true, undefined, undefined, undefined, body)) {
          blockedAbove = true;
          break;
        }
      }
      if (!blockedAbove) {
        isCrouchingRef.current = false;
      }
    } else if (!isCrouchingRef.current && wantsCrouch) {
      isCrouchingRef.current = true;
    }

    // Directional input combining keyboard WASD + analog touch joystick
    const keyForward = (keys['KeyW'] || keys['ArrowUp'] ? 1 : 0) - (keys['KeyS'] || keys['ArrowDown'] ? 1 : 0);
    const keyStrafe = (keys['KeyD'] || keys['ArrowRight'] ? 1 : 0) - (keys['KeyA'] || keys['ArrowLeft'] ? 1 : 0);
    const moveForward = THREE.MathUtils.clamp(keyForward + touchInput.moveY, -1, 1);
    const moveStrafe = THREE.MathUtils.clamp(keyStrafe + touchInput.moveX, -1, 1);

    _forward.set(-Math.sin(yawRef.current), 0, -Math.cos(yawRef.current));
    _right.set(Math.cos(yawRef.current), 0, -Math.sin(yawRef.current));
    _wishDir
      .set(0, 0, 0)
      .addScaledVector(_forward, moveForward)
      .addScaledVector(_right, moveStrafe);

    const rawMag = _wishDir.length();
    const isMoving = rawMag > 0.04;
    const inputScale = Math.min(1, rawMag);
    if (isMoving) {
      _wishDir.divideScalar(rawMag);
    }

    // Stamina & sprint management (keyboard Shift or touch Sprint toggle)
    const wantsSprint =
      (Boolean(keys['ShiftLeft'] || keys['ShiftRight']) || touchInput.sprintActive) &&
      isMoving &&
      moveForward >= 0.15 &&
      !isCrouchingRef.current;

    let isSprinting = false;
    if (exhaustedRef.current) {
      exhaustPauseRef.current -= dt;
      if (exhaustPauseRef.current <= 0) {
        staminaRef.current = Math.min(100, staminaRef.current + 17 * dt);
        if (staminaRef.current >= 28) {
          exhaustedRef.current = false;
        }
      }
    } else if (wantsSprint && staminaRef.current > 0) {
      isSprinting = true;
      staminaRef.current = Math.max(0, staminaRef.current - 25 * dt);
      if (staminaRef.current <= 0) {
        exhaustedRef.current = true;
        exhaustPauseRef.current = 1.15;
        isSprinting = false;
        audioEngine.playExhaustionBreath();
      }
    } else {
      staminaRef.current = Math.min(100, staminaRef.current + 16 * dt);
    }

    const baseSpeed = isCrouchingRef.current
      ? CROUCH_SPEED
      : isSprinting
        ? SPRINT_SPEED
        : WALK_SPEED;
    const targetSpeed = baseSpeed * inputScale;

    const accelLambda = isMoving ? 11.5 : 14.0;
    velXRef.current = THREE.MathUtils.damp(velXRef.current, _wishDir.x * targetSpeed, accelLambda, dt);
    velZRef.current = THREE.MathUtils.damp(velZRef.current, _wishDir.z * targetSpeed, accelLambda, dt);

    const currentLinvel = body.linvel();
    body.setLinvel({ x: velXRef.current, y: currentLinvel.y, z: velZRef.current }, true);

    const horizSpeed = Math.hypot(velXRef.current, velZRef.current);
    const { zone, surface } = detectZoneAndSurface(pos.x, pos.z);

    // Footstep cadence synchronized to actual ground displacement
    if (horizSpeed > 0.35 && Math.abs(currentLinvel.y) < 0.6) {
      stepDistanceRef.current += horizSpeed * dt;
      const strideLength = isSprinting ? 2.05 : isCrouchingRef.current ? 1.32 : 1.68;
      if (stepDistanceRef.current >= strideLength) {
        stepDistanceRef.current -= strideLength;
        audioEngine.playFootstep(
          surface,
          isSprinting ? 'sprint' : isCrouchingRef.current ? 'crouch' : 'walk',
        );
      }
    } else {
      stepDistanceRef.current = 0.9; // Prompt first step shortly after resuming walk
    }

    // Smooth crouch eye height + sinusoidal head-bob + micro strafe roll
    const targetEyeOffset = isCrouchingRef.current ? CROUCH_EYE_OFFSET : STAND_EYE_OFFSET;
    eyeOffsetRef.current = THREE.MathUtils.damp(eyeOffsetRef.current, targetEyeOffset, 10, dt);

    const bobTargetBlend = horizSpeed > 0.25 ? Math.min(1, horizSpeed / WALK_SPEED) : 0;
    bobBlendRef.current = THREE.MathUtils.damp(bobBlendRef.current, bobTargetBlend, 9, dt);

    const bobFreq = isSprinting ? 11.2 : isCrouchingRef.current ? 5.6 : 7.8;
    if (bobBlendRef.current > 0.01) {
      bobPhaseRef.current += dt * bobFreq;
    }

    const bobScale = store.settings.headBobIntensity * bobBlendRef.current;
    const bobY = Math.sin(bobPhaseRef.current) * (isSprinting ? 0.048 : 0.032) * bobScale;
    const bobX = Math.cos(bobPhaseRef.current * 0.5) * 0.018 * bobScale;

    const tensionPulse = hallwayAnomalySignal.cameraTensionPulse;
    let tensionPitch = 0;
    let tensionRoll = 0;
    if (tensionPulse > 0.005) {
      const elapsed = frameState.clock.elapsedTime;
      tensionPitch = Math.sin(elapsed * 47.3) * 0.0042 * tensionPulse;
      tensionRoll = Math.cos(elapsed * 39.7) * 0.0058 * tensionPulse;
    }

    const targetRoll = -moveStrafe * 0.014 * (isSprinting ? 1.3 : 1.0);
    rollRef.current = THREE.MathUtils.damp(rollRef.current, targetRoll, 8, dt);

    _camEuler.set(pitchRef.current + tensionPitch, yawRef.current, rollRef.current + tensionRoll, 'YXZ');
    camera.quaternion.setFromEuler(_camEuler);

    _camPos.set(pos.x, pos.y + eyeOffsetRef.current + bobY, pos.z);
    _camPos.addScaledVector(_right, bobX);
    camera.position.copy(_camPos);

    // Subtle sprint / crouch / psychological-tension FOV shift
    const desiredFov =
      store.settings.fov +
      (isSprinting ? 4.5 : isCrouchingRef.current ? -2.0 : 0) -
      tensionPulse * 3.4;
    if (Math.abs(perspCam.fov - desiredFov) > 0.05) {
      perspCam.fov = THREE.MathUtils.damp(perspCam.fov, desiredFov, tensionPulse > 0.05 ? 16 : 7, dt);
      perspCam.updateProjectionMatrix();
    }

    // Handheld flashlight positioning with smooth inertia lag + anomalous EM interference
    if (spotLightRef.current) {
      const flashActive = store.player.flashlightOn;
      if (flashActive && !spotLightRef.current.visible) {
        spotLightRef.current.visible = true;
      }

      if (spotLightRef.current.visible) {
        _flashDir.set(0, 0, -1).applyQuaternion(camera.quaternion);
        _flashRight.set(1, 0, 0).applyQuaternion(camera.quaternion);
        _flashUp.set(0, 1, 0).applyQuaternion(camera.quaternion);

        _flashPos
          .copy(camera.position)
          .addScaledVector(_flashRight, 0.17)
          .addScaledVector(_flashUp, -0.13)
          .addScaledVector(_flashDir, 0.14);
        spotLightRef.current.position.copy(_flashPos);

        _flashLookTarget.copy(camera.position).addScaledVector(_flashDir, 8.5);
        flashTargetPosRef.current.x = THREE.MathUtils.damp(
          flashTargetPosRef.current.x,
          _flashLookTarget.x,
          14,
          dt,
        );
        flashTargetPosRef.current.y = THREE.MathUtils.damp(
          flashTargetPosRef.current.y,
          _flashLookTarget.y,
          14,
          dt,
        );
        flashTargetPosRef.current.z = THREE.MathUtils.damp(
          flashTargetPosRef.current.z,
          _flashLookTarget.z,
          14,
          dt,
        );
        spotTarget.position.copy(flashTargetPosRef.current);
        spotLightRef.current.target = spotTarget;

        const emInterference = hallwayAnomalySignal.flashlightInterference;
        const targetIntensity = flashActive ? 9.5 * emInterference : 0;
        const dampRate = hallwayAnomalySignal.entityFlickerActive ? 60 : 24;
        const nextIntensity = THREE.MathUtils.damp(
          spotLightRef.current.intensity,
          targetIntensity,
          dampRate,
          dt,
        );
        if (!flashActive && nextIntensity < 0.02) {
          spotLightRef.current.intensity = 0;
          spotLightRef.current.visible = false;
        } else {
          spotLightRef.current.intensity = nextIntensity;
        }
      }
    }

    if (rayForceTimerRef.current > 0) {
      rayForceTimerRef.current = Math.max(0, rayForceTimerRef.current - dt);
    }

    // Throttled center-screen interaction raycast (20 Hz, skipped when camera & world are stationary)
    raycastCooldownRef.current -= dt;
    if (raycastCooldownRef.current <= 0) {
      raycastCooldownRef.current = 0.05;
      const camMoved =
        camera.position.distanceToSquared(lastRayCamPosRef.current) > 0.000016 ||
        Math.abs(yawRef.current - lastRayYawRef.current) > 0.0004 ||
        Math.abs(pitchRef.current - lastRayPitchRef.current) > 0.0004;

      if (camMoved || rayForceTimerRef.current > 0) {
        lastRayCamPosRef.current.copy(camera.position);
        lastRayYawRef.current = yawRef.current;
        lastRayPitchRef.current = pitchRef.current;

        raycaster.setFromCamera(_centerNdc, camera);
        const hits = raycaster.intersectObjects(scene.children, true);
        let found: InteractableUserData | null = null;
        for (let i = 0; i < hits.length; i++) {
          if (hits[i].distance > INTERACT_RANGE) break;
          const candidate = findInteractable(hits[i].object);
          if (candidate) {
            found = candidate;
            break;
          }
          // Stop on solid opaque walls/obstacles blocking line-of-sight
          const mesh = hits[i].object as THREE.Mesh;
          if (mesh.isMesh && mesh.userData?.blocksInteract !== false) {
            const mat = mesh.material as THREE.Material | undefined;
            if (!mat || !mat.transparent) {
              break;
            }
          }
        }
        activeInteractableRef.current = found;
        store.setActivePrompt(found ? found.getPrompt() : null);
      }
    }

    // Throttled Zustand player telemetry sync (15 Hz)
    storeSyncCooldownRef.current -= dt;
    if (storeSyncCooldownRef.current <= 0) {
      storeSyncCooldownRef.current = 0.066;
      store.updatePlayerTelemetry(
        [Number(pos.x.toFixed(2)), Number(pos.y.toFixed(2)), Number(pos.z.toFixed(2))],
        yawRef.current,
        pitchRef.current,
        isCrouchingRef.current,
        isSprinting,
        Math.round(staminaRef.current),
        exhaustedRef.current,
        zone,
        surface,
      );
    }
  });

  return (
    <>
      <RigidBody
        ref={bodyRef}
        type="dynamic"
        colliders={false}
        position={SPAWN_POSITION}
        enabledRotations={[false, false, false]}
        linearDamping={0}
        friction={0}
        ccd
      >
        <CapsuleCollider
          args={isCrouchingStore ? [0.24, 0.3] : [0.52, 0.3]}
          position={[0, isCrouchingStore ? -0.26 : 0, 0]}
        />
      </RigidBody>

      <spotLight
        ref={spotLightRef}
        visible={flashlightOn && mode === 'playing'}
        color="#e8f1fa"
        intensity={flashlightOn && mode === 'playing' ? 9.5 : 0}
        distance={18}
        angle={0.44}
        penumbra={0.56}
        decay={1.85}
        castShadow={!isSoftwareGl && flashlightOn && mode === 'playing'}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={0.15}
        shadow-camera-far={18}
        shadow-bias={-0.0004}
        shadow-normalBias={0.025}
      />
    </>
  );
}
