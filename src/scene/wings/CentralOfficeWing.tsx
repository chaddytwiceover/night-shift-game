import { useMemo } from 'react';
import { audioEngine } from '../../services/audio';
import { PAYROLL_AUDIT_MEMO, useGameStore } from '../../state/useGameStore';
import type { WorldDoorsState, WorldLightsState } from '../../types/game';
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
  CoffeeMug,
  CollapsedCeilingDebris,
  ConferenceTableModule,
  CUBICLE_DESK_X,
  CubiclePartitionModule,
  DesktopTowerPc,
  ExitSign,
  FilingCabinet,
  FireExtinguisherCabinet,
  FluorescentTroffer,
  InstancedBankerBoxes,
  InstancedBinders,
  InstancedPaperStacks,
  MaintenanceCautionBarrier,
  OfficePlanter,
  OfficePrinterCopier,
  OfficeTelephone,
  OverturnedDeskBarricade,
  PatrolCheckpointScanner,
  RestroomFixturesModule,
  SecurityDomeCamera,
  StoryDocumentProp,
  SwivelChair,
  TippedFilingCabinet,
  WallClock,
  WallLightSwitch,
  WallSignagePlaque,
  Wastebasket,
  WaterCoolerModule,
  WhiteboardModule,
  WorkstationMonitorSet,
  type BankerBoxInstance,
  type BinderInstance,
  type PaperStackInstance,
} from '../props';

export interface CentralOfficeWingProps {
  kit: ArchitectureKit;
  lights: WorldLightsState;
  doors: WorldDoorsState;
  toggleLight: (key: keyof WorldLightsState) => void;
  toggleDoor: (key: keyof WorldDoorsState) => void;
  setStatusBanner: (msg: string | null) => void;
}

const OPEN_OFFICE_CUBICLE_COLS = [3.4, 6.4, 9.4] as const;

const OFFICE_BANKER_BOXES: BankerBoxInstance[] = [
  { position: [1.35, 0, 14.3], rotationY: 0.08, shade: 0.95 },
  { position: [1.36, 0.295, 14.31], rotationY: -0.06, shade: 0.9 },
  { position: [1.35, 0, 14.84], rotationY: 0.02, shade: 0.98 },
  { position: [11.55, 0, 20.65], rotationY: -0.1, shade: 0.93 },
];

const OFFICE_PAPER_STACKS: PaperStackInstance[] = [
  // Conference table actuarial binders & sheets
  { position: [3.4, 0.77, 7.65], rotationY: 0.14, thickness: 0.02, tint: '#e4dfd1' },
  { position: [5.05, 0.77, 8.22], rotationY: -0.18, thickness: 0.018, tint: '#d6c496' },
  // Open office cubicle desk stacks
  { position: [4.04, 0.765, 16.6], rotationY: 0.08, thickness: 0.022, tint: '#e5e2d8' },
  { position: [7.04, 0.765, 16.6], rotationY: -0.12, thickness: 0.018, tint: '#d8c598' },
  { position: [8.76, 0.765, 17.6], rotationY: 0.15, thickness: 0.024, tint: '#e3e0d6' },
];

const OFFICE_BINDERS: BinderInstance[] = [
  { position: [1.28, 1.28, 16.8], rotationY: Math.PI / 2, height: 0.31, color: '#2b3d4f' },
  { position: [1.28, 1.28, 16.87], rotationY: Math.PI / 2, height: 0.3, color: '#4f3535' },
  { position: [1.28, 1.28, 16.94], rotationY: Math.PI / 2, height: 0.31, color: '#2e473d' },
  { position: [1.28, 1.28, 17.01], rotationY: Math.PI / 2, height: 0.29, color: '#3b424a' },
];

/**
 * Central Patrol Corridor (x: 0.8..14.2, z: 10.1..12.9),
 * Zone 5 — Open Cubicle Office · Suite 1402 (x: 0.8..12.4, z: 12.9..21.5),
 * Zone 6 — Executive Conference Room · Suite 1404 (x: 0.8..7.6, z: 5.9..10.1),
 * Zone 7 — Floor 14 Restrooms · 14-R (x: 7.6..14.2, z: 5.9..10.1).
 */
export function CentralOfficeWing({
  kit,
  lights,
  doors,
  toggleLight,
  toggleDoor,
  setStatusBanner,
}: CentralOfficeWingProps) {
  const { materials } = kit;
  const H = FLOOR_HEIGHT;

  const patrolCheckpoints = useGameStore((s) => s.world.story.patrolCheckpoints);
  const triggeredObstacleShifts = useGameStore((s) => s.world.story.triggeredObstacleShifts);
  const readMemos = useGameStore((s) => s.world.readMemos);
  const scanPatrolCheckpoint = useGameStore((s) => s.scanPatrolCheckpoint);
  const playPbxVoicemail = useGameStore((s) => s.playPbxVoicemail);
  const openMemo = useGameStore((s) => s.openMemo);

  const openOfficeScanned = patrolCheckpoints.includes('cp-open-office');
  const conferenceScanned = patrolCheckpoints.includes('cp-conference');
  const payrollAuditCollected = readMemos.includes(PAYROLL_AUDIT_MEMO.id);

  const handleOpenOfficeCopier = useMemo(
    () => () => {
      audioEngine.playPrinterCheck();
      setStatusBanner(
        'Open Office MFP-4402 — Standby mode. Last print batch: "Q4 Actuarial Archive Transfer — Suite 1408".',
      );
    },
    [setStatusBanner],
  );

  const handleConferencePhone = useMemo(
    () => () => {
      playPbxVoicemail('vm-404-containment');
    },
    [playPbxVoicemail],
  );

  return (
    <group>
      {/* =================================================================== */}
      {/* CENTRAL PATROL CORRIDOR (x: 0.8..14.2, z: 10.1..12.9)               */}
      {/* =================================================================== */}

      <FloorModule
        kit={kit}
        position={[7.5, 0, 11.5]}
        width={13.4}
        depth={2.8}
        surface="corridorTile"
      />
      <SuspendedCeilingModule kit={kit} position={[7.5, H, 11.5]} width={13.4} depth={2.8} />

      {/* Central Patrol Corridor S-Weave Obstacles (breaks 13.4m bare straightaway) */}
      <ArchiveUtilityCart
        materials={materials}
        position={[7.4, 0, 12.24]}
        rotationY={-0.18}
      />
      <TippedFilingCabinet
        materials={materials}
        position={[2.45, 0, 10.72]}
        rotationY={0.24}
      />

      {/* Act III Dynamic Shift: Collapsed ceiling + overturned desk crouch gauntlet in Central Corridor */}
      {triggeredObstacleShifts.includes('act3-central-corridor-barricade') && (
        <group>
          <OverturnedDeskBarricade
            materials={materials}
            position={[9.55, 0, 10.65]}
            rotationY={0.14}
          />
          <CollapsedCeilingDebris
            materials={materials}
            position={[9.55, 0, 11.5]}
            rotationY={0}
            spanWidth={2.72}
            debrisDepth={1.06}
            clearanceHeight={1.36}
          />
        </group>
      )}

      {/* Central Corridor Signage, Switch & Emergency Illumination */}
      <WallSignagePlaque
        materials={materials}
        position={[13.2, 1.72, 12.78]}
        rotation={[0, Math.PI, 0]}
        title="CENTRAL PATROL CORRIDOR"
        subtitle="← MAINTENANCE 14-M · CONF 1404 · RESTROOMS"
        width={1.08}
        height={0.26}
      />
      <WallSignagePlaque
        materials={materials}
        position={[5.35, 1.66, 10.22]}
        title="CONFERENCE ROOM"
        subtitle="ACTUARIAL BOARDROOM"
        code="1404"
        width={0.68}
        height={0.22}
      />
      <PatrolCheckpointScanner
        materials={materials}
        id="cp-conference"
        label="Patrol Checkpoint 03 · Conference 1404"
        code="CP-03"
        position={[6.08, 1.32, 10.21]}
        rotation={[0, 0, 0]}
        isScanned={conferenceScanned}
        onScan={() => scanPatrolCheckpoint('cp-conference')}
      />
      <WallSignagePlaque
        materials={materials}
        position={[12.15, 1.66, 10.22]}
        title="FLOOR 14 RESTROOMS"
        subtitle="STAFF & VISITORS"
        code="14-R"
        width={0.68}
        height={0.22}
      />
      <WallSignagePlaque
        materials={materials}
        position={[0.92, 1.72, 10.45]}
        rotation={[0, Math.PI / 2, 0]}
        title="MAINTENANCE & ARCHIVE"
        subtitle="CHILLER WING 14-M · SUITE 1408"
        accent="cryo"
        width={0.78}
        height={0.24}
      />

      <WallLightSwitch
        materials={materials}
        id="switch-central-corridor"
        label="Central Corridor Fluorescents"
        position={[13.65, 1.28, 12.79]}
        rotation={[0, Math.PI, 0]}
        isOn={lights.centralCorridor}
        onToggle={() => toggleLight('centralCorridor')}
      />

      <FireExtinguisherCabinet
        materials={materials}
        position={[8.4, 1.24, 10.21]}
        rotation={[0, 0, 0]}
      />
      <ExitSign materials={materials} position={[1.45, 2.52, 11.5]} rotation={[0, Math.PI / 2, 0]} />
      <SecurityDomeCamera materials={materials} position={[7.4, H, 11.5]} />
      <CeilingVent materials={materials} position={[4.2, H, 11.5]} />
      <CeilingVent materials={materials} position={[11.2, H, 11.5]} />

      <FluorescentTroffer
        position={[3.6, H, 11.5]}
        isOn={lights.centralCorridor}
        encounterCircuit
        intensity={2.7}
        distance={9.5}
        color="#d3e3e9"
      />
      <FluorescentTroffer
        position={[10.4, H, 11.5]}
        isOn={lights.centralCorridor}
        encounterCircuit
        flicker
        intensity={2.6}
        distance={9.5}
        color="#cfe0e5"
      />

      {/* =================================================================== */}
      {/* ZONE 5: OPEN CUBICLE OFFICE — SUITE 1402 (x 0.8..12.4, z 12.9..21.5)*/}
      {/* =================================================================== */}

      <FloorModule
        kit={kit}
        position={[6.6, 0, 17.2]}
        width={11.6}
        depth={8.6}
        surface="carpet"
      />
      <SuspendedCeilingModule kit={kit} position={[6.6, H, 17.2]} width={11.6} depth={8.6} />

      {/* North Partition to Central Corridor (z = 12.9) with two 2.0m open walkways */}
      <GlassPartitionModule
        kit={kit}
        position={[2.2, 0, 12.9]}
        length={2.8}
        variant="half-wall"
        glassFinish="clear"
        panes={2}
        baseboardSides={['front', 'back']}
        crownTrimSides={['front', 'back']}
      />
      <WallModule
        kit={kit}
        position={[4.6, 2.32, 12.9]}
        length={2.0}
        height={0.53}
        withCollider={false}
      />
      <GlassPartitionModule
        kit={kit}
        position={[7.2, 0, 12.9]}
        length={3.2}
        variant="half-wall"
        glassFinish="clear"
        panes={3}
        baseboardSides={['front', 'back']}
        crownTrimSides={['front', 'back']}
      />
      <WallModule
        kit={kit}
        position={[9.8, 2.32, 12.9]}
        length={2.0}
        height={0.53}
        withCollider={false}
      />
      <WallModule
        kit={kit}
        position={[11.6, 0, 12.9]}
        length={1.6}
        baseboardSides={['front', 'back']}
        crownTrimSides={['front', 'back']}
      />

      {/* West Wall dividing Open Office from Maintenance & Suite 1408 (x = 0.8, z: 12.9..21.5) */}
      <WallModule
        kit={kit}
        position={[0.8, 0, 17.2]}
        length={8.7}
        rotationY={Math.PI / 2}
        baseboardSides={['front']}
        crownTrimSides={['front']}
      />

      {/* South Exterior Skyline Wall (z = 21.5, x: 0.8..12.4) with 3 Window Bays */}
      <WallModule
        kit={kit}
        position={[1.2, 0, 21.5]}
        length={1.0}
        rotationY={Math.PI}
        baseboardSides={['front']}
        crownTrimSides={['front']}
      />
      <ExteriorWindowModule
        kit={kit}
        position={[3.0, 0, 21.5]}
        rotationY={Math.PI}
        width={2.6}
        panes={2}
        blindDropRatio={0.26}
      />
      <WallModule
        kit={kit}
        position={[4.8, 0, 21.5]}
        length={1.0}
        rotationY={Math.PI}
        baseboardSides={['front']}
        crownTrimSides={['front']}
      />
      <ExteriorWindowModule
        kit={kit}
        position={[6.6, 0, 21.5]}
        rotationY={Math.PI}
        width={2.6}
        panes={2}
        blindDropRatio={0.35}
      />
      <WallModule
        kit={kit}
        position={[8.4, 0, 21.5]}
        length={1.0}
        rotationY={Math.PI}
        baseboardSides={['front']}
        crownTrimSides={['front']}
      />
      <ExteriorWindowModule
        kit={kit}
        position={[10.2, 0, 21.5]}
        rotationY={Math.PI}
        width={2.6}
        panes={2}
        blindDropRatio={0.22}
      />
      <WallModule
        kit={kit}
        position={[12.0, 0, 21.5]}
        length={1.0}
        rotationY={Math.PI}
        baseboardSides={['front']}
        crownTrimSides={['front']}
      />

      {/* Structural Columns framing the Open Office floorplate */}
      <StructuralColumn kit={kit} position={[4.8, 0, 21.3]} width={0.32} depth={0.26} />
      <StructuralColumn kit={kit} position={[8.4, 0, 21.3]} width={0.32} depth={0.26} />

      {/* 6 Modular Cubicle Workstations in a 2 x 3 Back-to-Back Grid */}
      {OPEN_OFFICE_CUBICLE_COLS.map((cx, colIdx) => (
        <group key={`cub-col-${colIdx}`}>
          {/* North Row Bay (open facing North -Z) */}
          <CubiclePartitionModule
            materials={materials}
            position={[cx, 0, 16.3]}
            rotation={[0, Math.PI, 0]}
          />
          <WorkstationMonitorSet
            materials={materials}
            position={[cx - CUBICLE_DESK_X, 0.765, 16.8]}
            rotation={[0, Math.PI, 0]}
            screenVariant={colIdx === 1 ? 'spreadsheet' : 'off'}
          />
          <DesktopTowerPc
            materials={materials}
            position={[cx - 0.06, 0, 16.6]}
            rotation={[0, Math.PI, 0]}
          />
          <SwivelChair
            position={[cx - CUBICLE_DESK_X + 0.06, 0, 15.86]}
            rotation={[0, Math.PI + (colIdx - 1) * 0.22, 0]}
          />

          {/* South Row Bay (open facing South +Z) */}
          <CubiclePartitionModule
            materials={materials}
            position={[cx, 0, 17.9]}
            rotation={[0, 0, 0]}
          />
          <WorkstationMonitorSet
            materials={materials}
            position={[cx + CUBICLE_DESK_X, 0.765, 17.4]}
            rotation={[0, 0, 0]}
            screenVariant={colIdx === 2 ? 'spreadsheet' : 'off'}
          />
          <DesktopTowerPc
            materials={materials}
            position={[cx + 0.06, 0, 17.6]}
            rotation={[0, 0, 0]}
          />
          <SwivelChair
            position={[cx + CUBICLE_DESK_X - 0.08, 0, 18.34]}
            rotation={[0, (colIdx - 1) * 0.25, 0]}
          />
        </group>
      ))}

      {/* Perimeter Open Office Utility Props (Copier, Water Cooler, Cabinets, Planters) */}
      <OfficePrinterCopier
        materials={materials}
        id="open-office-mfp-4402"
        label="Open Office MFP-4402 Copier"
        position={[1.38, 0, 18.75]}
        rotation={[0, Math.PI / 2, 0]}
        onInteract={handleOpenOfficeCopier}
      />
      <WaterCoolerModule
        materials={materials}
        position={[1.25, 0, 19.85]}
        rotation={[0, Math.PI / 2, 0]}
      />
      <FilingCabinet
        position={[1.28, 0, 16.95]}
        rotation={[0, Math.PI / 2, 0]}
      />
      <FilingCabinet
        position={[1.28, 0, 17.5]}
        rotation={[0, Math.PI / 2, 0]}
      />
      <CoffeeMug materials={materials} position={[6.18, 0.765, 16.84]} />
      <Wastebasket materials={materials} position={[1.34, 0, 18.08]} />
      <OfficePlanter materials={materials} position={[1.35, 0, 20.85]} />
      <OfficePlanter materials={materials} position={[11.75, 0, 13.45]} />
      <WallClock materials={materials} position={[0.92, 2.15, 17.2]} rotation={[0, Math.PI / 2, 0]} />

      {/* Open Office Suite 1402 Chicanes & Act II NW Walkway Ceiling Collapse */}
      <TippedFilingCabinet
        materials={materials}
        position={[4.95, 0, 14.55]}
        rotationY={0.42}
      />
      <OverturnedDeskBarricade
        materials={materials}
        position={[7.9, 0, 20.15]}
        rotationY={-0.26}
      />
      {triggeredObstacleShifts.includes('act2-open-office-nw') && (
        <CollapsedCeilingDebris
          materials={materials}
          position={[4.6, 0, 12.9]}
          rotationY={Math.PI / 2}
          spanWidth={2.0}
          debrisDepth={1.04}
          clearanceHeight={1.36}
        />
      )}

      <WallSignagePlaque
        materials={materials}
        position={[11.6, 1.68, 13.02]}
        title="OPEN CUBICLE OFFICE"
        subtitle="ACTUARIAL ANALYSTS · BAYS A–F"
        code="1402"
        width={0.84}
        height={0.24}
      />

      {/* Payroll Discrepancy Audit Folder on Analyst D. Mercer's Bay C Desk */}
      <StoryDocumentProp
        materials={materials}
        id={PAYROLL_AUDIT_MEMO.id}
        label="Actuarial Payroll Audit Folder (Bay C)"
        actionText="Inspect Payroll Audit Memo"
        variant="audit"
        position={[10.03, 0.765, 16.56]}
        rotation={[0, Math.PI + 0.14, 0]}
        isCollected={payrollAuditCollected}
        onRead={() => openMemo(PAYROLL_AUDIT_MEMO)}
      />

      {/* Dual Open Office Wall Light Switches (North & South fluorescent banks) */}
      <WallLightSwitch
        materials={materials}
        id="switch-open-office-north"
        label="Open Office North Light Bank"
        position={[11.2, 1.28, 13.01]}
        rotation={[0, 0, 0]}
        isOn={lights.openOfficeNorth}
        onToggle={() => toggleLight('openOfficeNorth')}
      />
      <WallLightSwitch
        materials={materials}
        id="switch-open-office-south"
        label="Open Office South Light Bank"
        position={[11.42, 1.28, 13.01]}
        rotation={[0, 0, 0]}
        isOn={lights.openOfficeSouth}
        onToggle={() => toggleLight('openOfficeSouth')}
      />
      <PatrolCheckpointScanner
        materials={materials}
        id="cp-open-office"
        label="Patrol Checkpoint 02 · Open Office 1402"
        code="CP-02"
        position={[11.9, 1.32, 13.01]}
        rotation={[0, 0, 0]}
        isScanned={openOfficeScanned}
        onScan={() => scanPatrolCheckpoint('cp-open-office')}
      />

      {/* Open Office North (ON by default) & South (OFF by default) Fluorescent Banks */}
      <FluorescentTroffer
        position={[3.8, H, 14.8]}
        isOn={lights.openOfficeNorth}
        intensity={4.0}
        distance={12.5}
        color="#d7e4e9"
        lightOffset={[2.7, -0.22, 0]}
      />
      <FluorescentTroffer
        position={[9.2, H, 14.8]}
        isOn={lights.openOfficeNorth}
        color="#d4e2e8"
        emitLight={false}
      />
      <FluorescentTroffer
        position={[3.8, H, 19.6]}
        isOn={lights.openOfficeSouth}
        color="#d2e0e6"
        emitLight={false}
      />
      <FluorescentTroffer
        position={[9.2, H, 19.6]}
        isOn={lights.openOfficeSouth}
        flicker
        intensity={4.0}
        distance={12.5}
        color="#cde0e4"
        lightOffset={[-2.7, -0.22, 0]}
      />

      <CeilingVent materials={materials} position={[6.5, H, 14.8]} />
      <CeilingVent materials={materials} position={[6.5, H, 19.6]} />
      <SecurityDomeCamera materials={materials} position={[11.5, H, 17.1]} />

      {/* =================================================================== */}
      {/* ZONE 6: EXECUTIVE CONFERENCE ROOM — SUITE 1404 (x 0.8..7.6, z 5.9..10.1) */}
      {/* =================================================================== */}

      <FloorModule
        kit={kit}
        position={[4.2, 0, 8.0]}
        width={6.8}
        depth={4.2}
        surface="carpet"
      />
      <SuspendedCeilingModule kit={kit} position={[4.2, H, 8.0]} width={6.8} depth={4.2} />

      {/* Conference Room Perimeter Walls */}
      <WallModule
        kit={kit}
        position={[4.2, 0, 5.9]}
        length={6.9}
        baseboardSides={['front']}
        crownTrimSides={['front']}
      />
      <WallModule
        kit={kit}
        position={[0.8, 0, 8.0]}
        length={4.3}
        rotationY={Math.PI / 2}
        baseboardSides={['front']}
        crownTrimSides={['front']}
      />
      <WallModule
        kit={kit}
        position={[7.6, 0, 8.0]}
        length={4.3}
        rotationY={Math.PI / 2}
        baseboardSides={['front', 'back']}
        crownTrimSides={['front', 'back']}
      />

      {/* South Glass Storefront & Functional Wood-Vision Door at z = 10.1 */}
      <GlassPartitionModule
        kit={kit}
        position={[2.175, 0, 10.1]}
        length={2.75}
        variant="half-wall"
        glassFinish="clear"
        panes={2}
        baseboardSides={['front', 'back']}
        crownTrimSides={['front', 'back']}
      />
      <WallWithDoorway
        kit={kit}
        position={[4.15, 0, 10.1]}
        length={1.2}
        doorWidth={1.08}
        baseboardSides={['front', 'back']}
        crownTrimSides={['front', 'back']}
      />
      <FunctionalDoorModule
        kit={kit}
        id="conference-room-door"
        label="Conference Room (Suite 1404)"
        position={[4.15, 0, 10.1]}
        rotationY={0}
        clearWidth={1.08}
        variant="wood-vision"
        hingeSide="left"
        swingDirection={1}
        isOpen={doors.conferenceDoorOpen}
        onToggle={() => toggleDoor('conferenceDoorOpen')}
      />
      <GlassPartitionModule
        kit={kit}
        position={[6.175, 0, 10.1]}
        length={2.85}
        variant="half-wall"
        glassFinish="clear"
        panes={2}
        baseboardSides={['front', 'back']}
        crownTrimSides={['front', 'back']}
      />

      {/* Executive Conference Furniture & Electronics */}
      <ConferenceTableModule
        materials={materials}
        position={[4.2, 0, 7.95]}
        length={3.2}
        width={1.24}
      />
      <OfficeTelephone
        materials={materials}
        id="conference-ext-404-phone"
        extensionLabel="Conference Speakerphone (Ext. 404)"
        position={[4.2, 0.77, 7.95]}
        rotation={[0, 0, 0]}
        onInteract={handleConferencePhone}
      />
      {/* 6 Conference Swivel Chairs */}
      {([3.1, 4.2, 5.3] as const).map((cx, idx) => (
        <group key={`conf-ch-${idx}`}>
          <SwivelChair position={[cx, 0, 7.0]} rotation={[0, 0, 0]} />
          <SwivelChair position={[cx, 0, 8.9]} rotation={[0, Math.PI, 0]} />
        </group>
      ))}
      <WhiteboardModule
        materials={materials}
        position={[4.2, 1.54, 6.02]}
        width={2.1}
        height={1.02}
      />
      <OfficePlanter materials={materials} position={[1.38, 0, 6.45]} />
      <ArchiveUtilityCart
        materials={materials}
        position={[1.95, 0, 8.95]}
        rotationY={0.55}
      />
      <WallClock materials={materials} position={[7.48, 2.12, 8.0]} rotation={[0, -Math.PI / 2, 0]} />
      <CeilingVent materials={materials} position={[4.2, H, 7.95]} />

      <WallLightSwitch
        materials={materials}
        id="switch-conference-room"
        label="Conference Room Fluorescents"
        position={[3.42, 1.28, 9.99]}
        rotation={[0, Math.PI, 0]}
        isOn={lights.conference}
        onToggle={() => toggleLight('conference')}
      />
      <FluorescentTroffer
        position={[3.2, H, 8.0]}
        isOn={lights.conference}
        intensity={4.2}
        distance={10.0}
        color="#dbe5ea"
        lightOffset={[1.0, -0.22, 0]}
      />
      <FluorescentTroffer
        position={[5.2, H, 8.0]}
        isOn={lights.conference}
        color="#dbe5ea"
        emitLight={false}
      />

      {/* =================================================================== */}
      {/* ZONE 7: FLOOR 14 RESTROOMS — 14-R (x 7.6..14.2, z 5.9..10.1)        */}
      {/* =================================================================== */}

      <FloorModule
        kit={kit}
        position={[10.9, 0, 8.0]}
        width={6.6}
        depth={4.2}
        surface="restroomTile"
      />
      <SuspendedCeilingModule
        kit={kit}
        position={[10.9, H, 8.0]}
        width={6.6}
        depth={4.2}
        showPhysicalGrid={false}
      />

      {/* Restrooms Perimeter Walls (West x=7.6 owned by Conference Room above) */}
      <WallModule
        kit={kit}
        position={[10.9, 0, 5.9]}
        length={6.7}
        baseboardSides={['front']}
        crownTrimSides={['front']}
      />
      <WallModule
        kit={kit}
        position={[14.2, 0, 8.0]}
        length={4.3}
        rotationY={Math.PI / 2}
        baseboardSides={['front', 'back']}
        crownTrimSides={['front', 'back']}
        chairRailSides={['front']}
      />
      <WallWithDoorway
        kit={kit}
        position={[10.9, 0, 10.1]}
        length={6.6}
        doorOffset={0.1}
        doorWidth={1.04}
        baseboardSides={['front', 'back']}
        crownTrimSides={['front', 'back']}
        chairRailSides={['front']}
      />
      <FunctionalDoorModule
        kit={kit}
        id="restrooms-door"
        label="Floor 14 Restrooms (14-R)"
        position={[11.0, 0, 10.1]}
        rotationY={0}
        clearWidth={1.04}
        variant="wood-solid"
        hingeSide="left"
        swingDirection={1}
        isOpen={doors.restroomsDoorOpen}
        onToggle={() => toggleDoor('restroomsDoorOpen')}
      />

      <RestroomFixturesModule materials={materials} position={[10.9, 0, 8.0]} />

      {/* Restrooms Entry Wet-Floor / Maintenance Barrier (clear of door swing) */}
      <MaintenanceCautionBarrier
        materials={materials}
        position={[12.15, 0, 9.25]}
        rotationY={-0.35}
        width={0.84}
      />

      <WallLightSwitch
        materials={materials}
        id="switch-restrooms"
        label="Restrooms Overhead Lights"
        position={[10.22, 1.28, 9.99]}
        rotation={[0, Math.PI, 0]}
        isOn={lights.restrooms}
        onToggle={() => toggleLight('restrooms')}
      />
      <FluorescentTroffer
        position={[9.6, H, 8.2]}
        isOn={lights.restrooms}
        color="#d4e6ea"
        emitLight={false}
      />
      <FluorescentTroffer
        position={[12.4, H, 8.2]}
        isOn={lights.restrooms}
        flicker
        intensity={3.8}
        distance={9.5}
        color="#cfe3e8"
        lightOffset={[-1.4, -0.22, 0]}
      />

      {/* GPU-Instanced Clutter Batches across Open Office & Conference Room */}
      <InstancedBankerBoxes materials={materials} items={OFFICE_BANKER_BOXES} withColliders />
      <InstancedPaperStacks materials={materials} items={OFFICE_PAPER_STACKS} />
      <InstancedBinders materials={materials} items={OFFICE_BINDERS} />
    </group>
  );
}
