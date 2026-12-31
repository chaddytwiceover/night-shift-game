import baseBlenderScript from '../../tools/blender/build_marcus_hale.py?raw';
import {
  ANATOMY_METRICS,
  ARMATURE_BONES,
  CHARACTER_MATERIALS,
  EQUIPMENT_ITEMS,
  HORROR_POSES,
  MARCUS_HALE_IDENTITY,
  type PoseId,
} from '../data/marcusHaleSpec';

export interface ColabPipelineConfig {
  computeBackend: 'auto-gpu' | 'cpu';
  renderResolution: 1024 | 2048;
  cyclesSamples: 48 | 96;
  mountGoogleDrive: boolean;
  exportPoses: Record<PoseId, boolean>;
}

export const DEFAULT_COLAB_CONFIG: ColabPipelineConfig = {
  computeBackend: 'auto-gpu',
  renderResolution: 1024,
  cyclesSamples: 48,
  mountGoogleDrive: false,
  exportPoses: {
    'a-pose': true,
    'stalk-idle': true,
    'pilaster-peek': true,
    'glass-reach': true,
  },
};

/**
 * Generates the customized standalone `build_marcus_hale.py` script reflecting the
 * user's chosen resolution, Cycles sample count, compute backend, and pose selection.
 */
export function generateBlenderPythonScript(config: ColabPipelineConfig): string {
  const enabledPoseNames = HORROR_POSES.filter((p) => config.exportPoses[p.id]).map(
    (p) => p.actionName,
  );
  const poseBanner = [
    '# =============================================================================',
    '# Generated from NIGHT SHIFT — Marcus Hale (#407) Character Design Sheet',
    `# Compute Backend : ${config.computeBackend === 'auto-gpu' ? 'GPU (with CPU fallback)' : 'CPU'}`,
    `# Render Settings : ${config.renderResolution}px @ ${config.cyclesSamples} Cycles samples`,
    `# Included Poses  : ${enabledPoseNames.join(', ') || 'A_Pose_Bind'}`,
    '# =============================================================================',
    '',
  ].join('\n');

  const deviceFlag = config.computeBackend === 'auto-gpu' ? 'GPU' : 'CPU';
  let script = baseBlenderScript
    .replace('default=24', `default=${config.cyclesSamples}`)
    .replace('default=480', `default=${Math.round(config.renderResolution / 2)}`)
    .replace('default="CPU"', `default="${deviceFlag}"`);

  if (enabledPoseNames.length > 0 && enabledPoseNames.length < HORROR_POSES.length) {
    const filterLine = `ALLOWED_ACTIONS = ${JSON.stringify(enabledPoseNames)}\nPOSE_ACTIONS = [p for p in POSE_ACTIONS if p[0] in ALLOWED_ACTIONS] or POSE_ACTIONS[:1]\n\ndef build_armature_and_bind`;
    script = script.replace('def build_armature_and_bind', filterLine);
  }

  return `${poseBanner}${script}`;
}

/**
 * Builds a complete, valid nbformat 4.5 Google Colab `.ipynb` notebook that installs
 * Blender 4.2 LTS, writes `build_marcus_hale.py`, executes the rig/pose/render pipeline,
 * displays the turnaround contact sheet inline, and packages `.blend` + `.glb` + renders.
 */
export function generateColabNotebookJson(config: ColabPipelineConfig): string {
  const pythonScript = generateBlenderPythonScript(config);
  const deviceArg = config.computeBackend === 'auto-gpu' ? 'GPU' : 'CPU';
  const tileRes = Math.round(config.renderResolution / 2);

  const driveCellLines = config.mountGoogleDrive
    ? [
        'from google.colab import drive',
        'drive.mount("/content/drive")',
        'OUT_DIR = "/content/drive/MyDrive/NIGHT_SHIFT/MarcusHale_407"',
        'import os; os.makedirs(OUT_DIR, exist_ok=True)',
      ]
    : ['OUT_DIR = "/content/marcus_hale_407"'];

  const notebook = {
    nbformat: 4,
    nbformat_minor: 5,
    metadata: {
      colab: {
        name: 'marcus_hale_407_colab.ipynb',
        provenance: [],
        gpuType: config.computeBackend === 'auto-gpu' ? 'T4' : undefined,
      },
      kernelspec: {
        display_name: 'Python 3',
        name: 'python3',
      },
      language_info: {
        name: 'python',
        version: '3.10.0',
      },
    },
    cells: [
      {
        cell_type: 'markdown',
        metadata: {},
        source: [
          '# NIGHT SHIFT — Marcus Hale (#407) Headless Blender 4.2 LTS Pipeline\n',
          '\n',
          'Generates the complete rigged 3D character asset package for **Former Night Officer Marcus Hale (#407)**:\n',
          '- `marcus_hale_407.blend` (editable source file with packed PBR textures)\n',
          '- `NS_MarcusHale_407.glb` (game-ready 28-bone rigged GLB with 4 baked NLA horror actions)\n',
          '- `marcus_hale_3d_turnaround.png` (4-panel Cycles studio & horror pose turnaround)\n',
          '- `marcus_hale_manifest.json` (bounds, triangle count, bone & material audit)\n',
        ],
      },
      {
        cell_type: 'code',
        execution_count: null,
        metadata: {},
        outputs: [],
        source: [
          '#@title 1. Install Blender 4.2 LTS + Headless Libraries\n',
          'import os\n',
          '!apt-get -qq update && apt-get -qq install -y libxi6 libxkbcommon0 libxrender1 libsm6 libgl1\n',
          'BLENDER_BIN = "/content/blender-4.2.0-linux-x64/blender"\n',
          'if not os.path.exists(BLENDER_BIN):\n',
          '    !wget -q --show-progress https://download.blender.org/release/Blender4.2/blender-4.2.0-linux-x64.tar.xz -O /content/blender-4.2.0.tar.xz\n',
          '    !tar -xf /content/blender-4.2.0.tar.xz -C /content/\n',
          '    !rm -f /content/blender-4.2.0.tar.xz\n',
          '!{BLENDER_BIN} --version\n',
          '!pip -q install pillow\n',
          ...driveCellLines.map((l) => `${l}\n`),
        ],
      },
      {
        cell_type: 'code',
        execution_count: null,
        metadata: {},
        outputs: [],
        source: [
          '#@title 2. Write Self-Contained build_marcus_hale.py Generator\n',
          'SCRIPT_CONTENT = ' + JSON.stringify(pythonScript) + '\n',
          'with open("/content/build_marcus_hale.py", "w", encoding="utf-8") as f:\n',
          '    f.write(SCRIPT_CONTENT)\n',
          'print(f"Wrote /content/build_marcus_hale.py ({len(SCRIPT_CONTENT):,} chars)")\n',
        ],
      },
      {
        cell_type: 'code',
        execution_count: null,
        metadata: {},
        outputs: [],
        source: [
          '#@title 3. Execute Headless Blender Build, Rig, Pose, Export & Cycles Render\n',
          `!{BLENDER_BIN} --background --python /content/build_marcus_hale.py -- \\\n`,
          `    --out {OUT_DIR} --samples ${config.cyclesSamples} --res ${tileRes} --device ${deviceArg}\n`,
        ],
      },
      {
        cell_type: 'code',
        execution_count: null,
        metadata: {},
        outputs: [],
        source: [
          '#@title 4. Preview Turnaround Sheet & Package Download ZIP\n',
          'import json, zipfile\n',
          'from pathlib import Path\n',
          'from IPython.display import display, Image as IPyImage\n',
          '\n',
          'manifest = json.load(open(f"{OUT_DIR}/marcus_hale_manifest.json"))\n',
          'print(json.dumps(manifest, indent=2))\n',
          'display(IPyImage(filename=f"{OUT_DIR}/marcus_hale_3d_turnaround.png"))\n',
          '\n',
          'zip_path = Path("/content/NS_MarcusHale_407_Package.zip")\n',
          'with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:\n',
          '    for p in sorted(Path(OUT_DIR).rglob("*")):\n',
          '        if p.is_file():\n',
          '            zf.write(p, p.relative_to(OUT_DIR))\n',
          'print(f"Packaged {zip_path} ({zip_path.stat().st_size / 1024:.1f} KB)")\n',
          'try:\n',
          '    from google.colab import files\n',
          '    files.download(str(zip_path))\n',
          'except ImportError:\n',
          '    print("Run inside Google Colab for automatic browser download.")\n',
        ],
      },
    ],
  };

  return JSON.stringify(notebook, null, 2);
}

/**
 * Exports the complete machine-readable Marcus Hale (#407) Character Design Spec JSON.
 */
export function generateCharacterSpecJson(): string {
  return JSON.stringify(
    {
      identity: MARCUS_HALE_IDENTITY,
      anatomyMetrics: ANATOMY_METRICS,
      equipment: EQUIPMENT_ITEMS,
      materials: CHARACTER_MATERIALS,
      armature: ARMATURE_BONES,
      poses: HORROR_POSES,
    },
    null,
    2,
  );
}

export function triggerBlobDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
