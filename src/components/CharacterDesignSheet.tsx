import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Box,
  Check,
  Code2,
  Copy,
  Download,
  FileCode2,
  FileJson,
  Layers,
  Sparkles,
} from 'lucide-react';
import turnaroundPlateUrl from '../assets/character/marcus_hale_turnaround.jpg?url';
import portraitPlateUrl from '../assets/character/marcus_hale_portrait.jpg?url';
import equipmentPlateUrl from '../assets/character/marcus_hale_equipment.jpg?url';
import blenderRenderUrl from '../assets/character/marcus_hale_3d_turnaround.png?url';
import marcusGlbUrl from '../assets/models/NS_MarcusHale_407.glb?url';
import {
  ANATOMY_METRICS,
  ARMATURE_BONES,
  CHARACTER_MATERIALS,
  EQUIPMENT_ITEMS,
  HORROR_POSES,
  MARCUS_HALE_IDENTITY,
  type MaterialCategory,
  type PoseId,
} from '../data/marcusHaleSpec';
import {
  DEFAULT_COLAB_CONFIG,
  generateBlenderPythonScript,
  generateCharacterSpecJson,
  generateColabNotebookJson,
  triggerBlobDownload,
  type ColabPipelineConfig,
} from '../utils/marcusHaleColabGenerator';

interface CharacterDesignSheetProps {
  returnDestination: 'title' | 'paused';
  onClose: () => void;
}

type MaterialFilter = 'all' | MaterialCategory;

interface ConceptPlateProps {
  src: string;
  alt: string;
  plateCode: string;
  caption: string;
  aspectClass: string;
}

function ConceptPlate({ src, alt, plateCode, caption, aspectClass }: ConceptPlateProps) {
  const [failed, setFailed] = useState(false);

  return (
    <figure className="flex flex-col border border-white/14 bg-[#101419]">
      <div className={`relative w-full overflow-hidden bg-[#080A0D] ${aspectClass}`}>
        {!failed ? (
          <img
            src={src}
            alt={alt}
            loading="lazy"
            onError={() => setFailed(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center font-mono text-xs text-[#7D8791]">
            <svg viewBox="0 0 120 120" className="h-16 w-16 stroke-[#92D6FF]/45" fill="none">
              <rect x="8" y="8" width="104" height="104" strokeWidth="1.5" />
              <line x1="8" y1="8" x2="112" y2="112" strokeWidth="1" />
              <line x1="112" y1="8" x2="8" y2="112" strokeWidth="1" />
            </svg>
            <span className="mt-3 uppercase tracking-widest">{plateCode}</span>
            <span className="mt-1 text-[11px] text-[#5F6973]">Archival Plate Fallback</span>
          </div>
        )}
      </div>
      <figcaption className="flex items-baseline justify-between gap-3 border-t border-white/10 px-4 py-2.5">
        <span className="font-mono text-[10px] tracking-[0.18em] text-[#92D6FF] uppercase">
          {plateCode}
        </span>
        <span className="text-xs text-[#9AA3AD]">{caption}</span>
      </figcaption>
    </figure>
  );
}

export function CharacterDesignSheet({ returnDestination, onClose }: CharacterDesignSheetProps) {
  const [materialFilter, setMaterialFilter] = useState<MaterialFilter>('all');
  const [activePoseId, setActivePoseId] = useState<PoseId>('stalk-idle');
  const [config, setConfig] = useState<ColabPipelineConfig>(DEFAULT_COLAB_CONFIG);
  const [activeCodeTab, setActiveCodeTab] = useState<'blender' | 'colab'>('blender');
  const [copied, setCopied] = useState(false);

  const filteredMaterials = useMemo(() => {
    if (materialFilter === 'all') return CHARACTER_MATERIALS;
    return CHARACTER_MATERIALS.filter((m) => m.category === materialFilter);
  }, [materialFilter]);

  const activePose = useMemo(
    () => HORROR_POSES.find((p) => p.id === activePoseId) ?? HORROR_POSES[0],
    [activePoseId],
  );

  const blenderScript = useMemo(() => generateBlenderPythonScript(config), [config]);
  const colabJson = useMemo(() => generateColabNotebookJson(config), [config]);

  const handleDownloadColab = () => {
    triggerBlobDownload(colabJson, 'marcus_hale_407_colab.ipynb', 'application/x-ipynb+json');
  };

  const handleDownloadPython = () => {
    triggerBlobDownload(blenderScript, 'build_marcus_hale.py', 'text/x-python');
  };

  const handleDownloadSpec = () => {
    triggerBlobDownload(generateCharacterSpecJson(), 'marcus_hale_407_spec.json', 'application/json');
  };

  const handleCopyCode = async () => {
    const payload = activeCodeTab === 'blender' ? blenderScript : colabJson;
    try {
      await navigator.clipboard.writeText(payload);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored on restricted clipboard contexts
    }
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const togglePoseExport = (poseId: PoseId) => {
    if (poseId === 'a-pose') return; // Bind pose is always included
    setConfig((prev) => ({
      ...prev,
      exportPoses: {
        ...prev.exportPoses,
        [poseId]: !prev.exportPoses[poseId],
      },
    }));
  };

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-[#0B0D0F] text-[#E6E8EA]">
      {/* Sticky Three-Zone Top Bar */}
      <header
        className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-white/14 bg-[#0D1014] px-4 py-3 sm:px-8"
        style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top))' }}
      >
        <button
          type="button"
          onClick={onClose}
          className="inline-flex min-h-[40px] items-center gap-2 border border-white/14 bg-[#12161B] px-3.5 text-xs font-medium text-[#E6E8EA] transition-colors hover:border-white/30 hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5 text-[#D99B38]" />
          <span>{returnDestination === 'paused' ? 'Return to Shift' : 'Back to Title'}</span>
        </button>

        <nav
          aria-label="Design Sheet Chapters"
          className="hidden items-center gap-1 font-mono text-[11px] tracking-wider text-[#9AA3AD] uppercase lg:flex"
        >
          {[
            ['cs-overview', 'Overview'],
            ['cs-equipment', 'Equipment'],
            ['cs-materials', 'Materials'],
            ['cs-rig', 'Rig & Poses'],
            ['cs-pipeline', '3D Pipeline'],
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => scrollToSection(id)}
              className="px-3 py-1.5 transition-colors hover:bg-white/[0.04] hover:text-[#E6E8EA]"
            >
              {label}
            </button>
          ))}
        </nav>

        <a
          href={marcusGlbUrl}
          download="NS_MarcusHale_407.glb"
          className="inline-flex min-h-[40px] items-center gap-2 bg-[#D99B38] px-3.5 text-xs font-semibold tracking-wider text-[#0B0D0F] uppercase transition-colors hover:bg-[#E4AA4B]"
        >
          <Download className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Download .GLB</span>
          <span className="sm:hidden">.GLB</span>
        </a>
      </header>

      {/* Scrollable Editorial Production Monograph */}
      <div className="flex-1 overflow-y-auto scroll-smooth">
        <div className="mx-auto max-w-6xl space-y-16 px-4 py-10 sm:px-8 sm:py-14">
          {/* ================================================================= */}
          {/* 01. OVERVIEW, VISUAL PLATES & SILHOUETTE                          */}
          {/* ================================================================= */}
          <section id="cs-overview" className="scroll-mt-20">
            <div className="border-b border-white/12 pb-6">
              <p className="font-mono text-xs tracking-[0.2em] text-[#92D6FF] uppercase">
                Meridian Actuarial &amp; Records · Character Production Dossier · Asset #407
              </p>
              <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h1 className="font-[var(--font-display)] text-4xl font-bold tracking-tight text-[#ECEEF0] sm:text-6xl">
                    MARCUS HALE (#407)
                  </h1>
                  <p className="mt-1 font-[var(--font-display)] text-lg font-medium tracking-wide text-[#D99B38] sm:text-xl">
                    Former Overnight Security Officer — Suite 1408 Cryogenic Apparition
                  </p>
                </div>
                <div className="font-mono text-xs text-[#9AA3AD] tabular-nums sm:text-right">
                  <div>INCIDENT: {MARCUS_HALE_IDENTITY.incidentDate}</div>
                  <div className="mt-0.5 text-[#92D6FF]">
                    {MARCUS_HALE_IDENTITY.incidentLocation}
                  </div>
                </div>
              </div>
              <p className="mt-5 max-w-[70ch] text-[15px] leading-[1.65] text-[#B6BEC7]">
                Locked inside Suite 1408’s microfilm cold-storage vault at -18.4°C while Night
                Dispatch left Extension 408 unanswered, Officer Marcus Hale remains on Floor 14’s
                escrow ledger—and in its corridors. Every dimension, frost-rime shader value,
                28-bone armature coordinate, and horror pose below maps 1-to-1 to the live{' '}
                <code className="font-mono text-xs text-[#E6E8EA]">NS_MarcusHale_407.glb</code>{' '}
                asset built in Blender.
              </p>
            </div>

            {/* Concept Plates Grid (Turnaround + Cryogenic Portrait) */}
            <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="lg:col-span-8">
                <ConceptPlate
                  src={turnaroundPlateUrl}
                  alt="Marcus Hale full-body front, three-quarter, and back turnaround concept plate"
                  plateCode="PLATE 01 · TURNAROUND STUDY"
                  caption="1.92 m gaunt watchman silhouette — heavy wool overcoat, #407 lanyard, frost rim"
                  aspectClass="aspect-[16/9]"
                />
              </div>
              <div className="lg:col-span-4">
                <ConceptPlate
                  src={portraitPlateUrl}
                  alt="Marcus Hale cryogenic portrait close-up showing frostbitten skin and ice-blue eyes"
                  plateCode="PLATE 02 · CRYOGENIC PORTRAIT"
                  caption="Subsurface frostbitten skin, dendritic collar rime & recessed ice-blue eyes"
                  aspectClass="aspect-[3/4] lg:h-full lg:aspect-auto"
                />
              </div>
            </div>

            {/* Real Blender 4.0.2 Cycles 3D Turnaround Sheet */}
            <div className="mt-6">
              <ConceptPlate
                src={blenderRenderUrl}
                alt="Actual Blender 4.0.2 Cycles 3D render of the rigged NS_MarcusHale_407.glb character"
                plateCode="PLATE 03 · LIVE BLENDER 4.0.2 CYCLES EXPORT"
                caption="Actual rigged 28-bone NS_MarcusHale_407.glb rendered in Cycles (A-Pose, Stalk Idle, Glass Reach & Portrait)"
                aspectClass="aspect-[16/5.4]"
              />
            </div>

            {/* Accession-Style Anatomical Metrics Table */}
            <div className="mt-8">
              <h2 className="font-[var(--font-display)] text-2xl font-semibold tracking-wide text-[#ECEEF0]">
                01. Silhouette &amp; Proportions
              </h2>
              <div className="mt-4 grid grid-cols-1 gap-px border border-white/12 bg-white/12 sm:grid-cols-2 lg:grid-cols-3">
                {ANATOMY_METRICS.map((metric) => (
                  <div key={metric.label} className="bg-[#12161B] p-4">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-mono text-[11px] tracking-wider text-[#9AA3AD] uppercase">
                        {metric.label}
                      </span>
                      <span className="font-mono text-base font-semibold text-[#92D6FF] tabular-nums">
                        {metric.value}
                      </span>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-[#9AA3AD]">{metric.note}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* ================================================================= */}
          {/* 02. SIGNATURE EQUIPMENT CALLOUTS                                  */}
          {/* ================================================================= */}
          <section id="cs-equipment" className="scroll-mt-20 border-t border-white/12 pt-12">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-[var(--font-display)] text-3xl font-semibold tracking-wide text-[#ECEEF0]">
                02. Signature Equipment &amp; Frost Callouts
              </h2>
              <span className="font-mono text-xs text-[#9AA3AD]">
                6 Procedural Gear Assemblies · Zero External Meshes
              </span>
            </div>

            <div className="mt-6">
              <ConceptPlate
                src={equipmentPlateUrl}
                alt="Marcus Hale frosted security gear detail sheet"
                plateCode="PLATE 04 · EQUIPMENT & FROST DETAIL SHEET"
                caption="Badge #407, cracked aluminum baton flashlight, VHF shoulder mic, leather duty belt & peaked cap"
                aspectClass="aspect-[16/9]"
              />
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
              {EQUIPMENT_ITEMS.map((item) => (
                <article
                  key={item.id}
                  className="flex flex-col justify-between border border-white/12 bg-[#12161B] p-5"
                >
                  <div>
                    <div className="flex items-baseline justify-between gap-3 border-b border-white/8 pb-3">
                      <div className="flex items-baseline gap-2.5">
                        <span className="font-mono text-xs font-semibold text-[#92D6FF] tabular-nums">
                          {item.index}
                        </span>
                        <h3 className="font-[var(--font-display)] text-xl font-semibold text-[#ECEEF0]">
                          {item.name}
                        </h3>
                      </div>
                    </div>
                    <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 font-mono text-[11px] text-[#9AA3AD] tabular-nums">
                      <span>BONE: {item.mountBone}</span>
                      <span>SPEC: {item.dimensions}</span>
                    </div>
                    <p className="mt-3 text-sm leading-relaxed text-[#CFD5DC]">
                      {item.description}
                    </p>
                  </div>
                  <p className="mt-3 border-t border-white/8 pt-3 text-xs leading-relaxed text-[#92D6FF]/90">
                    Cryogenic Detail: {item.horrorDetail}
                  </p>
                </article>
              ))}
            </div>
          </section>

          {/* ================================================================= */}
          {/* 03. BLENDER 4.X PBR MATERIALS & FROST SHADERS                     */}
          {/* ================================================================= */}
          <section id="cs-materials" className="scroll-mt-20 border-t border-white/12 pt-12">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-[var(--font-display)] text-3xl font-semibold tracking-wide text-[#ECEEF0]">
                  03. Blender 4.x Principled BSDF Material Suite
                </h2>
                <p className="mt-1 text-sm text-[#9AA3AD]">
                  Exact shader parameters packed into{' '}
                  <code className="font-mono text-xs text-[#E6E8EA]">NS_MarcusHale_407.glb</code>{' '}
                  and{' '}
                  <code className="font-mono text-xs text-[#E6E8EA]">marcus_hale_407.blend</code>.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1 border border-white/12 bg-[#12161B] p-1">
                {(
                  [
                    ['all', 'All Surfaces'],
                    ['clothing', 'Clothing & Frost'],
                    ['anatomy', 'Anatomy & Eyes'],
                    ['gear', 'Security Gear'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setMaterialFilter(key)}
                    className={`px-3 py-1.5 font-mono text-[11px] uppercase transition-colors ${
                      materialFilter === key
                        ? 'bg-[#D99B38] font-semibold text-[#0B0D0F]'
                        : 'text-[#9AA3AD] hover:text-[#E6E8EA]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-6 overflow-x-auto border border-white/12 bg-[#12161B]">
              <table className="w-full min-w-[740px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-white/12 bg-[#161B21] font-mono text-[10px] tracking-wider text-[#9AA3AD] uppercase">
                    <th className="px-4 py-3">Material Slot</th>
                    <th className="px-4 py-3">Swatch / Hex</th>
                    <th className="px-4 py-3 text-right">Metal</th>
                    <th className="px-4 py-3 text-right">Rough</th>
                    <th className="px-4 py-3 text-right">Coat</th>
                    <th className="px-4 py-3 text-right">SSS</th>
                    <th className="px-4 py-3">Blender 4.x Shader Recipe</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/8">
                  {filteredMaterials.map((mat) => (
                    <tr key={mat.id} className="hover:bg-white/[0.02]">
                      <td className="px-4 py-3 font-mono font-medium text-[#ECEEF0]">
                        <div>{mat.name}</div>
                        <div className="mt-0.5 text-[10px] text-[#7D8791]">{mat.categoryLabel}</div>
                      </td>
                      <td className="px-4 py-3 font-mono text-[#CFD5DC]">
                        <div className="flex items-center gap-2.5">
                          <span
                            className="inline-block h-5 w-5 shrink-0 border border-white/25"
                            style={{ backgroundColor: mat.srgbHex }}
                          />
                          <span>{mat.srgbHex}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-[#CFD5DC]">
                        {mat.metallic.toFixed(2)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-[#CFD5DC]">
                        {mat.roughness.toFixed(2)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-[#CFD5DC]">
                        {mat.coatWeight.toFixed(2)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-[#92D6FF]">
                        {mat.subsurfaceWeight.toFixed(2)}
                      </td>
                      <td className="max-w-md px-4 py-3 leading-relaxed text-[#9AA3AD]">
                        {mat.blenderNotes}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* ================================================================= */}
          {/* 04. 28-BONE RIG HIERARCHY & INTERACTIVE HORROR POSE INSPECTOR     */}
          {/* ================================================================= */}
          <section id="cs-rig" className="scroll-mt-20 border-t border-white/12 pt-12">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-[var(--font-display)] text-3xl font-semibold tracking-wide text-[#ECEEF0]">
                04. 28-Bone Rig &amp; Horror Pose Inspector
              </h2>
              <span className="font-mono text-xs text-[#9AA3AD]">
                4 Exported NLA Tracks · Secondary Coat Skirt &amp; #407 Lanyard Chain
              </span>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Interactive Pose Tabs + Detail Panel */}
              <div className="border border-white/12 bg-[#12161B] p-5 lg:col-span-7">
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {HORROR_POSES.map((pose) => (
                    <button
                      key={pose.id}
                      type="button"
                      onClick={() => setActivePoseId(pose.id)}
                      className={`min-h-[42px] border px-2.5 py-2 text-left font-mono text-[11px] transition-colors ${
                        activePose.id === pose.id
                          ? 'border-[#D99B38] bg-[#D99B38]/15 text-[#F0C16B]'
                          : 'border-white/10 bg-[#161B21] text-[#9AA3AD] hover:border-white/25 hover:text-[#E6E8EA]'
                      }`}
                    >
                      {pose.title}
                    </button>
                  ))}
                </div>

                <div className="mt-5 border-t border-white/10 pt-5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-[var(--font-display)] text-2xl font-semibold text-[#ECEEF0]">
                      {activePose.title}
                    </h3>
                    <code className="font-mono text-xs text-[#92D6FF]">
                      NLA: {activePose.actionName}
                    </code>
                  </div>

                  <p className="mt-2 font-mono text-[11px] text-[#D99B38]">
                    STAGE: {activePose.floor14Location}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-[#CFD5DC]">
                    {activePose.narrativeCue}
                  </p>
                  <p className="mt-2 text-xs text-[#9AA3AD]">Camera Note: {activePose.cameraNote}</p>

                  {/* Active Bone Euler Table */}
                  <div className="mt-5 border-t border-white/10 pt-4">
                    <div className="font-mono text-[10px] tracking-wider text-[#9AA3AD] uppercase">
                      Baked Pose Bone Rotations (Degrees XYZ)
                    </div>
                    {Object.keys(activePose.boneRotations).length === 0 ? (
                      <p className="mt-2 font-mono text-xs text-[#7D8791]">
                        All 28 bones at neutral 0°, 0°, 0° bind orientation.
                      </p>
                    ) : (
                      <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {Object.entries(activePose.boneRotations).map(([bone, [rx, ry, rz]]) => (
                          <div
                            key={bone}
                            className="flex items-center justify-between border border-white/8 bg-[#161B21] px-3 py-1.5 font-mono text-[11px] tabular-nums"
                          >
                            <span className="text-[#E6E8EA]">{bone}</span>
                            <span className="text-[#92D6FF]">
                              {rx}°, {ry}°, {rz}°
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* 28-Bone Armature Tree */}
              <div className="border border-white/12 bg-[#12161B] p-5 lg:col-span-5">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <div className="flex items-center gap-2">
                    <Layers className="h-4 w-4 text-[#92D6FF]" />
                    <h3 className="font-[var(--font-display)] text-lg font-semibold text-[#ECEEF0]">
                      Armature Hierarchy ({ARMATURE_BONES.length} Bones)
                    </h3>
                  </div>
                  <span className="font-mono text-[10px] text-[#9AA3AD] uppercase">
                    Head Z (m)
                  </span>
                </div>
                <div className="mt-3 max-h-[340px] space-y-1 overflow-y-auto pr-1 font-mono text-[11px] tabular-nums">
                  {ARMATURE_BONES.map((bone) => (
                    <div
                      key={bone.name}
                      className="flex items-center justify-between border-b border-white/5 py-1"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={`inline-block h-1.5 w-1.5 ${
                            bone.role === 'secondary'
                              ? 'bg-[#92D6FF]'
                              : bone.role === 'core'
                                ? 'bg-[#D99B38]'
                                : 'bg-white/40'
                          }`}
                        />
                        <span className="text-[#E6E8EA]">{bone.name}</span>
                        {bone.parent && (
                          <span className="text-[10px] text-[#6E7882]">← {bone.parent}</span>
                        )}
                      </div>
                      <span className="text-[#9AA3AD]">{bone.head[2].toFixed(2)}m</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* ================================================================= */}
          {/* 05. BUILT 3D ASSET & CUSTOMIZABLE BLENDER / COLAB PIPELINE        */}
          {/* ================================================================= */}
          <section id="cs-pipeline" className="scroll-mt-20 border-t border-white/12 pt-12 pb-8">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h2 className="font-[var(--font-display)] text-3xl font-semibold tracking-wide text-[#ECEEF0]">
                  05. Exported 3D Character &amp; Blender / Colab Pipeline
                </h2>
                <p className="mt-1 text-sm text-[#9AA3AD]">
                  Download the pre-built rigged{' '}
                  <code className="font-mono text-xs text-[#E6E8EA]">NS_MarcusHale_407.glb</code>{' '}
                  directly, or customize and export the reproducible Blender 4.x Python / Google
                  Colab pipeline.
                </p>
              </div>
            </div>

            {/* Direct Pre-Built Asset Banner */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border border-[#92D6FF]/30 bg-[#10171D] p-5">
              <div className="flex items-start gap-3">
                <Box className="mt-0.5 h-5 w-5 shrink-0 text-[#92D6FF]" />
                <div>
                  <div className="font-mono text-xs font-semibold tracking-wider text-[#92D6FF] uppercase">
                    Pre-Built in Blender 4.0.2 · Ready for Three.js / Godot / Unity
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#CFD5DC]">
                    <code>src/assets/models/NS_MarcusHale_407.glb</code> — 28-bone skinned
                    armature, 4 baked NLA actions, packed procedural #407 badge &amp; hoarfrost PBR
                    maps. Editable <code>marcus_hale_407.blend</code> is also stored under{' '}
                    <code>tools/blender/exports/marcus_hale/</code>.
                  </p>
                </div>
              </div>
              <a
                href={marcusGlbUrl}
                download="NS_MarcusHale_407.glb"
                className="inline-flex min-h-[44px] items-center gap-2 bg-[#D99B38] px-5 text-xs font-semibold tracking-wider text-[#0B0D0F] uppercase transition-colors hover:bg-[#E4AA4B]"
              >
                <Download className="h-4 w-4" />
                <span>Download NS_MarcusHale_407.glb</span>
              </a>
            </div>

            {/* Pipeline Configurator Controls */}
            <div className="mt-6 grid grid-cols-1 gap-4 border border-white/12 bg-[#12161B] p-5 md:grid-cols-2 lg:grid-cols-4">
              <div>
                <div className="font-mono text-[10px] tracking-wider text-[#9AA3AD] uppercase">
                  Compute Backend
                </div>
                <div className="mt-2 grid grid-cols-2 gap-1.5">
                  {(['auto-gpu', 'cpu'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setConfig((c) => ({ ...c, computeBackend: mode }))}
                      className={`min-h-[38px] border font-mono text-[11px] uppercase transition-colors ${
                        config.computeBackend === mode
                          ? 'border-[#D99B38] bg-[#D99B38]/15 text-[#F0C16B]'
                          : 'border-white/10 bg-[#161B21] text-[#9AA3AD]'
                      }`}
                    >
                      {mode === 'auto-gpu' ? 'GPU Auto' : 'CPU Only'}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="font-mono text-[10px] tracking-wider text-[#9AA3AD] uppercase">
                  Render Resolution
                </div>
                <div className="mt-2 grid grid-cols-2 gap-1.5">
                  {([1024, 2048] as const).map((res) => (
                    <button
                      key={res}
                      type="button"
                      onClick={() => setConfig((c) => ({ ...c, renderResolution: res }))}
                      className={`min-h-[38px] border font-mono text-[11px] tabular-nums transition-colors ${
                        config.renderResolution === res
                          ? 'border-[#D99B38] bg-[#D99B38]/15 text-[#F0C16B]'
                          : 'border-white/10 bg-[#161B21] text-[#9AA3AD]'
                      }`}
                    >
                      {res}px
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="font-mono text-[10px] tracking-wider text-[#9AA3AD] uppercase">
                  Cycles Samples
                </div>
                <div className="mt-2 grid grid-cols-2 gap-1.5">
                  {([48, 96] as const).map((samples) => (
                    <button
                      key={samples}
                      type="button"
                      onClick={() => setConfig((c) => ({ ...c, cyclesSamples: samples }))}
                      className={`min-h-[38px] border font-mono text-[11px] tabular-nums transition-colors ${
                        config.cyclesSamples === samples
                          ? 'border-[#D99B38] bg-[#D99B38]/15 text-[#F0C16B]'
                          : 'border-white/10 bg-[#161B21] text-[#9AA3AD]'
                      }`}
                    >
                      {samples} spp
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="font-mono text-[10px] tracking-wider text-[#9AA3AD] uppercase">
                  Colab Google Drive
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setConfig((c) => ({ ...c, mountGoogleDrive: !c.mountGoogleDrive }))
                  }
                  className={`mt-2 min-h-[38px] w-full border font-mono text-[11px] uppercase transition-colors ${
                    config.mountGoogleDrive
                      ? 'border-[#D99B38] bg-[#D99B38]/15 text-[#F0C16B]'
                      : 'border-white/10 bg-[#161B21] text-[#9AA3AD]'
                  }`}
                >
                  {config.mountGoogleDrive ? 'Drive Mount: Enabled' : 'Drive Mount: Off'}
                </button>
              </div>

              {/* Export Pose Checkboxes */}
              <div className="border-t border-white/10 pt-4 md:col-span-2 lg:col-span-4">
                <div className="font-mono text-[10px] tracking-wider text-[#9AA3AD] uppercase">
                  Included NLA Horror Actions
                </div>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {HORROR_POSES.map((pose) => {
                    const checked = config.exportPoses[pose.id];
                    return (
                      <button
                        key={pose.id}
                        type="button"
                        onClick={() => togglePoseExport(pose.id)}
                        className={`inline-flex min-h-[36px] items-center gap-2 border px-3 font-mono text-[11px] transition-colors ${
                          checked
                            ? 'border-[#92D6FF]/55 bg-[#92D6FF]/10 text-[#E6E8EA]'
                            : 'border-white/10 bg-[#161B21] text-[#7D8791]'
                        }`}
                      >
                        <Sparkles className="h-3 w-3 text-[#92D6FF]" />
                        <span>{pose.title}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Export Action Bar */}
            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleDownloadPython}
                className="inline-flex min-h-[44px] items-center gap-2 border border-white/18 bg-[#161B21] px-4 text-xs font-semibold text-[#E6E8EA] transition-colors hover:border-[#D99B38] hover:text-white"
              >
                <FileCode2 className="h-4 w-4 text-[#D99B38]" />
                <span>Download Blender Script (.py)</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadColab}
                className="inline-flex min-h-[44px] items-center gap-2 border border-white/18 bg-[#161B21] px-4 text-xs font-semibold text-[#E6E8EA] transition-colors hover:border-[#D99B38] hover:text-white"
              >
                <Code2 className="h-4 w-4 text-[#D99B38]" />
                <span>Download Colab Notebook (.ipynb)</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadSpec}
                className="inline-flex min-h-[44px] items-center gap-2 border border-white/14 bg-[#12161B] px-4 text-xs font-medium text-[#CFD5DC] transition-colors hover:border-white/30 hover:text-white"
              >
                <FileJson className="h-4 w-4 text-[#92D6FF]" />
                <span>Download Spec (.json)</span>
              </button>
              <button
                type="button"
                onClick={() => void handleCopyCode()}
                className="ml-auto inline-flex min-h-[44px] items-center gap-2 border border-white/14 bg-[#12161B] px-4 font-mono text-xs text-[#CFD5DC] transition-colors hover:border-white/30 hover:text-white"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#67B887]" />
                    <span className="text-[#67B887]">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy Active Code</span>
                  </>
                )}
              </button>
            </div>

            {/* Live Tabbed Script / Notebook Preview */}
            <div className="mt-4 border border-white/12 bg-[#0D1014]">
              <div className="flex items-center justify-between border-b border-white/10 px-4 py-2">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setActiveCodeTab('blender')}
                    className={`px-3 py-1 font-mono text-[11px] transition-colors ${
                      activeCodeTab === 'blender'
                        ? 'bg-white/10 text-[#ECEEF0]'
                        : 'text-[#8C96A0] hover:text-[#E6E8EA]'
                    }`}
                  >
                    build_marcus_hale.py
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveCodeTab('colab')}
                    className={`px-3 py-1 font-mono text-[11px] transition-colors ${
                      activeCodeTab === 'colab'
                        ? 'bg-white/10 text-[#ECEEF0]'
                        : 'text-[#8C96A0] hover:text-[#E6E8EA]'
                    }`}
                  >
                    marcus_hale_407_colab.ipynb
                  </button>
                </div>
                <span className="font-mono text-[10px] text-[#6E7882] tabular-nums">
                  {activeCodeTab === 'blender'
                    ? `${blenderScript.split('\n').length} lines`
                    : `${(colabJson.length / 1024).toFixed(1)} KB`}
                </span>
              </div>
              <pre className="max-h-[340px] overflow-auto p-4 font-mono text-[11px] leading-relaxed text-[#B6BEC7]">
                <code>
                  {activeCodeTab === 'blender'
                    ? blenderScript.slice(0, 6500) +
                      (blenderScript.length > 6500
                        ? '\n\n# ... (download or copy for full script) ...'
                        : '')
                    : colabJson.slice(0, 5500) +
                      (colabJson.length > 5500
                        ? '\n\n// ... (download .ipynb for complete notebook) ...'
                        : '')}
                </code>
              </pre>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
