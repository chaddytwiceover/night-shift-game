import { useMemo } from 'react';
import { audioEngine } from '../../services/audio';
import {
  CHILLER_LOG_MEMO,
  useGameStore,
  VAULT_CLIPBOARD_MEMO,
} from '../../state/useGameStore';
import { countCoreEvidence } from '../../story/storyData';
import type { WorldDoorsState, WorldLightsState } from '../../types/game';
import {
  FLOOR_HEIGHT,
  FloorModule,
  FunctionalDoorModule,
  SuspendedCeilingModule,
  WallModule,
  WallWithDoorway,
  type ArchitectureKit,
} from '../architecture';
import {
  ArchiveRackModule,
  CeilingVent,
  CryoChillerMasterValve,
  EmployeeLockerBankModule,
  ExitSign,
  FireExtinguisherCabinet,
  FluorescentTroffer,
  GlycolChillerPipework,
  InstancedBankerBoxes,
  LowUtilityPipeBridge,
  SecurityDomeCamera,
  StoryDocumentProp,
  Suite1408VaultInterior,
  ToppledArchiveRack,
  WallLightSwitch,
  WallSignagePlaque,
  type BankerBoxInstance,
} from '../props';

export interface WestContainmentWingProps {
  kit: ArchitectureKit;
  lights: WorldLightsState;
  doors: WorldDoorsState;
  toggleLight: (key: keyof WorldLightsState) => void;
  toggleDoor: (key: keyof WorldDoorsState) => void;
  setStatusBanner: (msg: string | null) => void;
  recordAnomalyObservation: (summary: string) => void;
}

const MAINTENANCE_BOXES: BankerBoxInstance[] = [
  { position: [-6.45, 0, 14.95], rotationY: 0.08, shade: 0.88 },
  { position: [-6.44, 0.295, 14.96], rotationY: -0.05, shade: 0.82 },
  { position: [-5.96, 0, 15.05], rotationY: 0.16, shade: 0.9 },
  // Frost-rimed archive carton left just inside Suite 1408 threshold
  { position: [-5.35, 0, 17.25], rotationY: 0.24, shade: 0.84 },
];

/**
 * Zone 8A — Maintenance & Glycol Chiller Wing (14-M: x -7.6..0.8, z 10.1..15.9)
 * Zone 8B — Suite 1408 Sub-Zero Microfilm Cold-Storage Vault (x -7.6..0.8, z 15.9..21.5).
 */
export function WestContainmentWing({
  kit,
  lights,
  doors,
  toggleLight,
  toggleDoor,
  recordAnomalyObservation,
}: WestContainmentWingProps) {
  const { materials } = kit;
  const H = FLOOR_HEIGHT;

  const world = useGameStore((s) => s.world);
  const story = world.story;
  const readMemos = world.readMemos;
  const openMemo = useGameStore((s) => s.openMemo);
  const playPbxVoicemail = useGameStore((s) => s.playPbxVoicemail);
  const shutdownCryoChiller = useGameStore((s) => s.shutdownCryoChiller);

  const coreEvidenceCount = countCoreEvidence(world);
  const maintenanceLocked = !doors.maintenanceDoorOpen && story.act < 2;
  const vault1408Locked =
    !doors.vault1408DoorOpen && (story.act < 2 || coreEvidenceCount < 3);

  const chillerLogCollected = readMemos.includes(CHILLER_LOG_MEMO.id);
  const vaultClipboardCollected = readMemos.includes(VAULT_CLIPBOARD_MEMO.id);

  const handleInspectExt406Phone = useMemo(
    () => () => {
      audioEngine.playShadowDreadSting(0.75, 0);
      recordAnomalyObservation(
        'Iced-over Extension 406 wall phone inside Suite 1408 cold vault — handset frozen off-hook at 02:14 AM',
      );
      playPbxVoicemail('vm-406-final');
    },
    [playPbxVoicemail, recordAnomalyObservation],
  );

  return (
    <group>
      {/* =================================================================== */}
      {/* ZONE 8A: MAINTENANCE & GLYCOL CHILLER WING — 14-M                   */}
      {/* =================================================================== */}

      <FloorModule
        kit={kit}
        position={[-3.4, 0, 13.0]}
        width={8.4}
        depth={5.8}
        surface="concrete"
      />
      <SuspendedCeilingModule
        kit={kit}
        position={[-3.4, H, 13.0]}
        width={8.4}
        depth={5.8}
        showPhysicalGrid={false}
      />

      {/* Maintenance Perimeter Concrete Walls */}
      <WallModule
        kit={kit}
        position={[-3.4, 0, 10.1]}
        length={8.5}
        finish="concrete"
        baseboardSides={['front']}
      />
      <WallModule
        kit={kit}
        position={[-7.6, 0, 13.0]}
        length={5.9}
        rotationY={Math.PI / 2}
        finish="concrete"
        baseboardSides={['front']}
      />

      {/* East Fire Doorway connecting Central Patrol Corridor to Maintenance Wing (x = 0.8) */}
      <WallWithDoorway
        kit={kit}
        position={[0.8, 0, 11.5]}
        length={2.8}
        rotationY={-Math.PI / 2}
        doorOffset={0}
        doorWidth={1.12}
        finish="concrete"
        baseboardSides={['front', 'back']}
      />
      <FunctionalDoorModule
        kit={kit}
        id="maintenance-wing-door"
        label="Maintenance Wing Door (14-M)"
        position={[0.8, 0, 11.5]}
        rotationY={-Math.PI / 2}
        clearWidth={1.12}
        variant="steel-fire"
        hingeSide="left"
        swingDirection={-1}
        isOpen={doors.maintenanceDoorOpen}
        isLocked={maintenanceLocked}
        lockedActionText="Magnetic Latch Locked (Complete Act I)"
        onToggle={() => toggleDoor('maintenanceDoorOpen')}
        onLockedAttempt={() => toggleDoor('maintenanceDoorOpen')}
      />

      {/* Heavy Concrete Bulkhead & Frost-Rimmed Steel Vault Door into Suite 1408 (z = 15.9) */}
      <WallWithDoorway
        kit={kit}
        position={[-3.4, 0, 15.9]}
        length={8.4}
        thickness={0.26}
        doorOffset={0}
        doorWidth={1.22}
        doorHeight={2.24}
        finish="concrete"
        baseboardSides={['front', 'back']}
      />
      <FunctionalDoorModule
        kit={kit}
        id="suite-1408-vault-door"
        label="Suite 1408 Cold-Storage Vault Door"
        position={[-3.4, 0, 15.9]}
        rotationY={0}
        clearWidth={1.22}
        clearHeight={2.24}
        wallThickness={0.26}
        variant="steel-fire"
        hingeSide="left"
        swingDirection={1}
        isOpen={doors.vault1408DoorOpen}
        isLocked={vault1408Locked}
        lockedActionText={
          story.act < 2
            ? 'Time-Lock Sealed (Complete Act I)'
            : `Time-Lock Sealed (${coreEvidenceCount}/3 Evidence Leads)`
        }
        onToggle={() => toggleDoor('vault1408DoorOpen')}
        onLockedAttempt={() => toggleDoor('vault1408DoorOpen')}
      />

      {/* Maintenance Wing Mechanical Equipment, Signage & Breakers */}
      <GlycolChillerPipework materials={materials} position={[-3.4, 0, 13.0]} />

      {/* Low-Clearance Industrial Glycol Pipe Bridge (1.36m => must crouch into 14-M core & Vault 1408) */}
      <LowUtilityPipeBridge
        materials={materials}
        position={[-2.15, 0, 13.0]}
        rotationY={0}
        spanWidth={5.65}
        bridgeDepth={0.72}
        clearanceHeight={1.36}
      />

      <EmployeeLockerBankModule
        materials={materials}
        position={[-1.0, 0, 10.48]}
        rotation={[0, 0, 0]}
        bays={4}
      />
      <ArchiveRackModule
        materials={materials}
        position={[-3.2, 0, 10.48]}
        rotation={[0, 0, 0]}
        width={1.34}
        height={2.05}
        depth={0.48}
        tiers={4}
        boxDensity={0.7}
        seed={1414}
      />
      <FireExtinguisherCabinet
        materials={materials}
        position={[0.68, 1.24, 14.3]}
        rotation={[0, -Math.PI / 2, 0]}
      />

      {/* Industrial High-Voltage Breaker Cabinet along East wall */}
      <group position={[0.64, 1.52, 13.45]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh scale={[0.72, 0.96, 0.1]} geometry={kit.geo.unitBox} material={materials.darkSteel} castShadow />
        <mesh position={[0, 0, 0.054]} scale={[0.62, 0.84, 0.014]} geometry={kit.geo.unitBox} material={materials.darkLaminate} />
        <mesh position={[0, 0.34, 0.064]} scale={[0.38, 0.06, 0.008]} geometry={kit.geo.unitBox} material={materials.hazardBeam} />
      </group>

      {/* Suite 1408 Warning & Cryo Plaques flanking the Vault Doorway */}
      <WallSignagePlaque
        materials={materials}
        position={[-1.95, 1.66, 15.74]}
        rotation={[0, Math.PI, 0]}
        title="SUITE 1408 · COLD ARCHIVE"
        subtitle="SUB-ZERO MICROFILM VAULT (-18°C)"
        code="1408"
        accent="cryo"
        width={0.96}
        height={0.28}
      />
      <WallSignagePlaque
        materials={materials}
        position={[-4.85, 1.66, 15.74]}
        rotation={[0, Math.PI, 0]}
        title="CAUTION: THERMAL LOCKOUT"
        subtitle="VERIFY DOOR PROP · EXT. 406 INSIDE"
        accent="hazard"
        width={0.92}
        height={0.26}
      />

      {/* Interactive Glycol Cryo-Chiller Master Shutoff Valve (14-M Bulkhead) */}
      <CryoChillerMasterValve
        materials={materials}
        position={[-5.68, 1.24, 15.76]}
        rotation={[0, Math.PI, 0]}
        isShutdown={story.chillerShutdown}
        canShutdown={story.act === 3}
        onShutdown={shutdownCryoChiller}
      />

      {/* Glycol Chiller Service Sheet resting atop Maintenance archive stack */}
      <StoryDocumentProp
        materials={materials}
        id={CHILLER_LOG_MEMO.id}
        label="Glycol Chiller Service Sheet (14-M)"
        actionText="Read Chiller Service Log"
        variant="chiller"
        position={[-6.44, 0.595, 14.96]}
        rotation={[0, 0.42, 0]}
        isCollected={chillerLogCollected}
        onRead={() => openMemo(CHILLER_LOG_MEMO)}
      />

      <WallLightSwitch
        materials={materials}
        id="switch-maintenance-wing"
        label="Maintenance Wing Fluorescents"
        position={[0.68, 1.28, 12.35]}
        rotation={[0, -Math.PI / 2, 0]}
        isOn={lights.maintenance}
        onToggle={() => toggleLight('maintenance')}
      />

      <ExitSign
        materials={materials}
        position={[-3.4, 2.52, 15.42]}
        rotation={[0, Math.PI, 0]}
        withSpillLight
      />
      <SecurityDomeCamera materials={materials} position={[-0.6, H, 11.5]} />
      <CeilingVent materials={materials} position={[-3.4, H, 13.0]} />

      {/* Maintenance Fluorescent Bank (starts OFF; crimson ExitSign + glycol chill spill) */}
      <FluorescentTroffer
        position={[-1.8, H, 13.0]}
        isOn={lights.maintenance}
        flicker
        intensity={3.6}
        distance={10.5}
        color="#c6dae0"
        lightOffset={[-1.7, -0.22, 0]}
      />
      <FluorescentTroffer
        position={[-5.2, H, 13.0]}
        isOn={lights.maintenance}
        color="#c4d8de"
        emitLight={false}
      />

      {/* =================================================================== */}
      {/* ZONE 8B: SUITE 1408 SUB-ZERO MICROFILM COLD-STORAGE VAULT           */}
      {/* =================================================================== */}

      <FloorModule
        kit={kit}
        position={[-3.4, 0, 18.7]}
        width={8.4}
        depth={5.6}
        surface="concrete"
      />
      <SuspendedCeilingModule
        kit={kit}
        position={[-3.4, H, 18.7]}
        width={8.4}
        depth={5.6}
        showPhysicalGrid={false}
      />

      {/* Vault West & South Concrete Walls (North z=15.9 above, East x=0.8 owned by Open Office) */}
      <WallModule
        kit={kit}
        position={[-7.6, 0, 18.7]}
        length={5.7}
        rotationY={Math.PI / 2}
        finish="concrete"
        baseboardSides={['front']}
      />
      <WallModule
        kit={kit}
        position={[-3.4, 0, 21.5]}
        length={8.5}
        rotationY={Math.PI}
        finish="concrete"
        baseboardSides={['front']}
      />

      {/* Four Heavy Microfilm Cold-Storage Archive Racks lining East & West Walls */}
      <ArchiveRackModule
        materials={materials}
        position={[-7.18, 0, 17.55]}
        rotation={[0, Math.PI / 2, 0]}
        width={1.68}
        height={2.2}
        depth={0.5}
        tiers={4}
        boxDensity={0.86}
        seed={14081}
      />
      <ArchiveRackModule
        materials={materials}
        position={[-7.18, 0, 19.85]}
        rotation={[0, Math.PI / 2, 0]}
        width={1.68}
        height={2.2}
        depth={0.5}
        tiers={4}
        boxDensity={0.82}
        seed={14082}
      />
      <ArchiveRackModule
        materials={materials}
        position={[0.38, 0, 17.55]}
        rotation={[0, -Math.PI / 2, 0]}
        width={1.68}
        height={2.2}
        depth={0.5}
        tiers={4}
        boxDensity={0.84}
        seed={14083}
      />
      <ArchiveRackModule
        materials={materials}
        position={[0.38, 0, 19.85]}
        rotation={[0, -Math.PI / 2, 0]}
        width={1.68}
        height={2.2}
        depth={0.5}
        tiers={4}
        boxDensity={0.78}
        seed={14084}
      />

      {/* Cryo-Evaporator, Dendritic Floor Hoarfrost, Drifting Cold Mist & Iced Ext. 406 Phone */}
      <Suite1408VaultInterior
        materials={materials}
        position={[-3.4, 0, 18.7]}
        onInspectExt406Phone={handleInspectExt406Phone}
      />

      <WallSignagePlaque
        materials={materials}
        position={[-2.25, 1.88, 16.05]}
        title="EMERGENCY LINE · EXT. 406"
        subtitle="INTERNAL SECURITY DESK ONLY"
        accent="cryo"
        width={0.62}
        height={0.2}
      />

      {/* Marcus Hale's Frozen Patrol Clipboard inside Suite 1408 threshold */}
      <StoryDocumentProp
        materials={materials}
        id={VAULT_CLIPBOARD_MEMO.id}
        label="Frozen Patrol Clipboard (#407 · Suite 1408)"
        actionText="Inspect Hale's Frozen Clipboard"
        variant="clipboard"
        position={[-5.35, 0.3, 17.25]}
        rotation={[0, -0.58, 0]}
        isCollected={vaultClipboardCollected}
        onRead={() => openMemo(VAULT_CLIPBOARD_MEMO)}
      />

      {/* Toppled Frosted Archive Shelving narrowing Suite 1408 cold concrete slab */}
      <ToppledArchiveRack
        materials={materials}
        position={[-1.65, 0, 18.65]}
        rotationY={-0.45}
      />

      <InstancedBankerBoxes materials={materials} items={MAINTENANCE_BOXES} withColliders />
    </group>
  );
}
