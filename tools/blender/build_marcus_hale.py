#!/usr/bin/env python3
"""
NIGHT SHIFT — Former Night Officer Marcus Hale (#407)
Complete Headless Blender 4.0.2+ / 4.2 LTS Character Builder, Rigger, Poser & Exporter.

Builds a 1.92m modern indie-horror character with:
  - Layered sculptural BMesh geometry (heavy wool overcoat, flared skirt, epaulets,
    frost-rimmed upturned storm collar, gaunt frostbitten face with recessed glowing
    ice-blue eyes, peaked night-guard visor cap, leather duty belt with tarnished brass
    buckle & pouches, dead aluminum baton flashlight with cracked frosted lens, coiled
    VHF shoulder dispatch mic, and swinging Meridian #407 laminated ID badge lanyard)
  - Programmatic PIL PBR textures packed directly into .blend and .glb
  - Full 28-bone humanoid armature + 4 coat-skirt hem bones + 3-bone swinging lanyard
  - 4 baked NLA horror poses/actions:
      A_Pose_Bind, Corridor_Stalk_Idle, Pilaster_Peek_Lean, Glass_Handprint_Reach
  - Exports:
      - <out>/marcus_hale_407.blend
      - <out>/NS_MarcusHale_407.glb  (and optionally copied to src/assets/models/)
      - <out>/marcus_hale_manifest.json
      - <out>/marcus_hale_3d_turnaround.png (4-panel Cycles studio + horror turnaround)

Usage:
  blender --background --python tools/blender/build_marcus_hale.py -- \
      --out tools/blender/exports/marcus_hale \
      --copy-glb src/assets/models/NS_MarcusHale_407.glb \
      --copy-render src/assets/character/marcus_hale_3d_turnaround.png \
      --samples 24 --res 480
"""

import argparse
import json
import math
import random
import shutil
import sys
from pathlib import Path

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector


def parse_args():
    argv = sys.argv
    if "--" in argv:
        argv = argv[argv.index("--") + 1 :]
    else:
        argv = []
    script_dir = Path(__file__).resolve().parent
    parser = argparse.ArgumentParser(description="Build & export Marcus Hale (#407) in Blender 4.x")
    parser.add_argument("--out", type=Path, default=script_dir / "exports" / "marcus_hale")
    parser.add_argument("--copy-glb", type=Path, default=None)
    parser.add_argument("--copy-render", type=Path, default=None)
    parser.add_argument("--samples", type=int, default=24)
    parser.add_argument("--res", type=int, default=480)
    parser.add_argument("--skip-renders", action="store_true")
    parser.add_argument("--device", choices=["CPU", "GPU"], default="CPU")
    return parser.parse_args(argv)


# ---------------------------------------------------------------------------
# 1. Programmatic PIL PBR Texture Generator (Zero External Assets Required)
# ---------------------------------------------------------------------------

def generate_textures(tex_dir: Path):
    from PIL import Image, ImageDraw

    tex_dir.mkdir(parents=True, exist_ok=True)
    rng = random.Random(40714)

    # A. Meridian #407 Laminated ID Badge (512x768)
    badge_path = tex_dir / "hale_badge_407.png"
    img = Image.new("RGB", (512, 768), (206, 214, 219))
    draw = ImageDraw.Draw(img)

    # Subtle laminated grain
    for _ in range(3200):
        px, py = rng.randrange(512), rng.randrange(768)
        d = rng.randint(-12, 10)
        c = max(0, min(255, 210 + d))
        img.putpixel((px, py), (c - 4, c, c + 4))

    # Top slot punch + corporate dark header
    draw.rectangle([0, 0, 512, 162], fill=(24, 30, 37))
    draw.rounded_rectangle([196, 20, 316, 48], radius=12, fill=(10, 12, 15))
    draw.rectangle([0, 154, 512, 164], fill=(217, 155, 56))
    draw.text((34, 68), "MERIDIAN ACTUARIAL", fill=(230, 234, 238))
    draw.text((34, 98), "& RECORDS CORP. - FLOOR 14", fill=(154, 166, 178))
    draw.text((34, 126), "NIGHT OPERATIONS SECURITY", fill=(217, 155, 56))

    # Portrait box + gaunt guard silhouette
    draw.rectangle([136, 194, 376, 434], fill=(38, 46, 54), outline=(58, 68, 78), width=4)
    draw.ellipse([212, 230, 300, 336], fill=(142, 152, 160))
    draw.pieslice([152, 342, 360, 470], 180, 360, fill=(26, 32, 38))
    draw.rectangle([200, 216, 312, 250], fill=(20, 24, 30))

    # Badge number band & details
    draw.rectangle([28, 458, 484, 548], fill=(27, 34, 42))
    draw.text((130, 474), "SECURITY  #407", fill=(236, 240, 244))
    draw.text((112, 512), "HALE, MARCUS  -  LVL 3", fill=(217, 155, 56))

    draw.text((40, 574), "POST: STATION 14-A / EAST WING", fill=(36, 43, 50))
    draw.text((40, 604), "ISSUED: 10/1999   STATUS: ESCROW", fill=(120, 42, 36))

    # Barcode strip
    bx = 48
    while bx < 464:
        bw = rng.choice([3, 5, 8, 11])
        if rng.random() > 0.35:
            draw.rectangle([bx, 646, min(464, bx + bw), 718], fill=(22, 26, 31))
        bx += bw + rng.choice([3, 5])

    # Crystalline frost creeping over laminate perimeter
    for _ in range(180):
        edge = rng.choice(["top", "bottom", "left", "right"])
        if edge == "top":
            x0, y0 = rng.uniform(0, 512), rng.uniform(0, 46)
        elif edge == "bottom":
            x0, y0 = rng.uniform(0, 512), rng.uniform(710, 768)
        elif edge == "left":
            x0, y0 = rng.uniform(0, 48), rng.uniform(0, 768)
        else:
            x0, y0 = rng.uniform(464, 512), rng.uniform(0, 768)
        ang = rng.uniform(0, math.tau)
        ln = rng.uniform(10, 34)
        draw.line([(x0, y0), (x0 + math.cos(ang) * ln, y0 + math.sin(ang) * ln)], fill=(208, 234, 250), width=2)

    img.save(badge_path)

    # B. Dendritic Hoarfrost Color & Bump (512x512)
    frost_col_path = tex_dir / "hale_frost_rime.png"
    frost_bmp_path = tex_dir / "hale_frost_bump.png"
    fc = Image.new("RGB", (512, 512), (176, 214, 238))
    fb = Image.new("L", (512, 512), 118)
    fc_draw = ImageDraw.Draw(fc)
    fb_draw = ImageDraw.Draw(fb)

    for _ in range(520):
        sx = rng.uniform(0, 512)
        sy = rng.uniform(0, 512)
        ang = rng.uniform(0, math.tau)
        ln = rng.uniform(14, 48)
        ex = sx + math.cos(ang) * ln
        ey = sy + math.sin(ang) * ln
        bright = rng.random() > 0.35
        col = (224, 244, 255) if bright else (130, 174, 204)
        fc_draw.line([(sx, sy), (ex, ey)], fill=col, width=rng.choice([1, 2]))
        fb_draw.line([(sx, sy), (ex, ey)], fill=232 if bright else 168, width=2)
        # Fine frost side-branches
        for frac in (0.35, 0.7):
            mx = sx + (ex - sx) * frac
            my = sy + (ey - sy) * frac
            for side in (-0.65, 0.65):
                bx = mx + math.cos(ang + side) * (ln * 0.34)
                by = my + math.sin(ang + side) * (ln * 0.34)
                fc_draw.line([(mx, my), (bx, by)], fill=(212, 238, 252), width=1)
                fb_draw.line([(mx, my), (bx, by)], fill=210, width=1)

    fc.save(frost_col_path)
    fb.save(frost_bmp_path)

    # C. Heavy Charcoal Melton Wool Weave (deep moody tonal weave, zero static speckle)
    wool_col_path = tex_dir / "hale_wool_coat.png"
    wool_bmp_path = tex_dir / "hale_wool_bump.png"
    wc = Image.new("RGB", (512, 512), (22, 27, 33))
    wb = Image.new("L", (512, 512), 128)
    wc_px = wc.load()
    wb_px = wb.load()
    for y in range(0, 512, 2):
        for x in range(0, 512, 2):
            weave = ((x >> 1) + (y >> 1)) & 1
            twill = ((x + y) >> 2) & 1
            jitter = rng.randint(-3, 3)
            base = 24 + (3 if weave else -2) + (2 if twill else -1) + jitter
            r, g, b = max(12, base - 3), max(14, base), max(17, base + 4)
            bv = 144 if weave else 112
            for dy in range(2):
                for dx in range(2):
                    wc_px[x + dx, y + dy] = (r, g, b)
                    wb_px[x + dx, y + dy] = bv
    wc.save(wool_col_path)
    wb.save(wool_bmp_path)

    return {
        "badge": badge_path,
        "frost_col": frost_col_path,
        "frost_bmp": frost_bmp_path,
        "wool_col": wool_col_path,
        "wool_bmp": wool_bmp_path,
    }


# ---------------------------------------------------------------------------
# 2. Blender 4.0.2 / 4.2 LTS PBR Materials
# ---------------------------------------------------------------------------

def srgb_hex_to_linear(hex_str: str):
    h = hex_str.lstrip("#")
    vals = [int(h[i : i + 2], 16) / 255.0 for i in (0, 2, 4)]

    def s2l(c):
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

    return (s2l(vals[0]), s2l(vals[1]), s2l(vals[2]), 1.0)


def load_packed_image(path: Path, colorspace="sRGB"):
    img = bpy.data.images.load(str(path), check_existing=True)
    try:
        img.colorspace_settings.name = colorspace
    except Exception:
        pass
    try:
        img.pack()
    except Exception:
        pass
    return img


def make_material(
    name: str,
    hex_color: str,
    metallic=0.0,
    roughness=0.5,
    coat=0.0,
    subsurface=0.0,
    emission_hex=None,
    emission_strength=0.0,
    color_img=None,
    bump_img=None,
    bump_strength=0.2,
    alpha=1.0,
):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    out.location = (440, 0)
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.location = (120, 0)
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    bsdf.inputs["Base Color"].default_value = srgb_hex_to_linear(hex_color)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness

    if "Coat Weight" in bsdf.inputs and coat > 0:
        bsdf.inputs["Coat Weight"].default_value = coat
        bsdf.inputs["Coat Roughness"].default_value = 0.08

    if "Subsurface Weight" in bsdf.inputs and subsurface > 0:
        bsdf.inputs["Subsurface Weight"].default_value = subsurface
        if "Subsurface Scale" in bsdf.inputs:
            bsdf.inputs["Subsurface Scale"].default_value = 0.015

    if emission_hex and "Emission Color" in bsdf.inputs:
        bsdf.inputs["Emission Color"].default_value = srgb_hex_to_linear(emission_hex)
        bsdf.inputs["Emission Strength"].default_value = emission_strength

    if alpha < 1.0:
        bsdf.inputs["Alpha"].default_value = alpha
        mat.blend_method = "BLEND"

    if color_img is not None:
        tex_node = nt.nodes.new("ShaderNodeTexImage")
        tex_node.location = (-260, 120)
        tex_node.image = color_img
        nt.links.new(tex_node.outputs["Color"], bsdf.inputs["Base Color"])

    if bump_img is not None:
        btex = nt.nodes.new("ShaderNodeTexImage")
        btex.location = (-360, -180)
        btex.image = bump_img
        bump = nt.nodes.new("ShaderNodeBump")
        bump.location = (-100, -180)
        bump.inputs["Strength"].default_value = bump_strength
        bump.inputs["Distance"].default_value = 0.008
        nt.links.new(btex.outputs["Color"], bump.inputs["Height"])
        nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

    return mat


def build_material_suite(tex_paths):
    img_badge = load_packed_image(tex_paths["badge"], "sRGB")
    img_frost_c = load_packed_image(tex_paths["frost_col"], "sRGB")
    img_frost_b = load_packed_image(tex_paths["frost_bmp"], "Non-Color")
    img_wool_c = load_packed_image(tex_paths["wool_col"], "sRGB")
    img_wool_b = load_packed_image(tex_paths["wool_bmp"], "Non-Color")

    return {
        "M_Hale_WoolCoat": make_material(
            "M_Hale_WoolCoat",
            "#1D2228",
            metallic=0.0,
            roughness=0.91,
            color_img=img_wool_c,
            bump_img=img_wool_b,
            bump_strength=0.22,
        ),
        "M_Hale_FrostRime": make_material(
            "M_Hale_FrostRime",
            "#BFE4FA",
            metallic=0.04,
            roughness=0.24,
            coat=0.65,
            subsurface=0.18,
            emission_hex="#8CC9EC",
            emission_strength=0.14,
            color_img=img_frost_c,
            bump_img=img_frost_b,
            bump_strength=0.38,
        ),
        "M_Hale_CapWool": make_material(
            "M_Hale_CapWool",
            "#171C22",
            metallic=0.0,
            roughness=0.88,
            bump_img=img_wool_b,
            bump_strength=0.16,
        ),
        "M_Hale_FrostSkin": make_material(
            "M_Hale_FrostSkin",
            "#8A98A3",
            metallic=0.0,
            roughness=0.62,
            coat=0.12,
            subsurface=0.32,
        ),
        "M_Hale_CryoEyes": make_material(
            "M_Hale_CryoEyes",
            "#A8E2FF",
            metallic=0.0,
            roughness=0.08,
            coat=0.9,
            emission_hex="#92D6FF",
            emission_strength=2.4,
        ),
        "M_Hale_OrbitalDark": make_material(
            "M_Hale_OrbitalDark",
            "#13171C",
            metallic=0.0,
            roughness=0.86,
        ),
        "M_Hale_DutyLeather": make_material(
            "M_Hale_DutyLeather",
            "#1F1D1B",
            metallic=0.0,
            roughness=0.56,
            coat=0.18,
        ),
        "M_Hale_PatentVisor": make_material(
            "M_Hale_PatentVisor",
            "#15181C",
            metallic=0.08,
            roughness=0.16,
            coat=0.85,
        ),
        "M_Hale_TarnishedBrass": make_material(
            "M_Hale_TarnishedBrass",
            "#8E7748",
            metallic=0.82,
            roughness=0.42,
        ),
        "M_Hale_TarnishedMetal": make_material(
            "M_Hale_TarnishedMetal",
            "#7D858C",
            metallic=0.78,
            roughness=0.34,
        ),
        "M_Hale_FlashlightBody": make_material(
            "M_Hale_FlashlightBody",
            "#282E34",
            metallic=0.72,
            roughness=0.36,
        ),
        "M_Hale_CrackedLens": make_material(
            "M_Hale_CrackedLens",
            "#9EB7C8",
            metallic=0.12,
            roughness=0.14,
            coat=0.85,
            color_img=img_frost_c,
        ),
        "M_Hale_BadgeCard": make_material(
            "M_Hale_BadgeCard",
            "#D6DCE0",
            metallic=0.0,
            roughness=0.24,
            coat=0.6,
            color_img=img_badge,
        ),
        "M_Hale_LanyardStrap": make_material(
            "M_Hale_LanyardStrap",
            "#223040",
            metallic=0.0,
            roughness=0.85,
        ),
        "M_Hale_RadioPolymer": make_material(
            "M_Hale_RadioPolymer",
            "#262B30",
            metallic=0.04,
            roughness=0.54,
        ),
        "M_Hale_PttRed": make_material(
            "M_Hale_PttRed",
            "#8E2A23",
            metallic=0.08,
            roughness=0.44,
        ),
    }


# ---------------------------------------------------------------------------
# 3. Sculptural Character Part Builder + Explicit Bone Weighting
# ---------------------------------------------------------------------------

class CharacterAssembler:
    """
    Accumulates multi-part BMesh character sub-objects, each tagged with explicit
    bone weight rules so skinning onto the 28-bone armature is 100% deterministic.
    Coordinate system (Blender native):
      +X = character left   (-X = character right)
      -Y = front            (+Y = back)
      +Z = up               (feet at Z=0, cap top at Z=1.92m)
    """

    def __init__(self, mats):
        self.mats = mats
        self.objects = []

    def _create_part(self, name, bm, mat_name, bone_weights, smooth=True, planar_front_uv=False, uv_scale=2.2):
        bm.normal_update()
        uv_layer = bm.loops.layers.uv.verify()

        if planar_front_uv:
            xs = [v.co.x for v in bm.verts]
            zs = [v.co.z for v in bm.verts]
            min_x, max_x = min(xs), max(xs)
            min_z, max_z = min(zs), max(zs)
            dx = max(1e-6, max_x - min_x)
            dz = max(1e-6, max_z - min_z)
            for f in bm.faces:
                for loop in f.loops:
                    co = loop.vert.co
                    loop[uv_layer].uv = ((co.x - min_x) / dx, (co.z - min_z) / dz)
        else:
            for f in bm.faces:
                n = f.normal
                ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
                for loop in f.loops:
                    co = loop.vert.co
                    if az >= ax and az >= ay:
                        loop[uv_layer].uv = (co.x * uv_scale, co.y * uv_scale)
                    elif ay >= ax:
                        loop[uv_layer].uv = (co.x * uv_scale, co.z * uv_scale)
                    else:
                        loop[uv_layer].uv = (co.y * uv_scale, co.z * uv_scale)

        mesh = bpy.data.meshes.new(name)
        bm.to_mesh(mesh)
        bm.free()

        for poly in mesh.polygons:
            poly.use_smooth = smooth
        if hasattr(mesh, "use_auto_smooth"):
            mesh.use_auto_smooth = True
            mesh.auto_smooth_angle = math.radians(48.0)

        mesh.materials.append(self.mats[mat_name])
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.collection.objects.link(obj)

        # Assign deterministic vertex weights (either static dict or callable(co) -> dict)
        vert_count = len(mesh.vertices)
        if callable(bone_weights):
            groups = {}
            for idx, v in enumerate(mesh.vertices):
                wdict = bone_weights(v.co)
                for bname, w in wdict.items():
                    if w <= 0.0001:
                        continue
                    vg = groups.get(bname)
                    if vg is None:
                        vg = obj.vertex_groups.new(name=bname)
                        groups[bname] = vg
                    vg.add([idx], float(w), "REPLACE")
        else:
            all_indices = list(range(vert_count))
            for bname, w in bone_weights.items():
                vg = obj.vertex_groups.new(name=bname)
                vg.add(all_indices, float(w), "REPLACE")

        self.objects.append(obj)
        return obj

    def loft_rings(self, name, rings, mat_name, bone_weights, cap_bottom=True, cap_top=True, closed=True):
        """
        Loft a smooth sculptural tube through rings: list of (z, rx, ry, cx, cy, open_front_gap_rad)
        or (z, rx, ry, cx, cy).
        """
        bm = bmesh.new()
        segs = 20
        ring_verts = []
        for entry in rings:
            z, rx, ry, cx, cy = entry[:5]
            gap = entry[5] if len(entry) > 5 else 0.0
            verts = []
            for i in range(segs):
                if closed:
                    a = (i / segs) * math.tau
                else:
                    # Open arc centered on back (+Y), leaving front (-Y) gap
                    start = -math.pi / 2 + gap
                    end = 3 * math.pi / 2 - gap
                    a = start + (i / (segs - 1)) * (end - start)
                x = cx + math.cos(a) * rx
                y = cy + math.sin(a) * ry
                verts.append(bm.verts.new((x, y, z)))
            ring_verts.append(verts)

        for r in range(len(ring_verts) - 1):
            r0 = ring_verts[r]
            r1 = ring_verts[r + 1]
            count = segs if closed else segs - 1
            for i in range(count):
                ni = (i + 1) % segs
                bm.faces.new((r0[i], r0[ni], r1[ni], r1[i]))

        if closed and cap_bottom:
            bm.faces.new(list(reversed(ring_verts[0])))
        if closed and cap_top:
            bm.faces.new(ring_verts[-1])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        return self._create_part(name, bm, mat_name, bone_weights, smooth=True)

    def box(self, name, size, center, rot, mat_name, bone_weights, bevel=0.004, planar_front_uv=False):
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1.0)
        m = Matrix.Translation(center) @ Euler(rot, "XYZ").to_matrix().to_4x4() @ Matrix.Diagonal((*size, 1.0))
        bmesh.ops.transform(bm, matrix=m, verts=bm.verts)
        if bevel > 0:
            bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel, segments=1, affect="EDGES", clamp_overlap=True)
        return self._create_part(name, bm, mat_name, bone_weights, smooth=(bevel > 0), planar_front_uv=planar_front_uv)

    def cylinder(self, name, r1, r2, depth, center, rot, mat_name, bone_weights, segs=14, cap_ends=True):
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=cap_ends, segments=segs, radius1=r1, radius2=r2, depth=depth)
        m = Matrix.Translation(center) @ Euler(rot, "XYZ").to_matrix().to_4x4()
        bmesh.ops.transform(bm, matrix=m, verts=bm.verts)
        return self._create_part(name, bm, mat_name, bone_weights, smooth=True)

    def sphere(self, name, radius, center, scale, rot, mat_name, bone_weights, u_segs=16, v_segs=12):
        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=u_segs, v_segments=v_segs, radius=radius)
        m = Matrix.Translation(center) @ Euler(rot, "XYZ").to_matrix().to_4x4() @ Matrix.Diagonal((*scale, 1.0))
        bmesh.ops.transform(bm, matrix=m, verts=bm.verts)
        return self._create_part(name, bm, mat_name, bone_weights, smooth=True)

    def tube_along_points(self, name, points, radius, mat_name, bone_weights, segs=8):
        bm = bmesh.new()
        rings = []
        for idx, pt in enumerate(points):
            p = Vector(pt)
            if idx == 0:
                tangent = (Vector(points[1]) - p).normalized()
            elif idx == len(points) - 1:
                tangent = (p - Vector(points[-2])).normalized()
            else:
                tangent = (Vector(points[idx + 1]) - Vector(points[idx - 1])).normalized()
            up = Vector((0, 0, 1)) if abs(tangent.z) < 0.92 else Vector((1, 0, 0))
            side = tangent.cross(up).normalized()
            ortho = side.cross(tangent).normalized()
            ring = []
            for i in range(segs):
                a = (i / segs) * math.tau
                v = p + side * (math.cos(a) * radius) + ortho * (math.sin(a) * radius)
                ring.append(bm.verts.new(v))
            rings.append(ring)
        for r in range(len(rings) - 1):
            for i in range(segs):
                ni = (i + 1) % segs
                bm.faces.new((rings[r][i], rings[r][ni], rings[r + 1][ni], rings[r + 1][i]))
        bm.faces.new(list(reversed(rings[0])))
        bm.faces.new(rings[-1])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        return self._create_part(name, bm, mat_name, bone_weights, smooth=True)

    def limb_segment(self, name, p0, p1, r0, r1, mat_name, bone_weights, segs=14):
        """Exact quaternion-aligned tapered cylinder spanning point p0 to point p1 (seamless joints)."""
        v0 = Vector(p0)
        v1 = Vector(p1)
        vec = v1 - v0
        length = vec.length
        mid = (v0 + v1) * 0.5
        quat = Vector((0, 0, 1)).rotation_difference(vec.normalized())
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, segments=segs, radius1=r0, radius2=r1, depth=length)
        m = Matrix.Translation(mid) @ quat.to_matrix().to_4x4()
        bmesh.ops.transform(bm, matrix=m, verts=bm.verts)
        return self._create_part(name, bm, mat_name, bone_weights, smooth=True)

    def join_all(self, final_name="MarcusHale_407_Mesh"):
        bpy.ops.object.select_all(action="DESELECT")
        for o in self.objects:
            o.select_set(True)
        bpy.context.view_layer.objects.active = self.objects[0]
        bpy.ops.object.join()
        obj = bpy.context.active_object
        obj.name = final_name
        obj.data.name = final_name
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        return obj


def build_marcus_mesh(mats):
    c = CharacterAssembler(mats)

    # --- 1. Boots & Trousers (Legs: Z = 0.00 .. 0.96) ---
    for side, sgn in (("L", 1.0), ("R", -1.0)):
        cx = sgn * 0.105
        c.box(f"BootSole_{side}", (0.105, 0.255, 0.032), (cx, -0.045, 0.016), (0, 0, 0), "M_Hale_DutyLeather", {f"Foot_{side}": 1.0}, bevel=0.006)
        c.box(f"BootToe_{side}", (0.096, 0.175, 0.068), (cx, -0.065, 0.056), (0.08, 0, 0), "M_Hale_DutyLeather", {f"Foot_{side}": 1.0}, bevel=0.016)
        c.limb_segment(f"BootShaft_{side}", (cx, 0.005, 0.05), (cx, 0.002, 0.22), 0.056, 0.062, "M_Hale_DutyLeather", {f"Shin_{side}": 0.85, f"Foot_{side}": 0.15})
        c.limb_segment(f"TrouserShin_{side}", (cx, 0.0, 0.18), (cx, 0.0, 0.54), 0.060, 0.073, "M_Hale_CapWool", {f"Shin_{side}": 1.0})
        c.limb_segment(f"TrouserThigh_{side}", (cx, 0.0, 0.52), (cx, 0.0, 0.96), 0.073, 0.088, "M_Hale_CapWool", {f"Thigh_{side}": 1.0})

    # --- 2. Sculpted Heavy Double-Breasted Overcoat Skirt (Z = 0.54 .. 1.02) ---
    def skirt_weights(co: Vector):
        t_hem = max(0.0, min(1.0, (0.98 - co.z) / 0.40))
        w_pelvis = 1.0 - t_hem * 0.82
        rem = 1.0 - w_pelvis
        wf = max(0.0, -co.y)
        wb = max(0.0, co.y)
        wl = max(0.0, co.x)
        wr = max(0.0, -co.x)
        tot = wf + wb + wl + wr + 1e-5
        return {
            "Pelvis": w_pelvis,
            "CoatSkirt_F": rem * (wf / tot),
            "CoatSkirt_B": rem * (wb / tot),
            "CoatSkirt_L": rem * (wl / tot),
            "CoatSkirt_R": rem * (wr / tot),
        }

    c.loft_rings(
        "CoatSkirt",
        [
            (0.56, 0.285, 0.215, 0.0, 0.01),
            (0.68, 0.258, 0.195, 0.0, 0.008),
            (0.82, 0.226, 0.172, 0.0, 0.004),
            (0.95, 0.194, 0.152, 0.0, 0.0),
            (1.03, 0.186, 0.146, 0.0, 0.0),
        ],
        "M_Hale_WoolCoat",
        skirt_weights,
        cap_bottom=False,
        cap_top=True,
    )
    c.loft_rings(
        "CoatSkirtFrostHem",
        [
            (0.555, 0.290, 0.220, 0.0, 0.01),
            (0.610, 0.275, 0.209, 0.0, 0.009),
        ],
        "M_Hale_FrostRime",
        skirt_weights,
        cap_bottom=False,
        cap_top=False,
    )

    # --- 3. Sculpted Overcoat Torso, Lapels, Epaulets & Thickened Storm Collar ---
    def torso_weights(co: Vector):
        if co.z < 1.18:
            return {"Pelvis": 0.35, "Spine_01": 0.65}
        if co.z < 1.38:
            return {"Spine_01": 0.45, "Spine_02": 0.55}
        return {"Spine_02": 1.0}

    c.loft_rings(
        "CoatTorso",
        [
            (1.02, 0.184, 0.144, 0.0, 0.0),
            (1.16, 0.196, 0.152, 0.0, -0.004),
            (1.34, 0.226, 0.162, 0.0, -0.006),
            (1.48, 0.238, 0.154, 0.0, -0.002),
            (1.55, 0.180, 0.128, 0.0, 0.004),
        ],
        "M_Hale_WoolCoat",
        torso_weights,
    )
    # Double-breasted front placket & 6 tarnished uniform buttons
    c.box("CoatPlacket", (0.115, 0.022, 0.42), (0.0, -0.152, 1.26), (0, 0, 0), "M_Hale_WoolCoat", torso_weights, bevel=0.005)
    for bz in (1.16, 1.28, 1.40):
        for bx in (-0.042, 0.042):
            c.cylinder(f"CoatBtn_{bx:.2f}_{bz:.2f}", 0.011, 0.011, 0.008, (bx, -0.165, bz), (math.pi / 2, 0, 0), "M_Hale_TarnishedBrass", torso_weights, segs=10)

    # Structured shoulder caps + epaulets + frost-dusted shoulders
    for side, sgn in (("L", 1.0), ("R", -1.0)):
        c.sphere(f"ShoulderCap_{side}", 0.088, (sgn * 0.202, 0.0, 1.495), (1.05, 1.08, 0.88), (0, 0, 0), "M_Hale_WoolCoat", {f"Clavicle_{side}": 0.65, "Spine_02": 0.35})
        c.box(f"Epaulet_{side}", (0.125, 0.054, 0.014), (sgn * 0.175, 0.0, 1.564), (0, sgn * -0.14, 0), "M_Hale_CapWool", {f"Clavicle_{side}": 0.7, "Spine_02": 0.3}, bevel=0.003)
        c.box(f"ShoulderFrost_{side}", (0.130, 0.085, 0.012), (sgn * 0.182, 0.01, 1.552), (0, sgn * -0.14, 0), "M_Hale_FrostRime", {f"Clavicle_{side}": 0.7, "Spine_02": 0.3}, bevel=0.004)
        # Sculpted lapel wings folding down chest
        c.box(f"LapelWing_{side}", (0.068, 0.022, 0.175), (sgn * 0.072, -0.148, 1.465), (0.08, sgn * -0.26, sgn * 0.22), "M_Hale_WoolCoat", {"Spine_02": 1.0}, bevel=0.005)

    # High Upturned Storm Collar + Heavy Dendritic Frost Rim
    c.loft_rings(
        "StormCollarOuter",
        [
            (1.52, 0.112, 0.112, 0.0, 0.006, 0.42),
            (1.60, 0.138, 0.132, 0.0, 0.008, 0.54),
            (1.67, 0.150, 0.142, 0.0, 0.012, 0.64),
        ],
        "M_Hale_WoolCoat",
        {"Spine_02": 0.7, "Neck": 0.3},
        cap_bottom=False,
        cap_top=False,
        closed=False,
    )
    c.loft_rings(
        "StormCollarFrostRim",
        [
            (1.630, 0.146, 0.139, 0.0, 0.010, 0.58),
            (1.676, 0.155, 0.147, 0.0, 0.013, 0.64),
        ],
        "M_Hale_FrostRime",
        {"Spine_02": 0.65, "Neck": 0.35},
        cap_bottom=False,
        cap_top=False,
        closed=False,
    )

    # --- 4. Seamless Quaternion-Aligned Arms, Elbow Caps, Frosted Cuffs & Gaunt Hands ---
    for side, sgn in (("L", 1.0), ("R", -1.0)):
        p_sh = (sgn * 0.19, 0.0, 1.51)
        p_el = (sgn * 0.33, 0.0, 1.24)
        p_wr = (sgn * 0.43, 0.0, 0.96)
        p_cf0 = (sgn * 0.405, 0.0, 1.02)
        p_cf1 = (sgn * 0.432, 0.0, 0.955)

        c.limb_segment(f"UpperArm_{side}", p_sh, p_el, 0.072, 0.058, "M_Hale_WoolCoat", {f"UpperArm_{side}": 1.0})
        c.sphere(f"ElbowJoint_{side}", 0.058, p_el, (1.0, 1.0, 1.0), (0, 0, 0), "M_Hale_WoolCoat", {f"UpperArm_{side}": 0.5, f"Forearm_{side}": 0.5}, u_segs=12, v_segs=10)
        c.limb_segment(f"Forearm_{side}", p_el, p_wr, 0.058, 0.048, "M_Hale_WoolCoat", {f"Forearm_{side}": 1.0})
        c.limb_segment(f"CoatCuffFrost_{side}", p_cf0, p_cf1, 0.055, 0.057, "M_Hale_FrostRime", {f"Forearm_{side}": 1.0})

        # Gaunt frostbitten hand & fingers aligned seamlessly to wrist
        c.sphere(f"Wrist_{side}", 0.036, p_wr, (0.9, 1.1, 1.0), (0, 0, 0), "M_Hale_FrostSkin", {f"Forearm_{side}": 0.4, f"Hand_{side}": 0.6}, u_segs=10, v_segs=8)
        c.box(f"HandPalm_{side}", (0.038, 0.070, 0.084), (sgn * 0.448, -0.004, 0.908), (0.0, sgn * -0.22, 0.0), "M_Hale_FrostSkin", {f"Hand_{side}": 1.0}, bevel=0.010)
        for fi, fy in enumerate((-0.024, -0.008, 0.008, 0.024)):
            p_f0 = (sgn * 0.456, fy - 0.004, 0.875)
            p_f1 = (sgn * 0.468, fy - 0.016, 0.812)
            c.limb_segment(f"Finger_{side}_{fi}", p_f0, p_f1, 0.0085, 0.0065, "M_Hale_FrostSkin", {f"Hand_{side}": 1.0}, segs=8)

    # --- 5. Continuous Sculpted Gaunt Head, Hollowed Sockets & Pinpoint Ice-Blue Eyes ---
    c.limb_segment("Neck", (0.0, 0.008, 1.53), (0.0, 0.004, 1.67), 0.056, 0.047, "M_Hale_FrostSkin", {"Neck": 1.0})
    # Continuous lofted gaunt skull from narrow chin up through cheekbones to cranium
    c.loft_rings(
        "HeadSculpt",
        [
            (1.652, 0.034, 0.040, 0.0, -0.032),  # gaunt chin
            (1.682, 0.056, 0.072, 0.0, -0.018),  # narrow jawline
            (1.720, 0.068, 0.090, 0.0, -0.008),  # hollowed cheeks
            (1.755, 0.084, 0.102, 0.0, -0.002),  # prominent cheekbones
            (1.786, 0.086, 0.106, 0.0, 0.000),   # brow ridge
            (1.825, 0.090, 0.108, 0.0, 0.004),   # forehead / temple
            (1.868, 0.078, 0.094, 0.0, 0.008),   # crown
        ],
        "M_Hale_FrostSkin",
        {"Head": 1.0},
    )
    c.box("NoseBridge", (0.020, 0.036, 0.046), (0.0, -0.104, 1.754), (-0.18, 0, 0), "M_Hale_FrostSkin", {"Head": 1.0}, bevel=0.007)
    c.box("BrowShadow", (0.124, 0.032, 0.018), (0.0, -0.095, 1.786), (0.05, 0, 0), "M_Hale_FrostSkin", {"Head": 1.0}, bevel=0.006)
    # Dark gaunt mouth crease
    c.box("MouthLine", (0.044, 0.010, 0.006), (0.0, -0.094, 1.698), (0, 0, 0), "M_Hale_OrbitalDark", {"Head": 1.0}, bevel=0.002)
    # Recessed dark orbital sockets + small eerie pinpoint ice-blue pupils
    for side, sgn in (("L", 1.0), ("R", -1.0)):
        c.sphere(f"OrbitalShadow_{side}", 0.018, (sgn * 0.031, -0.092, 1.766), (1.18, 0.55, 0.72), (0, 0, 0), "M_Hale_OrbitalDark", {"Head": 1.0}, u_segs=12, v_segs=8)
        c.sphere(f"CryoEye_{side}", 0.0062, (sgn * 0.031, -0.099, 1.766), (1.0, 0.8, 1.0), (0, 0, 0), "M_Hale_CryoEyes", {"Head": 1.0}, u_segs=10, v_segs=8)
        c.sphere(f"Ear_{side}", 0.016, (sgn * 0.086, 0.004, 1.754), (0.42, 0.82, 1.35), (0, 0, 0), "M_Hale_FrostSkin", {"Head": 1.0}, u_segs=10, v_segs=8)

    # --- 6. Peaked Night-Guard Visor Cap (Head-weighted, Z = 1.81 .. 1.92) ---
    c.loft_rings(
        "CapCrown",
        [
            (1.808, 0.096, 0.112, 0.0, 0.004),
            (1.854, 0.105, 0.118, 0.0, 0.002),
            (1.908, 0.124, 0.136, 0.0, -0.004),
            (1.920, 0.108, 0.118, 0.0, -0.004),
        ],
        "M_Hale_CapWool",
        {"Head": 1.0},
    )
    c.cylinder("CapBand", 0.102, 0.102, 0.024, (0.0, 0.002, 1.825), (0, 0, 0), "M_Hale_PatentVisor", {"Head": 1.0}, segs=20)
    c.sphere("CapVisorBrim", 0.106, (0.0, -0.095, 1.808), (0.98, 0.78, 0.11), (0.20, 0, 0), "M_Hale_PatentVisor", {"Head": 1.0}, u_segs=18, v_segs=8)
    c.box("CapShieldBadge", (0.036, 0.012, 0.044), (0.0, -0.118, 1.868), (-0.12, 0, 0), "M_Hale_TarnishedMetal", {"Head": 1.0}, bevel=0.004)
    c.box("CapFrostRim", (0.115, 0.030, 0.007), (0.0, -0.158, 1.800), (0.20, 0, 0), "M_Hale_FrostRime", {"Head": 1.0}, bevel=0.0025)

    # --- 7. Security Duty Belt, Tarnished Brass Buckle & Hip Pouches (Spine_01) ---
    c.loft_rings(
        "DutyBelt",
        [
            (1.015, 0.194, 0.154, 0.0, -0.002),
            (1.072, 0.194, 0.154, 0.0, -0.002),
        ],
        "M_Hale_DutyLeather",
        {"Spine_01": 0.7, "Pelvis": 0.3},
    )
    c.box("BeltBuckle", (0.072, 0.022, 0.064), (0.0, -0.158, 1.044), (0, 0, 0), "M_Hale_TarnishedBrass", {"Spine_01": 0.7, "Pelvis": 0.3}, bevel=0.004)
    for py, px in ((-0.07, 0.202), (0.02, 0.205)):
        c.box(f"BeltPouch_{py:.2f}", (0.048, 0.068, 0.105), (px, py, 1.028), (0, 0, 0), "M_Hale_DutyLeather", {"Spine_01": 0.65, "Pelvis": 0.35}, bevel=0.008)
        c.cylinder(f"PouchSnap_{py:.2f}", 0.007, 0.007, 0.008, (px + 0.025, py, 1.015), (0, math.pi / 2, 0), "M_Hale_TarnishedBrass", {"Spine_01": 0.65, "Pelvis": 0.35}, segs=8)

    # --- 8. Cracked / Dead Aluminum Patrol Flashlight on Right Hip (Pelvis) ---
    c.cylinder("FlashlightRing", 0.028, 0.028, 0.018, (-0.212, -0.045, 1.02), (0, 0, 0), "M_Hale_DutyLeather", {"Pelvis": 1.0}, segs=12)
    c.limb_segment("FlashlightBarrel", (-0.212, -0.042, 1.01), (-0.224, -0.056, 0.78), 0.018, 0.018, "M_Hale_FlashlightBody", {"Pelvis": 1.0})
    c.limb_segment("FlashlightBezel", (-0.224, -0.056, 0.78), (-0.228, -0.061, 0.725), 0.020, 0.027, "M_Hale_FlashlightBody", {"Pelvis": 1.0})
    c.limb_segment("FlashlightCrackedLens", (-0.228, -0.061, 0.726), (-0.229, -0.062, 0.718), 0.024, 0.024, "M_Hale_CrackedLens", {"Pelvis": 1.0})

    # --- 9. Coiled VHF Shoulder Dispatch Radio Mic (Left Lapel -> Waist) ---
    c.box("ShoulderMicBody", (0.056, 0.032, 0.084), (0.132, -0.158, 1.465), (-0.18, 0.08, -0.22), "M_Hale_RadioPolymer", {"RadioMic_L": 0.85, "Spine_02": 0.15}, bevel=0.006)
    c.box("ShoulderMicPtt", (0.012, 0.016, 0.034), (0.162, -0.154, 1.462), (-0.18, 0.08, -0.22), "M_Hale_PttRed", {"RadioMic_L": 0.85, "Spine_02": 0.15}, bevel=0.002)
    coil_pts = []
    coil_steps = 44
    for i in range(coil_steps):
        u = i / (coil_steps - 1)
        z = 1.425 - u * 0.36
        cx = 0.145 + u * 0.058 + math.cos(u * math.tau * 8.0) * 0.012
        cy = -0.160 + u * 0.085 + math.sin(u * math.tau * 8.0) * 0.012
        coil_pts.append((cx, cy, z))
    c.tube_along_points("ShoulderMicCoil", coil_pts, 0.0042, "M_Hale_RadioPolymer", {"Spine_02": 0.55, "Spine_01": 0.45}, segs=6)

    # --- 10. Swinging Meridian #407 Laminated ID Badge & Lanyard (Seated Cleanly in Front) ---
    def lanyard_weights(co: Vector):
        if co.z > 1.38:
            return {"Lanyard_01": 0.75, "Spine_02": 0.25}
        if co.z > 1.26:
            return {"Lanyard_02": 0.85, "Lanyard_01": 0.15}
        return {"Lanyard_Badge": 1.0}

    c.tube_along_points(
        "LanyardStrapL",
        [(0.068, -0.105, 1.54), (0.048, -0.162, 1.44), (0.022, -0.182, 1.34), (0.0, -0.188, 1.258)],
        0.0055,
        "M_Hale_LanyardStrap",
        lanyard_weights,
        segs=6,
    )
    c.tube_along_points(
        "LanyardStrapR",
        [(-0.068, -0.105, 1.54), (-0.048, -0.162, 1.44), (-0.022, -0.182, 1.34), (0.0, -0.188, 1.258)],
        0.0055,
        "M_Hale_LanyardStrap",
        lanyard_weights,
        segs=6,
    )
    c.box("BadgeClip", (0.020, 0.012, 0.024), (0.0, -0.188, 1.252), (0, 0, 0), "M_Hale_TarnishedMetal", {"Lanyard_Badge": 1.0}, bevel=0.002)
    c.box("BadgeCard407", (0.078, 0.006, 0.114), (0.0, -0.190, 1.184), (0, 0, 0), "M_Hale_BadgeCard", {"Lanyard_Badge": 1.0}, bevel=0.0, planar_front_uv=True)

    return c.join_all("MarcusHale_407_Mesh")


# ---------------------------------------------------------------------------
# 4. 28-Bone Rigged Armature + 4 Baked Horror NLA Actions
# ---------------------------------------------------------------------------

ARMATURE_SPEC = [
    ("Root", None, (0, 0, 0), (0, 0, 0.14)),
    ("Pelvis", "Root", (0, 0, 0.96), (0, 0, 1.10)),
    ("Spine_01", "Pelvis", (0, 0, 1.10), (0, 0, 1.30)),
    ("Spine_02", "Spine_01", (0, 0, 1.30), (0, 0, 1.54)),
    ("Neck", "Spine_02", (0, 0, 1.54), (0, 0, 1.66)),
    ("Head", "Neck", (0, 0, 1.66), (0, 0, 1.92)),
    ("Clavicle_L", "Spine_02", (0.04, 0, 1.51), (0.19, 0, 1.52)),
    ("UpperArm_L", "Clavicle_L", (0.19, 0, 1.52), (0.33, 0, 1.24)),
    ("Forearm_L", "UpperArm_L", (0.33, 0, 1.24), (0.43, 0, 0.96)),
    ("Hand_L", "Forearm_L", (0.43, 0, 0.96), (0.47, 0, 0.84)),
    ("Clavicle_R", "Spine_02", (-0.04, 0, 1.51), (-0.19, 0, 1.52)),
    ("UpperArm_R", "Clavicle_R", (-0.19, 0, 1.52), (-0.33, 0, 1.24)),
    ("Forearm_R", "UpperArm_R", (-0.33, 0, 1.24), (-0.43, 0, 0.96)),
    ("Hand_R", "Forearm_R", (-0.43, 0, 0.96), (-0.47, 0, 0.84)),
    ("Thigh_L", "Pelvis", (0.105, 0, 0.95), (0.105, 0, 0.52)),
    ("Shin_L", "Thigh_L", (0.105, 0, 0.52), (0.105, 0, 0.10)),
    ("Foot_L", "Shin_L", (0.105, 0, 0.10), (0.105, -0.14, 0.03)),
    ("Thigh_R", "Pelvis", (-0.105, 0, 0.95), (-0.105, 0, 0.52)),
    ("Shin_R", "Thigh_R", (-0.105, 0, 0.52), (-0.105, 0, 0.10)),
    ("Foot_R", "Shin_R", (-0.105, 0, 0.10), (-0.105, -0.14, 0.03)),
    ("CoatSkirt_F", "Pelvis", (0, -0.14, 0.94), (0, -0.22, 0.56)),
    ("CoatSkirt_B", "Pelvis", (0, 0.14, 0.94), (0, 0.22, 0.56)),
    ("CoatSkirt_L", "Pelvis", (0.17, 0, 0.94), (0.24, 0, 0.56)),
    ("CoatSkirt_R", "Pelvis", (-0.17, 0, 0.94), (-0.24, 0, 0.56)),
    ("Lanyard_01", "Spine_02", (0, -0.11, 1.50), (0, -0.145, 1.38)),
    ("Lanyard_02", "Lanyard_01", (0, -0.145, 1.38), (0, -0.165, 1.26)),
    ("Lanyard_Badge", "Lanyard_02", (0, -0.165, 1.26), (0, -0.172, 1.15)),
    ("RadioMic_L", "Spine_02", (0.12, -0.11, 1.46), (0.14, -0.16, 1.42)),
]

POSE_ACTIONS = [
    ("A_Pose_Bind", {}),
    (
        "Corridor_Stalk_Idle",
        {
            "Spine_01": (4, 0, -2),
            "Spine_02": (6, 2, -2),
            "Neck": (8, -4, 3),
            "Head": (6, -6, 4),
            "UpperArm_L": (6, 0, -24),
            "Forearm_L": (14, 0, 0),
            "UpperArm_R": (4, 0, 22),
            "Forearm_R": (12, 0, 0),
            "Lanyard_01": (5, 0, 7),
            "Lanyard_Badge": (3, 0, 5),
            "CoatSkirt_B": (5, 0, 0),
        },
    ),
    (
        "Pilaster_Peek_Lean",
        {
            "Spine_01": (5, -6, 10),
            "Spine_02": (8, -8, 12),
            "Neck": (-4, 10, -8),
            "Head": (2, 16, -6),
            "UpperArm_L": (34, 12, -18),
            "Forearm_L": (48, 0, 10),
            "UpperArm_R": (-6, 0, 28),
            "Forearm_R": (18, 0, 0),
            "Lanyard_01": (8, 0, -14),
            "Lanyard_02": (4, 0, -10),
            "CoatSkirt_L": (0, 0, 10),
        },
    ),
    (
        "Glass_Handprint_Reach",
        {
            "Spine_01": (8, 4, 0),
            "Spine_02": (10, 6, 0),
            "Neck": (-6, -4, 0),
            "Head": (-4, -4, 3),
            "UpperArm_R": (76, -12, 18),
            "Forearm_R": (36, 0, -8),
            "Hand_R": (-22, 0, 0),
            "UpperArm_L": (10, 0, -22),
            "Forearm_L": (22, 0, 0),
            "Lanyard_01": (12, 0, 3),
            "CoatSkirt_F": (-6, 0, 0),
        },
    ),
]


def build_armature_and_bind(mesh_obj):
    arm_data = bpy.data.armatures.new("MarcusHale_407_Armature")
    arm_obj = bpy.data.objects.new("MarcusHale_407_Rig", arm_data)
    bpy.context.collection.objects.link(arm_obj)
    bpy.context.view_layer.objects.active = arm_obj
    arm_obj.select_set(True)

    bpy.ops.object.mode_set(mode="EDIT")
    ebones = {}
    for name, parent_name, head, tail in ARMATURE_SPEC:
        eb = arm_data.edit_bones.new(name)
        eb.head = Vector(head)
        eb.tail = Vector(tail)
        if parent_name and parent_name in ebones:
            eb.parent = ebones[parent_name]
        ebones[name] = eb
    bpy.ops.object.mode_set(mode="OBJECT")

    # Parent mesh to armature with Armature modifier using our deterministic vertex groups
    mesh_obj.parent = arm_obj
    mod = mesh_obj.modifiers.new(name="Armature", type="ARMATURE")
    mod.object = arm_obj
    return arm_obj


def bake_nla_poses(arm_obj):
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode="POSE")
    arm_obj.animation_data_create()

    for pb in arm_obj.pose.bones:
        pb.rotation_mode = "XYZ"

    for action_name, rot_map in POSE_ACTIONS:
        action = bpy.data.actions.new(name=action_name)
        action.use_fake_user = True
        arm_obj.animation_data.action = action

        for pb in arm_obj.pose.bones:
            deg = rot_map.get(pb.name, (0.0, 0.0, 0.0))
            pb.rotation_euler = Euler(tuple(math.radians(a) for a in deg), "XYZ")
            pb.keyframe_insert(data_path="rotation_euler", frame=1)
            # Subtle breathing/pendulum keyframe at frame 24 for non-bind horror loops
            if action_name != "A_Pose_Bind" and pb.name in ("Spine_02", "Lanyard_01", "Lanyard_Badge"):
                delta = 2.0 if "Lanyard" in pb.name else 1.2
                pb.rotation_euler = Euler(
                    (math.radians(deg[0] + delta), math.radians(deg[1]), math.radians(deg[2] + delta * 1.4)),
                    "XYZ",
                )
            pb.keyframe_insert(data_path="rotation_euler", frame=24)
            pb.rotation_euler = Euler(tuple(math.radians(a) for a in deg), "XYZ")
            pb.keyframe_insert(data_path="rotation_euler", frame=48)

        track = arm_obj.animation_data.nla_tracks.new()
        track.name = action_name
        strip = track.strips.new(action_name, 1, action)
        strip.name = action_name
        track.mute = True

    # Detach active action so pose previews evaluate cleanly without overriding bone rotations
    arm_obj.animation_data.action = None
    bpy.ops.object.mode_set(mode="OBJECT")


def apply_pose_by_name(arm_obj, action_name):
    rot_map = dict(POSE_ACTIONS).get(action_name, {})
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode="POSE")
    for pb in arm_obj.pose.bones:
        pb.rotation_mode = "XYZ"
        deg = rot_map.get(pb.name, (0.0, 0.0, 0.0))
        pb.rotation_euler = Euler(tuple(math.radians(a) for a in deg), "XYZ")
    bpy.ops.object.mode_set(mode="OBJECT")
    bpy.context.view_layer.update()


# ---------------------------------------------------------------------------
# 5. Cycles Studio Turnaround Renderer & Contact Sheet Stitcher
# ---------------------------------------------------------------------------

def setup_studio_lighting(scene):
    world = bpy.data.worlds.new("HaleStudioWorld")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = (0.008, 0.011, 0.015, 1.0)
    bg.inputs["Strength"].default_value = 0.35

    def add_light(name, ltype, loc, target, energy, color, size=1.0):
        ld = bpy.data.lights.new(name, type=ltype)
        ld.energy = energy
        ld.color = color
        if ltype == "AREA":
            ld.size = size
        lo = bpy.data.objects.new(name, ld)
        lo.location = loc
        lo.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        bpy.context.collection.objects.link(lo)

    # Cold overhead fluorescent key + ice-blue cryogenic rim + warm muted amber fill
    add_light("KeyCold", "AREA", (1.6, -2.4, 2.5), (0, 0, 1.1), 165.0, (0.80, 0.91, 1.0), size=1.4)
    add_light("FillAmber", "AREA", (-1.9, -1.8, 1.3), (0, 0, 1.1), 45.0, (1.0, 0.78, 0.48), size=1.8)
    add_light("RimCryo", "AREA", (-0.8, 2.2, 2.3), (0, 0, 1.3), 190.0, (0.58, 0.86, 1.0), size=1.2)
    add_light("FaceCatch", "AREA", (0.2, -1.4, 1.85), (0, 0, 1.72), 18.0, (0.85, 0.95, 1.0), size=0.55)


def render_turnaround_sheet(arm_obj, out_dir: Path, res: int, samples: int, device: str):
    from PIL import Image, ImageDraw

    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = device
    scene.cycles.samples = samples
    scene.cycles.max_bounces = 4
    scene.cycles.diffuse_bounces = 2
    scene.cycles.glossy_bounces = 2
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.use_denoising = False
    scene.render.image_settings.file_format = "PNG"
    scene.view_settings.view_transform = "Filmic"
    scene.view_settings.exposure = 0.35

    setup_studio_lighting(scene)

    cam_data = bpy.data.cameras.new("StudioCam")
    cam_obj = bpy.data.objects.new("StudioCam", cam_data)
    bpy.context.collection.objects.link(cam_obj)
    scene.camera = cam_obj

    views = [
        ("01_front", "FRONT · A-POSE BIND", "A_Pose_Bind", (0.0, -3.15, 1.02), (0.0, 0.0, 0.98), 46.0),
        ("02_stalk_3q", "3/4 · CORRIDOR STALK IDLE", "Corridor_Stalk_Idle", (1.65, -2.65, 1.08), (0.0, 0.0, 1.02), 48.0),
        ("03_reach", "HORROR POSE · GLASS REACH", "Glass_Handprint_Reach", (-1.55, -2.55, 1.16), (-0.08, -0.1, 1.12), 46.0),
        ("04_portrait", "PORTRAIT · CRYOGENIC DETAIL", "Corridor_Stalk_Idle", (0.34, -0.92, 1.72), (0.0, -0.02, 1.66), 62.0),
    ]

    tile_w = res
    tile_h = int(res * 1.25)
    scene.render.resolution_x = tile_w
    scene.render.resolution_y = tile_h

    tiles_dir = out_dir / "renders"
    tiles_dir.mkdir(parents=True, exist_ok=True)
    rendered = []

    for slug, label, pose_name, loc, target, lens in views:
        apply_pose_by_name(arm_obj, pose_name)
        cam_data.lens = lens
        cam_obj.location = Vector(loc)
        cam_obj.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        png_path = tiles_dir / f"{slug}.png"
        scene.render.filepath = str(png_path)
        bpy.ops.render.render(write_still=True)
        rendered.append((label, png_path))

    # Stitch 4-column studio turnaround sheet
    pad = 14
    header_h = 56
    label_h = 38
    sheet_w = len(rendered) * tile_w + (len(rendered) + 1) * pad
    sheet_h = header_h + tile_h + label_h + pad * 2
    sheet = Image.new("RGB", (sheet_w, sheet_h), (11, 13, 15))
    draw = ImageDraw.Draw(sheet)
    draw.text(
        (pad, 20),
        f"NIGHT SHIFT - MARCUS HALE (#407) 3D RIGGED TURNAROUND | BLENDER {bpy.app.version_string} CYCLES",
        fill=(224, 232, 238),
    )

    for idx, (label, png_path) in enumerate(rendered):
        x = pad + idx * (tile_w + pad)
        y = header_h + pad
        tile_im = Image.open(png_path).convert("RGB")
        sheet.paste(tile_im, (x, y))
        draw.rectangle([x, y + tile_h, x + tile_w, y + tile_h + label_h], fill=(18, 22, 27))
        draw.text((x + 10, y + tile_h + 12), label, fill=(217, 155, 56) if idx == 1 else (188, 198, 208))

    sheet_path = out_dir / "marcus_hale_3d_turnaround.png"
    sheet.save(sheet_path)
    return sheet_path


# ---------------------------------------------------------------------------
# 6. Main Pipeline Entry
# ---------------------------------------------------------------------------

def main():
    args = parse_args()
    args.out.mkdir(parents=True, exist_ok=True)

    bpy.ops.wm.read_factory_settings(use_empty=True)
    tex_paths = generate_textures(args.out / "textures")
    mats = build_material_suite(tex_paths)

    mesh_obj = build_marcus_mesh(mats)
    arm_obj = build_armature_and_bind(mesh_obj)
    bake_nla_poses(arm_obj)

    # Measure bind-pose geometry & bounds
    apply_pose_by_name(arm_obj, "A_Pose_Bind")
    depsgraph = bpy.context.evaluated_depsgraph_get()
    eval_mesh = mesh_obj.evaluated_get(depsgraph).to_mesh()
    eval_mesh.calc_loop_triangles()
    tris = len(eval_mesh.loop_triangles)
    zs = [(mesh_obj.matrix_world @ v.co).z for v in eval_mesh.vertices]
    height_m = round(max(zs) - min(zs), 3)
    mesh_obj.evaluated_get(depsgraph).to_mesh_clear()

    # Save editable .blend with packed textures
    blend_path = args.out / "marcus_hale_407.blend"
    bpy.ops.wm.save_as_mainfile(filepath=str(blend_path))

    # Export game-ready rigged & animated .glb (all 4 NLA actions + packed textures)
    bpy.ops.object.select_all(action="DESELECT")
    arm_obj.select_set(True)
    mesh_obj.select_set(True)
    bpy.context.view_layer.objects.active = arm_obj
    glb_path = args.out / "NS_MarcusHale_407.glb"
    bpy.ops.export_scene.gltf(
        filepath=str(glb_path),
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_apply=False,
        export_skins=True,
        export_animations=True,
        export_nla_strips=True,
        export_materials="EXPORT",
    )

    if args.copy_glb:
        args.copy_glb.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(glb_path, args.copy_glb)

    sheet_path = None
    if not args.skip_renders:
        sheet_path = render_turnaround_sheet(arm_obj, args.out, args.res, args.samples, args.device)
        if args.copy_render:
            args.copy_render.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(sheet_path, args.copy_render)

    manifest = {
        "character": "Marcus Hale (#407)",
        "blenderVersion": bpy.app.version_string,
        "heightMeters": height_m,
        "triangles": tris,
        "bones": len(ARMATURE_SPEC),
        "actions": [a[0] for a in POSE_ACTIONS],
        "materials": [m.name for m in mesh_obj.data.materials if m],
        "glbBytes": glb_path.stat().st_size,
        "glbKb": round(glb_path.stat().st_size / 1024.0, 1),
        "blendKb": round(blend_path.stat().st_size / 1024.0, 1),
        "turnaroundRender": str(sheet_path) if sheet_path else None,
    }
    manifest_path = args.out / "marcus_hale_manifest.json"
    manifest_path.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    print(f"[MARCUS_407] Exported {glb_path.name} ({manifest['glbKb']} KB, {tris} tris, {len(ARMATURE_SPEC)} bones, height={height_m}m)")
    if sheet_path:
        print(f"[MARCUS_407] Rendered 3D turnaround sheet: {sheet_path}")


if __name__ == "__main__":
    main()
