# Immersion techniques in lo-fi horror: visuals, sound, interface, psychology

**How this was sourced (applies to all sections).** Direct page fetching was blocked by the session's network policy (all nine hosts tried failed, including Microsoft Learn, Codrops, the three.js forum and university repositories). Web findings therefore come from search-result extracts of the linked pages, not full-text reading. Short quotations are as shown in those extracts. Check any quote or statistic against the page before publishing it. Three.js findings marked **[read]** come from the installed three r188 source, and those marked **[tested]** were run in headless Chromium. "[read]" links point to the matching upstream path; the text I read was the npm copy.

Evidence labels: **Strong** = standard, spec, source code or replicated result. **Moderate** = a peer-reviewed study with limits. **Weak** = small, pilot, student or confounded study. **Practitioner** = developer opinion.

## 1. Why does low-fidelity imagery work for horror?

### Takeaway
The best-supported mechanism is *familiar things slightly wrong*: structural deviations from familiar layouts make places uncanny. The popular claim that low fidelity is scary because imagination fills the gaps is widely held by developers, but I found no controlled test of it, and one small study found the opposite for realistic pictures.

### Cited Findings
**Developer views (Practitioner)**
- Developer Jordan King: "Imagination drives horror"; he also says horror "is more forgiving of the seams." The article argues that near-photorealistic graphics fill in details and leave less room for imagination — [GamesRadar](https://www.gamesradar.com/games/horror/the-horror-is-almost-secondary-to-the-menial-task-from-crow-country-to-resident-evil-9-heres-how-horror-games-keep-us-scared/)
- King also says low-poly horror can border on the uncanny valley in a way higher-fidelity games cannot — [PlayStation Blog, Dec 2026](https://blog.playstation.com/2026/12/28/how-modern-indie-games-are-channeling-the-original-playstation-era/)
- An indie developer (speaker not identifiable from the extract): technical limits "encourage weird, unique compromises that are still interesting and iconic to this day" — [GamesRadar](https://www.gamesradar.com/games/survival-horror/indie-devs-discuss-why-low-poly-works-so-well-for-horror-i-actually-think-those-limitations-encourage-weird-unique-compromises/)
- Toni Kortelahti: older games left the imagination freer than modern graphics do — [Game Informer, 2018](https://gameinformer.com/2018/07/24/inside-the-world-of-lo-fi-horror)
- The producer of The Echo describes moving from chasing photorealism to deliberate lo-fi, where glitches and low-res textures support a theme of system breakdown — [Xbox Wire, Sep 2025](https://news.xbox.com/en-us/2025/09/12/lo-fi-visuals-in-modern-horror-gaming/)
- Counterpoint: The Tartarus Key's developers describe using the retro look in a horror game that is deliberately lighter in tone. The look alone does not guarantee fear — [Game Developer](https://gamasutra.com/design/making-retro-plus-horror-with-i-the-tartarus-key-i-)

**Liminal and uncanny places**
- Diel & Lewis (2022, *Journal of Environmental Psychology*) found an N-shaped relation between realism and uncanniness for built places, and conclude that "deviations from familiar configural patterns drive uncanniness of built physical places." (Moderate) — [Cardiff ORCA](https://orca.cardiff.ac.uk/151790)
- In the same work, human presence *reduced* the uncanniness of distorted indoor public places but *increased* it for private rooms. (Moderate) — [paper PDF](https://orca.cardiff.ac.uk/151790/8/1-s2.0-S0272494422000895-main.pdf)

**Analog horror and nostalgia (interpretive scholarship, not experiments)**
- Shane Denson argues that VHS found footage works materially as an uncanny transition between media regimes, with nostalgia located in the medium's physical habits (rewinding, pausing) — [MediaCommons](https://mediacommons.org/imr/comment/5430)
- Mee & McMurdo treat VHS as a nostalgic artefact within contemporary horror — [University of Hertfordshire](https://researchprofiles.herts.ac.uk/en/publications/haunted-tape-video-horror-and-nostalgia/)
- A student-journal essay describes analog horror as footage edited to resemble media such as VHS and FM radio, drawing on nostalgia and the uncanny valley. (Weak) — [Sosland Journal PDF](https://info.umkc.edu/sosland_journal/wp-content/uploads/2023/08/Long_AnalysisOfAnalogHorror.pdf)

**Does fidelity change fear? Mixed evidence**
- A small study reported a *stronger* physiological fear response to a horror game with realistic pictures than with simpler ones. This contradicts the "lo-fi is scarier" claim. (Weak; sample size not seen) — [ResearchGate](https://www.researchgate.net/publication/319412244_Effect_of_the_reality_of_pictures_in_a_horror_game_on_feelings_of_fear)
- A 2022 study using a simple 2D browser game found no effect of graphics on immersion. It measured immersion, not fear. (Weak to moderate) — [Int. J. of Serious Games](https://journal.seriousgamessociety.org/index.php/IJSG/article/download/453/444/2938)
- A VR horror study (n=23) suggested that visual restriction plus ambient sound may intensify fear more than other elements. (Weak) — [arXiv 2312.15582](https://arxiv.org/pdf/2312.15582)

### Inferences
- Defend lo-fi as a *cheap, coherent way to control what the player can resolve*, not as something proven scarier. Its strongest case for a solo developer is production cost plus a consistent style.
- Build rooms from ordinary, recognisable layouts, then break one structural rule at a time: a door where none fits, a corridor one bay too long, a missing light in a regular row. This follows the Diel & Lewis result more directly than generic grime.
- In a public or workplace setting, emptiness helps. In a private room, signs of someone having been there may help more.
- Ambiguity only works if the player is *looking*. Give a reason to scrutinise dim, low-res images, such as inspection, counting or comparison tasks.
- Tie degradation to a source in the fiction (camera feed, monitor, tape) so that it carries meaning and can itself become a signal.

### Gaps
- No controlled study found that isolates PS1-style rendering (resolution, wobble, affine warp) and measures fear.
- No experimental evidence found on nostalgia as a cause of fear.

## 2. Rendering techniques, Three.js implementation, and comfort costs

### Takeaway
The full look is feasible in WebGL with about 30 lines of shader injection plus one post pass. Low resolution, limited colour, dither and fog are cheap and mostly safe. Vertex wobble, strong affine warp, animated scanlines, heavy noise and flicker carry the readability or comfort risk, so make them subtle and switchable.

### Cited Findings
**What the hardware look consists of**
- Commonly 320x240; integer vertex coordinates (wobble); per-vertex Gouraud lighting; 24-bit colour truncated to 15/16-bit with optional dithering; affine texture mapping; fog; no depth buffer; limited texture memory — [playshader-one README](https://github.com/BucketOSoftware/playshader-one) **[read]**
- Wobble arises because the geometry chip used fixed-point maths but the GPU accepted only whole-pixel coordinates — [XDA](https://www.xda-developers.com/ps1-games-wobble-in-every-emulator-because-the-console-couldnt-do-the-math-and-the-fix-goes-further-than-youd-expect/)

**Built-in Three.js options**
- `RetroPassNode` (`retroPass(scene, camera)`) does vertex snapping, optional affine UVs, 0.25 resolution scale and nearest filtering. Its docs suggest chaining `bayerDither` and `posterize`. It imports from `three/webgpu` and TSL, so it needs the node-based renderer, not the classic `WebGLRenderer` + `EffectComposer` path. It replaces standard materials with Phong or Basic versions — [three.js source](https://github.com/mrdoob/three.js/blob/r188/examples/jsm/tsl/display/RetroPassNode.js) **[read]**
- `CRT.js` (TSL) provides `barrelUV`, `colorBleeding`, `scanlines` and `vignette`; scanline speed defaults to 0 (static) — [three.js source](https://github.com/mrdoob/three.js/blob/r188/examples/jsm/tsl/display/CRT.js) **[read]**
- `RenderPixelatedPass` (classic WebGL) renders to a reduced nearest-filtered target, but draws the scene twice (colour, then normals) and adds edge highlights — [docs](https://threejs.org/docs/pages/RenderPixelatedPass.html); [source](https://github.com/mrdoob/three.js/blob/r188/examples/jsm/postprocessing/RenderPixelatedPass.js) **[read]**
- Gotcha: passing `normalEdgeStrength: 0` or `depthEdgeStrength: 0` in the constructor is ignored, because it uses `|| 0.3` and `|| 0.4`. Set the properties after construction to turn the outlines off — [source](https://github.com/mrdoob/three.js/blob/r188/examples/jsm/postprocessing/RenderPixelatedPass.js) **[read, tested]**
- Material `dithering: true` is *not* a retro dither. It adds roughly half-an-8-bit-level noise to hide banding — [dithering chunk](https://github.com/mrdoob/three.js/blob/r188/src/renderers/shaders/ShaderChunk/dithering_pars_fragment.glsl.js) **[read]**
- `Fog` uses `smoothstep(near, far, depth)`; `FogExp2` uses `1 - exp(-density² · depth²)` — [fog chunk](https://github.com/mrdoob/three.js/blob/r188/src/renderers/shaders/ShaderChunk/fog_fragment.glsl.js) **[read]**

**Technique by technique**

| Technique | How (classic WebGL / R3F) | Source | Readability or comfort cost |
|---|---|---|---|
| Low internal resolution | Render to a small `WebGLRenderTarget` with `NearestFilter`, or use a small canvas with CSS `image-rendering: pixelated` | [MDN](https://developer.mozilla.org/en-US/docs/Games/Techniques/Crisp_pixel_art_look) | High for text. Keep UI in the DOM at native resolution |
| Vertex snapping | Inject after `<project_vertex>` with `onBeforeCompile`; round x/y to a grid | [Codrops](https://tympanus.net/codrops/2024/09/03/how-to-create-a-ps1-inspired-jitter-shader-with-react-three-fiber/) | Highest comfort concern; constant shimmer as the camera moves |
| Affine mapping | Multiply UV by clip-space `w` in the vertex shader, divide by interpolated `w` in the fragment shader | [three.js forum](https://discourse.threejs.org/t/affine-texture-mapping-in-shader-ps1-style-graphics/5945) | Severe on large polygons; ruins signs and floors |
| Quantise + ordered dither | Post pass: add a 4x4 matrix offset, truncate to 5 bits (32 levels) per channel | [playshader-one](https://github.com/BucketOSoftware/playshader-one) | Low if static; crushes dark detail |
| Fog and short draw distance | `Fog` / `FogExp2`, camera `far` just past full fog | [fog chunk](https://github.com/mrdoob/three.js/blob/r188/src/renderers/shaders/ShaderChunk/fog_fragment.glsl.js) | Low; can hide navigation landmarks |
| VHS / CRT | Bleed, scanlines, curvature, noise, vignette | [CRT.js](https://github.com/mrdoob/three.js/blob/r188/examples/jsm/tsl/display/CRT.js) | Rolling lines, flicker and noise are the risky parts |

- MDN advises a CSS size that is an integer multiple of the canvas size; non-integer scaling makes uneven pixels — [MDN](https://developer.mozilla.org/en-US/docs/Games/Techniques/Crisp_pixel_art_look)
- Silent Hill's developers used distance fog and darkness to hide hardware limits and pop-in — [Wikipedia](https://en.wikipedia.org/wiki/Silent_Hill_(video_game)). Widely repeated; I found no primary developer interview.

**Comfort evidence**
- A 2025 study found that even subthreshold jitter in VR accelerated and raised visually induced motion sickness, more so in susceptible people. It is VR head-mounted evidence, so only suggestive for desktop wobble. (Moderate, indirect) — [arXiv 2504.16295](https://arxiv.org/pdf/2504.16295)

**Tested recipe (classic `WebGLRenderer`, three r188, `MeshLambertMaterial`) [tested]**
Compiled without shader errors. The quantise pass cut the red channel from 183 distinct values to 32. Uniforms are shared so one settings toggle controls every material.

```js
const U = { uGrid:{value:new THREE.Vector2(320,240)}, uSnap:{value:1}, uAffine:{value:1} };
function psx(m) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = 'uniform vec2 uGrid; uniform float uSnap; varying float vAffW; varying vec2 vPUv;\n' +
      s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      if (gl_Position.w > 0.0) {
        vec2 g = uGrid * 0.5, n = gl_Position.xy / gl_Position.w;
        gl_Position.xy = mix(n, floor(n * g + 0.5) / g, uSnap) * gl_Position.w;
      }
      vAffW = gl_Position.w;
      #ifdef USE_MAP
        vPUv = vMapUv; vMapUv *= vAffW;
      #endif`);
    s.fragmentShader = 'uniform float uAffine; varying float vAffW; varying vec2 vPUv;\n' +
      s.fragmentShader.replace('#include <map_fragment>',
        THREE.ShaderChunk.map_fragment.replace('texture2D( map, vMapUv )',
          'texture2D( map, mix(vPUv, vMapUv / vAffW, uAffine) )'));
  };
  m.customProgramCacheKey = () => 'psx1';
  return m;
}
// Post pass (display-space colour c, 4x4 Bayer value b in -0.5..0.5):
// c = floor(c * 31.0 + b + 0.5) / 31.0;
```
- In the same test an 8x16 m floor made of **two triangles** warped until the checker pattern was unrecognisable. Subdivided to 8x16 segments it looked nearly correct. **Tessellation is the control knob for affine strength.** [tested]

### Inferences
- Suggested order by value per hour: low resolution + nearest filtering, then low-res textures with mipmaps off, fog and darkness, quantise + dither, light affine, light snap, and CRT/VHS on in-world screens only.
- In R3F the cheapest route is `<Canvas dpr={...}>` below 1 with `gl={{antialias:false}}` and CSS `image-rendering: pixelated`. It changes with window size, so a fixed-height target (about 240-360 lines, width from aspect) gives a more consistent look.
- Prefer 360 lines if the player must read objects or spot small changes; 240 is more authentic but costs information. These are design judgements, not researched thresholds.
- Dither and quantise at the *low* internal resolution, after tone mapping and in display (sRGB) space. Quantising linear values crushes shadows, which is where horror scenes live.
- Set snap grid coarser than the render grid for visible wobble, or equal to it for a subtle effect. Reduce snap when an object is close to the camera or being inspected.
- `scanlines()` computes `sin(y * count)`, so `count = 240` gives about 38 cycles, not 240 lines. Use about `2π × lines` for true line counts.
- Keep the classic renderer unless there is another reason to migrate; `RetroPassNode` alone does not justify a renderer change late in a project.
- Test the recipe on real scenes: instancing, skinning, shadow and depth passes, and materials with other maps (normal, emissive) were not tested. Shadows use a separate depth material and will not snap.

### Gaps
- No study found on PS1-style wobble, dithering or CRT filters and discomfort on flat screens; only forum complaints and VR data.
- No GPU performance measurements were taken.

## 3. Sound design

### Takeaway
Spend on a quiet, continuous room bed, localised in-world sources, and controlled *uncertainty about where a sound is*, then use rare, tightly synchronised loud events. All of it is feasible in Web Audio. Do not rely on infrasound: consumer speakers cannot be expected to play it, and the best recent study found stress and irritability, not fear.

### Cited Findings
**Silence and quiet**
- Akira Yamaoka (GDC 2010) played "Für Elise" with gaps of silence, then with noise in the gaps: "When there's no sound, the brain fills in the gap." (Practitioner) — [Engadget](https://www.engadget.com/2010-03-12-akira-yamaoka-on-the-disturbing-power-of-audio.html)
- Composer Winifred Phillips describes "semi-silence" as a suspense technique — [Game Developer](https://www.gamedeveloper.com/audio/composing-video-game-music-to-build-suspense-part-5-semi-silence)

**Loudness, timing, source**
- Toprac & Abdel-Meguid (2011): results "strongly suggest" that high volume and effects synchronised with a visual moment are best for *fear*, and "somewhat suggest" that sourced effects help. (Moderate; sample not seen) — [IRMA](https://www.irma-international.org/chapter/causing-fear-suspense-anxiety-using/46792/)

**Spatial audio**
- An Aalborg master's study of a VR horror game found no difference between stereo and 3D audio in self-reported presence, but a difference in electrodermal activity. The 3D condition was also louder, which could explain it. (Weak, confounded) — [AAU](https://projekter.aau.dk/the-effect-of-spatial-audio-on-immersion-presence-and-physiological-response-in-games-a-master-s-the-9bc49b5e.html)
- Ekman & Kajastila (2009) argue that *how* a sound is played changes its emotional effect — [Aalto](https://research.aalto.fi/en/publications/localisation-cues-affect-emotional-judgements-results-from-a-user/). A later paper summarises the small study as finding that a hard-to-localise sound is scarier than the same sound with a clear source. (Weak) — [SBGames 2013](https://www.sbgames.org/sbgames2013/proceedings/artedesign/03-dt-paper.pdf)

**Timbre**
- Screams carry amplitude modulation ("roughness") at 30-150 Hz; the amygdala responded specifically to it, and rougher alarms were judged scarier. (Moderate to strong) — [Current Biology 2015](https://www.cell.com/current-biology/pdf/S0960-9822(15)00737-X.pdf); [EurekAlert](https://www.eurekalert.org/news-releases/705585)
- An analysis of 102 film soundtracks found nonlinear (distorted, noisy) sounds used non-randomly to heighten emotion. This is correlational. (Moderate) — [Blumstein et al. 2010](https://blumsteinlab.eeb.ucla.edu/wp-content/uploads/sites/104/2017/05/Blumstein_etal_2010_BiolLett.pdf)
- In a follow-up, music with nonlinear elements was rated more arousing and more negative — [UCLA](https://lifesciences.ucla.edu/2012/06/dissonant-music-brings-out-the-animal-in-us)

**Adaptive layering**
- One thesis project compared section-by-section background audio with a single track and found no correlation between self-reported tension and heart rate. (Weak) — [Técnico Lisboa](https://fenix.tecnico.ulisboa.pt/downloadFile/844820067127510/87693-pedro-soares-resumo.pdf)

**Infrasound: contested, do not build on it**
- Scatterty et al. (2026): 36 participants, 2x2 between-subjects, ~18 Hz present or absent with calming or unsettling music — [Neuroscience News](https://neurosciencenews.com/infrasound-stress-cortisol-mood-30611/); [Frontiers paper](https://www.frontiersin.org/journals/behavioral-neuroscience/articles/10.3389/fnbeh.2026.1729876/full)
- Infrasound raised cortisol and irritability. Participants could not reliably tell it was present, and belief had no detectable effect — [PsyPost](https://www.psypost.org/new-research-indicates-sounds-you-cant-hear-can-spike-your-cortisol-levels-offering-a-biological-reason-for-sudden-creepy-feelings/)
- Participants did *not* report feeling scared or anxious — [404 Media](https://www.404media.co/scientists-investigated-a-frequency-linked-to-paranormal-encounters-the-results-were-unsettling/)
- The authors note only one frequency was tested — [Frontiers paper](https://www.frontiersin.org/journals/behavioral-neuroscience/articles/10.3389/fnbeh.2026.1729876/full)
- An often-repeated "22%" rise in odd experiences at an earlier concert experiment appeared in only one of the sources found, so treat it as unverified.
- Small speakers often reproduce signals below 100-150 Hz poorly — [US patent 8,625,813](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/8625813)
- Listeners still perceive a missing fundamental from its harmonics — [Aalto thesis](https://aaltodoc.aalto.fi/items/28f25581-3beb-49e4-8418-506dcb5b3446)

**Web Audio facts**
- A context created before a user gesture starts suspended; call `resume()` after a gesture — [Chrome for Developers](https://developer.chrome.com/blog/autoplay?hl=en)
- `PannerNode` defaults to `equalpower` panning and the `inverse` distance model — [W3C Web Audio](https://www.w3.org/TR/2021/REC-webaudio-20210617/); [MDN](https://developer.mozilla.org/en-US/docs/Web/API/PannerNode)
- The spec warns that panner nodes can be expensive with HRTF — [W3C Web Audio](https://www.w3.org/TR/2021/REC-webaudio-20210617/)
- Three.js `PositionalAudio` sets `panningModel = 'HRTF'` on every instance, and `maxDistance` only affects the `linear` model — [source](https://github.com/mrdoob/three.js/blob/r188/src/audio/PositionalAudio.js) **[read]**

### Inferences
**Procedural Web Audio recipes (design suggestions using standard nodes; not run here)**

| Sound | Build |
|---|---|
| Room tone | Looped brown/pink noise buffer (10 s or longer) → lowpass 200-500 Hz → very low gain, with a 0.05 Hz LFO on the filter |
| Fluorescent hum | Oscillators at 100 or 120 Hz plus 2-4 harmonics, slight detune, bandpassed noise; positional on the fixture |
| Ventilation | Noise → bandpass 150-400 Hz, slow gain drift; cut it abruptly to *reveal* silence |
| Footsteps | Short noise burst → bandpass by surface, small random pitch and gain, plus a low thump |
| Dread layer | Two low tones 1-3 Hz apart, or a tone amplitude-modulated at 30-80 Hz for roughness, faded in very slowly |
| Occlusion | Per-source lowpass (about 400-900 Hz) and gain cut when a wall blocks the ray |
| Space | `ConvolverNode` with generated decaying noise; one or two shared reverbs, not one per source |
| Sub-bass feel | Audible 40-80 Hz plus harmonics up to about 300 Hz so laptops convey it |

- Budget HRTF for the few sources that matter (threat, phone, door) and use `equalpower` for ambience.
- Two-stage threat sound: first diffuse (wet reverb, wide, lowpassed), then sharply localised as it becomes real. This uses both the Ekman and the Toprac results.
- True silence reads as a bug in a browser. "Silence" should be a *removal*: drop one steady layer (ventilation, hum) while a faint bed stays.
- Drive layers from one 0-1 tension value with slow attack (5-20 s) and slower release. Use `setTargetAtTime` ramps to avoid clicks.
- Put a `DynamicsCompressorNode` or limiter on the master, and cap scare loudness relative to the bed. The evidence says loud works, but it also causes harm and complaints, particularly on headphones.
- Diegetic sources (radio, intercom, phone, appliances) give localisation, story and a subtitle hook in one asset.

### Gaps
- No controlled evidence found that room tone or silence alone raises fear in games; support is practitioner opinion.
- No primary audio talks were retrieved for Alien: Isolation, Amnesia or Iron Lung.
- Speaker limits below 20 Hz are inferred from the 100-150 Hz source, not directly sourced.

## 4. Diegetic interfaces, physical interaction, minimal HUD, presence and fear

### Takeaway
Removing the HUD is not automatically more immersive. In the main study it helped experienced players and did nothing measurable for novices. Physical interaction has a strong design rationale but thin experimental proof. Presence does appear to carry part of the fear effect.

### Cited Findings
**HUD and diegetic UI**
- Iacovides et al. (CHI PLAY 2015) compared Battlefield 3 with and without HUD and other non-diegetic elements. Removal raised immersion for experts, with greater cognitive involvement and control — [paper PDF](https://www-users.york.ac.uk/~pc530/pubs/Iacovides_CHIPLAY15.pdf)
- The sample was 10 experts and 14 novices; novices showed no significant difference. (Moderate, small) — [paper PDF](https://eprints.whiterose.ac.uk/id/eprint/130581/1/Diegesis_and_immersion_final.pdf)
- Peacocke et al. (2018), four FPS experiments: ammunition was best shown in a diegetic/spatial display, but *health was significantly better on a HUD*. The right choice depends on the information — [York University](https://www.yorku.ca/mack/ec2018.html)
- A VR FPS study found diegetic integration improved performance, only for novices, and did *not* change presence or enjoyment — [preprint](https://www.scribd.com/document/720024655/Marreetal-IJHCI-Pre-Print). This conflicts with Iacovides on who benefits, but platform and measures differ.

**Physical interaction (Practitioner)**
- Thomas Grip (Frictional Games): "The main purpose of interaction is to create a feeling of presence," which needs a feeling of direct control — [notgames.org PDF](https://notgames.org/TheSelfPresenceStorytelling.pdf)
- Dragging doors and levers sustains presence and allows analogue actions such as peeking out of a closet — [Game Developer](https://www.gamedeveloper.com/design/evoking-presence)
- Fiddly versions hurt. In Penumbra doors were a "pain" because the player had to click the right spot; Amnesia fixed that so a door could be slammed on an enemy — [Leadwerks interview](https://www.leadwerks.com/community/blogs/entry/557-leadwerks-interviews-frictional-games-co-founder-thomas-grip/)
- Grip also said players who stop treating the game as a challenge "can actually become more scared and immersed" — [Game Developer](https://www.gamedeveloper.com/pc/road-to-the-igf-thomas-grip-of-frictional-games-talks-i-amnesia-i-)

**Presence, workload and fear**
- A 2021 study found VR play produced stronger presence and subjective fear than TV play, with presence *mediating* the effect on fear. The horror game was not more enjoyable in VR. (Moderate) — [Virtual Reality journal](https://link.springer.com/article/10.1007/s10055-021-00555-w)
- "Work Hard, Scare Hard?" (CHI PLAY 2023, n=60): physiological response to a jump scare rose linearly with mental workload of a concurrent task (N-back). *Subjective* arousal did not. (Moderate) — [ACM](https://dl.acm.org/doi/10.1145/3611021); [Aarhus](https://pure.au.dk/portal/en/publications/work-hard-scare-hard-an-investigation-of-how-mental-workload-impa/)

### Inferences
- Routine tasks (logs, camera checks, forms) can do double duty. They occupy attention, which may make scares land harder physically, and set a normal pattern to violate.
- Put state on objects where a glance is natural: clock, battery light, clipboard, monitor. Keep objective and critical danger information available on request, for example a held key that raises a notepad. Novices need it.
- Suggested default HUD: a small centre dot, a contextual prompt near the object, subtitles. Hide the rest, and offer an "assist HUD" toggle rather than forcing minimalism.
- Hold-to-open with partial opening captures most of the benefit of physics doors without a physics-drag system. Reserve drag control for a few key objects.
- Diegetic screens must be legible at the low internal resolution. Provide a "read" view that opens as full-resolution DOM text.
- Do not pause the world while reading if tension is wanted, but offer a pause option for accessibility.

### Gaps
- No controlled test found of dragged versus one-button doors on presence or fear.
- No study found that directly compares jump scares with sustained suspense in the same game.
- No HUD study found that used a horror game.

## 5. Accessibility and comfort

### Takeaway
Photosensitivity is the hard requirement, because lo-fi horror's stock effects (flicker, glitch, strobes, static) are the hazard. Build one global "reduce flashing" and one "reduce motion" switch that every effect reads. Both can preserve the horror by replacing flashes with slow fades and sound.

### Cited Findings
**Flashing (Strong: standards)**
- WCAG 2.3.1 (Level A): nothing flashes more than three times in any one-second period unless below the general and red flash thresholds — [W3C Understanding 2.3.1](https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold)
- A general flash is a pair of opposing relative-luminance changes of 10% or more of maximum, where the darker image is below 0.80. A 341x256 px rectangle at 1024x768 estimates the 10° visual field used for the area test — [W3C Understanding 2.3.1](https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold)
- The area allowance is under 25% of any 10° field (.006 steradians). I saw this figure only in a secondary source — [EqualWeb](https://www.equalweb.com/wcag/criteria/2-3-1/)
- Saturated red has its own separate test: a transition to or from a state with R/(R+G+B) ≥ 0.8 — [W3C Understanding 2.3.1](https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold)
- Xbox guideline 118 treats flashes above roughly three per second covering about 20% of the screen as a failure, and lower-intensity flashing can fail if sustained. Fixes: lower contrast, frequency and size. It says *all* games should be tested, even without intended flashes — [XAG 118](https://learn.microsoft.com/en-us/xbox/accessibility/xbox-accessibility-guidelines/118)

**Motion, head bob and FOV**
- Xbox guideline 117: avoid camera shake, camera bobbing, motion blur and mouse blur, "or provide an option to turn off these behaviors"; provide adjustable FOV, sensitivity, and a way to disable automatic camera movement — [XAG 117](https://learn.microsoft.com/en-us/xbox/accessibility/xbox-accessibility-guidelines/117)
- Reported but not confirmed at the primary source: Game Accessibility Guidelines cite about 60° as typical for TV and 90° for a monitor — [secondary source](https://www.cloudspress.com/make-horror-games-more-comfortable-reduce-nausea-and-scare-intensity/); primary to check: [full list](https://gameaccessibilityguidelines.com/full-list/)

**Subtitles, captions and audio**
- Xbox guideline 104: subtitles cover speech and captions cover all audio. Identify the speaker, and show the direction of a voice when unclear. Offer a sans-serif font — [XAG 104](https://learn.microsoft.com/en-us/xbox/accessibility/xbox-accessibility-guidelines/104)
- Subtitles should be on by default or adjustable before the game starts — [XAG version history](https://learn.microsoft.com/en-us/xbox/accessibility/xag-version-history)
- Provide independent volume sliders for music, dialogue and effects (guideline 105) — [Xbox guidelines index](https://docs.xbox.com/build/game-principles/accessibility/xbox-accessibility-guidelines)

**Jump-scare options and content warnings**
- Alan Wake 2 and smaller games such as Spooky's Jump Scare Mansion offer jump-scare toggles — [Yahoo Tech](https://tech.yahoo.com/general/articles/alan-wake-2s-latest-patch-164200463.html); [community thread](https://www.resetera.com/threads/should-there-be-a-setting-in-games-to-disable-jump-scares.993471/)
- A meta-analysis of 12 studies (Bridgland et al., 2023) found content warnings slightly *raise* anticipatory anxiety, do not reduce distress, and do not increase avoidance — [APS](https://www.psychologicalscience.org/news/2023-october-content-warnings-distress.html); [paper](https://www.researchgate.net/publication/373233711_A_Meta-Analysis_of_the_Efficacy_of_Trigger_Warnings_Content_Warnings_and_Content_Notes)

### Inferences
**Suggested options, in build order**

| Option | Behaviour | Default |
|---|---|---|
| Photosensitivity notice | Before the first interactive screen, with a direct link to settings | Shown |
| Reduce flashing | Light flicker becomes slow dimming; removes strobes, full-screen glitch and static bursts | Offer at first launch |
| Head bob, camera shake | Separate sliders, 0-100% | Low bob; 0 allowed |
| Reduce motion | Also disables vertex wobble, rolling scanlines, lens warp; follow `prefers-reduced-motion` | Follows system |
| FOV | About 50-85° vertical (roughly 80-117° horizontal at 16:9), tested for scene breakage | About 60-65° vertical on desktop |
| Retro intensity | Resolution (240/360/480/native), dither, affine, CRT as separate toggles | Medium |
| Subtitles and sound captions | DOM text, solid backing, speaker, direction arrow, size steps | Asked at first launch |
| Jump scares | Full / softened (quieter, slower) / off or pre-warned | Full |
| Brightness calibration, mono audio, volume sliders | Brightness matters because fog, dark and quantising stack up | - |

- Three.js `PerspectiveCamera.fov` is **vertical**. The commonly quoted 90° is usually horizontal: at 16:9, 90° horizontal is about 59° vertical. Label the slider clearly.
- Cap flicker centrally: one light-flicker function limited to under three full dark-light swings per second. Several lights flickering out of phase can combine into more flashes, so test captured footage, not each effect alone.
- Avoid saturated red strobes entirely; use steady red or a slow pulse.
- A warning screen does not replace a reduce-flashing setting. The trigger-warning findings concern emotional distress, **not** seizures, so they are no argument for dropping a photosensitivity notice.
- Content notes should be justified as informed choice, not anxiety reduction. The small rise in anticipation may even suit horror.
- Critical audio cues need a visual equivalent (caption plus direction), or deaf players lose core gameplay.

### Gaps
- Guideline 118 and 117 wording was seen only in extracts; confirm the exact failure criteria and any FOV numbers.
- No controlled desktop study found that isolates head bob; advice rests on guidelines and consumer reports.
- No research found on whether jump-scare toggles or warnings reduce enjoyment.
- FOV range, default values and flicker cap above are design judgements, not cited thresholds.
