# NIGHT SHIFT: The Last Employee — Project Specification

## 1. High-Level Concept

**NIGHT SHIFT: The Last Employee** is an original, browser-based first-person psychological horror game set entirely on Floor 14 of **Meridian Actuarial & Records Corp.** during an overnight security shift from **12:00 AM to 6:00 AM**.

The player assumes the role of **Night Security Officer #408**, tasked with patrolling eight interconnected corporate spaces, verifying locks and equipment, logging irregularities at the Security Terminal, responding to incoming directives from Night Dispatch / Supervisor **H. Kellerman**, and deciding whether to comply with corporate containment protocols or uncover why Floor 14 still receives payroll filings for employees who no longer exist.

The game prioritizes slow-burn psychological dread, liminal isolation, environmental storytelling, uncertainty, and consequential choices over cheap jump scares or combat.

---

## 2. Corporate Identity & Tone

- **Organization**: Meridian Actuarial & Records Corp. (Established 1978)
- **Location**: Floor 14 — Long-Term Records & Risk Valuation Division
- **Era & Visual Flavor**: Crisp early-2000s 3D realism paired with modern PBR shading, subtle optical film grain, and exponential dark corridor fog. Think institutional beige/putty drywall, commercial speckled loop-pile carpet, recessed 4100K fluorescent troffers, warm 2700K tungsten desk lamps, CRT phosphor terminal displays, heavy hollow-core wood doors, and brushed anodized aluminum partitions.
- **Mostly Procedural Assets**: Apart from seven authored office furniture models bundled from `src/assets/models`, every 3D mesh, architectural module, prop, PBR texture (albedo, bump, roughness), signage graphic, and ambient/foley Web Audio sound cue is procedurally generated in code. Core exploration, physics, lighting, and shift loops never require live API calls; an optional server-side Gemini voiced dispatch radio (`/api/radio/transmit`) enhances gameplay with dynamic spoken transmissions from Night Supervisor **H. Kellerman**.

---

## 3. Technical Architecture

| Layer | Technology | Responsibility |
| :--- | :--- | :--- |
| Application Shell & UI | React 19 + TypeScript + Vite + Tailwind CSS | Full-viewport layout, semantic HUD, title/pause menus, radio & memo overlays |
| 3D Renderer | Three.js + React Three Fiber (`@react-three/fiber`) | Real-time PBR rendering, procedural geometries, instancing, shadows, lighting |
| Physics & Collision | Rapier (`@react-three/rapier`) | Player capsule locomotion, ceiling clearance raycasts, static room colliders, dynamic door bodies |
| Runtime State | Zustand | Decoupled stores for session mode, player kinematics, world interactables, shift clock, radio & telemetry |
| Audio Engine | Web Audio API | Procedural ambient room tone, 60Hz fluorescent hum, surface-dependent footsteps, mechanical switches, doors, and analog VHF radio DSP filter chain |
| Voiced Dispatch Backend | Express (`server.ts`) + `@google/genai` | Optional `/api/radio/transmit` route pairing `gemini-helium` dialogue with `gemini-3.8-flash-tts` spoken audio |
| Persistence | IndexedDB (`nightshift_db`) | Local save/resume snapshots, user settings, seeded anomaly run state, ending unlocks |

### Rendering & Performance Standards
- **Target**: Stable 60 FPS on modern desktop browsers with hardware WebGL acceleration.
- **Software-WebGL Resilience**: Automatic GPU renderer string inspection (`WEBGL_debug_renderer_info`) scales pixel ratio, shadows, and antialiasing on software renderers without changing scene geometry, lighting mood, or UI layout.
- **Measurement Discipline**: All FPS, frame time (ms), draw call, triangle, geometry, and texture figures are sampled live from `performance.now()` and `renderer.info` via an in-game telemetry overlay (`P`).
- **Resource Hygiene**: Shared geometry pools, cached PBR materials, `RoomEnvironment` IBL via `PMREMGenerator`, zero per-frame allocations inside `useFrame`, and deterministic disposal on unmount.

---

## 4. Floor 14 Spatial Layout (Full Game Roadmap)

All eight zones connect physically along a coherent corporate floorplate (grid unit: `1.0m`, standard ceiling height: `2.85m`, door clear width: `1.05m`, corridor width: `2.8m–3.6m`):

1. **Security Office** *(Implemented as Phase 1 playable slice)* — Central observation post with glass partition overlooking the East Corridor, triple-CRT security desk, desk lamp, filing cabinet, corkboard, handover memo, and hinged security door.
2. **East Test Corridor Wing** *(Implemented in Phase 1; expands in Phase 4)* — Tiled main hallway connecting the Security Office toward the Elevator/Stairwell bulkhead, featuring overhead fluorescent bays, a low maintenance duct crouch-test section, wall switches, and illuminated exit signage.
3. **Reception Lobby** *(Phase 4)* — Branded Meridian reception counter, frosted glass vestibule, waiting lounge, directory board, and elevator bank access.
4. **Open Office Bullpen** *(Phase 4)* — Modular cubicle grid, desktop terminals, ringing extension phones, shared printer alcove, and break counter.
5. **Conference Room** *(Phase 4)* — Glass-walled executive meeting space with elongated table, projector screen, ergonomic chairs, and whiteboards.
6. **Restrooms** *(Phase 4)* — Tiled corridor spur with stalls, mirror bank, sinks, hand dryer, and overhead exhaust vent.
7. **Maintenance & Electrical Room** *(Phase 4)* — Breaker panels, utility shelving, exposed conduits, mop sink, and auxiliary generator hum.
8. **Archive Room** *(Phase 4)* — High-density filing cabinets, rolling archive shelves, microfiche desk, and restricted personnel dossiers.
9. **Elevator & Stairwell Exit Zone** *(Phase 4)* — Keycard-locked service elevator and fire stairwell acting as the physical culmination point for shift endings.

---

## 5. Core Gameplay & Horror Systems (Phases 5–7)

- **First-Person Controller** *(Phase 1)*: Pointer-locked look, weighted WASD movement, crouch with ceiling clearance check, stamina-limited sprint with exhaustion recovery, damped sinusoidal head-bob, surface-aware footsteps, flashlight with inertia sway, and center-screen contextual raycasting (`E`).
- **Security Operations Loop** *(Phase 5)*: Shift clock (12:00 AM–6:00 AM), duty checklist, room patrol checkpoints, interactive doors & light switches, CRT Security Terminal (camera feeds, incident logging, supervisor messages), inventory & evidence journal.
- **Seeded Anomaly Director & 10 Authored Anomalies** *(Phase 6)*: Deterministic seeded scheduler triggering escalating environmental, auditory, spatial, and electronic anomalies across the shift:
  1. *Phantom Printer Job* — Unprompted personnel termination sheet prints in the empty bullpen.
  2. *Desynchronized Wall Clocks* — Office clocks slowly tick backward or freeze at 03:17.
  3. *Rearranged Conference Chairs* — Chairs silently pivot to face the observation glass between visits.
  4. *Extension 408 Telephone Ring* — Internal phone rings with breathing and recorded floor announcements.
  5. *Corridor Fluorescent Blackout Cascade* — Sequential ballast failure down the main hall.
  6. *Archive Drawer Displacements* — Locked cabinet drawers open behind the player's line of sight.
  7. *Security Feed Drift* — CCTV camera feed shows the empty lobby with a shadow absent in physical space.
  8. *Restroom Mirror Lag / Flicker* — Fluorescent surge and acoustic knocking inside an empty stall.
  9. *Elevator Arrival Without Call* — Chime sounds and doors part to reveal an unlit shaft wall marked "FLOOR 14".
  10. *The Last Desk* — A previously unused cubicle powers on with the player's own employee ID logged in.
- **Supervisor Communications & Three Endings** *(Phase 7)*:
  - **Ending A — Compliance ("Standard Turnover")**: Follow every supervisor containment directive, seal the Archive, suppress evidence, and clock out at 6:00 AM—leaving the next guard the exact same memo.
  - **Ending B — Exposure ("Whistleblower Record")**: Disobey lockdown orders, document at least 6 anomalies, recover the Floor 14 Actuarial Ledger from the Archive, and upload it via the Security Terminal before evacuating via the stairwell.
  - **Ending C — Assimilation ("Permanent Night Staff")**: Ignore evacuation, remain past 6:00 AM inside the malfunctioning Security Office or enter the anomalous elevator, becoming the building's permanent ledger entry.

---

## 6. Phased Development Methodology

| Phase | Scope | Status |
| :--- | :--- | :--- |
| **Phase 0** | Technical foundation: project structure, Zustand stores, IndexedDB persistence, Web Audio synthesizer, procedural PBR texture & material registry, WebGL resilience, telemetry | **Implemented** |
| **Phase 1** | First-person controller: Rapier capsule movement, crouch clearance, stamina sprint, head-bob, flashlight, contextual raycasting, interactive doors/switches/memos, playable Security Office & Test Corridor slice | **Implemented** |
| **Phase 2** | Reusable procedural architecture library (parametric walls, floors, instanced suspended ceilings, door frames, functional doors, clear/frosted glass partitions, Floor 14 exterior windows, modular hallway kits) | **Implemented** |
| **Phase 3** | Reusable procedural furniture, electronics & environmental detail library with instancing | Planned |
| **Phase 4** | Complete interconnected 8-zone Floor 14 office layout | Planned |
| **Phase 5** | Core security gameplay: Security Terminal UI, duty checklist, patrol objectives, incident reporting, evidence journal | Planned |
| **Phase 6** | Seeded anomaly scheduler & 10 authored psychological anomalies | Planned |
| **Phase 7** | Supervisor communications, consequential decision tree & 3 playable endings | Planned |
| **Phase 8** | Visual lighting pass, spatial audio refinement & atmospheric polish | Planned |
| **Phase 9** | Instancing audit, draw-call optimization, memory leak audit & final QA | Planned |
