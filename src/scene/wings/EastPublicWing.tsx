import { useMemo } from 'react';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { audioEngine } from '../../services/audio';
import { RECEPTION_LOG_MEMO, useGameStore } from '../../state/useGameStore';
import { countCoreEvidence } from '../../story/storyData';
import type { MemoDocument, WorldLightsState } from '../../types/game';
import {
  ExteriorWindowModule,
  FLOOR_HEIGHT,
  FloorModule,
  FunctionalDoorModule,
  GlassPartitionModule,
  StructuralColumn,
  SuspendedCeilingModule,
  WallModule,
  WallWithDoorway,
  type ArchitectureKit,
} from '../architecture';
import {
  ArchiveUtilityCart,
  CeilingVent,
  ElevatorBankModule,
  ExitSign,
  FireExtinguisherCabinet,
  FluorescentTroffer,
  MaintenanceCautionBarrier,
  MeridianPlaque,
  OfficePlanter,
  OfficeTelephone,
  OverturnedDeskBarricade,
  PatrolCheckpointScanner,
  ReceptionCounterModule,
  ReceptionUplinkTerminal,
  SecurityDomeCamera,
  SwivelChair,
  VisitorSignInLogbook,
  WallClock,
  WallDirectoryBoard,
  WallLightSwitch,
  WallSignagePlaque,
  WorkstationMonitorSet,
} from '../props';

export interface EastPublicWingProps {
  kit: ArchitectureKit;
  lights: WorldLightsState;
  toggleLight: (key: keyof WorldLightsState) => void;
  openMemo: (memo: MemoDocument) => void;
  setStatusBanner: (msg: string | null) => void;
}

/**
 * Zone 3 (Elevator & Stairwell Lobby: x 14.2..20.4, z 5.9..12.9) and
 * Zone 4 (Meridian Reception Lobby · Suite 1400: x 12.4..20.4, z 12.9..21.5).
 */
export function EastPublicWing({
  kit,
  lights,
  toggleLight,
  openMemo,
  setStatusBanner,
}: EastPublicWingProps) {
  const { materials } = kit;
  const H = FLOOR_HEIGHT;

  const world = useGameStore((s) => s.world);
  const story = world.story;
  const scanPatrolCheckpoint = useGameStore((s) => s.scanPatrolCheckpoint);
  const uploadCoverUpEvidence = useGameStore((s) => s.uploadCoverUpEvidence);
  const departElevatorEscape = useGameStore((s) => s.departElevatorEscape);

  const canDepartElevator = story.chillerShutdown && story.evidenceUploaded;
  const receptionScanned = story.patrolCheckpoints.includes('cp-reception');
  const readyForUpload =
    story.act === 3 &&
    story.auxBreakerRestored &&
    countCoreEvidence(world) >= 3;

  const handleElevatorCall = useMemo(
    () => () => {
      if (canDepartElevator) {
        departElevatorEscape();
        return;
      }
      audioEngine.playDoorLocked();
      if (story.act === 3) {
        setStatusBanner(
          'Elevator Cars A & B — Service override locked by Kellerman. Shut down the 14-M chiller and transmit evidence at Reception 1400 to force Car 14-A.',
        );
      } else {
        setStatusBanner(
          'Elevator Cars A & B — After-hours Floor 14 keycard lockout active until 06:00 AM',
        );
      }
    },
    [canDepartElevator, departElevatorEscape, setStatusBanner, story.act],
  );

  const handleStairwellLocked = useMemo(
    () => () => {
      audioEngine.playDoorLocked();
      setStatusBanner(
        'Stairwell B Fire Exit — Magnetic security latch sealed during night shift lockdown',
      );
    },
    [setStatusBanner],
  );

  const handleReceptionPhone = useMemo(
    () => () => {
      audioEngine.playPhoneLineCheck();
      setStatusBanner(
        'Reception Console (Ext. 400) — Night attendant call-forward enabled; no dial tone.',
      );
    },
    [setStatusBanner],
  );

  return (
    <group>
      {/* =================================================================== */}
      {/* ZONE 3: ELEVATOR & STAIRWELL LOBBY (x: 14.2..20.4, z: 5.9..12.9)    */}
      {/* =================================================================== */}

      <FloorModule
        kit={kit}
        position={[17.3, 0, 9.4]}
        width={6.2}
        depth={7.0}
        surface="corridorTile"
      />
      <SuspendedCeilingModule kit={kit} position={[17.3, H, 9.4]} width={6.2} depth={7.0} />

      {/* North Wall Stubs flanking the East Bulkhead Double Doors at z = 5.9 */}
      <WallModule
        kit={kit}
        position={[14.85, 0, 5.9]}
        length={1.4}
        baseboardSides={['front']}
        crownTrimSides={['front']}
        chairRailSides={['front']}
      />
      <WallModule
        kit={kit}
        position={[19.65, 0, 5.9]}
        length={1.6}
        baseboardSides={['front']}
        crownTrimSides={['front']}
        chairRailSides={['front']}
      />

      {/* East Wall (x = 20.4, z: 5.9..12.9): Twin Elevator Bank + Locked Stairwell B Door */}
      <WallModule
        kit={kit}
        position={[20.4, 0, 8.25]}
        length={4.8}
        rotationY={-Math.PI / 2}
        finish="drywallAccent"
        baseboardSides={['front']}
        crownTrimSides={['front']}
      />
      <WallWithDoorway
        kit={kit}
        position={[20.4, 0, 11.8]}
        length={2.4}
        rotationY={-Math.PI / 2}
        doorOffset={0.1}
        doorWidth={1.08}
        finish="drywallAccent"
        baseboardSides={['front']}
        crownTrimSides={['front']}
      />
      {/* Concrete stairwell backing behind locked fire door */}
      <WallModule
        kit={kit}
        position={[20.72, 0, 11.9]}
        length={1.6}
        rotationY={-Math.PI / 2}
        finish="concrete"
        withCollider={false}
      />
      <FunctionalDoorModule
        kit={kit}
        id="stairwell-b-door"
        label="Stairwell B Fire Exit"
        position={[20.4, 0, 11.9]}
        rotationY={-Math.PI / 2}
        clearWidth={1.08}
        variant="steel-fire"
        hingeSide="left"
        swingDirection={1}
        isOpen={false}
        isLocked
        lockedActionText="Test Fire Latch (Locked)"
        onToggle={handleStairwellLocked}
        onLockedAttempt={handleStairwellLocked}
      />

      {/* Twin Stainless Passenger Elevator Portals (Cars A & B) */}
      <ElevatorBankModule
        materials={materials}
        position={[20.28, 0, 8.35]}
        rotation={[0, -Math.PI / 2, 0]}
        canDepart={canDepartElevator}
        onPressCallButton={handleElevatorCall}
      />

      {/* Open 4.0m Archway dividing Elevator Lobby & Reception at z = 12.9 */}
      <WallModule
        kit={kit}
        position={[14.7, 0, 12.9]}
        length={1.1}
        baseboardSides={['front', 'back']}
        crownTrimSides={['front', 'back']}
      />
      <WallModule
        kit={kit}
        position={[19.8, 0, 12.9]}
        length={1.3}
        baseboardSides={['front', 'back']}
        crownTrimSides={['front', 'back']}
      />
      <WallModule
        kit={kit}
        position={[17.2, 2.36, 12.9]}
        length={4.0}
        height={0.49}
        crownTrimSides={['front', 'back']}
        withCollider={false}
      />

      {/* Elevator Lobby Wayfinding Signage, Fixtures & Lighting */}
      <WallSignagePlaque
        materials={materials}
        position={[14.32, 1.72, 8.1]}
        rotation={[0, Math.PI / 2, 0]}
        title="FLOOR 14 ELEVATOR LOBBY"
        subtitle="← RECEPTION 1400  ·  CENTRAL WING →"
        code="14-E"
        width={0.96}
        height={0.28}
      />
      <WallSignagePlaque
        materials={materials}
        position={[14.85, 1.68, 6.02]}
        rotation={[0, 0, 0]}
        title="NORTH SECURITY WING"
        subtitle="OFFICE 14-A · CLOSET 14-U"
        width={0.68}
        height={0.22}
      />
      <WallSignagePlaque
        materials={materials}
        position={[20.29, 1.72, 10.95]}
        rotation={[0, -Math.PI / 2, 0]}
        title="STAIRWELL B"
        subtitle="EMERGENCY EGRESS · ALARMED"
        accent="hazard"
        width={0.58}
        height={0.22}
      />

      <WallDirectoryBoard
        materials={materials}
        position={[14.32, 1.54, 6.85]}
        rotation={[0, Math.PI / 2, 0]}
      />
      <FireExtinguisherCabinet
        materials={materials}
        position={[14.31, 1.24, 9.45]}
        rotation={[0, Math.PI / 2, 0]}
      />
      <ExitSign materials={materials} position={[19.8, 2.52, 11.9]} rotation={[0, -Math.PI / 2, 0]} />
      <SecurityDomeCamera materials={materials} position={[17.2, H, 7.2]} />
      <CeilingVent materials={materials} position={[17.2, H, 11.2]} />
      <OfficePlanter materials={materials} position={[19.75, 0, 6.45]} />

      {/* Elevator Lobby Central Maintenance Island (breaks wide square into two clean lanes) */}
      <MaintenanceCautionBarrier
        materials={materials}
        position={[16.85, 0, 8.85]}
        rotationY={0.42}
        width={1.04}
      />
      <MaintenanceCautionBarrier
        materials={materials}
        position={[17.35, 0, 9.65]}
        rotationY={-0.68}
        width={0.96}
      />

      {/* Act III Dynamic Shift: Shoved archive cart narrowing Reception-to-Elevator archway */}
      {story.triggeredObstacleShifts.includes('act3-elevator-arch-cart') && (
        <ArchiveUtilityCart
          materials={materials}
          position={[15.95, 0, 12.25]}
          rotationY={0.34}
          frosted
        />
      )}

      <WallLightSwitch
        materials={materials}
        id="switch-elevator-lobby"
        label="Elevator Lobby Fluorescents"
        position={[15.05, 1.28, 6.01]}
        rotation={[0, 0, 0]}
        isOn={lights.elevatorLobby}
        onToggle={() => toggleLight('elevatorLobby')}
      />

      <FluorescentTroffer
        position={[17.2, H, 8.2]}
        isOn={lights.elevatorLobby}
        intensity={3.8}
        distance={11.0}
        color="#d7e4ea"
        lightOffset={[0, -0.22, 1.55]}
      />
      <FluorescentTroffer
        position={[17.2, H, 11.3]}
        isOn={lights.elevatorLobby}
        color="#d4e2e8"
        emitLight={false}
      />

      {/* =================================================================== */}
      {/* ZONE 4: MERIDIAN RECEPTION LOBBY — SUITE 1400 (x 12.4..20.4)        */}
      {/* =================================================================== */}

      <FloorModule
        kit={kit}
        position={[16.4, 0, 17.2]}
        width={8.0}
        depth={8.6}
        surface="carpet"
      />
      <SuspendedCeilingModule kit={kit} position={[16.4, H, 17.2]} width={8.0} depth={8.6} />

      {/* North Wall Stub separating Reception from Central Corridor (x: 12.4..14.2) */}
      <WallModule
        kit={kit}
        position={[13.3, 0, 12.9]}
        length={1.9}
        baseboardSides={['front', 'back']}
        crownTrimSides={['front', 'back']}
        chairRailSides={['back']}
      />

      {/* East Exterior Curtain Wall (x = 20.4, z: 12.9..21.5) with 2 Skyline Windows */}
      <WallModule
        kit={kit}
        position={[20.4, 0, 13.65]}
        length={1.6}
        rotationY={-Math.PI / 2}
        baseboardSides={['front']}
        crownTrimSides={['front']}
      />
      <ExteriorWindowModule
        kit={kit}
        position={[20.4, 0, 15.7]}
        rotationY={-Math.PI / 2}
        width={2.6}
        panes={2}
        blindDropRatio={0.24}
      />
      <WallModule
        kit={kit}
        position={[20.4, 0, 17.5]}
        length={1.0}
        rotationY={-Math.PI / 2}
        baseboardSides={['front']}
        crownTrimSides={['front']}
      />
      <ExteriorWindowModule
        kit={kit}
        position={[20.4, 0, 19.3]}
        rotationY={-Math.PI / 2}
        width={2.6}
        panes={2}
        blindDropRatio={0.32}
      />
      <WallModule
        kit={kit}
        position={[20.4, 0, 21.1]}
        length={1.0}
        rotationY={-Math.PI / 2}
        baseboardSides={['front']}
        crownTrimSides={['front']}
      />

      {/* South Exterior Curtain Wall (z = 21.5, x: 12.4..20.4) with 2 Skyline Windows */}
      <WallModule
        kit={kit}
        position={[12.9, 0, 21.5]}
        length={1.2}
        rotationY={Math.PI}
        baseboardSides={['front']}
        crownTrimSides={['front']}
      />
      <ExteriorWindowModule
        kit={kit}
        position={[14.8, 0, 21.5]}
        rotationY={Math.PI}
        width={2.6}
        panes={2}
        blindDropRatio={0.2}
      />
      <WallModule
        kit={kit}
        position={[16.6, 0, 21.5]}
        length={1.0}
        rotationY={Math.PI}
        baseboardSides={['front']}
        crownTrimSides={['front']}
      />
      <ExteriorWindowModule
        kit={kit}
        position={[18.4, 0, 21.5]}
        rotationY={Math.PI}
        width={2.6}
        panes={2}
        blindDropRatio={0.28}
      />
      <WallModule
        kit={kit}
        position={[20.1, 0, 21.5]}
        length={0.8}
        rotationY={Math.PI}
        baseboardSides={['front']}
        crownTrimSides={['front']}
      />

      {/* West Glass Storefront Partition to Open Cubicle Office (x = 12.4, open z: 15.8..18.4) */}
      <GlassPartitionModule
        kit={kit}
        position={[12.4, 0, 14.35]}
        length={2.9}
        rotationY={-Math.PI / 2}
        variant="full-height"
        glassFinish="clear"
        panes={2}
      />
      <WallModule
        kit={kit}
        position={[12.4, 2.32, 17.1]}
        length={2.6}
        height={0.53}
        rotationY={-Math.PI / 2}
        withCollider={false}
      />
      <GlassPartitionModule
        kit={kit}
        position={[12.4, 0, 19.95]}
        length={3.1}
        rotationY={-Math.PI / 2}
        variant="full-height"
        glassFinish="clear"
        panes={2}
      />

      <StructuralColumn kit={kit} position={[16.6, 0, 21.3]} width={0.34} depth={0.26} />

      {/* Reception Counter, Visitor Sign-Out Register & Attendant Equipment */}
      <ReceptionCounterModule
        materials={materials}
        position={[16.6, 0, 17.8]}
        rotation={[0, Math.PI, 0]}
        width={3.0}
        depth={0.96}
      />
      <VisitorSignInLogbook
        materials={materials}
        position={[17.25, 1.136, 17.44]}
        rotation={[0, Math.PI - 0.14, 0]}
        onRead={() => openMemo(RECEPTION_LOG_MEMO)}
      />
      <WorkstationMonitorSet
        materials={materials}
        position={[16.1, 0.765, 17.9]}
        rotation={[0, Math.PI, 0]}
        screenVariant="spreadsheet"
      />
      <ReceptionUplinkTerminal
        materials={materials}
        position={[15.5, 0.765, 17.88]}
        rotation={[0, Math.PI, 0]}
        auxRestored={story.auxBreakerRestored}
        isUploaded={story.evidenceUploaded}
        readyForUpload={readyForUpload}
        onUpload={uploadCoverUpEvidence}
      />
      <OfficeTelephone
        materials={materials}
        id="reception-ext-400-phone"
        extensionLabel="Reception PBX Console (Ext. 400)"
        position={[17.15, 0.765, 17.9]}
        rotation={[0, Math.PI + 0.18, 0]}
        onInteract={handleReceptionPhone}
      />
      <SwivelChair
        position={[16.45, 0, 18.88]}
        rotation={[0, Math.PI + 0.12, 0]}
      />

      {/* Visitor Lounge Seating & Low Coffee Table along East Window */}
      <group position={[19.35, 0, 16.9]}>
        {/* Low oak corporate magazine table */}
        <mesh
          position={[0, 0.42, 0]}
          scale={[0.64, 0.045, 1.12]}
          geometry={kit.geo.unitBox}
          material={materials.woodVeneer}
          castShadow
          receiveShadow
        />
        {(
          [
            [-0.26, -0.48],
            [0.26, -0.48],
            [-0.26, 0.48],
            [0.26, 0.48],
          ] as [number, number][]
        ).map(([lx, lz], i) => (
          <mesh
            key={i}
            position={[lx, 0.21, lz]}
            scale={[0.04, 0.42, 0.04]}
            geometry={kit.geo.unitBox}
            material={materials.darkSteel}
          />
        ))}
        <RigidBody type="fixed" colliders={false}>
          <CuboidCollider args={[0.34, 0.24, 0.58]} position={[0, 0.24, 0]} />
        </RigidBody>
      </group>
      <SwivelChair position={[19.35, 0, 15.55]} rotation={[0, -Math.PI / 2, 0]} />
      <SwivelChair position={[19.35, 0, 18.25]} rotation={[0, -Math.PI / 2, 0]} />

      {/* Displaced South-West Reception lounge barricade channeling traffic around the desk */}
      <OverturnedDeskBarricade
        materials={materials}
        position={[14.35, 0, 19.85]}
        rotationY={0.35}
      />

      {/* Reception Branding, Signage, Planters & Wall Switch */}
      <MeridianPlaque materials={materials} position={[13.3, 1.98, 13.02]} />
      <WallSignagePlaque
        materials={materials}
        position={[13.3, 1.5, 13.02]}
        title="MERIDIAN RECEPTION"
        subtitle="VISITOR SIGN-OUT · OPEN OFFICE →"
        code="1400"
        width={0.94}
        height={0.26}
      />
      <WallClock materials={materials} position={[19.75, 2.18, 13.02]} />
      <OfficePlanter materials={materials} position={[14.75, 0, 13.48]} />
      <OfficePlanter materials={materials} position={[19.55, 0, 13.48]} />
      <CeilingVent materials={materials} position={[15.4, H, 15.6]} />
      <SecurityDomeCamera materials={materials} position={[16.6, H, 14.2]} />

      <WallLightSwitch
        materials={materials}
        id="switch-reception"
        label="Reception Lobby Overhead Lights"
        position={[15.08, 1.28, 13.01]}
        rotation={[0, 0, 0]}
        isOn={lights.reception}
        onToggle={() => toggleLight('reception')}
      />
      <PatrolCheckpointScanner
        materials={materials}
        id="cp-reception"
        label="Patrol Checkpoint 01 · Reception"
        code="CP-01"
        position={[14.34, 1.32, 13.01]}
        rotation={[0, 0, 0]}
        isScanned={receptionScanned}
        onScan={() => scanPatrolCheckpoint('cp-reception')}
      />

      {/* Reception Fluorescent Bank (starts OFF; subtle skylight/moonlight + emergency bleed) */}
      <FluorescentTroffer
        position={[16.6, H, 15.6]}
        isOn={lights.reception}
        intensity={4.2}
        distance={12.0}
        color="#dbe5ea"
        lightOffset={[0, -0.22, 1.8]}
      />
      <FluorescentTroffer
        position={[16.6, H, 19.2]}
        isOn={lights.reception}
        color="#d7e2e8"
        emitLight={false}
      />
      {/* Subtle permanent corporate signage wall-washer so Reception is readable even when switched off */}
      <pointLight
        position={[16.6, 2.2, 16.9]}
        color="#89a9be"
        intensity={0.62}
        distance={7.5}
        decay={2}
      />
    </group>
  );
}
