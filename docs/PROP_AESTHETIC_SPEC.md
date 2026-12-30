# NIGHT SHIFT — Prop Aesthetic Specification & Material Bible

**Art Direction:** *Early-2000s Corporate Realism with Subtle Wear*  
**Setting:** Meridian Actuarial Group — Floor 14 (Midnight–6:00 AM, ~2002–2005 corporate office architecture & hardware)  
**Machine-Readable Source of Truth:** [`tools/blender/palette.json`](../tools/blender/palette.json)

---

## 1. Visual Thesis & Lighting Calibration

NIGHT SHIFT is a slow-burn psychological office horror game where the player learns what a mundane, slightly tired 2000s corporate floor looks like so that small anomalies ("one thing wrong") register immediately.

All prop materials must read cleanly under the exact rendering pipeline in [`src/scene/EnvironmentSetup.tsx`](../src/scene/EnvironmentSetup.tsx):

| Parameter | In-Game Value | Aesthetic Implication for Props |
| :--- | :--- | :--- |
| Tone Mapping | `ACESFilmicToneMapping` (`exposure: 1.05`) | Albedo ceiling of **`0.78` sRGB** prevents blown-out white plastics under fluorescent point lights. |
| Background & Fog | `FogExp2('#07090b', 0.052)` | Albedo floor of **`0.015` linear** (`#212325` rubber / `#2f3337` charcoal) keeps dark props readable under grazing flashlight beams instead of crushing to pure black silhouettes. |
| Ambient IBL | `RoomEnvironment` (`environmentIntensity: 0.24`) | Specular/roughness contrast carries form in dim rooms; bevels (`3–6 mm`) catch thin rim highlights along every metal and ABS edge. |
| Primary Light Temps | Cool fluorescent `#d9e7ee`, warm desk tungsten `#ffcb85`, flashlight neutral-cool, emergency `#ff703d` / `#ff3e30`, Suite 1408 cryo `#64c4f5` | Neutral warm-gray / sage / slate base hues stay grounded under cool light while letting amber, crimson, and phosphor-green emissives act as unmistakable diegetic signposts. |

---

## 2. Hybrid Untextured-GLB + Runtime Wear Architecture

To preserve ultra-fast browser loading (**15–120 KB per `.glb`**) while eliminating the "flat untextured clay" mismatch between Blender `.glb` exports and procedural Three.js architecture:

1. **Blender exports lightweight, untextured glTF 2.0 `.glb` meshes** using **exact canonical material slot names** from `tools/blender/palette.json`.
2. **Blender contact sheets** activate procedural Principled BSDF wear nodes (noise micro-roughness + fine bump) during studio and dark-mood rendering so assets are reviewed with authentic surface response.
3. **Three.js (`OfficeModels.tsx` + `src/three/materials.ts`)** automatically intercepts each `.glb` mesh's `material.name` and binds the corresponding shared wear-enhanced material from `materials.glbSlotMaterials` (sharing a tiny set of procedural Canvas2D bump & roughness maps across *all* V0.1, V0.2, V0.3+ models and procedural props).
4. **Dynamic state overrides (`materialOverrides`)** take highest priority so flickering diffusers, live CRT phosphor terminals, transmitting VHF amber LCDs, and status LEDs animate with zero extra meshes or draw-call bloat.

---

## 3. Canonical Material Slot Registry

### A. V0.1 Preserved Slots (Exact Names — Retrofitted with Micro-Wear)

| Exact Material Slot Name | Linear RGB | sRGB Hex | Metal | Roughness | Runtime Wear Map | Typical Usage |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `Office putty` | `0.40, 0.39, 0.33` | `#aaa89b` | `0.00` | `0.56–0.70` | `agedPolymer` | Filing cabinets, office enclosures, camera trim collars |
| `Warm gray laminate` | `0.48, 0.44, 0.36` | `#b8b1a2` | `0.00` | `0.58–0.74` | `laminateGrain` | Worksurfaces, counter edges |
| `Sage upholstery` | `0.12, 0.17, 0.14` | `#617269` | `0.00` | `0.86–0.95` | `upholsteryWeave` | Cubicle acoustic panels |
| `Slate upholstery` | `0.085, 0.115, 0.15` | `#535f6c` | `0.00` | `0.86–0.95` | `upholsteryWeave` | Swivel chairs, lobby seating |
| `Powder coated steel` | `0.20, 0.23, 0.23` | `#7c8484` | `0.35` | `0.38–0.54` | `paintedSteel` | Desk legs, cubicle posts, cabinet rails |
| `Brushed steel` | `0.39, 0.42, 0.44` | `#a8adb1` | `0.78` | `0.24–0.36` | `brushedMetal` | Pulls, rotary knobs, whip antennas, lamp arms, swipe rails |
| `Charcoal polymer` | `0.028, 0.033, 0.038` | `#2f3337` | `0.00` | `0.46–0.62` | `agedPolymer` | Bezels, scanner faces, radio grips, keycaps |
| `Rubber` | `0.015, 0.017, 0.018` | `#212325` | `0.00` | `0.82–0.92` | `agedPolymer` | Feet, casters, gaskets, desk mats |
| `Frosted diffuser` | `0.78, 0.78, 0.68` | `#e4e4d7` | `0.00` | `0.38–0.48` | *(override)* | Troffer acrylic lenses |
| `Inactive screen` | `0.018, 0.027, 0.030` | `#252e31` | `0.05` | `0.16–0.24` | *(specular)* | Powered-off CRT/LCD glass |

### B. V0.3 Security Equipment Slots

| Exact Material Slot Name | Linear RGB | sRGB Hex | Metal | Roughness | Runtime Binding | Usage |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `Aged CRT beige` | `0.36, 0.34, 0.28` | `#a19d8f` | `0.04` | `0.50–0.66` | `agedPolymer` | UV-warmed CRT shells, keyboards, mice, floodlight cases |
| `Hammered enamel steel` | `0.08, 0.095, 0.11` | `#50575e` | `0.58` | `0.34–0.50` | `paintedSteel` | VHF transceiver chassis, breaker cabinet, exit box, lamp base |
| `Dark enamel shade` | `0.028, 0.046, 0.036` | `#2e3d35` | `0.48` | `0.26–0.38` | `paintedSteel` | Articulated desk lamp forest-slate enamel shade |
| `Safety crimson paint` | `0.27, 0.024, 0.018` | `#8e2a23` | `0.38` | `0.30–0.44` | `paintedSteel` | Strobe base, valve wheels, fire hardware |
| `Hazard yellow stripe` | `0.58, 0.42, 0.04` | `#c8ac39` | `0.15` | `0.42–0.54` | `hazardStripe` | Auxiliary breaker warning header |
| `Smoked dome acrylic` | `0.015, 0.018, 0.022` | `#1f2226` | `0.08` | `0.06–0.10` | `MeshPhysical` clearcoat | Security dome camera smoked hemisphere |
| `Fluted strobe lens` | `0.42, 0.025, 0.02` | `#ae2b26` | `0.05` | `0.14–0.22` | *(runtime pulse)* | Bulkhead emergency strobe Fresnel dome |
| `Scanner nameplate` | `0.34, 0.36, 0.37` | `#9ea2a4` | `0.45` | `0.38` | `scannerFaceplate` | Meridian patrol checkpoint brushed label |
| `Emissive CRT phosphor` | `0.04, 0.12, 0.08` | `#68d396` | `0.08` | `0.16` | `crtMainScreen` / override | Live CRT security display face |
| `Emissive amber readout` | `0.65, 0.32, 0.04` | `#d99b38` | `0.00` | `0.25` | `radioFaceplate` / override | Dispatch radio Ch. 04 backlit LCD |
| `Emissive exit face` | `0.85, 0.06, 0.03` | `#ff3e30` | `0.00` | `0.32` | `exitSignFace` | Illuminated EXIT faceplate |
| `Emissive halogen lens` | `0.90, 0.30, 0.10` | `#ff703d` | `0.00` | `0.18` | *(flicker override)* | Twin emergency floodlight bulbs |
| `Emissive tungsten bulb` | `0.95, 0.65, 0.25` | `#ffcb85` | `0.00` | `0.20` | *(toggle override)* | Desk lamp glowing bulb |
| `LED indicator green` | `0.08, 0.48, 0.20` | `#4eb87d` | `0.00` | `0.20` | `SHARED_LED_GREEN_MAT` | Power-on / verified LED |
| `LED indicator red` | `0.58, 0.07, 0.05` | `#c94a3f` | `0.00` | `0.20` | `SHARED_LED_RED_MAT` | Camera recording / fault LED |
| `LED indicator amber` | `0.68, 0.34, 0.04` | `#d99b38` | `0.00` | `0.20` | `SHARED_LED_AMBER_BRIGHT_MAT` | Standby / awaiting patrol scan LED |

---

## 4. Geometry, Pivot & Silhouette Rules (Blender 4.0.2+)

- **Coordinate System:** Metres, scale applied `(1, 1, 1)`, front faces **`+Z`** (glTF) / **`-Y`** (Blender before glTF axis conversion — note Blender's glTF exporter maps Blender `-Y` → glTF `+Z` when `+Y Up` is enabled; all generator builders orient fronts toward `-Y` in Blender so exported `.glb` fronts face `+Z`, matching V0.1!).
- **Pivot Rules:**
  - **Floor & Desk Props:** Bottom-center `(0, 0, 0)` (rests cleanly on `y = 0` or desk top `y = 0.765`).
  - **Wall-Mounted Props:** Back-center `(0, 0, 0)` extending into `+Z` (mounts flush against wall surfaces without manual depth math).
  - **Ceiling-Mounted Props:** Top-center `(0, 0, 0)` extending into `-Y` (mounts flush against `y = 2.85` suspended ceilings without needing an upside-down `Math.PI` flip).
- **Edge & Silhouette Treatment:**
  - Apply `Bevel` (`0.003–0.006 m`, 1–2 segments, angle limit `30°`) + weighted normals on housings, bezels, and plates. No razor-sharp `90°` CG boxes on hero security props.
  - Keep **hero prop triangles ≤ 1,200** and **`.glb` file size ≤ 120 KB**.
  - Include planar UVs (`Smart UV Project` or box projection on functional faces like CRT screens, radio LCDs, exit sign faces, and scanner nameplates) so Canvas2D diegetic textures map upright without distortion.

---

## 5. V0.3 Security Equipment Asset Roster (10 Assets)

| Asset Filename | Pivot | Approx. Dimensions (W × H × D) | Dynamic Override Slots |
| :--- | :--- | :--- | :--- |
| `NS_SecurityMonitor_01.glb` | Bottom-center | `0.42 × 0.43 × 0.38 m` | `Emissive CRT phosphor`, `LED indicator green` |
| `NS_DispatchRadio_01.glb` | Bottom-center | `0.34 × 0.44 × 0.22 m` | `Emissive amber readout`, `LED indicator green` |
| `NS_KeycardScanner_01.glb` | Back-center | `0.14 × 0.22 × 0.04 m` | `LED indicator amber` → green on swipe |
| `NS_DomeCamera_01.glb` | Top-center | `0.20 × 0.11 × 0.20 m` | `Smoked dome acrylic`, `LED indicator red` |
| `NS_BreakerPanel_01.glb` | Back-center | `0.62 × 0.88 × 0.12 m` | `LED indicator red`, `LED indicator amber` (animated throw lever mounted in R3F) |
| `NS_EmergencyFlood_01.glb` | Back-center | `0.36 × 0.26 × 0.13 m` | `Emissive halogen lens`, `LED indicator red` |
| `NS_EmergencyStrobe_01.glb` | Back-center | `0.12 × 0.12 × 0.13 m` | `Fluted strobe lens` |
| `NS_ExitSign_01.glb` | Top-center | `0.36 × 0.36 × 0.07 m` | `Emissive exit face` |
| `NS_DeskLamp_01.glb` | Bottom-center | `0.22 × 0.47 × 0.28 m` | `Emissive tungsten bulb` |
| `NS_KeyboardMouse_01.glb` | Bottom-center | `0.68 × 0.04 × 0.22 m` | `LED indicator green` |

---

## 6. Forward-Compatible Rules for V0.4 & V0.5 Packs

- **V0.4 — Environmental Details** (desk clutter, mugs, clipboards, binders, banker boxes, telephones, wastebaskets, wall clocks, fire extinguishers, potted plants):
  - Reuse the V0.1/V0.3 slots (`Aged CRT beige`, `Office putty`, `Brushed steel`, `Charcoal polymer`, `Safety crimson paint`, `Rubber`) and add ceramic/paper/foliage slots to `palette.json` using the exact same `0.78` sRGB albedo ceiling and micro-roughness wear discipline.
- **V0.5 — Horror & Suite 1408 Frost Variations**:
  - **Sub-Zero Frost Variants (Suite 1408 & Maintenance 14-M):** Apply `Hoarfrost rime` (`#c3dce8`, roughness `0.24`, bump `0.012`) as a dedicated cap/edge material slot on frosted handsets, archive latches, and valve wheels so frost responds dynamically to the flashlight.
  - **Electrical / Anomaly Variants:** Apply `Ballast soot scorch` around burned louvers/troffers, tilt or displace sub-meshes (`3°–12°` crooked dome cameras, ajar breaker doors, cracked CRT glass overlays) while keeping the exact same base collision bounds so anomaly swaps require zero physics rebuilds.
