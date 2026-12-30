import { useEffect, useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import { audioEngine } from '../services/audio';
import { HALE_DOSSIER_MEMO, HANDOVER_MEMO, useGameStore } from '../state/useGameStore';
import { createArchitectureGeometryPool } from '../three/geometryPool';
import { createMaterialLibrary } from '../three/materials';
import {
  ExteriorWindowModule,
  FLOOR_HEIGHT,
  FloorModule,
  FunctionalDoorModule,
  FunctionalDoubleFireDoorModule,
  GlassPartitionModule,
  OverheadDuctClearanceModule,
  PARTITION_THICKNESS,
  StructuralColumn,
  SuspendedCeilingModule,
  WallModule,
  WallWithDoorway,
  type ArchitectureKit,
} from './architecture';
import { CorridorShadowAnomalies, HallwayEmergencySystem } from './anomalies';
import { CentralOfficeWing } from './wings/CentralOfficeWing';
import { EastPublicWing } from './wings/EastPublicWing';
import { WestContainmentWing } from './wings/WestContainmentWing';
import {
  ArchiveRackModule,
  AuxBreakerPanelProp,
  CeilingVent,
  CoffeeMug,
  CrtMonitorBank,
  DeskLamp,
  DesktopTowerPc,
  DispatchRadioUnit,
  EmployeeLockerBankModule,
  ExitSign,
  FilingCabinet,
  FireExtinguisherCabinet,
  FluorescentTroffer,
  HandoverClipboard,
  InstancedBankerBoxes,
  InstancedBinders,
  InstancedPaperStacks,
  MeridianPlaque,
  OfficeCorkboard,
  OfficePlanter,
  OfficePrinterCopier,
  OfficeTelephone,
  PaIntercomPanel,
  RestrictedDossierProp,
  SecurityDesk,
  SecurityDomeCamera,
  SwivelChair,
  WallClock,
  WallDirectoryBoard,
  WallLightSwitch,
  WallSignagePlaque,
  Wastebasket,
  WaterCoolerModule,
  WhiteboardModule,
  type BankerBoxInstance,
  type BinderInstance,
  type PaperStackInstance,
} from './props';

const FLOOR14_BANKER_BOXES: BankerBoxInstance[] = [
  // Electrical Closet 14-U West wall floor archive stack
  { position: [5.06, 0, 2.16], rotationY: 0.05, shade: 0.96 },
  { position: [5.07, 0.295, 2.18], rotationY: -0.09, shade: 0.9 },
  { position: [5.08, 0, 1.66], rotationY: 0.14, shade: 1.0 },
  // Corridor paper archive box beside MFP-4400 copier
  { position: [14.56, 0, 0.52], rotationY: -0.06, shade: 0.94 },
  // Recessed frosted-glass vestibule silhouette depth stack
  { position: [14.6, 0, 2.24], rotationY: 0.08, shade: 0.92 },
  { position: [14.6, 0.295, 2.25], rotationY: -0.05, shade: 0.88 },
];

const FLOOR14_PAPER_STACKS: PaperStackInstance[] = [
  // Security Desk shift logs & manila dossier
  { position: [0.92, 0.765, 0.48], rotationY: 0.12, thickness: 0.022, tint: '#e4e0d2' },
  { position: [1.34, 0.765, 1.18], rotationY: -0.18, thickness: 0.016, tint: '#d4be8d' },
  // Filing cabinet top audit folder stack
  { position: [-2.82, 1.32, -1.04], rotationY: 0.22, thickness: 0.028, tint: '#d6c295' },
  // Sealed copier paper ream resting on corridor supply box
  { position: [14.56, 0.305, 0.52], rotationY: 0.04, thickness: 0.048, tint: '#e6e4dc' },
];

const FLOOR14_BINDERS: BinderInstance[] = [
  // Upright corporate audit binders atop West-wall filing cabinets (facing +X)
  { position: [-2.82, 1.32, -1.82], rotationY: Math.PI / 2, height: 0.31, color: '#2b3d4f' },
  { position: [-2.82, 1.32, -1.75], rotationY: Math.PI / 2, height: 0.31, color: '#2b3d4f' },
  { position: [-2.82, 1.32, -1.68], rotationY: Math.PI / 2, height: 0.3, color: '#4f3535' },
  { position: [-2.82, 1.32, -1.61], rotationY: Math.PI / 2, height: 0.31, color: '#394148' },
  { position: [-2.82, 1.32, -1.54], rotationY: Math.PI / 2, height: 0.29, color: '#2e473d' },
  { position: [-2.82, 1.32, -1.46], rotationY: Math.PI / 2, height: 0.31, color: '#2b3d4f' },
  { position: [-2.82, 1.32, -1.39], rotationY: Math.PI / 2, height: 0.3, color: '#544a3a' },
];

interface SecuritySliceEnvironmentProps {
  isSoftwareGl: boolean;
}

export function SecuritySliceEnvironment({ isSoftwareGl }: SecuritySliceEnvironmentProps) {
  const { gl } = useThree();

  const kit = useMemo<ArchitectureKit>(() => {
    const materials = createMaterialLibrary(gl.capabilities.getMaxAnisotropy(), isSoftwareGl);
    const geo = createArchitectureGeometryPool();
    return { materials, geo };
  }, [gl, isSoftwareGl]);

  useEffect(() => {
    return () => {
      kit.materials.dispose();
      kit.geo.dispose();
    };
  }, [kit]);

  const { materials } = kit;

  const lights = useGameStore((s) => s.world.lights);
  const doors = useGameStore((s) => s.world.doors);
  const securityDoorOpen = doors.securityDoorOpen;
  const utilityDoorOpen = doors.utilityDoorOpen;
  const radioPlaying = useGameStore((s) => s.radioPlaying);
  const radioLoading = useGameStore((s) => s.radioLoading);
  const story = useGameStore((s) => s.world.story);
  const readMemos = useGameStore((s) => s.world.readMemos);
  const toggleLight = useGameStore((s) => s.toggleLight);
  const toggleDoor = useGameStore((s) => s.toggleDoor);
  const toggleSecurityDoor = useGameStore((s) => s.toggleSecurityDoor);
  const toggleUtilityDoor = useGameStore((s) => s.toggleUtilityDoor);
  const openMemo = useGameStore((s) => s.openMemo);
  const openRadio = useGameStore((s) => s.openRadio);
  const triggerPaAnnouncement = useGameStore((s) => s.triggerPaAnnouncement);
  const setStatusBanner = useGameStore((s) => s.setStatusBanner);
  const recordAnomalyObservation = useGameStore((s) => s.recordAnomalyObservation);
  const restoreAuxBreaker = useGameStore((s) => s.restoreAuxBreaker);
  const playPbxVoicemail = useGameStore((s) => s.playPbxVoicemail);
  const executeCompliancePurge = useGameStore((s) => s.executeCompliancePurge);

  const canPurgeCompliance = story.act === 3 && !story.endingReached;

  const handleInspectTerminal = useMemo(
    () => () => {
      if (canPurgeCompliance) {
        executeCompliancePurge();
        return;
      }
      audioEngine.playSwitchToggle(true);
      const cpCount = story.patrolCheckpoints.length;
      const vmCount = story.heardVoicemails.length;
      if (story.endingReached) {
        setStatusBanner(
          story.endingReached === 'expose-coverup'
            ? 'Meridian SEC-OS — External OSHA audit packet transmitted. Floor 14 containment logs locked as evidence.'
            : 'Meridian SEC-OS — Directive 02-19 compliance archive sealed. All Floor 14 incident logs purged.',
        );
      } else {
        setStatusBanner(
          `Meridian SEC-OS v2.1 · Act ${story.act} — Patrols ${cpCount}/3 · Aux Bus ${story.auxBreakerRestored ? 'ONLINE' : 'TRIPPED'} · Logs ${readMemos.length}/6 · PBX ${vmCount}/3. Press J for Shift Log.`,
        );
      }
    },
    [
      canPurgeCompliance,
      executeCompliancePurge,
      readMemos.length,
      setStatusBanner,
      story.act,
      story.auxBreakerRestored,
      story.endingReached,
      story.heardVoicemails.length,
      story.patrolCheckpoints.length,
    ],
  );

  const handleCheckExtensionPhone = useMemo(
    () => () => {
      playPbxVoicemail('vm-408-distress');
    },
    [playPbxVoicemail],
  );

  const handleInspectCopier = useMemo(
    () => () => {
      audioEngine.playPrinterCheck();
      setStatusBanner(
        'Meridian MFP-4400 — Spooler idle (0 queued jobs). Tray 2 low; last job logged at 23:47.',
      );
    },
    [setStatusBanner],
  );

  const H = FLOOR_HEIGHT; // 2.85m corporate floorplate height

  return (
    <group>
      {/* Calibrated low-level cool/warm ambient balance (never flat white) */}
      <hemisphereLight args={['#7c8ea0', '#2b2824', 0.24]} />

      {/* =================================================================== */}
      {/* FLOORS & INSTANCED SUSPENDED ACOUSTIC CEILINGS (PHASE 2 MODULES)    */}
      {/* =================================================================== */}

      {/* Security Office Carpet Floor & Drop Ceiling (x: -3.2..3.2, z: -2.8..2.8) */}
      <FloorModule kit={kit} position={[0, 0, 0]} width={6.4} depth={5.6} surface="carpet" />
      <SuspendedCeilingModule kit={kit} position={[0, H, 0]} width={6.4} depth={5.6} />

      {/* East Corridor Vinyl Tile Floor & Drop Ceiling (x: 3.2..15.6, z: -2.8..0.8) */}
      <FloorModule
        kit={kit}
        position={[9.4, 0, -1.0]}
        width={12.4}
        depth={3.6}
        surface="corridorTile"
      />
      <SuspendedCeilingModule kit={kit} position={[9.4, H, -1.0]} width={12.4} depth={3.6} />

      {/* East Turn & Bulkhead Alcove Floor & Drop Ceiling (x: 15.6..18.8, z: -2.8..5.8) */}
      <FloorModule
        kit={kit}
        position={[17.2, 0, 1.5]}
        width={3.2}
        depth={8.6}
        surface="corridorTile"
      />
      <SuspendedCeilingModule kit={kit} position={[17.2, H, 1.5]} width={3.2} depth={8.6} />

      {/* Electrical Closet 14-U Utility Ceramic Tile Floor & Ceiling (x: 4.8..7.0, z: 0.9..2.8) */}
      <FloorModule
        kit={kit}
        position={[5.9, 0, 1.85]}
        width={2.2}
        depth={1.9}
        surface="restroomTile"
      />
      <SuspendedCeilingModule
        kit={kit}
        position={[5.9, H, 1.85]}
        width={2.2}
        depth={1.9}
        showPhysicalGrid={false}
      />

      {/* =================================================================== */}
      {/* SECURITY OFFICE PERIMETER WALLS, NIGHT WINDOW & OBSERVATION GLASS   */}
      {/* =================================================================== */}

      {/* Office West Wall (x = -3.3, interior = +X = local 'front' at rotationY = +PI/2) */}
      <WallModule
        kit={kit}
        position={[-3.3, 0, 0]}
        length={5.8}
        rotationY={Math.PI / 2}
        baseboardSides={['front']}
        crownTrimSides={['front']}
      />

      {/* Office North Wall (z = -2.9, x: -3.4..3.2, interior = +Z = local 'front') */}
      <WallModule
        kit={kit}
        position={[-0.1, 0, -2.9]}
        length={6.6}
        baseboardSides={['front']}
        crownTrimSides={['front']}
      />

      {/* Office South Exterior Wall (z = 2.9, interior = -Z = local 'front' at rotationY = PI) */}
      <WallModule
        kit={kit}
        position={[-2.35, 0, 2.9]}
        length={2.1}
        rotationY={Math.PI}
        baseboardSides={['front']}
        crownTrimSides={['front']}
      />
      <ExteriorWindowModule
        kit={kit}
        position={[0, 0, 2.9]}
        rotationY={Math.PI}
        width={2.6}
        panes={2}
        blindDropRatio={0.28}
      />
      <WallModule
        kit={kit}
        position={[2.3, 0, 2.9]}
        length={2.0}
        rotationY={Math.PI}
        baseboardSides={['front']}
        crownTrimSides={['front']}
      />

      {/* East Partition Wall at x = 3.2 (rotationY = -PI/2 => local +X = +Z, local +Z = -X inside office) */}
      <WallWithDoorway
        kit={kit}
        position={[3.2, 0, -1.8]}
        length={2.0}
        thickness={PARTITION_THICKNESS}
        rotationY={-Math.PI / 2}
        doorOffset={0.2}
        doorWidth={1.08}
        baseboardSides={['front', 'back']}
        crownTrimSides={['front', 'back']}
      />

      {/* Functional Hinged Security Office Door (14-A, wood-vision inward swing) */}
      <FunctionalDoorModule
        kit={kit}
        id="security-office-door"
        label="Security Office Door (14-A)"
        position={[3.2, 0, -1.6]}
        rotationY={-Math.PI / 2}
        clearWidth={1.08}
        wallThickness={PARTITION_THICKNESS}
        variant="wood-vision"
        hingeSide="left"
        swingDirection={-1}
        isOpen={securityDoorOpen}
        onToggle={toggleSecurityDoor}
      />

      {/* Half-Wall Laminated Observation Glass Partition (z: -0.80..+0.60) */}
      <GlassPartitionModule
        kit={kit}
        position={[3.2, 0, -0.1]}
        length={1.4}
        thickness={PARTITION_THICKNESS}
        rotationY={-Math.PI / 2}
        variant="half-wall"
        glassFinish="clear"
        panes={2}
        sillHeight={1.02}
        headHeight={2.26}
        baseboardSides={['front', 'back']}
        crownTrimSides={['front', 'back']}
      />

      {/* South solid section of East Partition (z: +0.60..+2.80) */}
      <WallModule
        kit={kit}
        position={[3.2, 0, 1.7]}
        length={2.2}
        thickness={PARTITION_THICKNESS}
        rotationY={-Math.PI / 2}
        baseboardSides={['front']}
        crownTrimSides={['front']}
      />

      {/* =================================================================== */}
      {/* EAST CORRIDOR EXTERIOR WINDOWS, WALLS & ELECTRICAL CLOSET 14-U      */}
      {/* =================================================================== */}

      {/* North Corridor Exterior Wall (z = -2.9, x: 3.2..19.0) with 2 Floor 14 Night Window Bays */}
      <WallModule
        kit={kit}
        position={[5.1, 0, -2.9]}
        length={3.8}
        baseboardSides={['front']}
        crownTrimSides={['front']}
        chairRailSides={['front']}
      />
      <ExteriorWindowModule
        kit={kit}
        position={[8.3, 0, -2.9]}
        width={2.6}
        panes={2}
        blindDropRatio={0.22}
      />
      <WallModule
        kit={kit}
        position={[10.7, 0, -2.9]}
        length={2.2}
        baseboardSides={['front']}
        crownTrimSides={['front']}
        chairRailSides={['front']}
      />
      <ExteriorWindowModule
        kit={kit}
        position={[13.1, 0, -2.9]}
        width={2.6}
        panes={2}
        blindDropRatio={0.34}
      />
      <WallModule
        kit={kit}
        position={[16.7, 0, -2.9]}
        length={4.6}
        baseboardSides={['front']}
        crownTrimSides={['front']}
        chairRailSides={['front']}
      />

      {/* South Corridor Wall (z = +0.9, x: 3.2..15.6) with Electrical Closet 14-U Doorway */}
      <WallWithDoorway
        kit={kit}
        position={[5.2, 0, 0.9]}
        length={4.0}
        doorOffset={0.7}
        doorWidth={1.04}
        baseboardSides={['front', 'back']}
        crownTrimSides={['front', 'back']}
        chairRailSides={['back']}
      />

      {/* Second Functional Hinged Door: Electrical Closet 14-U (wood-solid, outward swing) */}
      <FunctionalDoorModule
        kit={kit}
        id="utility-closet-door"
        label="Electrical Closet (14-U)"
        position={[5.9, 0, 0.9]}
        rotationY={0}
        clearWidth={1.04}
        wallThickness={0.2}
        variant="wood-solid"
        hingeSide="left"
        swingDirection={1}
        isOpen={utilityDoorOpen}
        onToggle={toggleUtilityDoor}
      />

      {/* South Corridor Wall East Span (x: 7.2..15.6) */}
      <WallModule
        kit={kit}
        position={[11.4, 0, 0.9]}
        length={8.4}
        baseboardSides={['back']}
        crownTrimSides={['back']}
        chairRailSides={['back']}
      />

      {/* Electrical Closet 14-U Interior Concrete Walls (x: 4.7..7.1, z: 0.9..2.9) */}
      <WallModule
        kit={kit}
        position={[4.7, 0, 1.9]}
        length={2.0}
        rotationY={Math.PI / 2}
        finish="concrete"
        baseboardSides={['front']}
      />
      <WallModule
        kit={kit}
        position={[7.1, 0, 1.9]}
        length={2.0}
        rotationY={Math.PI / 2}
        finish="concrete"
        baseboardSides={['back']}
      />
      <WallModule
        kit={kit}
        position={[5.9, 0, 2.9]}
        length={2.6}
        finish="concrete"
        baseboardSides={['back']}
      />

      {/* =================================================================== */}
      {/* EAST BULKHEAD ALCOVE, FROSTED GLASS STOREFRONT & DOUBLE FIRE DOORS  */}
      {/* =================================================================== */}

      {/* Far East Wall (x = 18.9, z: -2.9..5.9, interior = -X = local 'back' at rotationY = PI/2) */}
      <WallModule
        kit={kit}
        position={[18.9, 0, 1.5]}
        length={8.8}
        rotationY={Math.PI / 2}
        baseboardSides={['back']}
        crownTrimSides={['back']}
        chairRailSides={['back']}
      />

      {/* Alcove West Wall (x = 15.5, z: 0.9..5.9) featuring Full-Height Frosted Glass Partition */}
      <WallModule
        kit={kit}
        position={[15.5, 0, 1.45]}
        length={1.1}
        rotationY={Math.PI / 2}
        baseboardSides={['front']}
        crownTrimSides={['front']}
        chairRailSides={['front']}
      />
      <GlassPartitionModule
        kit={kit}
        position={[15.5, 0, 3.2]}
        length={2.4}
        rotationY={Math.PI / 2}
        variant="full-height"
        glassFinish="frosted"
        panes={2}
      />
      <WallModule
        kit={kit}
        position={[15.5, 0, 5.15]}
        length={1.5}
        rotationY={Math.PI / 2}
        baseboardSides={['front']}
        crownTrimSides={['front']}
        chairRailSides={['front']}
      />

      {/* Unlit recessed architectural vestibule behind the frosted storefront partition (visual depth) */}
      <WallModule
        kit={kit}
        position={[14.3, 0, 3.2]}
        length={2.6}
        rotationY={Math.PI / 2}
        finish="concrete"
        withCollider={false}
      />
      <WallModule
        kit={kit}
        position={[14.9, 0, 2.0]}
        length={1.2}
        finish="concrete"
        withCollider={false}
      />
      <WallModule
        kit={kit}
        position={[14.9, 0, 4.4]}
        length={1.2}
        finish="concrete"
        withCollider={false}
      />
      <FloorModule
        kit={kit}
        position={[14.9, 0, 3.2]}
        width={1.2}
        depth={2.4}
        surface="carpet"
        withCollider={false}
      />
      <SuspendedCeilingModule
        kit={kit}
        position={[14.9, H, 3.2]}
        width={1.2}
        depth={2.4}
        showPhysicalGrid={false}
        withCollider={false}
      />

      {/* Alcove South Bulkhead Wall (z = 5.9, x: 15.5..18.9) + Openable Double Steel Fire Doors */}
      <WallWithDoorway
        kit={kit}
        position={[17.2, 0, 5.9]}
        length={3.4}
        doorOffset={0}
        doorWidth={2.08}
        doorHeight={2.26}
        finish="drywallAccent"
        baseboardSides={['front', 'back']}
        crownTrimSides={['front', 'back']}
      />
      <FunctionalDoubleFireDoorModule
        kit={kit}
        id="east-wing-bulkhead"
        label="East Wing Fire Bulkhead"
        position={[17.2, 0, 5.9]}
        rotationY={0}
        clearWidth={2.08}
        clearHeight={2.26}
        swingOutward={1}
        isOpen={doors.bulkheadDoorOpen}
        onToggle={() => toggleDoor('bulkheadDoorOpen')}
      />
      <WallSignagePlaque
        materials={materials}
        position={[18.78, 1.72, 4.95]}
        rotation={[0, -Math.PI / 2, 0]}
        title="EAST WING · FLOOR 14"
        subtitle="ELEVATORS · RECEPTION 1400 · OFFICES"
        width={0.94}
        height={0.26}
      />

      {/* Structural Pilaster Columns adding early-2000s architectural depth */}
      <StructuralColumn kit={kit} position={[10.6, 0, -2.72]} width={0.32} depth={0.22} />
      <StructuralColumn kit={kit} position={[10.6, 0, 0.72]} width={0.32} depth={0.22} />
      <StructuralColumn kit={kit} position={[15.62, 0, 0.84]} width={0.28} depth={0.28} />

      {/* Low Overhead HVAC Crouch-Clearance Duct Module (bottom at y = 1.40m => must crouch) */}
      <OverheadDuctClearanceModule
        kit={kit}
        position={[10.6, 0, -1.0]}
        spanWidth={3.58}
        ductDepth={1.22}
        clearanceHeight={1.4}
      />

      {/* =================================================================== */}
      {/* SECURITY OFFICE FURNITURE, ELECTRONICS & DETAILS                    */}
      {/* =================================================================== */}

      <SecurityDesk materials={materials} position={[1.15, 0, 0.35]} rotation={[0, -Math.PI / 2, 0]} />

      <CrtMonitorBank
        materials={materials}
        position={[1.3, 0.765, 0.35]}
        rotation={[0, -Math.PI / 2, 0]}
        terminalLabel={
          canPurgeCompliance
            ? 'Meridian SEC-OS · Directive 02-19'
            : 'Meridian SEC-OS Terminal'
        }
        terminalActionText={
          canPurgeCompliance
            ? 'Purge Incident Logs & Obey Kellerman'
            : 'Check SEC-OS Shift Telemetry'
        }
        onInspectTerminal={handleInspectTerminal}
      />

      <DispatchRadioUnit
        materials={materials}
        position={[1.08, 0.765, -0.45]}
        rotation={[0, -Math.PI / 2 + 0.35, 0]}
        isTransmitting={radioPlaying || radioLoading}
        onUseRadio={openRadio}
      />

      <OfficeTelephone
        materials={materials}
        id="security-ext-408-phone"
        extensionLabel="Meridian PBX Telephone (Ext. 408)"
        position={[0.92, 0.765, -0.14]}
        rotation={[0, -Math.PI / 2 + 0.16, 0]}
        onInteract={handleCheckExtensionPhone}
      />

      <DesktopTowerPc
        materials={materials}
        position={[1.26, 0, -0.92]}
        rotation={[0, -Math.PI / 2, 0]}
        withCollider
      />

      <DeskLamp
        materials={materials}
        position={[1.18, 0.765, 1.12]}
        rotation={[0, -2.15, 0]}
        isOn={lights.officeDeskLamp}
        onToggle={() => toggleLight('officeDeskLamp')}
      />

      <HandoverClipboard
        materials={materials}
        position={[0.88, 0.765, 0.84]}
        rotation={[0, -1.25, 0]}
        onRead={() => openMemo(HANDOVER_MEMO)}
      />

      <CoffeeMug materials={materials} position={[0.92, 0.765, 1.16]} />
      <SwivelChair materials={materials} position={[0.18, 0, 0.38]} rotation={[0, 1.35, 0]} />
      <Wastebasket materials={materials} position={[1.25, 0, 1.62]} />

      <FilingCabinet materials={materials} position={[-2.82, 0, -1.65]} rotation={[0, Math.PI / 2, 0]} />
      <FilingCabinet materials={materials} position={[-2.82, 0, -1.1]} rotation={[0, Math.PI / 2, 0]} />

      {/* Phase 3 Archive Rack with built-in InstancedMesh Meridian banker boxes */}
      <ArchiveRackModule
        materials={materials}
        position={[-2.94, 0, 1.85]}
        rotation={[0, Math.PI / 2, 0]}
        width={1.18}
        height={2.02}
        depth={0.46}
        tiers={4}
        boxDensity={0.78}
        seed={1408}
      />

      <WhiteboardModule
        materials={materials}
        position={[-1.85, 1.54, -2.79]}
        width={1.42}
        height={0.94}
      />

      <MeridianPlaque materials={materials} position={[-0.25, 1.68, -2.79]} />
      <PaIntercomPanel
        materials={materials}
        position={[0.68, 1.56, -2.79]}
        isActive={radioPlaying || radioLoading}
        onTriggerPa={() => void triggerPaAnnouncement()}
      />
      <OfficeCorkboard
        materials={materials}
        position={[-3.19, 1.56, 0.55]}
        rotation={[0, Math.PI / 2, 0]}
      />
      <WallClock materials={materials} position={[2.25, 2.15, 2.79]} rotation={[0, Math.PI, 0]} />
      <CeilingVent materials={materials} position={[-1.4, H, 1.2]} />

      <WallLightSwitch
        materials={materials}
        id="switch-office-overhead"
        label="Security Office Overhead Lights"
        position={[3.1, 1.28, -0.92]}
        rotation={[0, -Math.PI / 2, 0]}
        isOn={lights.officeOverhead}
        onToggle={() => toggleLight('officeOverhead')}
      />

      {/* =================================================================== */}
      {/* ELECTRICAL CLOSET 14-U INTERIOR DETAILS & SWITCH                    */}
      {/* =================================================================== */}

      <WallLightSwitch
        materials={materials}
        id="switch-utility-closet"
        label="Electrical Closet Light"
        position={[5.15, 1.28, 1.01]}
        rotation={[0, 0, 0]}
        isOn={lights.utilityCloset}
        onToggle={() => toggleLight('utilityCloset')}
      />

      {/* Spare archive cabinet, sealed #407 personnel dossier & wall breaker panel inside Closet 14-U */}
      <FilingCabinet materials={materials} position={[6.55, 0, 2.38]} rotation={[0, Math.PI, 0]} />
      <RestrictedDossierProp
        materials={materials}
        position={[6.55, 1.32, 2.36]}
        rotation={[0, -0.32, 0]}
        onRead={() => openMemo(HALE_DOSSIER_MEMO)}
      />
      <AuxBreakerPanelProp
        materials={materials}
        position={[5.6, 1.52, 2.78]}
        isRestored={story.auxBreakerRestored}
        onRestore={restoreAuxBreaker}
      />

      {/* =================================================================== */}
      {/* EAST CORRIDOR & ALCOVE DETAILS + INTERACTIVE SWITCHES               */}
      {/* =================================================================== */}

      <WallLightSwitch
        materials={materials}
        id="switch-corridor-main"
        label="East Corridor Fluorescent Bank"
        position={[3.3, 1.28, -0.92]}
        rotation={[0, Math.PI / 2, 0]}
        isOn={lights.corridorMain}
        onToggle={() => toggleLight('corridorMain')}
      />

      <MeridianPlaque materials={materials} position={[5.2, 1.65, -2.79]} />

      {/* Phase 3 Corridor & Alcove Institutional Props */}
      <WallDirectoryBoard
        materials={materials}
        position={[4.25, 1.54, 0.79]}
        rotation={[0, Math.PI, 0]}
      />

      <FireExtinguisherCabinet
        materials={materials}
        position={[7.5, 1.24, 0.79]}
        rotation={[0, Math.PI, 0]}
      />

      <WaterCoolerModule
        materials={materials}
        position={[8.55, 0, 0.56]}
        rotation={[0, Math.PI, 0]}
      />

      <OfficePrinterCopier
        materials={materials}
        id="corridor-mfp-4400"
        position={[13.85, 0, 0.44]}
        rotation={[0, Math.PI, 0]}
        onInteract={handleInspectCopier}
      />

      <EmployeeLockerBankModule
        materials={materials}
        position={[18.54, 0, 2.85]}
        rotation={[0, -Math.PI / 2, 0]}
        bays={4}
      />

      {/* GPU-Instanced Environmental Clutter Batches (Archive Boxes, Paper Stacks & Audit Binders) */}
      <InstancedBankerBoxes materials={materials} items={FLOOR14_BANKER_BOXES} withColliders />
      <InstancedPaperStacks materials={materials} items={FLOOR14_PAPER_STACKS} />
      <InstancedBinders materials={materials} items={FLOOR14_BINDERS} />

      <SecurityDomeCamera materials={materials} position={[4.8, H, -2.2]} />
      <SecurityDomeCamera materials={materials} position={[17.2, H, 1.1]} />

      <CeilingVent materials={materials} position={[7.4, H, -1.0]} />
      <CeilingVent materials={materials} position={[14.4, H, -1.0]} />

      <OfficePlanter materials={materials} position={[18.35, 0, -2.35]} />
      <ExitSign materials={materials} position={[17.2, 2.54, 5.25]} rotation={[0, Math.PI, 0]} />
      <WallClock materials={materials} position={[18.79, 2.18, -0.9]} rotation={[0, -Math.PI / 2, 0]} />

      {/* =================================================================== */}
      {/* RECESSED FLUORESCENT LIGHTING RIG                                   */}
      {/* =================================================================== */}

      <FluorescentTroffer
        materials={materials}
        position={[-0.2, H, -0.2]}
        isOn={lights.officeOverhead}
        intensity={3.6}
        distance={9.5}
        color="#dbe6ec"
      />

      <FluorescentTroffer
        materials={materials}
        position={[6.2, H, -1.0]}
        isOn={lights.corridorMain}
        corridorCircuit
        intensity={3.1}
        distance={10.0}
        color="#d3e3e9"
      />

      <FluorescentTroffer
        materials={materials}
        position={[13.6, H, -1.0]}
        isOn={lights.corridorMain}
        flicker
        corridorCircuit
        intensity={2.7}
        distance={10.0}
        color="#cde0e4"
      />

      <FluorescentTroffer
        materials={materials}
        position={[17.2, H, 2.8]}
        rotation={[0, Math.PI / 2, 0]}
        isOn={lights.corridorEnd}
        corridorCircuit
        intensity={2.2}
        distance={8.5}
        color="#cbdce0"
      />

      <FluorescentTroffer
        materials={materials}
        position={[5.9, H, 1.9]}
        isOn={lights.utilityCloset}
        intensity={2.2}
        distance={6.0}
        color="#d8e3e6"
      />

      <WallLightSwitch
        materials={materials}
        id="switch-alcove-light"
        label="Bulkhead Alcove Light"
        position={[15.61, 1.28, 1.45]}
        rotation={[0, Math.PI / 2, 0]}
        isOn={lights.corridorEnd}
        onToggle={() => toggleLight('corridorEnd')}
      />

      {/* =================================================================== */}
      {/* PROCEDURAL HALLWAY ANOMALIES (EMERGENCY LIGHTS & SHADOW FIGURES)    */}
      {/* =================================================================== */}

      <HallwayEmergencySystem
        materials={materials}
        corridorLightsOn={lights.corridorMain}
        alcoveLightOn={lights.corridorEnd}
      />

      <CorridorShadowAnomalies />

      {/* =================================================================== */}
      {/* PHASE 4: INTERCONNECTED FLOOR 14 WINGS (ZONES 3 THROUGH 8B)         */}
      {/* =================================================================== */}

      <EastPublicWing
        kit={kit}
        lights={lights}
        toggleLight={toggleLight}
        openMemo={openMemo}
        setStatusBanner={setStatusBanner}
      />

      <CentralOfficeWing
        kit={kit}
        lights={lights}
        doors={doors}
        toggleLight={toggleLight}
        toggleDoor={toggleDoor}
        setStatusBanner={setStatusBanner}
      />

      <WestContainmentWing
        kit={kit}
        lights={lights}
        doors={doors}
        toggleLight={toggleLight}
        toggleDoor={toggleDoor}
        setStatusBanner={setStatusBanner}
        recordAnomalyObservation={recordAnomalyObservation}
      />
    </group>
  );
}
