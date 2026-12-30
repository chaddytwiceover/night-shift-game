# NIGHT SHIFT: The Last Employee — Implementation Status

**Active Milestone**: Phases 0, 1, 2, 3 & 4 Complete (Foundation + First-Person Controller + Parametric Architecture + Procedural Prop Library + Full 8-Zone Floor 14 Corporate Environment)  
**Next Planned Milestone**: Phase 5 — Core Security Gameplay (Interactive Security Terminal, Duty Checklist, Patrols & Incident Reporting)

---

## Phase Checklist

### Phase 0: Technical Foundation — COMPLETE
- [x] Core dependencies configured (`three`, `@react-three/fiber`, `@react-three/rapier`, `zustand`, TypeScript, Tailwind CSS)
- [x] Application metadata (`metadata.json`) and institutional typography (`Barlow Condensed`, `Public Sans`, `IBM Plex Mono`) configured
- [x] Software-WebGL renderer detector (`src/utils/webgl.ts`) scaling rendering cost without altering scene content or layout
- [x] Native IndexedDB persistence layer (`src/services/storage.ts`) with `saves`, `settings`, and `meta` stores plus safe fallback
- [x] Procedural Web Audio API sound synthesizer (`src/services/audio.ts`) with master gain, room tone, fluorescent hum, dual-surface footsteps, switches, doors, paper, and exertion cues
- [x] Decoupled Zustand state architecture (`src/state/useGameStore.ts`) covering session mode, settings, player state, world toggles, shift clock, memos, and live telemetry
- [x] Procedural Canvas2D PBR texture generator (`src/three/textures.ts`) with strict `SRGBColorSpace` for albedo/emissive maps, linear space for bump/roughness data maps, max anisotropy, and disposal hooks
- [x] Shared PBR material library (`src/three/materials.ts`) and procedural `RoomEnvironment` IBL reflection setup
- [x] WebGL error boundary and `webglcontextlost` / `webglcontextrestored` safety handling
- [x] Real-time performance telemetry overlay (`P`) measuring actual FPS, frame time (ms), draw calls, triangles, geometries, and textures from `renderer.info`

### Phase 1: First-Person Controller & Atmospheric Slice — COMPLETE
- [x] Rapier physics world with dynamic capsule player controller (`src/scene/FirstPersonController.tsx`)
- [x] Pointer Lock camera look with clamped pitch (`±85°`), configurable sensitivity, and Invert Y
- [x] Weighted WASD ground movement, smooth crouch (`C` / `Ctrl`) with upward Rapier ceiling-clearance raycast, and stamina-limited sprint (`Shift`) with exhaustion recovery
- [x] Frame-rate independent sinusoidal head-bob (configurable intensity) and sprint FOV widening
- [x] Handheld flashlight (`F`) with smooth inertia follow lag, spotlight falloff, shadow casting (hardware GPU), and click audio
- [x] Throttled center-screen interaction raycaster (`2.45m` range) driving contextual `[E]` prompts
- [x] Atmospheric playable **Security Office & East Test Corridor Slice**:
  - [x] Multi-part Security Desk, 3× CRT Monitor Bank, Articulated Desk Lamp (interactive), Swivel Chair, Filing Cabinet, Corkboard, Meridian Plaque, Ceiling Vent, Clock, Mug, Wastebasket
  - [x] Observation glass partition overlooking East Corridor
  - [x] Functional hinged Security Door with synchronized kinematic Rapier collider and open/close animation
  - [x] Interactive wall light switches (Security Office overhead & East Corridor fluorescent bays)
  - [x] Low-clearance overhead HVAC maintenance duct (`1.38m` clear) to validate crouch traversal and standing clearance check
  - [x] Interactive Shift Handover Memo clipboard with readable document modal
  - [x] Interactive Security Dispatch Radio (`[E]` at desk or `R` shortcut) backed by server-side `gemini-helium` dialogue + `gemini-3.8-flash-tts` spoken audio routed through Web Audio VHF radio DSP + live patrol subtitles
  - [x] Locked far-corridor bulkhead doors marking the Phase 2/4 expansion boundary
- [x] Dual-thumb mobile & tablet touch controls (`src/components/TouchControls.tsx`, `src/input/touchInput.ts`) with virtual analog joystick, drag-to-look surface, >= 48px tactile action buttons, safe-area layout, mobile DPR scaling, and auto-detection + Settings toggle
- [x] Title/Resume briefing screen, Pause & Settings modal with live persistence to IndexedDB, Save Now, and Reset Position

### Phase 2: Parametric Procedural Architecture Library — COMPLETE
- [x] Shared architecture geometry pool (`src/three/geometryPool.ts`) with world-space UV-scaled `BoxGeometry`/`PlaneGeometry` caching, shared unit trim primitives, and deterministic GPU disposal
- [x] Expanded procedural PBR material & texture library (`src/three/textures.ts`, `src/three/materials.ts`) with poured concrete, restroom/utility ceramic tile, accent slate drywall, frosted glass, corridor chair rail, venetian blinds, and Floor 14 nocturnal city skyline backdrop
- [x] Reusable parametric architecture library (`src/scene/architecture/`):
  - [x] `WallModule` & `WallWithDoorway` (world-UV spans, rubber baseboards, ceiling shadow crown trim, corridor chair rails, automatic pier/header openings)
  - [x] `FloorModule` & `ThresholdStrip` (carpet, terrazzo corridor tile, utility/restroom ceramic tile, concrete, brushed aluminum transitions)
  - [x] `SuspendedCeilingModule` (world-UV acoustic slab + single-draw-call `InstancedMesh` 3D aluminum T-bar ceiling grid runners)
  - [x] `DoorFrameModule` (hollow-metal steel jambs, overhead lintel, door-stop rebates, dual-face casing trim, floor threshold)
  - [x] `FunctionalDoorModule` & `DoubleFireDoorModule` (multi-variant `wood-vision`, `wood-solid`, and `steel-fire` doors with world-space synchronized kinematic Rapier bodies, barrel hinges, kickplates, mortise plates, and levers/crash bars)
  - [x] `GlassPartitionModule` (half-wall observation glass & full-height clear/frosted storefront partitions with aluminum mullions and transoms)
  - [x] `ExteriorWindowModule` (recessed Floor 14 exterior curtain-wall window bays with laminate sill, mullions, `InstancedMesh` venetian blinds, reflective glass, and midnight skyline backdrop)
  - [x] `HallwayModule` suite (`CorridorStraightModule`, `CorridorCornerModule`, `CorridorTJunctionModule`, `StructuralColumn`, `OverheadDuctClearanceModule`)
- [x] Playable Floor 14 slice (`src/scene/SecuritySliceEnvironment.tsx`) rebuilt 100% with Phase 2 modules, showcasing Floor 14 night windows in the Security Office & East Corridor, full-height frosted storefront glazing in the East Alcove, structural pilasters, instanced 3D ceiling T-bars, and an interactive **Electrical Closet 14-U** with an outward-swinging solid wood door and interior light switch

### Phase 3: Procedural Furniture, Electronics & Environmental Prop Library — COMPLETE
- [x] Expanded procedural PBR textures & materials (`src/three/textures.ts`, `src/three/materials.ts`) for woven acoustic cubicle fabric (+ bump), corrugated Meridian archive banker boxes, Floor 14 dry-erase patrol whiteboard, grooved felt suite directory board, Meridian MFP-4400 copier backlit LCD faceplate, early-2000s actuarial spreadsheet CRT display, stamped steel locker doors, translucent water bottle polycarbonate, and instanced paper/binder surfaces
- [x] Reusable multi-part procedural furniture library (`src/scene/props/FurnitureLibrary.tsx`):
  - [x] `CubiclePartitionModule` (acoustic panels, anodized aluminum cap rails/posts, base raceway, oak L-worksurface, overhead flipper bin, rolling pedestal)
  - [x] `ConferenceTableModule` (beveled oak tabletop, aluminum reveal apron, recessed cable trough with hatches, dual steel pedestal bases)
  - [x] `ArchiveRackModule` (slotted steel shelving bay with built-in GPU-instanced Meridian archive banker boxes + lids)
  - [x] `ReceptionCounterModule` (stepped visitor transaction ledge, clerk desk, oak fascia with aluminum reveals, front Meridian emblem)
  - [x] `EmployeeLockerBankModule` (configurable N-bay steel locker bank with louvered doors, handles, and hasps)
  - [x] `WaterCoolerModule` (enamel dispenser body, drip tray, hot/cold paddles, cup dispenser tube, translucent 5-gallon water jug)
- [x] Reusable procedural electronics & signage library (`src/scene/props/ElectronicsLibrary.tsx`):
  - [x] `DesktopTowerPc` & `WorkstationMonitorSet` (beige mid-tower ATX PC + standalone corporate CRT workstation)
  - [x] `OfficeTelephone` (interactive `[E]` Meridian Ext. 408 PBX desk telephone with Web Audio dial-tone line check)
  - [x] `OfficePrinterCopier` (interactive `[E]` Meridian MFP-4400 freestanding laser copier with Web Audio spooler check)
  - [x] `WhiteboardModule` & `WallDirectoryBoard` (Floor 14 patrol whiteboard with markers/eraser + glass-fronted suite directory)
- [x] GPU-instanced environmental clutter systems (`src/scene/props/InstancedProps.tsx`):
  - [x] `InstancedBankerBoxes`, `InstancedPaperStacks`, and `InstancedBinders` with per-instance color tinting and bounding-sphere calculation
- [x] Additional atmospheric enhancements integrated on Floor 14: streaming low-latency dual-TTS radio/PA intercom, flickering emergency floodlights & crimson bulkhead strobe beacon, and shifting corridor shadow figures
- [x] Floor 14 playable slice (`src/scene/SecuritySliceEnvironment.tsx`) dressed with the Phase 3 furniture, electronics, and instanced batches across Security Office 14-A, Electrical Closet 14-U, East Corridor, and the East Bulkhead Alcove

### Phase 4: Complete Interconnected 8-Zone Floor 14 Corporate Environment — COMPLETE
- [x] Upgraded the East Wing Fire Bulkhead (`FunctionalDoubleFireDoorModule`) into twin animated kinematic steel fire doors openable directly with `[E]` or touch interact
- [x] Expanded world state (`ZoneId`, `WorldLightsState`, `WorldDoorsState`), acoustic floor detection (`carpet` vs `tile`), and backwards-compatible IndexedDB save loading across all 12 Floor 14 sub-zones
- [x] Built modular procedural Floor 14 wing props (`src/scene/props/Floor14WingProps.tsx`): diegetic Canvas2D `WallSignagePlaque`, `ElevatorBankModule`, `RestroomFixturesModule`, `VisitorSignInLogbook`, `GlycolChillerPipework`, and `Suite1408VaultInterior`
- [x] Built **East Public Wing** (`src/scene/wings/EastPublicWing.tsx`): Zone 3 **Elevator & Stairwell Lobby** (twin cars A & B with after-hours lockout, locked Stairwell B exit, wall directory, fluorescent switch) and Zone 4 **Meridian Reception Lobby (Suite 1400)** (midnight skyline curtain walls, reception counter, interactive Evening Sign-Out Register with frost-ringed `02:14` M. Hale entry, lounge seating, wall switch)
- [x] Built **Central Office Wing** (`src/scene/wings/CentralOfficeWing.tsx`): **Central Patrol Corridor**, Zone 5 **Open Cubicle Office (Suite 1402)** (6 back-to-back acoustic cubicles with workstations, PCs, copier, water cooler, dual North/South light switches), Zone 6 **Executive Conference Room (Suite 1404)** (glass storefront, functional wood-vision door, boardroom table, whiteboard, speakerphone, light switch), and Zone 7 **Floor 14 Restrooms (14-R)** (3 institutional stalls, twin vanity sinks, reflective mirror, hand dryer, light switch)
- [x] Built **West Containment Wing** (`src/scene/wings/WestContainmentWing.tsx`): Zone 8A **Maintenance & Glycol Chiller Wing (14-M)** (concrete industrial bays, frost-rimmed glycol pipework, condenser cabinet, breaker panels, hazard signage) and Zone 8B **Suite 1408 Sub-Zero Microfilm Cold-Storage Vault** (heavy outward-swinging steel vault door, cryo-evaporator compressor, 4 archive racks, dendritic hoarfrost floor decals, drifting low cold mist, and interactive frosted Extension 406 wall phone)
- [x] Connected live spatial thermal field (`CorridorThermalController`) so entering Suite 1408 drops temperature to `~21°F · FROST` with full screen frost rime, camera-space breath vapor, cold bleed into Maintenance when open, and updated Supervisor Kellerman AI radio prompt + contextual Suite 1408 quick report

### Phases 5–9: Planned (Not Started)
- [ ] **Phase 5**: Core Security Gameplay (Interactive Security Terminal, Duty Checklist, Patrols, Incident Reporting, Evidence Journal)
- [ ] **Phase 6**: Seeded Anomaly Director & 10 Authored Psychological Anomalies
- [ ] **Phase 7**: Supervisor Communications, Consequential Decisions & 3 Endings (expanding the Gemini voiced radio system to react to anomalies and player disobedience)
- [ ] **Phase 8**: Visual Lighting Pass & Spatial Audio Refinement
- [ ] **Phase 9**: Performance Optimization, Instancing Audit & Final QA

---

## Validation & Performance Notes

- **Build & Type Check**: Verified via `npm run build` (`vite build`) and `npm run lint` (`tsc --noEmit`).
- **Performance Measurement Policy**: No fabricated FPS claims are recorded here. Live desktop metrics (FPS, frame time in ms, WebGL draw calls, rendered triangles, active geometries/textures, and detected renderer tier) are measured directly in-browser via the toggleable Performance Telemetry overlay (`P` key) backed by `performance.now()` and `renderer.info`.
- **Known Limitations (Expected at Phase 4)**:
  - The Security Desk CRT monitor station displays a live procedural schematic preview and acknowledges Phase 5 interactive terminal, patrol checklist, and incident logging integration.
  - Voiced radio and PA transmissions require a configured server-side `GEMINI_API_KEY`; all core movement, 8-zone Floor 14 exploration, doors, lighting switches, memos, Suite 1408 thermal frost effects, and local saves work with zero API calls.
  - Full seeded anomaly director and ending branches are scheduled for Phases 6–7.
