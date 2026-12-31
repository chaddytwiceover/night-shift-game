# NIGHT SHIFT: The Last Employee — Procedural Asset Catalog

All visual textures, 3D geometries, materials, and Web Audio sound effects are generated procedurally in TypeScript, except for the seven authored office models listed in section 3. Every 3D prop uses composite multi-part geometry (`THREE.Group`, 3–12+ parts) with bottom-center grounding and simplified Rapier collision shapes.

---

## 1. Procedural Texture & Material Registry

| Asset ID | Type | Resolution | Maps / Color Space | Status |
| :--- | :--- | :--- | :--- | :--- |
| `tex_carpet_office` | Commercial Loop-Pile Carpet | 512×512 | Albedo (`sRGB`) + Bump (`Linear`), tiled | **Phase 0 Implemented** |
| `tex_tile_corridor` | Institutional Vinyl/Terrazzo Tile | 512×512 | Albedo (`sRGB`) + Bump (`Linear`), tiled | **Phase 0 Implemented** |
| `tex_drywall_putty` | Painted Institutional Drywall | 512×512 | Albedo (`sRGB`) + Bump (`Linear`), stipple + subtle wear | **Phase 0 Implemented** |
| `tex_ceiling_grid` | 2×4 Suspended Acoustic Ceiling | 512×512 | Albedo (`sRGB`) + Bump (`Linear`), pinhole speckle & T-grid | **Phase 0 Implemented** |
| `tex_wood_veneer` | Aged Corporate Oak Laminate | 512×512 | Albedo (`sRGB`) + Bump (`Linear`), procedural wood grain | **Phase 0 Implemented** |
| `tex_metal_brushed` | Brushed Dark Steel / Anodized Trim | 256×256 | Albedo (`sRGB`) + Roughness (`Linear`) | **Phase 0 Implemented** |
| `tex_plaque_meridian` | Meridian Floor 14 Security Plaque | 512×256 | Canvas2D Signage (`sRGB`) | **Phase 0 Implemented** |
| `tex_crt_terminal` | Meridian SEC-OS v2.1 CRT Display | 512×384 | Canvas2D Phosphor Emissive Map (`sRGB`) | **Phase 0 Implemented** |
| `tex_exit_sign` | Illuminated Emergency EXIT Face | 256×128 | Canvas2D Emissive Map (`sRGB`) | **Phase 0 Implemented** |
| `tex_corkboard` | Pinned Shift Notice Corkboard | 512×384 | Canvas2D Albedo (`sRGB`) | **Phase 0 Implemented** |
| `tex_hazard_stripe` | Maintenance Clearance Caution Strip | 256×64 | Canvas2D Albedo (`sRGB`) | **Phase 0 Implemented** |
| `tex_memo_sheet` | Typed Night Handover Memo | 256×320 | Canvas2D Albedo (`sRGB`) | **Phase 0 Implemented** |
| `tex_concrete_arch` | Poured Architectural Concrete & Formwork | 512×512 | Albedo (`sRGB`) + Bump (`Linear`), world-UV tiled | **Phase 2 Implemented** |
| `tex_tile_restroom` | Institutional Utility / Restroom Ceramic Tile | 512×512 | Albedo (`sRGB`) + Bump (`Linear`), world-UV tiled | **Phase 2 Implemented** |
| `tex_night_skyline` | Floor 14 Midnight High-Rise Skyline & Rain Streaks | 512×512 | Canvas2D Emissive Backdrop (`sRGB`) | **Phase 2 Implemented** |
| `tex_cubicle_fabric` | Woven Acoustic Cubicle Panel Fabric | 512×512 | Albedo (`sRGB`) + Bump (`Linear`), tiled | **Phase 3 Implemented** |
| `tex_banker_box` | Corrugated Meridian Archive Banker Box Stencil | 512×512 | Canvas2D Albedo (`sRGB`) | **Phase 3 Implemented** |
| `tex_whiteboard_f14` | Floor 14 Patrol Matrix Dry-Erase Whiteboard | 512×384 | Canvas2D Glossy Melamine (`sRGB`) | **Phase 3 Implemented** |
| `tex_directory_f14` | Floor 14 Grooved Felt Suite Directory Board | 512×512 | Canvas2D Albedo (`sRGB`) | **Phase 3 Implemented** |
| `tex_printer_panel` | Meridian MFP-4400 Backlit LCD & Keypad Faceplate | 256×128 | Canvas2D Albedo + Emissive (`sRGB`) | **Phase 3 Implemented** |
| `tex_workstation_xls` | Early-2000s Actuarial Ledger CRT Display | 512×384 | Canvas2D Emissive (`sRGB`) | **Phase 3 Implemented** |
| `tex_locker_louvers` | Stamped Institutional Steel Locker Door Louvers | 256×512 | Canvas2D Albedo (`sRGB`) | **Phase 3 Implemented** |
| `tex_painted_steel_wear` | Powder-Coat Orange-Peel & Handling Scuffs | 256×256 | Bump + Roughness (`Linear`), shared across V0.1/V0.3 GLBs | **V0.3 Aesthetics Implemented** |
| `tex_aged_polymer` | Molded Early-2000s ABS Grain & Finger-Oil Sheen | 256×256 | Bump + Roughness (`Linear`), shared across V0.1/V0.3 GLBs | **V0.3 Aesthetics Implemented** |
| `tex_laminate_grain` | Institutional Melamine Desktop Speckle | 256×256 | Bump (`Linear`), tiled | **V0.3 Aesthetics Implemented** |
| `tex_radio_faceplate` | Meridian Security VHF Ch. 04 Backlit Amber LCD | 256×96 | Canvas2D Albedo + Emissive (`sRGB`) | **V0.3 Aesthetics Implemented** |
| `tex_scanner_faceplate` | Meridian SEC-CHECK Floor 14 Patrol Plate | 256×128 | Canvas2D Brushed Aluminum (`sRGB`) | **V0.3 Aesthetics Implemented** |
| `tex_hoarfrost_bump` | Suite 1408 Crystalline Hoarfrost Rime | 256×256 | Bump (`Linear`), ready for V0.5 variants | **V0.3 Aesthetics Implemented** |

---

## 2. Procedural Architecture Modules

| Component | Description & Parts | Collision Strategy | Phase | Status |
| :--- | :--- | :--- | :--- | :--- |
| `WallModule` & `WallWithDoorway` | World-UV drywall/accent/concrete spans, cove baseboards, crown reveal trim, corridor chair rails, automatic pier/header doorway partitioning | Static Rapier `CuboidCollider` per solid span | Phase 2 | **Implemented** |
| `FloorModule` & `ThresholdStrip` | World-UV carpet, terrazzo tile, ceramic utility tile & concrete slabs (`y = 0`) + brushed aluminum floor transitions | Static Rapier `CuboidCollider` | Phase 2 | **Implemented** |
| `SuspendedCeilingModule` | World-UV 2×4 acoustic ceiling slab (`y = 2.85m`) + single-draw-call `InstancedMesh` physical 3D aluminum T-bar runners | Static Rapier `CuboidCollider` | Phase 2 | **Implemented** |
| `DoorFrameModule` | Hollow-metal steel jambs, overhead lintel, recessed door-stop rebates, dual-face casing trim, brushed aluminum threshold | Visual perimeter (paired with wall piers) | Phase 2 | **Implemented** |
| `FunctionalDoorModule` | Multi-variant (`wood-vision`, `wood-solid`, `steel-fire`) rotating leaf with kickplates, 3 barrel hinges, mortise latch, vision lite, lever handles / crash bar | World-space kinematic Rapier `RigidBody` synchronized with hinge angle | Phase 2 | **Implemented** |
| `DoubleFireDoorModule` | Twin steel fire bulkhead leaves, double hollow-metal frame, twin vision lites, crash push bars, center astragal | Static Rapier `CuboidCollider` | Phase 2 | **Implemented** |
| `GlassPartitionModule` | Configurable `half-wall` observation glazing & `full-height` storefront partitions (clear or frosted glass, aluminum mullions & transom) | Static Rapier `CuboidCollider` | Phase 2 | **Implemented** |
| `ExteriorWindowModule` | Floor 14 recessed curtain-wall window bay with return jambs, laminate sill, mullions, `InstancedMesh` venetian blinds, reflective glass & nocturnal skyline backdrop | Static Rapier `CuboidCollider` | Phase 2 | **Implemented** |
| `HallwayModule` Suite | `CorridorStraightModule`, `CorridorCornerModule`, `CorridorTJunctionModule`, `StructuralColumn`, `OverheadDuctClearanceModule` (`1.40m` crouch clearance) | Static Rapier `CuboidCollider`s | Phase 2 | **Implemented** |

---

## 3. Authored 3D Asset Collections (V0.1 Office Essentials & V0.3 Security Equipment)

Authored models live in `src/assets/models` and are loaded via `src/scene/props/OfficeModels.tsx`. Every `.glb` uses canonical material slot names from [`tools/blender/palette.json`](tools/blender/palette.json) and [`docs/PROP_AESTHETIC_SPEC.md`](docs/PROP_AESTHETIC_SPEC.md); at runtime `MaterialLibraryProvider` automatically binds shared procedural micro-wear bump & roughness maps (`materials.glbSlotMaterials`) to both V0.1 and V0.3 models.

### V0.1 — Office Essentials (7 Integrated `.glb` Models + Procedural Furniture)

| Component | Parts & Proportions | Collision Strategy | Phase | Status |
| :--- | :--- | :--- | :--- | :--- |
| Security Desk (L-Unit) | Beveled oak top, twin steel drawer pedestals, 6 drawer fronts & pulls, modesty panel | Simplified compound cuboids | Phase 1 / 3 | **Implemented** |
| Swivel Chair | `NS_OfficeChair_02.glb` (retrofitted with `Slate upholstery` & `Powder coated steel` wear) | Single simplified cylinder/box | Phase 1 / 3 | **Implemented** |
| 4-Drawer Filing Cabinet | `NS_FileCabinet_01.glb` (retrofitted with `Office putty` ABS/enamel wear) | Single cuboid | Phase 1 / 3 | **Implemented** |
| `CubiclePartitionModule` | `NS_CubiclePanel_01.glb` ×3 (widened to fit bay), `NS_Desk_02.glb`, `NS_FileCabinet_02.glb`, procedural overhead flipper bin | Simplified compound cuboids | Phase 3 | **Implemented** |
| `ConferenceTableModule` | Beveled veneer tabletop, aluminum apron, recessed center cable trough with hatches, dual steel pedestal bases | Single cuboid | Phase 3 | **Implemented** |
| `ArchiveRackModule` | Slotted steel uprights, multi-tier shelves, rear sway brace, built-in `InstancedMesh` Meridian banker boxes + lids | Single cuboid per bay | Phase 3 | **Implemented** |
| `ReceptionCounterModule` | Stepped transaction ledge, clerk desk, oak fascia with brushed aluminum reveals, front Meridian emblem plaque | Single cuboid | Phase 3 | **Implemented** |
| `EmployeeLockerBankModule` | Configurable N-bay steel locker bank with stamped louver doors, recessed handles, padlock hasps, top cap | Single cuboid | Phase 3 | **Implemented** |
| `WaterCoolerModule` | Enamel dispenser body, drip alcove & grate, hot/cold spigots, cup dispenser tube, translucent 5-gal jug | Single cuboid | Phase 3 | **Implemented** |

### V0.3 — Security Equipment (10 Blender 4.0.2 `.glb` Models)

Generated deterministically via [`tools/blender/nightshift_v03_security.py`](tools/blender/nightshift_v03_security.py) and [`tools/blender/NIGHT_SHIFT_V03_Security_Equipment.ipynb`](tools/blender/NIGHT_SHIFT_V03_Security_Equipment.ipynb).

| Component | Authored Model | Pivot & Budget | Dynamic Runtime Overrides | Status |
| :--- | :--- | :--- | :--- | :--- |
| `CrtMonitorBank` (3×) | `NS_SecurityMonitor_01.glb` + `NS_KeyboardMouse_01.glb` | Bottom-center (`1,014` & `628` tris) | `Emissive CRT phosphor` (`crtMainScreen` / `crtSideScreen`) | **Implemented** |
| `DispatchRadioUnit` (Ch. 04) | `NS_DispatchRadio_01.glb` | Bottom-center (`1,050` tris) | `Emissive amber readout` (`radioReadoutIdle` / `radioReadoutTx`) | **Implemented** |
| `PatrolCheckpointScanner` | `NS_KeycardScanner_01.glb` | Back-center (`414` tris) | `LED indicator amber` → green on `[E]` badge swipe; `Scanner nameplate` | **Implemented** |
| `SecurityDomeCamera` | `NS_DomeCamera_01.glb` | Top-center (`952` tris) | `Smoked dome acrylic` (`MeshPhysical` clearcoat) + `LED indicator red` | **Implemented** |
| `AuxBreakerPanelProp` (14-U) | `NS_BreakerPanel_01.glb` | Back-center (`674` tris) | `LED indicator red/amber` → green + articulated R3F throw lever | **Implemented** |
| `EmergencyFloodUnit` | `NS_EmergencyFlood_01.glb` | Back-center (`956` tris) | `Emissive halogen lens` + `LED indicator red` flicker driver | **Implemented** |
| `BulkheadEmergencyBeacon` | `NS_EmergencyStrobe_01.glb` | Back-center (`656` tris) | `Fluted strobe lens` alarm pulse driver | **Implemented** |
| `ExitSign` | `NS_ExitSign_01.glb` | Top-center (`260` tris) | `Emissive exit face` (`exitSignFace`) + optional crimson spill | **Implemented** |
| `DeskLamp` | `NS_DeskLamp_01.glb` | Bottom-center (`848` tris) | `Emissive tungsten bulb` + warm `PointLight` toggle | **Implemented** |

### V0.4 — Immersion & Obstacles Pack (8 Blender 4.0.2 `.glb` Models)

Generated deterministically via [`tools/blender/nightshift_v04_immersion.py`](tools/blender/nightshift_v04_immersion.py) using canonical `palette.json` slots with automatic runtime micro-wear bindings.

| Component | Authored Model | Pivot & Budget | Dynamic Runtime Overrides | Status |
| :--- | :--- | :--- | :--- | :--- |
| `OfficeTelephone` | `NS_OfficePhone_01.glb` | Bottom-center (`2,294` tris, `96.6 KB`) | `Emissive CRT phosphor` (PBX LCD) + `LED indicator amber` | **Implemented** |
| `OfficePrinterCopier` | `NS_PrinterCopier_01.glb` | Bottom-center (`1,334` tris, `55.2 KB`) | `Scanner nameplate` (`printerPanel`) + resting `memoPaper` sheet | **Implemented** |
| `WaterCoolerModule` | `NS_WaterCooler_01.glb` | Bottom-center (`2,064` tris, `78.7 KB`) | `Smoked dome acrylic` (`waterBottle`) + cold/hot spigots | **Implemented** |
| `FireExtinguisherCabinet` | `NS_FireExtinguisher_01.glb` | Back-center (`1,252` tris, `51.8 KB`) | Canonical `Safety crimson paint`, `Brushed steel`, `Rubber` hose | **Implemented** |
| `ArchiveUtilityCart` | `NS_ArchiveCart_01.glb` | Bottom-center (`2,836` tris, `107.9 KB`) | `bankerBox` / `bankerBoxLid` + optional `frosted` frame | **Implemented** |
| `MaintenanceCautionBarrier` | `NS_CautionBarrier_01.glb` | Bottom-center (`1,320` tris, `50.2 KB`) | `Hazard yellow stripe` + proportional X-width scaling | **Implemented** |
| `WallClock` | `NS_WallClock_01.glb` | Back-center (`776` tris, `31.5 KB`) | Circular UV `clockFace` dial + 3D hands frozen near 02:14 | **Implemented** |
| `CoffeeMug` | `NS_CoffeeMug_01.glb` | Bottom-center (`936` tris, `34.1 KB`) | Lathe-turned ceramic body, dark coffee meniscus & coaster | **Implemented** |

### V0.5 — Suite 1408 Cryo & Horror Obstacles Pack (6 Blender 4.0.2 `.glb` Models)

Generated deterministically via [`tools/blender/nightshift_v05_cryo_horror.py`](tools/blender/nightshift_v05_cryo_horror.py) activating the canonical `Hoarfrost rime` shader slot (`hoarfrostBump` + low-roughness flashlight glint).

| Component | Authored Model | Pivot & Budget | Dynamic / Runtime Integration | Status |
| :--- | :--- | :--- | :--- | :--- |
| `TippedFilingCabinet` | `NS_TippedCabinet_01.glb` | Bottom-center (`1,540` tris, `63.0 KB`) | Pulled drawers, steel rails, handles & spilled floor sheets | **Implemented** |
| `OverturnedDeskBarricade` | `NS_OverturnedDesk_01.glb` | Bottom-center (`1,236` tris, `51.6 KB`) | `woodVeneer` slab + `bankerBox` + tubular legs & glides | **Implemented** |
| `ToppledArchiveRack` | `NS_ToppledRack_01.glb` | Bottom-center (`1,728` tris, `63.3 KB`) | Tilted Suite 1408 shelving with `Hoarfrost rime` shelf caps | **Implemented** |
| `Suite1408VaultInterior` (Evaporator) | `NS_CryoEvaporator_01.glb` | Bottom-center (`2,312` tris, `94.4 KB`) | Louvered housing, frost coils + R3F spinning fan rotor & LED | **Implemented** |
| `Suite1408VaultInterior` (Ext. 406) | `NS_IcedWallPhone_01.glb` | Back-center (`2,580` tris, `96.2 KB`) | Armored wall phone under `Hoarfrost rime` ice cap + `[E]` call | **Implemented** |
| `CryoChillerMasterValve` | `NS_CryoValveAssembly_01.glb` | Back-center (`1,000` tris, `43.7 KB`) | Bolted frost manifold + gauge paired with R3F rotating wheel | **Implemented** |

### Character Asset — Marcus Hale (`#407`) (Rigged Blender 4.0.2 `.glb`)

Generated deterministically via [`tools/blender/build_marcus_hale.py`](tools/blender/build_marcus_hale.py) and inspectable in-app from the **Marcus Hale (#407) Character Sheet** (accessible from the Title Screen and Pause Menu).

| Asset | File & Specs | Rig & Animations | Materials & Textures | Status |
| :--- | :--- | :--- | :--- | :--- |
| **Marcus Hale (`#407`)** | `NS_MarcusHale_407.glb` (`683 KB`, `6,728` tris, `1.92 m` tall) + `tools/blender/exports/marcus_hale/marcus_hale_407.blend` | 28-bone Mixamo/Three.js skeleton + 4 NLA horror actions (`A_Pose_Bind`, `Corridor_Stalk_Idle`, `Pilaster_Peek_Lean`, `Glass_Handprint_Reach`) | 16 Principled BSDF materials + 5 packed procedural/PIL maps (wool weave, frost patina, `#407` laminated badge) | **Authored & Ready** |

---

## 4. Procedural Electronics, Environmental Details & GPU Instancing

| Component | Parts & Behavior | Phase | Status |
| :--- | :--- | :--- | :--- |
| `DesktopTowerPc` & `WorkstationMonitorSet` | Mid-tower beige ATX PC (CD-ROM/floppy bays, vents, LEDs) + `NS_Monitor_01.glb` workstation (`spreadsheet`/`cctv`/`off`) | Phase 3 | **Implemented** |
| `OfficeTelephone` (Ext. 408) | Sloped multi-line corporate PBX desk phone, LCD strip, 12-key dial pad, handset cradle; interactive `[E]` line check (Phase 6 ready) | Phase 3 | **Implemented** |
| `OfficePrinterCopier` (MFP-4400) | Freestanding laser copier with twin paper trays, recessed output alcove, ADF scanner lid, backlit LCD faceplate; interactive `[E]` queue check | Phase 3 | **Implemented** |
| `WhiteboardModule` & `WallDirectoryBoard` | Aluminum-framed Floor 14 patrol whiteboard (marker tray, markers, eraser) + glass-fronted suite directory board | Phase 3 | **Implemented** |
| `InstancedBankerBoxes`, `InstancedPaperStacks`, `InstancedBinders` | Batched `THREE.InstancedMesh` clutter systems with per-instance color tinting, bounding spheres, and optional colliders | Phase 3 | **Implemented** |
| Recessed Fluorescent Troffer | `NS_FluorescentFixture_01.glb` with dynamic `Frosted diffuser` override and optional subtle ballast flicker | Phase 1 / 3 | **Implemented** |
| Wall Light Switch Plate | Beveled wall plate, pivoting toggle rocker, mounting screws; interactive `[E]` | Phase 1 | **Implemented** |
| Ceiling HVAC Vent & Wastebasket & Mug | Louvered diffuser frame, tapered mesh bin, ceramic mug with handle | Phase 1 | **Implemented** |
| Wall Clock | Circular brushed frame, dial face, hour/minute/second hands | Phase 1 / 3 | **Implemented** |
| Clipboard & Night Memo | Hardboard clip backing, chrome clip, textured paper sheet; interactive `[E]` reader | Phase 1 | **Implemented** |
| Potted Office Plants & Fire Extinguisher | Planter box, soil bed, trunk & multi-frond foliage; wall cabinet prop | Phase 1 / 3 | **Implemented** |

---

## 5. Procedural Web Audio Sound Bank & Radio DSP

| Cue ID | Synthesis / Processing Method | Trigger | Status |
| :--- | :--- | :--- | :--- |
| `ambient_room_tone` | Low-pass filtered brown noise + 60Hz/120Hz subtle fluorescent hum | Active while playing | **Phase 0 Implemented** |
| `footstep_carpet` | Band-pass noise burst (220Hz) + damped low sine thump (78Hz) | Walk/Sprint/Crouch on carpet | **Phase 0 Implemented** |
| `footstep_tile` | Short high-mid click (950Hz) + filtered impact transient | Walk/Sprint/Crouch on corridor tile | **Phase 0 Implemented** |
| `flashlight_click` | Crisp high-pass mechanical click + resonant spring tail | Press `F` | **Phase 0 Implemented** |
| `switch_toggle` | Twin micro-transient plastic rocker snap | Interact `[E]` on wall switch / lamp | **Phase 0 Implemented** |
| `door_operate` | Metallic latch clack + pitched damped wood/hinge creak | Interact `[E]` on security door | **Phase 0 Implemented** |
| `door_locked` | Heavy dull metallic rattle (double impulse) | Interact `[E]` on locked bulkhead | **Phase 0 Implemented** |
| `paper_rustle` | Band-pass modulated white noise envelope | Open/Close shift memo | **Phase 0 Implemented** |
| `stamina_exhaust` | Low-pass filtered breath exhalation swell | Stamina depleted to 0% | **Phase 0 Implemented** |
| `radio_squelch_dsp` | VHF carrier noise burst + 340Hz–2850Hz bandpass + soft analog saturation + faint carrier hiss for progressive 24kHz PCM streaming TTS | Dispatch Radio (`[E]` / `R`) & PA Intercom | **Phase 1 / 3 Implemented** |
| `pbx_phone_check` | Handset cradle lift click + 350Hz/440Hz North American PBX dial tone cutoff | Interact `[E]` on Ext. 408 Telephone | **Phase 3 Implemented** |
| `mfp_printer_check` | Copier keypad confirmation chirp + low-pass stepper motor toner drum whir | Interact `[E]` on Meridian MFP-4400 Copier | **Phase 3 Implemented** |
