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

## 3. Furniture Modules

Authored models live in `src/assets/models` and are placed through `src/scene/props/OfficeModels.tsx`. `NS_Monitor_01.glb` is used by `WorkstationMonitorSet` and `NS_FluorescentFixture_01.glb` by `FluorescentTroffer`.

| Component | Parts & Proportions | Collision Strategy | Phase | Status |
| :--- | :--- | :--- | :--- | :--- |
| Security Desk (L-Unit) | Beveled oak top, twin steel drawer pedestals, 6 drawer fronts & pulls, modesty panel | Simplified compound cuboids | Phase 1 / 3 | **Implemented** |
| Swivel Chair | `NS_OfficeChair_02.glb` | Single simplified cylinder/box | Phase 1 / 3 | **Implemented** |
| 4-Drawer Filing Cabinet | `NS_FileCabinet_01.glb` | Single cuboid | Phase 1 / 3 | **Implemented** |
| `CubiclePartitionModule` | `NS_CubiclePanel_01.glb` ×3 (widened to fit the bay), `NS_Desk_02.glb`, `NS_FileCabinet_02.glb`, procedural overhead flipper bin | Simplified compound cuboids | Phase 3 | **Implemented** |
| `ConferenceTableModule` | Beveled veneer tabletop, aluminum apron, recessed center cable trough with hatches, dual steel pedestal bases | Single cuboid | Phase 3 | **Implemented** |
| `ArchiveRackModule` | Slotted steel uprights, multi-tier shelves, rear sway brace, built-in `InstancedMesh` Meridian banker boxes + lids | Single cuboid per bay | Phase 3 | **Implemented** |
| `ReceptionCounterModule` | Stepped transaction ledge, clerk desk, oak fascia with brushed aluminum reveals, front Meridian emblem plaque | Single cuboid | Phase 3 | **Implemented** |
| `EmployeeLockerBankModule` | Configurable N-bay steel locker bank with stamped louver doors, recessed handles, padlock hasps, top cap | Single cuboid | Phase 3 | **Implemented** |
| `WaterCoolerModule` | Enamel dispenser body, drip alcove & grate, hot/cold spigots, cup dispenser tube, translucent 5-gal jug | Single cuboid | Phase 3 | **Implemented** |

---

## 4. Procedural Electronics, Environmental Details & GPU Instancing

| Component | Parts & Behavior | Phase | Status |
| :--- | :--- | :--- | :--- |
| CRT Security Monitor Bank (3×) | Deep CRT housing, angled bezel, phosphor emissive screen, tilt stand, keyboard & mouse | Phase 1 / 3 | **Implemented** |
| `DesktopTowerPc` & `WorkstationMonitorSet` | Mid-tower beige ATX PC (CD-ROM/floppy bays, vents, LEDs) + standalone corporate CRT workstation (`spreadsheet`/`cctv`/`off`) | Phase 3 | **Implemented** |
| `OfficeTelephone` (Ext. 408) | Sloped multi-line corporate PBX desk phone, LCD strip, 12-key dial pad, handset cradle; interactive `[E]` line check (Phase 6 ready) | Phase 3 | **Implemented** |
| `OfficePrinterCopier` (MFP-4400) | Freestanding laser copier with twin paper trays, recessed output alcove, ADF scanner lid, backlit LCD faceplate; interactive `[E]` queue check | Phase 3 | **Implemented** |
| `WhiteboardModule` & `WallDirectoryBoard` | Aluminum-framed Floor 14 patrol whiteboard (marker tray, markers, eraser) + glass-fronted suite directory board | Phase 3 | **Implemented** |
| `InstancedBankerBoxes`, `InstancedPaperStacks`, `InstancedBinders` | Batched `THREE.InstancedMesh` clutter systems with per-instance color tinting, bounding spheres, and optional colliders | Phase 3 | **Implemented** |
| Dispatch Base Station Radio (Ch. 04) | VHF chassis, speaker louvers, amber display, rotary knobs, handset cradle, whip antenna; interactive `[E]` / `R` | Phase 1 | **Implemented** |
| Articulated Tungsten Desk Lamp | Weighted base, twin arm struts, metal shade, glowing bulb, toggleable warm `PointLight` | Phase 1 | **Implemented** |
| Recessed Fluorescent Troffer | Anodized trim flange, frosted acrylic diffuser, emissive tube state, optional subtle ballast flicker | Phase 1 / 3 | **Implemented** |
| Wall Light Switch Plate | Beveled wall plate, pivoting toggle rocker, mounting screws; interactive `[E]` | Phase 1 | **Implemented** |
| Illuminated Emergency EXIT Sign | Steel housing, ceiling mount rod, glowing crimson `EXIT` face, subtle red spill light | Phase 1 | **Implemented** |
| Ceiling Security Dome Camera | Circular mount base, collar, smoked hemisphere dome, static status LED | Phase 1 / 3 | **Implemented** |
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
