#!/usr/bin/env python3
"""
NIGHT SHIFT — V0.5 Suite 1408 Cryo & Horror Obstacles Asset Generator (Blender 4.0.2+ / 4.3.x)

Generates 6 beveled, sculpted corporate-horror obstacles and Suite 1408 sub-zero cryo props
aligned 1-to-1 with `tools/blender/palette.json` (activating the V0.5 `Hoarfrost rime` slot):
  1. NS_TippedCabinet_01.glb     (Toppled 4-drawer steel filing cabinet + pulled drawers & spilled sheets)
  2. NS_OverturnedDesk_01.glb    (Upended corporate workstation desk + pedestal, tubular legs & wedged box)
  3. NS_ToppledRack_01.glb       (Tilted frosted microfilm archive rack + tumbled boxes for Suite 1408)
  4. NS_CryoEvaporator_01.glb    (Suite 1408 industrial sub-zero condenser housing, frost coils & shroud)
  5. NS_IcedWallPhone_01.glb     (Suite 1408 iced-over Ext. 406 emergency wall phone + frozen handset)
  6. NS_CryoValveAssembly_01.glb (Maintenance 14-M bolted glycol manifold, frost pipes & pressure gauge)

Outputs:
  - <out>/glb/NS_*.glb                    (canonical-slot glTF 2.0 binaries)
  - <out>/v05_manifest.json               (bounds, pivots, tris, slots, byte sizes)
  - <out>/contact_sheet_nightshift.png    (dark Floor 14 / cryo Cycles inspection sheet)

Usage:
  blender --background --python tools/blender/nightshift_v05_cryo_horror.py -- \
      --palette tools/blender/palette.json \
      --out tools/blender/exports/v05 \
      --copy-to src/assets/models
"""

import argparse
import json
import math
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
    parser = argparse.ArgumentParser(description="NIGHT SHIFT V0.5 Cryo & Horror Obstacles Generator")
    parser.add_argument("--palette", type=Path, default=script_dir / "palette.json")
    parser.add_argument("--out", type=Path, default=script_dir / "exports" / "v05")
    parser.add_argument("--copy-to", type=Path, default=None)
    parser.add_argument("--skip-renders", action="store_true")
    parser.add_argument("--samples", type=int, default=16)
    return parser.parse_args(argv)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def hex_to_linear_rgba(hex_str):
    h = hex_str.lstrip("#")
    r, g, b = [int(h[i : i + 2], 16) / 255.0 for i in (0, 2, 4)]

    def s2l(c):
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

    return (s2l(r), s2l(g), s2l(b), 1.0)


def build_materials(palette_data, preview_wear=False):
    mats = {}
    for name, spec in palette_data["materials"].items():
        mat = bpy.data.materials.new(name=name)
        mat.use_nodes = True
        nt = mat.node_tree
        nt.nodes.clear()

        out = nt.nodes.new("ShaderNodeOutputMaterial")
        out.location = (420, 0)
        bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
        bsdf.location = (120, 0)
        nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

        rgb = spec["linearRgb"]
        bsdf.inputs["Base Color"].default_value = (rgb[0], rgb[1], rgb[2], 1.0)
        bsdf.inputs["Metallic"].default_value = float(spec.get("metallic", 0.0))
        bsdf.inputs["Roughness"].default_value = float(spec.get("roughness", 0.5))

        if "alpha" in spec and float(spec["alpha"]) < 1.0:
            bsdf.inputs["Alpha"].default_value = float(spec["alpha"])
            mat.blend_method = "BLEND"

        if "emissiveHex" in spec:
            em_rgba = hex_to_linear_rgba(spec["emissiveHex"])
            if "Emission Color" in bsdf.inputs:
                bsdf.inputs["Emission Color"].default_value = em_rgba
                bsdf.inputs["Emission Strength"].default_value = float(
                    spec.get("emissiveIntensity", 1.0)
                )

        if preview_wear and spec.get("wearProfile", "none") not in (
            "none",
            "crtScreen",
            "exitSign",
            "radioFaceplate",
        ):
            tex_coord = nt.nodes.new("ShaderNodeTexCoord")
            noise = nt.nodes.new("ShaderNodeTexNoise")
            noise.inputs["Scale"].default_value = 110.0 if name == "Hoarfrost rime" else 75.0
            noise.inputs["Detail"].default_value = 7.0
            noise.inputs["Roughness"].default_value = 0.68
            nt.links.new(tex_coord.outputs["Object"], noise.inputs["Vector"])

            r_lo, r_hi = spec.get(
                "roughnessRange", [spec["roughness"] - 0.05, spec["roughness"] + 0.05]
            )
            mr = nt.nodes.new("ShaderNodeMapRange")
            mr.inputs["From Min"].default_value = 0.25
            mr.inputs["From Max"].default_value = 0.75
            mr.inputs["To Min"].default_value = float(r_lo)
            mr.inputs["To Max"].default_value = float(r_hi)
            nt.links.new(noise.outputs["Fac"], mr.inputs["Value"])
            nt.links.new(mr.outputs["Result"], bsdf.inputs["Roughness"])

            bump_scale = float(spec.get("bumpScale", 0.004))
            if bump_scale > 0:
                bump = nt.nodes.new("ShaderNodeBump")
                bump.inputs["Strength"].default_value = min(0.42, bump_scale * 26.0)
                bump.inputs["Distance"].default_value = 0.005
                nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
                nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

        mats[name] = mat
    return mats


class PropBuilder:
    """
    Lightweight bmesh part accumulator.
    Front faces Blender -Y so Blender's glTF exporter (+Y Up) orients fronts to glTF +Z.
    """

    def __init__(self, name, mats):
        self.name = name
        self.mats = mats
        self.parts = []

    def _slot(self, mat_name):
        if mat_name not in self.mats:
            raise KeyError(f"Unknown canonical material slot: {mat_name}")
        return mat_name

    def _add_bm(self, bm, mat_name, smooth=False):
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        mesh = bpy.data.meshes.new(f"{self.name}_part_{len(self.parts)}")
        bm.to_mesh(mesh)
        bm.free()

        if smooth:
            mesh.polygons.foreach_set("use_smooth", [True] * len(mesh.polygons))

        uv_layer = mesh.uv_layers.new(name="UVMap")
        for poly in mesh.polygons:
            n = poly.normal
            ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
            for li in poly.loop_indices:
                v = mesh.vertices[mesh.loops[li].vertex_index].co
                if az >= ax and az >= ay:
                    uv_layer.data[li].uv = (v.x * 2.0 + 0.5, v.y * 2.0 + 0.5)
                elif ax >= ay:
                    uv_layer.data[li].uv = (v.y * 2.0 + 0.5, v.z * 2.0 + 0.5)
                else:
                    uv_layer.data[li].uv = (v.x * 2.0 + 0.5, v.z * 2.0 + 0.5)

        obj = bpy.data.objects.new(mesh.name, mesh)
        obj.data.materials.append(self.mats[self._slot(mat_name)])
        bpy.context.collection.objects.link(obj)
        self.parts.append(obj)
        return obj

    def box(self, size, center=(0, 0, 0), rot=(0, 0, 0), mat="Office putty", bevel=0.0, segs=2, smooth=False):
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1.0)
        bmesh.ops.scale(bm, vec=Vector(size), verts=bm.verts)
        if bevel > 0.0:
            max_b = min(size) * 0.35
            bmesh.ops.bevel(
                bm,
                geom=list(bm.edges),
                offset=min(bevel, max_b),
                segments=segs,
                profile=0.5,
                affect="EDGES",
                clamp_overlap=True,
            )
        mat_xform = Matrix.Translation(Vector(center)) @ Euler(rot, "XYZ").to_matrix().to_4x4()
        bmesh.ops.transform(bm, matrix=mat_xform, verts=bm.verts)
        return self._add_bm(bm, mat, smooth=smooth or bevel > 0.0)

    def cylinder(
        self,
        radius,
        depth,
        center=(0, 0, 0),
        rot=(0, 0, 0),
        segments=16,
        radius2=None,
        mat="Brushed steel",
        smooth=True,
        bevel=0.0,
    ):
        bm = bmesh.new()
        r2 = radius if radius2 is None else radius2
        bmesh.ops.create_cone(
            bm,
            cap_ends=True,
            cap_tris=False,
            segments=segments,
            radius1=radius,
            radius2=r2,
            depth=depth,
        )
        if bevel > 0.0:
            cap_edges = [
                e for e in bm.edges
                if len(e.link_faces) == 2 and abs(e.link_faces[0].normal.z - e.link_faces[1].normal.z) > 0.5
            ]
            if cap_edges:
                bmesh.ops.bevel(
                    bm,
                    geom=cap_edges,
                    offset=min(bevel, min(radius, r2, depth) * 0.3),
                    segments=1,
                    affect="EDGES",
                    clamp_overlap=True,
                )
        mat_xform = Matrix.Translation(Vector(center)) @ Euler(rot, "XYZ").to_matrix().to_4x4()
        bmesh.ops.transform(bm, matrix=mat_xform, verts=bm.verts)
        return self._add_bm(bm, mat, smooth=smooth)

    def torus(
        self,
        major_radius,
        minor_radius,
        center=(0, 0, 0),
        rot=(0, 0, 0),
        major_segs=18,
        minor_segs=8,
        arc=math.tau,
        mat="Brushed steel",
    ):
        bm = bmesh.new()
        closed = abs(arc - math.tau) < 1e-4
        rings = []
        steps = major_segs if closed else major_segs + 1
        for i in range(steps):
            theta = (i / major_segs) * arc
            ct, st = math.cos(theta), math.sin(theta)
            ring = []
            for j in range(minor_segs):
                phi = (j / minor_segs) * math.tau
                cp, sp = math.cos(phi), math.sin(phi)
                r = major_radius + minor_radius * cp
                ring.append(bm.verts.new((r * ct, r * st, minor_radius * sp)))
            rings.append(ring)

        for i in range(major_segs):
            r0 = rings[i]
            r1 = rings[(i + 1) % len(rings)]
            for j in range(minor_segs):
                jn = (j + 1) % minor_segs
                bm.faces.new((r0[j], r1[j], r1[jn], r0[jn]))
        if not closed:
            bm.faces.new(list(reversed(rings[0])))
            bm.faces.new(rings[-1])

        mat_xform = Matrix.Translation(Vector(center)) @ Euler(rot, "XYZ").to_matrix().to_4x4()
        bmesh.ops.transform(bm, matrix=mat_xform, verts=bm.verts)
        return self._add_bm(bm, mat, smooth=True)

    def finalize(self):
        bpy.ops.object.select_all(action="DESELECT")
        for p in self.parts:
            p.select_set(True)
        bpy.context.view_layer.objects.active = self.parts[0]
        if len(self.parts) > 1:
            bpy.ops.object.join()
        obj = bpy.context.view_layer.objects.active
        obj.name = self.name
        obj.data.name = f"{self.name}_Mesh"
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        return obj


# ---------------------------------------------------------------------------
# 6 V0.5 Suite 1408 Cryo & Horror Obstacles Builders
# ---------------------------------------------------------------------------

def build_tipped_cabinet(mats):
    """1. NS_TippedCabinet_01 — Toppled 4-drawer putty steel filing cabinet + spilled folders."""
    b = PropBuilder("NS_TippedCabinet_01", mats)
    # Main beveled toppled cabinet shell resting on side
    b.box((1.26, 0.56, 0.48), center=(0.0, 0.0, 0.24), mat="Aged CRT beige", bevel=0.006, segs=2)
    # Top lock cylinder on right side of cabinet top
    b.cylinder(0.014, 0.022, center=(0.60, -0.275, 0.42), rot=(math.pi / 2, 0.0, 0.0), segments=12, mat="Brushed steel")
    # Four drawers facing Blender -Y (glTF +Z), two sliding partway out on steel rails
    drawer_xs = (-0.44, -0.15, 0.14, 0.43)
    pulls = (0.015, 0.18, 0.10, 0.02)
    for idx, (dx, pull) in enumerate(zip(drawer_xs, pulls)):
        # Inner steel drawer tray when pulled out
        if pull > 0.05:
            b.box((0.245, pull + 0.06, 0.36), center=(dx, -0.27 - pull * 0.45, 0.23), mat="Hammered enamel steel", bevel=0.003)
            # Hanging folder dividers visible inside extended drawer
            for f in range(3):
                b.box((0.22, 0.012, 0.28), center=(dx, -0.30 - f * 0.038, 0.25), rot=(0.12, 0.0, 0.0), mat="Warm gray laminate")
        # Beveled front drawer face
        b.box((0.265, 0.028, 0.415), center=(dx, -0.285 - pull, 0.24), mat="Office putty", bevel=0.004, segs=1)
        # Brushed steel handle pull + index label frame
        b.box((0.095, 0.022, 0.022), center=(dx, -0.306 - pull, 0.285), mat="Brushed steel", bevel=0.002)
        b.box((0.072, 0.010, 0.042), center=(dx, -0.301 - pull, 0.345), mat="Hammered enamel steel", bevel=0.001)
    # Scattered floor paper sheets & bent folders beside open drawers
    papers = [
        (-0.14, -0.58, 0.006, 0.32, "Warm gray laminate"),
        (0.08, -0.66, 0.007, -0.48, "Office putty"),
        (0.28, -0.52, 0.006, 0.85, "Warm gray laminate"),
        (-0.38, -0.46, 0.006, -0.22, "Office putty"),
        (0.46, -0.48, 0.007, 0.61, "Warm gray laminate"),
    ]
    for px, py, pz, rz, mat in papers:
        b.box((0.22, 0.29, 0.005), center=(px, py, pz), rot=(0.0, 0.0, rz), mat=mat)
    return b.finalize()


def build_overturned_desk(mats):
    """2. NS_OverturnedDesk_01 — Corporate oak-laminate desk tipped onto its front apron."""
    b = PropBuilder("NS_OverturnedDesk_01", mats)
    # Thick beveled oak/laminate desktop slab tipped past vertical
    b.box((1.46, 0.058, 0.78), center=(0.0, -0.15, 0.42), rot=(-0.14, 0.0, 0.0), mat="Warm gray laminate", bevel=0.006, segs=2)
    # Dark rubberized edge-bumper trim along top lip
    b.box((1.465, 0.064, 0.022), center=(0.0, -0.205, 0.805), rot=(-0.14, 0.0, 0.0), mat="Charcoal polymer", bevel=0.003)
    # Under-desk steel drawer pedestal resting on floor
    b.box((0.48, 0.56, 0.46), center=(0.42, 0.14, 0.24), mat="Hammered enamel steel", bevel=0.005, segs=2)
    for dy in (0.14, 0.34):
        b.box((0.42, 0.022, 0.16), center=(0.42, -0.142, dy), mat="Charcoal polymer", bevel=0.002)
        b.box((0.12, 0.018, 0.016), center=(0.42, -0.158, dy + 0.02), mat="Brushed steel", bevel=0.002)
    # Modesty panel
    b.box((0.88, 0.032, 0.44), center=(-0.18, 0.02, 0.42), rot=(-0.14, 0.0, 0.0), mat="Charcoal polymer", bevel=0.003)
    # Tubular steel legs with rubber leveling glides jutting out the upturned side
    for lx, ly, lz in ((-0.64, 0.18, 0.14), (-0.64, 0.12, 0.68), (0.64, 0.12, 0.68)):
        b.cylinder(0.022, 0.68, center=(lx, ly, lz), rot=(math.pi / 2 - 0.14, 0.0, 0.0), segments=12, mat="Powder coated steel")
        b.cylinder(0.028, 0.024, center=(lx, ly + 0.34, lz + 0.048), rot=(math.pi / 2 - 0.14, 0.0, 0.0), segments=12, mat="Rubber")
    # Wedged archive box jammed behind overturned desk
    b.box((0.42, 0.34, 0.28), center=(-0.36, 0.26, 0.15), rot=(0.0, 0.0, 0.34), mat="Office putty", bevel=0.005)
    return b.finalize()


def build_toppled_rack(mats):
    """3. NS_ToppledRack_01 — Suite 1408 frost-rimmed tilted archive rack & tumbled boxes."""
    b = PropBuilder("NS_ToppledRack_01", mats)
    tilt = -1.06
    # Slotted steel uprights & shelves tilted at ~60 deg
    pivot = Vector((0.0, 0.0, 0.36))
    rot_m = Euler((tilt, 0.0, 0.0), "XYZ").to_matrix().to_4x4()

    def xform_local(pos):
        v = rot_m @ Vector(pos) + pivot
        return (v.x, v.y, v.z)

    for px in (-0.72, 0.72):
        for py in (-0.22, 0.22):
            b.box((0.042, 0.042, 1.84), center=xform_local((px, py, 0.0)), rot=(tilt, 0.0, 0.0), mat="Hammered enamel steel", bevel=0.003)
    for sz in (-0.70, -0.18, 0.34, 0.82):
        b.box((1.48, 0.46, 0.032), center=xform_local((0.0, 0.0, sz)), rot=(tilt, 0.0, 0.0), mat="Brushed steel", bevel=0.003)
        # Crystalline hoarfrost rime cap along exposed cold shelf edges
        b.box((1.42, 0.14, 0.018), center=xform_local((0.0, -0.14, sz + 0.022)), rot=(tilt, 0.0, 0.0), mat="Hoarfrost rime", bevel=0.004)
    # Tumbled frosted archive boxes scattered around the collapsed rack
    b.box((0.42, 0.36, 0.28), center=(-0.42, -0.28, 0.15), rot=(0.0, 0.0, 0.28), mat="Office putty", bevel=0.005)
    b.box((0.40, 0.34, 0.035), center=(-0.42, -0.28, 0.30), rot=(0.0, 0.0, 0.28), mat="Hoarfrost rime", bevel=0.005)
    b.box((0.42, 0.36, 0.28), center=(0.38, 0.22, 0.15), rot=(-0.14, 0.08, -0.42), mat="Warm gray laminate", bevel=0.005)
    b.box((0.38, 0.34, 0.26), center=(0.06, -0.36, 0.14), rot=(0.0, 0.22, -0.15), mat="Office putty", bevel=0.005)
    return b.finalize()


def build_cryo_evaporator(mats):
    """4. NS_CryoEvaporator_01 — Suite 1408 South-Wall Sub-Zero Cryo-Evaporator (bottom-center, front faces +Z glTF / -Y Blender)."""
    b = PropBuilder("NS_CryoEvaporator_01", mats)
    # Heavy concrete vibration-isolation plinth pads
    for px in (-0.85, 0.85):
        b.box((0.52, 0.72, 0.08), center=(px, 0.0, 0.04), mat="Rubber", bevel=0.005)
    # Main beveled dark-steel industrial condenser cabinet (2.30m x 0.68m x 2.30m)
    b.box((2.30, 0.68, 2.28), center=(0.0, 0.0, 1.22), mat="Hammered enamel steel", bevel=0.010, segs=2)
    # Lower louvered intake service doors
    for dx in (-0.54, 0.54):
        b.box((0.96, 0.028, 0.88), center=(dx, -0.345, 0.56), mat="Powder coated steel", bevel=0.004)
        for ly in range(5):
            b.box((0.76, 0.014, 0.045), center=(dx, -0.362, 0.28 + ly * 0.12), rot=(0.28, 0.0, 0.0), mat="Charcoal polymer")
    # Upper frost-encrusted evaporator coil bank (`Hoarfrost rime`)
    b.box((2.04, 0.06, 0.98), center=(0.0, -0.345, 1.62), mat="Hoarfrost rime", bevel=0.008, segs=2)
    for fy in range(7):
        b.box((1.94, 0.024, 0.026), center=(0.0, -0.376, 1.24 + fy * 0.125), mat="Brushed steel")
    # Circular blower fan shroud housing (center at z=1.62, matching R3F spinning fanBladeRef!)
    b.torus(0.39, 0.042, center=(0.0, -0.382, 1.62), rot=(math.pi / 2, 0.0, 0.0), major_segs=24, minor_segs=10, mat="Charcoal polymer")
    b.cylinder(0.36, 0.032, center=(0.0, -0.365, 1.62), rot=(math.pi / 2, 0.0, 0.0), segments=24, mat="Rubber")
    # Side insulated cryo-glycol supply pipes with frost collars + crimson valve
    for gx in (-1.22, 1.22):
        b.cylinder(0.055, 2.05, center=(gx, -0.08, 1.18), segments=14, mat="Hoarfrost rime")
        for fz in (0.45, 1.15, 1.85):
            b.cylinder(0.075, 0.035, center=(gx, -0.08, fz), segments=14, mat="Brushed steel")
    b.torus(0.095, 0.016, center=(-1.22, -0.18, 1.15), rot=(math.pi / 2, 0.0, 0.0), major_segs=16, minor_segs=8, mat="Safety crimson paint")
    # Frost cornice icicle/rime buildup along top front edge
    b.box((2.24, 0.16, 0.06), center=(0.0, -0.30, 2.37), mat="Hoarfrost rime", bevel=0.012)
    # Recessed digital cryo-temperature bezel on lower right (R3F mounts glowing LED strip)
    b.box((0.40, 0.032, 0.16), center=(0.74, -0.348, 0.92), mat="Charcoal polymer", bevel=0.004)
    return b.finalize()


def build_iced_wall_phone(mats):
    """5. NS_IcedWallPhone_01 — Suite 1408 armored Ext. 406 wall phone encased in frost (back-center)."""
    b = PropBuilder("NS_IcedWallPhone_01", mats)
    # Armored wall-mounted steel chassis (back at y=0, extends to -Y = glTF +Z)
    b.box((0.23, 0.082, 0.34), center=(0.0, -0.041, 0.0), mat="Hammered enamel steel", bevel=0.006, segs=2)
    # Heavy hoarfrost ice cap crusted over top shoulder & faceplate
    b.box((0.236, 0.094, 0.085), center=(0.0, -0.045, 0.145), mat="Hoarfrost rime", bevel=0.012, segs=2)
    b.box((0.185, 0.022, 0.115), center=(0.0, -0.085, 0.085), mat="Hoarfrost rime", bevel=0.005)
    # Recessed stainless keypad cluster on lower right
    for r in range(4):
        for c in range(3):
            b.box((0.016, 0.010, 0.016), center=(0.018 + c * 0.025, -0.086, -0.02 - r * 0.025), mat="Brushed steel", bevel=0.002)
    # Frozen off-hook handset hanging slightly crooked on left cradle hook
    b.box((0.036, 0.032, 0.16), center=(-0.072, -0.088, -0.01), rot=(0.0, 0.10, 0.0), mat="Charcoal polymer", bevel=0.008)
    b.cylinder(0.026, 0.038, center=(-0.080, -0.092, 0.072), rot=(math.pi / 2, 0.0, 0.0), segments=14, mat="Hoarfrost rime", bevel=0.004)
    b.cylinder(0.026, 0.038, center=(-0.064, -0.092, -0.092), rot=(math.pi / 2, 0.0, 0.0), segments=14, mat="Charcoal polymer", bevel=0.004)
    # Coiled armored cord hanging beneath handset
    for i in range(5):
        b.torus(0.011, 0.0035, center=(-0.055, -0.075, -0.14 - i * 0.018), rot=(0.0, math.pi / 2, 0.0), major_segs=10, minor_segs=6, mat="Rubber")
    # Dim amber PBX off-hook fault LED
    b.cylinder(0.009, 0.014, center=(0.055, -0.086, 0.025), rot=(math.pi / 2, 0.0, 0.0), segments=10, mat="LED indicator amber")
    return b.finalize()


def build_cryo_valve_assembly(mats):
    """6. NS_CryoValveAssembly_01 — Maintenance 14-M bolted glycol manifold & frost pipes (back-center)."""
    b = PropBuilder("NS_CryoValveAssembly_01", mats)
    # Heavy flanged steel wall mounting plate with 4 corner hex bolts (back at y=0, extends to -Y = glTF +Z)
    b.box((0.44, 0.048, 0.58), center=(0.0, -0.024, 0.0), mat="Hammered enamel steel", bevel=0.006, segs=2)
    for bx in (-0.18, 0.18):
        for bz in (-0.24, 0.24):
            b.cylinder(0.014, 0.022, center=(bx, -0.052, bz), rot=(math.pi / 2, 0.0, 0.0), segments=6, mat="Brushed steel")
    # Hazard warning stripe header along bottom of plate
    b.box((0.38, 0.012, 0.055), center=(0.0, -0.050, -0.23), mat="Hazard yellow stripe", bevel=0.002)
    # Main vertical insulated cryo-glycol feed pipe coated in `Hoarfrost rime`
    b.cylinder(0.058, 1.38, center=(0.0, -0.058, 0.0), segments=16, mat="Hoarfrost rime")
    # Bolted steel pipe collar flanges above & below valve body
    for fz in (-0.17, 0.21):
        b.cylinder(0.082, 0.036, center=(0.0, -0.058, fz), segments=16, mat="Brushed steel", bevel=0.003)
    # Heavy cast-iron gate valve body & spindle hub (aligned to R3F rotating wheel at y=-0.18, z=+0.02)
    b.cylinder(0.068, 0.14, center=(0.0, -0.095, 0.02), rot=(math.pi / 2, 0.0, 0.0), segments=16, mat="Charcoal polymer", bevel=0.004)
    b.cylinder(0.034, 0.10, center=(0.0, -0.145, 0.02), rot=(math.pi / 2, 0.0, 0.0), segments=14, mat="Brushed steel")
    # Side-mounted analog glycol pressure gauge dial
    b.cylinder(0.048, 0.032, center=(0.14, -0.075, 0.14), rot=(math.pi / 2, 0.0, 0.0), segments=18, mat="Brushed steel", bevel=0.003)
    b.cylinder(0.040, 0.008, center=(0.14, -0.092, 0.14), rot=(math.pi / 2, 0.0, 0.0), segments=18, mat="Office putty")
    b.box((0.005, 0.006, 0.032), center=(0.145, -0.098, 0.148), rot=(0.0, 0.55, 0.0), mat="Safety crimson paint")
    return b.finalize()


ASSET_SPECS = [
    ("NS_TippedCabinet_01", "bottom-center", build_tipped_cabinet),
    ("NS_OverturnedDesk_01", "bottom-center", build_overturned_desk),
    ("NS_ToppledRack_01", "bottom-center", build_toppled_rack),
    ("NS_CryoEvaporator_01", "bottom-center", build_cryo_evaporator),
    ("NS_IcedWallPhone_01", "back-center", build_iced_wall_phone),
    ("NS_CryoValveAssembly_01", "back-center", build_cryo_valve_assembly),
]


def export_glb(obj, glb_path):
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    glb_path.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=str(glb_path),
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_yup=True,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
    )


def inspect_object(obj, pivot_kind, glb_path):
    depsgraph = bpy.context.evaluated_depsgraph_get()
    eval_obj = obj.evaluated_get(depsgraph)
    mesh = eval_obj.to_mesh()
    mesh.calc_loop_triangles()
    tris = len(mesh.loop_triangles)
    eval_obj.to_mesh_clear()

    bbox = [obj.matrix_world @ Vector(corner) for corner in obj.bound_box]
    xs = [v.x for v in bbox]
    ys = [v.y for v in bbox]
    zs = [v.z for v in bbox]
    return {
        "name": obj.name,
        "glb": glb_path.name,
        "bytes": glb_path.stat().st_size,
        "triangles": tris,
        "pivot": pivot_kind,
        "dimensions_m": [round(max(xs) - min(xs), 4), round(max(zs) - min(zs), 4), round(max(ys) - min(ys), 4)],
        "materials": [m.name for m in obj.data.materials if m],
    }


def render_contact_sheet(palette_data, out_dir, samples):
    clear_scene()
    mats = build_materials(palette_data, preview_wear=True)

    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = samples
    scene.cycles.use_denoising = False
    scene.cycles.max_bounces = 4
    scene.view_settings.view_transform = (
        "AgX"
        if "AgX" in [i.identifier for i in scene.view_settings.bl_rna.properties["view_transform"].enum_items]
        else "Filmic"
    )
    scene.view_settings.exposure = 0.28

    world = bpy.data.worlds.new("CryoWorld")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.011, 0.018, 0.028, 1.0)
        bg.inputs["Strength"].default_value = 0.72

    bm_floor = bmesh.new()
    bmesh.ops.create_grid(bm_floor, x_segments=1, y_segments=1, size=8.0)
    floor_mesh = bpy.data.meshes.new("Floor")
    bm_floor.to_mesh(floor_mesh)
    bm_floor.free()
    floor_obj = bpy.data.objects.new("Floor", floor_mesh)
    floor_obj.data.materials.append(mats["Charcoal polymer"])
    bpy.context.collection.objects.link(floor_obj)

    cols = 3
    spacing_x = 1.75
    spacing_y = 1.85
    for idx, (_name, _pivot, fn) in enumerate(ASSET_SPECS):
        obj = fn(mats)
        bbox = [Vector(c) for c in obj.bound_box]
        sx = max(v.x for v in bbox) - min(v.x for v in bbox)
        sy = max(v.y for v in bbox) - min(v.y for v in bbox)
        sz = max(v.z for v in bbox) - min(v.z for v in bbox)
        max_dim = max(sx, sy, sz, 0.01)
        scale_f = min(2.4, 1.05 / max_dim)
        obj.scale = (scale_f, scale_f, scale_f)
        bpy.context.view_layer.update()

        bbox_w = [obj.matrix_world @ Vector(c) for c in obj.bound_box]
        min_z = min(v.z for v in bbox_w)
        col = idx % cols
        row = idx // cols
        px = (col - 1.0) * spacing_x
        py = (0.5 - row) * spacing_y
        obj.location = (px, py, -min_z + 0.01)
        obj.rotation_euler = (0.0, 0.0, 0.36)

    def add_light(name, loc, rot, energy, color, size=2.2):
        ld = bpy.data.lights.new(name, type="AREA")
        ld.energy = energy
        ld.color = color
        ld.size = size
        lo = bpy.data.objects.new(name, ld)
        lo.location = loc
        lo.rotation_euler = rot
        bpy.context.collection.objects.link(lo)

    add_light("CryoKey", (0.0, -4.6, 4.8), (0.65, 0.0, 0.0), 420.0, (0.76, 0.90, 1.0), size=3.4)
    add_light("AmberRim", (-4.8, -2.2, 2.4), (1.0, 0.0, -0.95), 240.0, (1.0, 0.72, 0.44), size=2.2)
    add_light("GlacierFill", (4.8, 2.6, 2.8), (1.0, 0.0, 2.2), 260.0, (0.40, 0.78, 1.0), size=2.4)

    cam_data = bpy.data.cameras.new("Cam")
    cam_data.lens = 48.0
    cam_obj = bpy.data.objects.new("Cam", cam_data)
    cam_obj.location = (0.0, -6.0, 3.35)
    direction = Vector((0.0, 0.0, 0.42)) - cam_obj.location
    cam_obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    bpy.context.collection.objects.link(cam_obj)
    scene.camera = cam_obj

    scene.render.resolution_x = 1280
    scene.render.resolution_y = 720
    scene.render.image_settings.file_format = "PNG"
    out_png = out_dir / "contact_sheet_nightshift.png"
    scene.render.filepath = str(out_png)
    bpy.ops.render.render(write_still=True)
    return out_png


def main():
    args = parse_args()
    with open(args.palette, "r", encoding="utf-8") as f:
        palette_data = json.load(f)

    args.out.mkdir(parents=True, exist_ok=True)
    glb_dir = args.out / "glb"
    glb_dir.mkdir(parents=True, exist_ok=True)

    manifest = {"pack": "V0.5 Suite 1408 Cryo & Horror Obstacles", "assets": []}
    for name, pivot, fn in ASSET_SPECS:
        clear_scene()
        mats = build_materials(palette_data, preview_wear=False)
        obj = fn(mats)
        glb_path = glb_dir / f"{name}.glb"
        export_glb(obj, glb_path)
        info = inspect_object(obj, pivot, glb_path)
        manifest["assets"].append(info)
        print(
            f"[V0.5] Exported {info['glb']} | {info['triangles']} tris | "
            f"{info['bytes'] / 1024:.1f} KB | dims={info['dimensions_m']}"
        )
        if args.copy_to:
            args.copy_to.mkdir(parents=True, exist_ok=True)
            shutil.copy2(glb_path, args.copy_to / glb_path.name)

    manifest_path = args.out / "v05_manifest.json"
    with open(manifest_path, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)
    print(f"[V0.5] Wrote manifest: {manifest_path}")

    if not args.skip_renders:
        png = render_contact_sheet(palette_data, args.out, args.samples)
        print(f"[V0.5] Rendered contact sheet: {png}")


if __name__ == "__main__":
    main()
