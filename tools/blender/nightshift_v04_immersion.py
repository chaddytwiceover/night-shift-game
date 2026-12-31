#!/usr/bin/env python3
"""
NIGHT SHIFT — V0.4 Immersion & Obstacles Asset Generator (Blender 4.0.2+ / 4.3.x)

Generates 8 beveled, sculpted Early-2000s corporate props & traversal obstacles aligned
1-to-1 with `tools/blender/palette.json` so Three.js automatically binds micro-wear maps:
  1. NS_OfficePhone_01.glb       (Sloped multi-line corporate PBX phone + sculpted handset & cord)
  2. NS_PrinterCopier_01.glb     (Meridian MFP-4400 freestanding laser copier + ADF lid & trays)
  3. NS_WaterCooler_01.glb       (Corporate dispenser + drip grate + cup tube + 5-gal jug)
  4. NS_FireExtinguisher_01.glb  (Wall cabinet + pressurized red cylinder, valve, gauge & hose)
  5. NS_ArchiveCart_01.glb       (Stainless rolling mail/archive cart + casters, boxes & binders)
  6. NS_CautionBarrier_01.glb    (Folding A-frame maintenance sawhorse + hazard plank & pads)
  7. NS_WallClock_01.glb         (Stepped brushed-aluminum corporate wall clock + glass rim)
  8. NS_CoffeeMug_01.glb         (Lathe-turned ceramic mug + sculpted C-handle + coffee surface)

Outputs:
  - <out>/glb/NS_*.glb                    (canonical-slot glTF 2.0 binaries)
  - <out>/v04_manifest.json               (bounds, pivots, tris, slots, byte sizes)
  - <out>/contact_sheet_nightshift.png    (dark Floor 14 Cycles inspection contact sheet)

Usage:
  blender --background --python tools/blender/nightshift_v04_immersion.py -- \
      --palette tools/blender/palette.json \
      --out tools/blender/exports/v04 \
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
    parser = argparse.ArgumentParser(description="NIGHT SHIFT V0.4 Immersion & Obstacles Generator")
    parser.add_argument("--palette", type=Path, default=script_dir / "palette.json")
    parser.add_argument("--out", type=Path, default=script_dir / "exports" / "v04")
    parser.add_argument("--copy-to", type=Path, default=None)
    parser.add_argument("--skip-renders", action="store_true")
    parser.add_argument("--samples", type=int, default=18)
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
            if "Coat Weight" in bsdf.inputs:
                bsdf.inputs["Coat Weight"].default_value = 0.85
                bsdf.inputs["Coat Roughness"].default_value = 0.06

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
            noise.inputs["Scale"].default_value = 85.0 if spec["category"] != "fabric" else 220.0
            noise.inputs["Detail"].default_value = 6.0
            noise.inputs["Roughness"].default_value = 0.65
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
                bump.inputs["Strength"].default_value = min(0.35, bump_scale * 22.0)
                bump.inputs["Distance"].default_value = 0.004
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

    def _add_bm(self, bm, mat_name, smooth=False, custom_uv=False):
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        mesh = bpy.data.meshes.new(f"{self.name}_part_{len(self.parts)}")
        bm.to_mesh(mesh)
        bm.free()

        if smooth:
            mesh.polygons.foreach_set("use_smooth", [True] * len(mesh.polygons))

        if not custom_uv:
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
        cap_ends=True,
        bevel=0.0,
    ):
        bm = bmesh.new()
        r2 = radius if radius2 is None else radius2
        bmesh.ops.create_cone(
            bm,
            cap_ends=cap_ends,
            cap_tris=False,
            segments=segments,
            radius1=radius,
            radius2=r2,
            depth=depth,
        )
        if bevel > 0.0 and cap_ends:
            cap_edges = [
                e for e in bm.edges if len(e.link_faces) == 2 and abs(e.link_faces[0].normal.z - e.link_faces[1].normal.z) > 0.5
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

        n_spans = major_segs if closed else major_segs
        for i in range(n_spans):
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

    def quad_face(self, width, height, center=(0, 0, 0), rot=(0, 0, 0), mat="Emissive CRT phosphor"):
        """Single planar quad facing Blender -Y (glTF +Z) with exact 0..1 upright UVs."""
        bm = bmesh.new()
        hw, hh = width * 0.5, height * 0.5
        v0 = bm.verts.new((-hw, 0.0, -hh))
        v1 = bm.verts.new((hw, 0.0, -hh))
        v2 = bm.verts.new((hw, 0.0, hh))
        v3 = bm.verts.new((-hw, 0.0, hh))
        face = bm.faces.new((v0, v1, v2, v3))

        mat_xform = Matrix.Translation(Vector(center)) @ Euler(rot, "XYZ").to_matrix().to_4x4()
        bmesh.ops.transform(bm, matrix=mat_xform, verts=bm.verts)

        mesh = bpy.data.meshes.new(f"{self.name}_quad_{len(self.parts)}")
        bm.to_mesh(mesh)
        bm.free()

        uv_layer = mesh.uv_layers.new(name="UVMap")
        uvs = [(0.0, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 1.0)]
        for i, uv in enumerate(uvs):
            uv_layer.data[i].uv = uv

        obj = bpy.data.objects.new(mesh.name, mesh)
        obj.data.materials.append(self.mats[self._slot(mat)])
        bpy.context.collection.objects.link(obj)
        self.parts.append(obj)
        return obj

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
# 8 V0.4 Immersion & Obstacles Asset Builders
# ---------------------------------------------------------------------------

def build_office_phone(mats):
    """1. NS_OfficePhone_01 — Early-2000s sloped corporate PBX desk phone (bottom-center)."""
    b = PropBuilder("NS_OfficePhone_01", mats)
    # Rubber feet
    for fx in (-0.085, 0.085):
        for fy in (-0.085, 0.085):
            b.cylinder(0.011, 0.006, center=(fx, fy, 0.003), segments=10, mat="Rubber")
    # Main beveled dark polymer base wedge
    b.box((0.215, 0.225, 0.046), center=(0.0, 0.0, 0.026), mat="Charcoal polymer", bevel=0.005, segs=2)
    # Angled upper console deck
    b.box((0.145, 0.195, 0.032), center=(0.032, 0.004, 0.056), rot=(-0.22, 0.0, 0.0), mat="Hammered enamel steel", bevel=0.004, segs=2)
    # Beveled LCD bezel + planar LCD strip (overrideable with PHONE_LCD_*_MAT via 'Emissive CRT phosphor')
    b.box((0.114, 0.044, 0.008), center=(0.032, 0.056, 0.083), rot=(-0.22, 0.0, 0.0), mat="Charcoal polymer", bevel=0.002)
    b.quad_face(0.102, 0.032, center=(0.032, 0.056, 0.088), rot=(math.pi / 2 - 0.22, 0.0, 0.0), mat="Emissive CRT phosphor")
    # 12 sculpted dial keys
    for row in range(4):
        for col in range(3):
            kx = 0.002 + col * 0.029
            ky = -0.002 - row * 0.024
            kz = 0.072 - row * 0.0052
            b.box((0.019, 0.014, 0.010), center=(kx, ky, kz), rot=(-0.22, 0.0, 0.0), mat="Aged CRT beige", bevel=0.002, segs=1)
    # Message waiting / line active LED
    b.cylinder(0.006, 0.008, center=(0.086, 0.012, 0.076), segments=10, mat="LED indicator amber")
    # Recessed cradle wells on left
    for cy in (-0.072, 0.072):
        b.box((0.052, 0.052, 0.014), center=(-0.068, cy, 0.054), mat="Rubber", bevel=0.003)
    # Sculpted ergonomic handset resting in cradle
    b.box((0.034, 0.145, 0.024), center=(-0.068, 0.0, 0.090), mat="Charcoal polymer", bevel=0.007, segs=2)
    for hy in (-0.074, 0.074):
        b.cylinder(0.026, 0.036, center=(-0.068, hy, 0.078), segments=14, mat="Charcoal polymer", bevel=0.004)
    # Coiled handset cord loops along left edge
    for i in range(6):
        b.torus(0.010, 0.0032, center=(-0.106, -0.045 + i * 0.016, 0.028), rot=(0.0, math.pi / 2, 0.25), major_segs=10, minor_segs=6, mat="Rubber")
    return b.finalize()


def build_printer_copier(mats):
    """2. NS_PrinterCopier_01 — Meridian MFP-4400 freestanding laser copier (bottom-center)."""
    b = PropBuilder("NS_PrinterCopier_01", mats)
    # Base plinth + 4 hidden recessed casters
    b.box((0.63, 0.59, 0.065), center=(0.0, 0.0, 0.0325), mat="Rubber", bevel=0.004)
    # Lower dual-tray feeder cabinet
    b.box((0.66, 0.62, 0.54), center=(0.0, 0.0, 0.335), mat="Aged CRT beige", bevel=0.006, segs=2)
    # Twin beveled pull-out paper trays with recessed handles
    for ty in (0.21, 0.45):
        b.box((0.56, 0.022, 0.205), center=(0.0, -0.312, ty), mat="Office putty", bevel=0.004, segs=1)
        b.box((0.18, 0.026, 0.024), center=(0.0, -0.324, ty + 0.042), mat="Hammered enamel steel", bevel=0.003)
    # Main laser engine upper housing
    b.box((0.68, 0.58, 0.34), center=(0.0, 0.02, 0.775), mat="Office putty", bevel=0.006, segs=2)
    # Recessed dark output bay cavity + resting printed sheet
    b.box((0.44, 0.22, 0.145), center=(-0.06, -0.195, 0.815), mat="Charcoal polymer", bevel=0.004)
    b.box((0.21, 0.27, 0.006), center=(-0.06, -0.22, 0.758), rot=(-0.04, 0.0, 0.06), mat="Warm gray laminate")
    # Hinged scanner platen + ADF top feeder hood
    b.box((0.67, 0.57, 0.055), center=(0.0, 0.015, 0.972), mat="Aged CRT beige", bevel=0.005, segs=2)
    b.box((0.52, 0.44, 0.062), center=(-0.04, 0.04, 1.028), mat="Office putty", bevel=0.006, segs=2)
    b.box((0.36, 0.04, 0.018), center=(-0.04, -0.185, 1.015), mat="Brushed steel", bevel=0.002)
    # Side manual bypass feed tray (right side)
    b.box((0.028, 0.32, 0.22), center=(0.352, -0.02, 0.64), rot=(0.0, -0.32, 0.0), mat="Office putty", bevel=0.003)
    # Angled control panel console + planar backlit LCD faceplate ('Scanner nameplate' -> overridden with printerPanel)
    b.box((0.30, 0.125, 0.042), center=(0.16, -0.315, 0.965), rot=(0.55, 0.0, 0.0), mat="Charcoal polymer", bevel=0.004)
    b.quad_face(0.24, 0.092, center=(0.16, -0.328, 0.983), rot=(0.55 - math.pi / 2 + math.pi, 0.0, 0.0), mat="Scanner nameplate")
    b.cylinder(0.011, 0.014, center=(0.275, -0.328, 0.972), rot=(0.55 + math.pi / 2, 0.0, 0.0), segments=12, mat="LED indicator green")
    return b.finalize()


def build_water_cooler(mats):
    """3. NS_WaterCooler_01 — Corporate floor water cooler + 5-gal jug (bottom-center)."""
    b = PropBuilder("NS_WaterCooler_01", mats)
    # Dark rubberized base plinth
    b.box((0.355, 0.355, 0.05), center=(0.0, 0.0, 0.025), mat="Rubber", bevel=0.004)
    # Main beveled white/putty enamel cabinet
    b.box((0.34, 0.34, 0.89), center=(0.0, 0.0, 0.495), mat="Office putty", bevel=0.014, segs=2)
    # Recessed dark dispensing alcove
    b.box((0.24, 0.075, 0.25), center=(0.0, -0.145, 0.735), mat="Charcoal polymer", bevel=0.005)
    # Drip tray lip + brushed slotted grate
    b.box((0.26, 0.095, 0.024), center=(0.0, -0.175, 0.612), mat="Hammered enamel steel", bevel=0.003)
    b.box((0.22, 0.068, 0.008), center=(0.0, -0.178, 0.626), mat="Brushed steel", bevel=0.001)
    # Cold (slate-blue) & Hot (safety crimson) dispensing spigot paddles
    b.box((0.026, 0.032, 0.052), center=(-0.056, -0.184, 0.808), mat="Slate upholstery", bevel=0.003)
    b.box((0.026, 0.032, 0.052), center=(0.056, -0.184, 0.808), mat="Safety crimson paint", bevel=0.003)
    # Side wall-mounted conical paper cup dispenser tube + cap
    b.cylinder(0.036, 0.35, center=(0.194, -0.02, 0.775), segments=14, mat="Brushed steel", bevel=0.002)
    b.cylinder(0.041, 0.022, center=(0.194, -0.02, 0.955), segments=14, mat="Charcoal polymer", bevel=0.002)
    b.box((0.032, 0.024, 0.022), center=(0.172, -0.02, 0.82), mat="Hammered enamel steel")
    # Bottle collar ring
    b.cylinder(0.118, 0.052, radius2=0.136, center=(0.0, 0.0, 0.966), segments=18, mat="Hammered enamel steel")
    # Sculpted 5-gallon translucent polycarbonate water jug (uses 'Smoked dome acrylic' -> overridden with materials.waterBottle)
    b.cylinder(0.132, 0.32, center=(0.0, 0.0, 1.16), segments=20, mat="Smoked dome acrylic", bevel=0.012)
    # Molded structural jug ribs
    for rz in (1.08, 1.16, 1.24):
        b.torus(0.133, 0.006, center=(0.0, 0.0, rz), major_segs=20, minor_segs=6, mat="Smoked dome acrylic")
    # Tapered jug shoulder & inverted base cap
    b.cylinder(0.130, 0.068, radius2=0.078, center=(0.0, 0.0, 1.352), segments=20, mat="Smoked dome acrylic")
    b.cylinder(0.078, 0.024, center=(0.0, 0.0, 1.396), segments=16, mat="Smoked dome acrylic")
    return b.finalize()


def build_fire_extinguisher(mats):
    """4. NS_FireExtinguisher_01 — Wall-mounted fire cabinet + sculpted red canister (back-center)."""
    b = PropBuilder("NS_FireExtinguisher_01", mats)
    # Steel cabinet housing mounted flush at y=0 extending into -Y (glTF +Z)
    b.box((0.33, 0.125, 0.69), center=(0.0, -0.0625, 0.0), mat="Powder coated steel", bevel=0.005, segs=2)
    # Dark interior recess
    b.box((0.26, 0.016, 0.59), center=(0.0, -0.120, 0.0), mat="Charcoal polymer")
    # Brushed steel cabinet door trim frame (left, right, top, bottom rails)
    b.box((0.032, 0.022, 0.66), center=(-0.142, -0.130, 0.0), mat="Brushed steel", bevel=0.002)
    b.box((0.032, 0.022, 0.66), center=(0.142, -0.130, 0.0), mat="Brushed steel", bevel=0.002)
    b.box((0.316, 0.022, 0.042), center=(0.0, -0.130, 0.308), mat="Brushed steel", bevel=0.002)
    b.box((0.316, 0.022, 0.042), center=(0.0, -0.130, -0.308), mat="Brushed steel", bevel=0.002)
    # Chrome door pull handle on right rail
    b.box((0.016, 0.028, 0.095), center=(0.142, -0.148, 0.0), mat="Brushed steel", bevel=0.003)
    # Pressurized red extinguisher cylinder + tapered dome shoulder
    b.cylinder(0.062, 0.36, center=(0.0, -0.105, -0.075), segments=18, mat="Safety crimson paint", bevel=0.006)
    b.cylinder(0.062, 0.055, radius2=0.022, center=(0.0, -0.105, 0.132), segments=18, mat="Safety crimson paint")
    # Brass/steel valve neck, squeeze trigger handles & pressure gauge
    b.cylinder(0.020, 0.042, center=(0.0, -0.105, 0.176), segments=12, mat="Brushed steel")
    b.box((0.075, 0.018, 0.014), center=(0.032, -0.105, 0.202), rot=(0.0, -0.22, 0.0), mat="Hammered enamel steel", bevel=0.002)
    b.box((0.068, 0.018, 0.012), center=(0.028, -0.105, 0.184), mat="Hammered enamel steel", bevel=0.002)
    b.cylinder(0.014, 0.012, center=(0.0, -0.128, 0.176), rot=(math.pi / 2, 0.0, 0.0), segments=12, mat="Office putty")
    # Curved rubber discharge hose + flared black nozzle horn on left side
    b.cylinder(0.010, 0.28, center=(-0.068, -0.118, 0.01), rot=(0.0, 0.16, 0.0), segments=10, mat="Rubber")
    b.cylinder(0.014, 0.065, radius2=0.028, center=(-0.088, -0.122, -0.14), rot=(0.0, 0.12, 0.0), segments=12, mat="Charcoal polymer")
    return b.finalize()


def build_archive_cart(mats):
    """5. NS_ArchiveCart_01 — Two-tier stainless rolling archive cart with boxes & binders (bottom-center)."""
    b = PropBuilder("NS_ArchiveCart_01", mats)
    # 4 caster wheels + steel forks
    for cx in (-0.43, 0.43):
        for cy in (-0.21, 0.21):
            b.cylinder(0.048, 0.028, center=(cx, cy, 0.048), rot=(math.pi / 2, 0.0, 0.0), segments=14, mat="Rubber")
            b.box((0.042, 0.038, 0.065), center=(cx, cy, 0.095), mat="Hammered enamel steel", bevel=0.003)
    # Lower & upper brushed steel trays with raised beveled perimeter lips
    for sz in (0.145, 0.66):
        b.box((1.04, 0.52, 0.032), center=(0.0, 0.0, sz), mat="Brushed steel", bevel=0.004)
        for ly in (-0.252, 0.252):
            b.box((1.04, 0.018, 0.032), center=(0.0, ly, sz + 0.024), mat="Hammered enamel steel", bevel=0.002)
        for lx in (-0.512, 0.512):
            b.box((0.018, 0.50, 0.032), center=(lx, 0.0, sz + 0.024), mat="Hammered enamel steel", bevel=0.002)
    # Four corner tubular steel posts
    for px in (-0.495, 0.495):
        for py in (-0.238, 0.238):
            b.cylinder(0.015, 0.78, center=(px, py, 0.495), segments=10, mat="Hammered enamel steel")
    # Ergonomic tubular push handle arching off +X end
    b.cylinder(0.015, 0.48, center=(0.545, 0.0, 0.905), rot=(math.pi / 2, 0.0, 0.0), segments=10, mat="Brushed steel")
    for hy in (-0.238, 0.238):
        b.cylinder(0.014, 0.08, center=(0.52, hy, 0.895), rot=(0.0, math.pi / 2 - 0.25, 0.0), segments=10, mat="Brushed steel")
    # Stacked Meridian archive boxes (uses 'Warm gray laminate' & 'Office putty')
    b.box((0.41, 0.35, 0.275), center=(-0.22, -0.01, 0.302), rot=(0.0, 0.0, 0.06), mat="Warm gray laminate", bevel=0.005)
    b.box((0.39, 0.35, 0.275), center=(0.24, 0.02, 0.302), rot=(0.0, 0.0, -0.08), mat="Warm gray laminate", bevel=0.005)
    b.box((0.41, 0.35, 0.275), center=(-0.21, -0.02, 0.818), rot=(0.0, 0.0, -0.07), mat="Warm gray laminate", bevel=0.005)
    # Slightly askew box lid
    b.box((0.43, 0.37, 0.042), center=(-0.20, -0.025, 0.962), rot=(0.02, 0.0, -0.14), mat="Office putty", bevel=0.004)
    # Leaning corporate audit binders on upper right tray
    for i, bx in enumerate((0.14, 0.21, 0.28, 0.36)):
        b.box(
            (0.052, 0.26, 0.30),
            center=(bx, 0.015 - (i % 2) * 0.025, 0.825),
            rot=(0.0, -0.22 if i == 3 else 0.04, 0.06 * (i - 1)),
            mat="Slate upholstery" if i % 2 == 0 else "Charcoal polymer",
            bevel=0.003,
        )
    return b.finalize()


def build_caution_barrier(mats):
    """6. NS_CautionBarrier_01 — Folding A-frame maintenance sawhorse barrier (bottom-center)."""
    b = PropBuilder("NS_CautionBarrier_01", mats)
    width = 0.92
    # Main beveled yellow/black hazard barricade plank
    b.box((width, 0.052, 0.165), center=(0.0, 0.0, 0.72), mat="Hazard yellow stripe", bevel=0.005, segs=2)
    # Lower structural stabilizer bar
    b.box((width - 0.08, 0.036, 0.075), center=(0.0, 0.0, 0.36), mat="Hammered enamel steel", bevel=0.003)
    # Twin folding A-frame galvanized legs, top hinge brackets & rubber floor pads
    for lx in (-width * 0.40, width * 0.40):
        # Top hinge bracket cap
        b.box((0.062, 0.095, 0.065), center=(lx, 0.0, 0.815), mat="Hammered enamel steel", bevel=0.004)
        for side in (-1.0, 1.0):
            b.box(
                (0.042, 0.042, 0.84),
                center=(lx, side * 0.115, 0.41),
                rot=(side * 0.24, 0.0, 0.0),
                mat="Brushed steel",
                bevel=0.003,
            )
            # Non-slip rubber foot pad
            b.box((0.054, 0.058, 0.022), center=(lx, side * 0.215, 0.011), mat="Rubber", bevel=0.003)
        # Folding spreader hinge strut
        b.box((0.018, 0.26, 0.022), center=(lx, 0.0, 0.36), mat="Charcoal polymer")
    return b.finalize()


def build_wall_clock(mats):
    """7. NS_WallClock_01 — Brushed-aluminum corporate institutional wall clock (back-center)."""
    b = PropBuilder("NS_WallClock_01", mats)
    # Stepped cylindrical brushed-aluminum bezel facing Blender -Y (glTF +Z)
    b.cylinder(0.178, 0.046, center=(0.0, -0.023, 0.0), rot=(math.pi / 2, 0.0, 0.0), segments=28, mat="Brushed steel", bevel=0.004)
    b.torus(0.168, 0.011, center=(0.0, -0.046, 0.0), rot=(math.pi / 2, 0.0, 0.0), major_segs=28, minor_segs=8, mat="Hammered enamel steel")
    # Recessed circular UV-mapped dial face (uses 'Scanner nameplate' -> overridden with materials.clockFace)
    bm = bmesh.new()
    segs = 28
    radius = 0.161
    center_v = bm.verts.new((0.0, -0.0455, 0.0))
    ring = [
        bm.verts.new((math.cos(i / segs * math.tau) * radius, -0.0455, math.sin(i / segs * math.tau) * radius))
        for i in range(segs)
    ]
    for i in range(segs):
        # Wind facing Blender -Y (glTF +Z)
        bm.faces.new((center_v, ring[(i + 1) % segs], ring[i]))
    mesh = bpy.data.meshes.new("NS_WallClock_01_dial")
    bm.to_mesh(mesh)
    bm.free()
    uv_layer = mesh.uv_layers.new(name="UVMap")
    for poly in mesh.polygons:
        for li in poly.loop_indices:
            v = mesh.vertices[mesh.loops[li].vertex_index].co
            uv_layer.data[li].uv = (0.5 + v.x / (2.0 * radius), 0.5 + v.z / (2.0 * radius))
    dial_obj = bpy.data.objects.new(mesh.name, mesh)
    dial_obj.data.materials.append(mats["Scanner nameplate"])
    bpy.context.collection.objects.link(dial_obj)
    b.parts.append(dial_obj)

    # 3D sculpted hour, minute & crimson second hands frozen near 02:14
    b.box((0.012, 0.005, 0.088), center=(0.026, -0.050, 0.024), rot=(0.0, 0.85, 0.0), mat="Charcoal polymer")
    b.box((0.009, 0.005, 0.125), center=(-0.032, -0.053, 0.044), rot=(0.0, -0.62, 0.0), mat="Charcoal polymer")
    b.box((0.005, 0.004, 0.132), center=(0.0, -0.055, -0.02), rot=(0.0, 0.18, 0.0), mat="Safety crimson paint")
    b.cylinder(0.012, 0.012, center=(0.0, -0.054, 0.0), rot=(math.pi / 2, 0.0, 0.0), segments=12, mat="Brushed steel")
    return b.finalize()


def build_coffee_mug(mats):
    """8. NS_CoffeeMug_01 — Lathe-turned ceramic office mug + C-handle + dark coffee surface (bottom-center)."""
    b = PropBuilder("NS_CoffeeMug_01", mats)
    # Tapered ceramic body with rounded rim & recessed inner wall
    b.cylinder(0.034, 0.090, radius2=0.040, center=(0.0, 0.0, 0.047), segments=20, mat="Aged CRT beige", bevel=0.003)
    b.torus(0.0375, 0.0045, center=(0.0, 0.0, 0.093), major_segs=20, minor_segs=8, mat="Aged CRT beige")
    # Visible dark coffee meniscus sitting cleanly inside the ceramic rim
    b.cylinder(0.0345, 0.004, center=(0.0, 0.0, 0.0935), segments=18, mat="Rubber")
    # Sculpted curved ceramic C-handle on +X side
    b.torus(0.024, 0.0065, center=(0.040, 0.0, 0.050), rot=(math.pi / 2, 0.0, -math.pi / 2), major_segs=14, minor_segs=8, arc=math.pi, mat="Aged CRT beige")
    # Subtle laminate desk coaster underneath
    b.cylinder(0.047, 0.004, center=(0.0, 0.0, 0.002), segments=20, mat="Warm gray laminate", bevel=0.001)
    return b.finalize()


ASSET_SPECS = [
    ("NS_OfficePhone_01", "bottom-center", build_office_phone),
    ("NS_PrinterCopier_01", "bottom-center", build_printer_copier),
    ("NS_WaterCooler_01", "bottom-center", build_water_cooler),
    ("NS_FireExtinguisher_01", "back-center", build_fire_extinguisher),
    ("NS_ArchiveCart_01", "bottom-center", build_archive_cart),
    ("NS_CautionBarrier_01", "bottom-center", build_caution_barrier),
    ("NS_WallClock_01", "back-center", build_wall_clock),
    ("NS_CoffeeMug_01", "bottom-center", build_coffee_mug),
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
    w = max(xs) - min(xs)
    d = max(ys) - min(ys)
    h = max(zs) - min(zs)
    return {
        "name": obj.name,
        "glb": glb_path.name,
        "bytes": glb_path.stat().st_size,
        "triangles": tris,
        "pivot": pivot_kind,
        "dimensions_m": [round(w, 4), round(h, 4), round(d, 4)],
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
    scene.view_settings.view_transform = "AgX" if "AgX" in [i.identifier for i in scene.view_settings.bl_rna.properties["view_transform"].enum_items] else "Filmic"
    scene.view_settings.exposure = 0.25

    world = bpy.data.worlds.new("NightShiftWorld")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.014, 0.019, 0.024, 1.0)
        bg.inputs["Strength"].default_value = 0.7

    # Subtle matte floor grid
    bm_floor = bmesh.new()
    bmesh.ops.create_grid(bm_floor, x_segments=1, y_segments=1, size=8.0)
    floor_mesh = bpy.data.meshes.new("Floor")
    bm_floor.to_mesh(floor_mesh)
    bm_floor.free()
    floor_obj = bpy.data.objects.new("Floor", floor_mesh)
    floor_obj.data.materials.append(mats["Charcoal polymer"])
    bpy.context.collection.objects.link(floor_obj)

    # Arrange all 8 props in a clean 4x2 studio showcase grid, normalized to readable display scale
    cols = 4
    spacing_x = 1.45
    spacing_y = 1.65
    for idx, (name, pivot, fn) in enumerate(ASSET_SPECS):
        obj = fn(mats)
        bbox = [Vector(c) for c in obj.bound_box]
        sx = max(v.x for v in bbox) - min(v.x for v in bbox)
        sy = max(v.y for v in bbox) - min(v.y for v in bbox)
        sz = max(v.z for v in bbox) - min(v.z for v in bbox)
        max_dim = max(sx, sy, sz, 0.01)
        scale_f = min(2.6, 0.92 / max_dim)
        obj.scale = (scale_f, scale_f, scale_f)
        bpy.context.view_layer.update()

        bbox_w = [obj.matrix_world @ Vector(c) for c in obj.bound_box]
        min_z = min(v.z for v in bbox_w)
        col = idx % cols
        row = idx // cols
        px = (col - 1.5) * spacing_x
        py = (0.5 - row) * spacing_y
        obj.location = (px, py, -min_z + 0.01)
        obj.rotation_euler = (0.0, 0.0, 0.42)

    # Key fluorescent + warm tungsten rim + cool cryo fill
    def add_light(name, ltype, loc, rot, energy, color, size=1.5):
        ld = bpy.data.lights.new(name, type=ltype)
        ld.energy = energy
        ld.color = color
        if ltype == "AREA":
            ld.size = size
        lo = bpy.data.objects.new(name, ld)
        lo.location = loc
        lo.rotation_euler = rot
        bpy.context.collection.objects.link(lo)

    add_light("KeyFluorescent", "AREA", (0.0, -4.5, 4.8), (0.65, 0.0, 0.0), 420.0, (0.85, 0.92, 0.98), size=3.5)
    add_light("WarmTungsten", "AREA", (-4.8, -2.5, 2.6), (1.0, 0.0, -0.95), 260.0, (1.0, 0.78, 0.52), size=2.2)
    add_light("CryoRim", "AREA", (4.8, 2.8, 3.0), (1.0, 0.0, 2.2), 210.0, (0.45, 0.76, 0.98), size=2.4)

    cam_data = bpy.data.cameras.new("Cam")
    cam_data.lens = 48.0
    cam_obj = bpy.data.objects.new("Cam", cam_data)
    cam_obj.location = (0.0, -6.2, 3.25)
    direction = Vector((0.0, 0.0, 0.35)) - cam_obj.location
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

    manifest = {"pack": "V0.4 Immersion & Obstacles", "assets": []}
    for name, pivot, fn in ASSET_SPECS:
        clear_scene()
        mats = build_materials(palette_data, preview_wear=False)
        obj = fn(mats)
        glb_path = glb_dir / f"{name}.glb"
        export_glb(obj, glb_path)
        info = inspect_object(obj, pivot, glb_path)
        manifest["assets"].append(info)
        print(
            f"[V0.4] Exported {info['glb']} | {info['triangles']} tris | "
            f"{info['bytes'] / 1024:.1f} KB | dims={info['dimensions_m']}"
        )
        if args.copy_to:
            args.copy_to.mkdir(parents=True, exist_ok=True)
            shutil.copy2(glb_path, args.copy_to / glb_path.name)

    manifest_path = args.out / "v04_manifest.json"
    with open(manifest_path, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)
    print(f"[V0.4] Wrote manifest: {manifest_path}")

    if not args.skip_renders:
        png = render_contact_sheet(palette_data, args.out, args.samples)
        print(f"[V0.4] Rendered contact sheet: {png}")


if __name__ == "__main__":
    main()
