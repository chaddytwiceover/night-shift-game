/**
 * Canonical Character Design Specification for Former Night Officer Marcus Hale (#407).
 * Single source of truth shared between the in-app Character Design Sheet UI,
 * the generated Blender 4.x Python script, and the Google Colab notebook exporter.
 */

export type MaterialCategory = 'clothing' | 'anatomy' | 'gear';
export type PoseId = 'a-pose' | 'stalk-idle' | 'pilaster-peek' | 'glass-reach';

export interface AnatomyMetric {
  label: string;
  value: string;
  note: string;
}

export interface EquipmentItem {
  id: string;
  index: string;
  name: string;
  mountBone: string;
  dimensions: string;
  materials: string[];
  description: string;
  horrorDetail: string;
}

export interface CharacterMaterialSpec {
  id: string;
  name: string;
  category: MaterialCategory;
  categoryLabel: string;
  srgbHex: string;
  secondaryHex?: string;
  metallic: number;
  roughness: number;
  coatWeight: number;
  subsurfaceWeight: number;
  emissionHex?: string;
  emissionStrength?: number;
  blenderNotes: string;
}

export interface BoneSpec {
  name: string;
  parent: string | null;
  head: [number, number, number];
  tail: [number, number, number];
  role: 'core' | 'limb' | 'secondary';
}

export interface HorrorPoseSpec {
  id: PoseId;
  actionName: string;
  title: string;
  frame: number;
  floor14Location: string;
  cameraNote: string;
  narrativeCue: string;
  boneRotations: Record<string, [number, number, number]>;
}

export const MARCUS_HALE_IDENTITY = {
  fullName: 'Marcus Hale',
  badgeNumber: '#407',
  role: 'Former Overnight Security Officer — Meridian Actuarial & Records',
  incidentDate: 'December 18, 2002 · 02:14 AM',
  incidentLocation: 'Suite 1408 Sub-Zero Microfilm Vault (-18.4°C)',
  heightMeters: 1.92,
  shoulderWidthMeters: 0.49,
  coatHemMeters: 0.56,
  armSpanMeters: 1.88,
  targetBlender: 'Blender 4.0.2 / 4.2 LTS',
  exportGlbName: 'NS_MarcusHale_407.glb',
  exportBlendName: 'marcus_hale_407.blend',
} as const;

export const ANATOMY_METRICS: readonly AnatomyMetric[] = [
  {
    label: 'Standing Stature',
    value: '1.92 m',
    note: 'Elongated gaunt silhouette (6 ft 3.5 in) towering slightly inside 2.85 m corridors',
  },
  {
    label: 'Head-to-Body Ratio',
    value: '1 : 8.1',
    note: 'Slightly stretched torso and limbs create subtle early-2000s uncanny proportion',
  },
  {
    label: 'Shoulder Breadth',
    value: '0.49 m',
    note: 'Structured wool coat epaulets accentuate stark rectangular night-guard framing',
  },
  {
    label: 'Overcoat Hem Clearance',
    value: '0.56 m',
    note: 'Mid-calf flared wool skirt rigged with 4 independent secondary skirt bones',
  },
  {
    label: 'Eye Line Height',
    value: '1.78 m',
    note: 'Recessed ice-blue pupils sit 0.24 m above player standing eye level (1.54 m)',
  },
  {
    label: 'Armature Complexity',
    value: '28 Bones',
    note: 'Standard humanoid FK rig + 4 coat-skirt hem bones + 3-link swinging #407 lanyard',
  },
];

export const EQUIPMENT_ITEMS: readonly EquipmentItem[] = [
  {
    id: 'overcoat',
    index: '01',
    name: 'Heavy Wool Security Overcoat & Storm Collar',
    mountBone: 'Spine_02 / CoatSkirt_*',
    dimensions: '1.18 m length · 0.56 m hem flare',
    materials: ['M_Hale_WoolCoat', 'M_Hale_FrostRime'],
    description:
      'Double-breasted charcoal Melton wool patrol overcoat with tailored waist cinch, flared mid-calf skirt, shoulder epaulets, and high upturned storm collar.',
    horrorDetail:
      'Dendritic white-cyan hoarfrost crusts heavily along the upturned collar rim, epaulets, sleeve cuffs, and lower hem—echoing -18.4°C vault exposure.',
  },
  {
    id: 'badge-lanyard',
    index: '02',
    name: 'Meridian #407 Laminated ID Badge & Lanyard',
    mountBone: 'Lanyard_01 → Lanyard_Badge',
    dimensions: '0.064 × 0.096 m card · 0.34 m drop',
    materials: ['M_Hale_BadgeCard', 'M_Hale_LanyardStrap', 'M_Hale_TarnishedMetal'],
    description:
      'Frayed navy-slate neck lanyard with brushed steel alligator clip carrying a laminated Meridian Actuarial security credential stamped "407 · HALE, M."',
    horrorDetail:
      '3-bone lanyard chain swings with stiff, half-frozen pendulum inertia; frost rime coats the laminate border and freezes the cord slightly off-center.',
  },
  {
    id: 'visor-cap',
    index: '03',
    name: 'Peaked Night-Guard Visor Cap',
    mountBone: 'Head',
    dimensions: '0.24 × 0.11 × 0.27 m',
    materials: ['M_Hale_CapWool', 'M_Hale_PatentVisor', 'M_Hale_TarnishedMetal'],
    description:
      'Structured early-2000s corporate security peaked cap with glossy black patent brim, chin strap band, and dull pewter Meridian shield emblem.',
    horrorDetail:
      'Casts a deep shadow across the brow so only the gaunt cheekbones and recessed pale ice-blue pupils catch corridor flashlight reflections.',
  },
  {
    id: 'duty-belt',
    index: '04',
    name: 'Leather Security Duty Belt & Pouches',
    mountBone: 'Spine_01',
    dimensions: '0.055 m strap width · 2 side pouches',
    materials: ['M_Hale_DutyLeather', 'M_Hale_TarnishedBrass'],
    description:
      'Heavy cracked black leather patrol belt cinching the wool overcoat at the waist, fitted with tarnished brass frame buckle and twin snap-flap utility pouches.',
    horrorDetail:
      'Salt-like frost deposits settle inside the leather creases and buckle prong recess, contrasting matte leather against cold metallic highlights.',
  },
  {
    id: 'patrol-flashlight',
    index: '05',
    name: 'Dead Anodized Aluminum Baton Flashlight',
    mountBone: 'Pelvis (Right Hip Loop)',
    dimensions: '0.285 m length · 0.052 m bezel Ø',
    materials: ['M_Hale_FlashlightBody', 'M_Hale_CrackedLens', 'M_Hale_FrostRime'],
    description:
      'Heavy D-cell knurled black anodized aluminum patrol torch holstered at the right hip ring.',
    horrorDetail:
      'Permanently dead—the bezel glass is star-cracked from sub-zero thermal shock with hoarfrost crystals trapped behind the lens.',
  },
  {
    id: 'shoulder-mic',
    index: '06',
    name: 'Coiled VHF Shoulder Dispatch Microphone',
    mountBone: 'Clavicle_L / Spine_02',
    dimensions: '0.062 × 0.088 × 0.032 m handset',
    materials: ['M_Hale_RadioPolymer', 'M_Hale_PttRed', 'M_Hale_TarnishedMetal'],
    description:
      'Clip-on early-2000s VHF speaker-mic anchored to the left overcoat lapel with a helical coiled cord routing down to the belt.',
    horrorDetail:
      'Stuck to Channel 04; fine white frost coats the acoustic speaker louvers and faded crimson Push-To-Talk side button.',
  },
];

export const CHARACTER_MATERIALS: readonly CharacterMaterialSpec[] = [
  {
    id: 'wool-coat',
    name: 'M_Hale_WoolCoat',
    category: 'clothing',
    categoryLabel: 'Clothing & Frost',
    srgbHex: '#1D2228',
    secondaryHex: '#333C45',
    metallic: 0.0,
    roughness: 0.91,
    coatWeight: 0.0,
    subsurfaceWeight: 0.0,
    blenderNotes:
      'Heavy Melton charcoal wool: NoiseTexture (Scale 240, Detail 8) drives subtle weave bump (0.18) and dark moisture-damp roughness patches (0.84–0.96).',
  },
  {
    id: 'frost-rime',
    name: 'M_Hale_FrostRime',
    category: 'clothing',
    categoryLabel: 'Clothing & Frost',
    srgbHex: '#BFE4FA',
    secondaryHex: '#73A6C8',
    metallic: 0.04,
    roughness: 0.24,
    coatWeight: 0.65,
    subsurfaceWeight: 0.18,
    emissionHex: '#8CC9EC',
    emissionStrength: 0.12,
    blenderNotes:
      'Dendritic crystalline hoarfrost: packed PIL frost-crystal map + Coat Weight 0.65 + subtle ice-blue sheen so grazing flashlight beams ignite crystal edges.',
  },
  {
    id: 'cap-wool',
    name: 'M_Hale_CapWool',
    category: 'clothing',
    categoryLabel: 'Clothing & Frost',
    srgbHex: '#171C22',
    metallic: 0.0,
    roughness: 0.88,
    coatWeight: 0.0,
    subsurfaceWeight: 0.0,
    blenderNotes:
      'Darker navy-charcoal gabardine uniform weave contrasting slightly against the dusted storm collar.',
  },
  {
    id: 'frostbitten-skin',
    name: 'M_Hale_FrostSkin',
    category: 'anatomy',
    categoryLabel: 'Anatomy & Eyes',
    srgbHex: '#8A98A3',
    secondaryHex: '#4E5B68',
    metallic: 0.0,
    roughness: 0.62,
    coatWeight: 0.12,
    subsurfaceWeight: 0.32,
    blenderNotes:
      'Hypothermic pale slate-gray skin with cool bluish Subsurface Weight (0.32), darkened orbital hollows, and micro-pore roughness breakup.',
  },
  {
    id: 'cryo-eyes',
    name: 'M_Hale_CryoEyes',
    category: 'anatomy',
    categoryLabel: 'Anatomy & Eyes',
    srgbHex: '#A8E2FF',
    metallic: 0.0,
    roughness: 0.08,
    coatWeight: 0.9,
    subsurfaceWeight: 0.0,
    emissionHex: '#92D6FF',
    emissionStrength: 2.2,
    blenderNotes:
      'Recessed pale ice-blue iris/pupil emission (strength 2.2) seated deeply behind dark orbital sockets so eyes glimmer down dark Floor 14 hallways.',
  },
  {
    id: 'orbital-shadow',
    name: 'M_Hale_OrbitalDark',
    category: 'anatomy',
    categoryLabel: 'Anatomy & Eyes',
    srgbHex: '#13171C',
    metallic: 0.0,
    roughness: 0.86,
    coatWeight: 0.0,
    subsurfaceWeight: 0.0,
    blenderNotes:
      'Matte sunken eye-socket cavity preventing bright ambient bounce from flattening the recessed glowing irises.',
  },
  {
    id: 'duty-leather',
    name: 'M_Hale_DutyLeather',
    category: 'gear',
    categoryLabel: 'Security Gear',
    srgbHex: '#1F1D1B',
    metallic: 0.0,
    roughness: 0.56,
    coatWeight: 0.18,
    subsurfaceWeight: 0.0,
    blenderNotes:
      'Scuffed early-2000s black utility belt leather and patrol boots with slight burnished edge sheen.',
  },
  {
    id: 'patent-visor',
    name: 'M_Hale_PatentVisor',
    category: 'gear',
    categoryLabel: 'Security Gear',
    srgbHex: '#15181C',
    metallic: 0.08,
    roughness: 0.16,
    coatWeight: 0.85,
    subsurfaceWeight: 0.0,
    blenderNotes:
      'High-gloss patent cap brim catching thin cold rim reflections from overhead corridor fluorescents.',
  },
  {
    id: 'tarnished-brass',
    name: 'M_Hale_TarnishedBrass',
    category: 'gear',
    categoryLabel: 'Security Gear',
    srgbHex: '#8E7748',
    metallic: 0.82,
    roughness: 0.42,
    coatWeight: 0.0,
    subsurfaceWeight: 0.0,
    blenderNotes:
      'Aged brass belt buckle and cap hardware toned down to fit Meridian’s desaturated nocturnal palette.',
  },
  {
    id: 'flashlight-body',
    name: 'M_Hale_FlashlightBody',
    category: 'gear',
    categoryLabel: 'Security Gear',
    srgbHex: '#282E34',
    metallic: 0.72,
    roughness: 0.36,
    coatWeight: 0.0,
    subsurfaceWeight: 0.0,
    blenderNotes:
      'Black anodized knurled aluminum baton flashlight body with worn metallic bevel highlights.',
  },
  {
    id: 'badge-card',
    name: 'M_Hale_BadgeCard',
    category: 'gear',
    categoryLabel: 'Security Gear',
    srgbHex: '#D6DCE0',
    metallic: 0.0,
    roughness: 0.24,
    coatWeight: 0.6,
    subsurfaceWeight: 0.0,
    blenderNotes:
      'Programmatically generated PIL PNG ("MERIDIAN ACTUARIAL · #407 · HALE, M. · NIGHT OPS") packed into GLB with glossy laminated coat.',
  },
  {
    id: 'radio-polymer',
    name: 'M_Hale_RadioPolymer',
    category: 'gear',
    categoryLabel: 'Security Gear',
    srgbHex: '#262B30',
    metallic: 0.04,
    roughness: 0.54,
    coatWeight: 0.0,
    subsurfaceWeight: 0.0,
    blenderNotes:
      'Textured charcoal ABS handset and helical VHF cord clipped to the left shoulder lapel, paired with faded crimson PTT accent (#8E2A23).',
  },
];

export const ARMATURE_BONES: readonly BoneSpec[] = [
  { name: 'Root', parent: null, head: [0, 0, 0], tail: [0, 0, 0.14], role: 'core' },
  { name: 'Pelvis', parent: 'Root', head: [0, 0, 0.96], tail: [0, 0, 1.1], role: 'core' },
  { name: 'Spine_01', parent: 'Pelvis', head: [0, 0, 1.1], tail: [0, 0, 1.3], role: 'core' },
  { name: 'Spine_02', parent: 'Spine_01', head: [0, 0, 1.3], tail: [0, 0, 1.54], role: 'core' },
  { name: 'Neck', parent: 'Spine_02', head: [0, 0, 1.54], tail: [0, 0, 1.66], role: 'core' },
  { name: 'Head', parent: 'Neck', head: [0, 0, 1.66], tail: [0, 0, 1.92], role: 'core' },

  { name: 'Clavicle_L', parent: 'Spine_02', head: [0.04, 0, 1.51], tail: [0.19, 0, 1.52], role: 'limb' },
  { name: 'UpperArm_L', parent: 'Clavicle_L', head: [0.19, 0, 1.52], tail: [0.33, 0, 1.24], role: 'limb' },
  { name: 'Forearm_L', parent: 'UpperArm_L', head: [0.33, 0, 1.24], tail: [0.43, 0, 0.96], role: 'limb' },
  { name: 'Hand_L', parent: 'Forearm_L', head: [0.43, 0, 0.96], tail: [0.47, 0, 0.84], role: 'limb' },

  { name: 'Clavicle_R', parent: 'Spine_02', head: [-0.04, 0, 1.51], tail: [-0.19, 0, 1.52], role: 'limb' },
  { name: 'UpperArm_R', parent: 'Clavicle_R', head: [-0.19, 0, 1.52], tail: [-0.33, 0, 1.24], role: 'limb' },
  { name: 'Forearm_R', parent: 'UpperArm_R', head: [-0.33, 0, 1.24], tail: [-0.43, 0, 0.96], role: 'limb' },
  { name: 'Hand_R', parent: 'Forearm_R', head: [-0.43, 0, 0.96], tail: [-0.47, 0, 0.84], role: 'limb' },

  { name: 'Thigh_L', parent: 'Pelvis', head: [0.1, 0, 0.95], tail: [0.1, 0, 0.52], role: 'limb' },
  { name: 'Shin_L', parent: 'Thigh_L', head: [0.1, 0, 0.52], tail: [0.1, 0, 0.1], role: 'limb' },
  { name: 'Foot_L', parent: 'Shin_L', head: [0.1, 0, 0.1], tail: [0.1, -0.14, 0.03], role: 'limb' },

  { name: 'Thigh_R', parent: 'Pelvis', head: [-0.1, 0, 0.95], tail: [-0.1, 0, 0.52], role: 'limb' },
  { name: 'Shin_R', parent: 'Thigh_R', head: [-0.1, 0, 0.52], tail: [-0.1, 0, 0.1], role: 'limb' },
  { name: 'Foot_R', parent: 'Shin_R', head: [-0.1, 0, 0.1], tail: [-0.1, -0.14, 0.03], role: 'limb' },

  // Secondary coat-skirt bones (4x)
  { name: 'CoatSkirt_F', parent: 'Pelvis', head: [0, -0.14, 0.94], tail: [0, -0.22, 0.56], role: 'secondary' },
  { name: 'CoatSkirt_B', parent: 'Pelvis', head: [0, 0.14, 0.94], tail: [0, 0.22, 0.56], role: 'secondary' },
  { name: 'CoatSkirt_L', parent: 'Pelvis', head: [0.17, 0, 0.94], tail: [0.24, 0, 0.56], role: 'secondary' },
  { name: 'CoatSkirt_R', parent: 'Pelvis', head: [-0.17, 0, 0.94], tail: [-0.24, 0, 0.56], role: 'secondary' },

  // Secondary swinging #407 ID lanyard chain (3x) + Shoulder mic anchor
  { name: 'Lanyard_01', parent: 'Spine_02', head: [0, -0.11, 1.5], tail: [0, -0.135, 1.38], role: 'secondary' },
  { name: 'Lanyard_02', parent: 'Lanyard_01', head: [0, -0.135, 1.38], tail: [0, -0.15, 1.26], role: 'secondary' },
  { name: 'Lanyard_Badge', parent: 'Lanyard_02', head: [0, -0.15, 1.26], tail: [0, -0.155, 1.15], role: 'secondary' },
  { name: 'RadioMic_L', parent: 'Spine_02', head: [0.12, -0.11, 1.46], tail: [0.14, -0.15, 1.42], role: 'secondary' },
];

export const HORROR_POSES: readonly HorrorPoseSpec[] = [
  {
    id: 'a-pose',
    actionName: 'A_Pose_Bind',
    title: 'A-Pose Bind',
    frame: 1,
    floor14Location: 'Neutral Rig Reference / Skinning Bind',
    cameraNote: 'Orthographic Front / 3-4 / Back studio turnaround verification.',
    narrativeCue:
      'Clean neutral bind stance verifying overcoat weight-painting, belt silhouette, and #407 lanyard vertical rest alignment.',
    boneRotations: {},
  },
  {
    id: 'stalk-idle',
    actionName: 'Corridor_Stalk_Idle',
    title: 'Corridor Stalk Idle',
    frame: 10,
    floor14Location: 'Far East Corridor Turn & Sealed Bulkhead Backlight',
    cameraNote: 'Long corridor telephoto silhouette backlit by flickering amber emergency floods.',
    narrativeCue:
      'Motionless watchman stance: chin dipped slightly beneath the peaked visor, shoulders rounded under frozen wool weight, lanyard tilted 7° from a passing sub-zero draft.',
    boneRotations: {
      Spine_01: [4, 0, -2],
      Spine_02: [6, 2, -2],
      Neck: [8, -4, 3],
      Head: [6, -6, 4],
      UpperArm_L: [6, 0, -24],
      Forearm_L: [14, 0, 0],
      UpperArm_R: [4, 0, 22],
      Forearm_R: [12, 0, 0],
      Lanyard_01: [5, 0, 7],
      Lanyard_Badge: [3, 0, 5],
      CoatSkirt_B: [5, 0, 0],
    },
  },
  {
    id: 'pilaster-peek',
    actionName: 'Pilaster_Peek_Lean',
    title: 'Pilaster Peek Lean',
    frame: 20,
    floor14Location: 'East Corridor North Pilaster & Bulkhead Corner',
    cameraNote: 'Partial torso reveal framed tightly by concrete column; head cranes into the hallway.',
    narrativeCue:
      'Upper spine and head lean 14° around the structural pilaster while the left hand braces the corner—retreating silently the instant the player’s flashlight beam settles.',
    boneRotations: {
      Spine_01: [5, -6, 10],
      Spine_02: [8, -8, 12],
      Neck: [-4, 10, -8],
      Head: [2, 16, -6],
      UpperArm_L: [34, 12, -18],
      Forearm_L: [48, 0, 10],
      UpperArm_R: [-6, 0, 28],
      Forearm_R: [18, 0, 0],
      Lanyard_01: [8, 0, -14],
      Lanyard_02: [4, 0, -10],
      CoatSkirt_L: [0, 0, 10],
    },
  },
  {
    id: 'glass-reach',
    actionName: 'Glass_Handprint_Reach',
    title: 'Glass Handprint Reach',
    frame: 30,
    floor14Location: 'Security Office 14-A Observation Glass',
    cameraNote: 'Close-range exterior pane framing; pale palm raised toward the observation window.',
    narrativeCue:
      'Right arm lifts slowly to press frostbitten fingers against the observation glass overlooking Desk 14-A, leaving a branching hoarfrost handprint as breath mist clouds the pane.',
    boneRotations: {
      Spine_01: [8, 4, 0],
      Spine_02: [10, 6, 0],
      Neck: [-6, -4, 0],
      Head: [-4, -4, 3],
      UpperArm_R: [76, -12, 18],
      Forearm_R: [36, 0, -8],
      Hand_R: [-22, 0, 0],
      UpperArm_L: [10, 0, -22],
      Forearm_L: [22, 0, 0],
      Lanyard_01: [12, 0, 3],
      CoatSkirt_F: [-6, 0, 0],
    },
  },
];
