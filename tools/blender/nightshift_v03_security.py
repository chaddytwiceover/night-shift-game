#!/usr/bin/env python3
"""
NIGHT SHIFT — V0.3 Security Equipment Procedural Asset Generator (Blender 4.0.2+ / 4.3.x)

Generates 10 beveled, low-poly Early-2000s corporate security props aligned to
`tools/blender/palette.json`:
  1. NS_SecurityMonitor_01.glb   (Early-2000s deep CRT security monitor)
  2. NS_DispatchRadio_01.glb     (VHF Ch. 04 base station transceiver + handset)
  3. NS_KeycardScanner_01.glb    (Wall-mounted magnetic patrol checkpoint reader)
  4. NS_DomeCamera_01.glb        (Ceiling-mounted smoked CCTV dome camera)
  5. NS_BreakerPanel_01.glb      (Electrical Closet 14-U auxiliary breaker cabinet)
  6. NS_EmergencyFlood_01.glb    (Twin-head battery-backup emergency floodlight)
  7. NS_EmergencyStrobe_01.glb   (Bulkhead crimson Fresnel alarm strobe beacon)
  8. NS_ExitSign_01.glb          (Ceiling-drop illuminated steel EXIT box)
  9. NS_DeskLamp_01.glb          (Articulated tungsten security desk lamp)
 10. NS_KeyboardMouse_01.glb     (Mechanical early-2000s keyboard + ball mouse & pad)

Outputs:
  - <out>/glb/NS_*.glb                    (untextured canonical-slot glTF 2.0 binaries)
  - <out>/v03_manifest.json               (bounds, pivots, tris, collider half-extents, slots)
  - <out>/contact_sheet_studio.png        (neutral 3-point inspection sheet)
  - <out>/contact_sheet_nightshift.png    (dark #07090b + grazing fluorescent/flashlight sheet)

Usage:
  blender --background --python tools/blender/nightshift_v03_security.py -- \
      --palette tools/blender/palette.json \
      --out tools/blender/exports/v03 \
      --copy-to src/assets/models
"""

import argparse
import json
import math
import os
import shutil
import sys
from pathlib import Path

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector


# ---------------------------------------------------------------------------
# CLI Parsing
# ---------------------------------------------------------------------------

def parse_args():
    argv = sys.argv
    if "--" in argv:
        argv = argv[argv.index("--") + 1 :]
    else:
        argv = []

    script_dir = Path(__file__).resolve().parent
    parser = argparse.ArgumentParser(description="NIGHT SHIFT V0.3 Security Equipment Generator")
    parser.add_argument(
        "--palette",
        type=Path,
        default=script_dir / "palette.json",
        help="Path to canonical palette.json",
    )
    parser.add_argument(
        "--out",
        type=Path,
        default=script_dir / "exports" / "v03",
        help="Output directory for glb, manifest, and contact sheets",
    )
    parser.add_argument(
        "--copy-to",
        type=Path,
        default=None,
        help="Optional directory to copy exported .glb files into (e.g. src/assets/models)",
    )
    parser.add_argument(
        "--skip-renders",
        action="store_true",
        help="Skip Cycles contact-sheet rendering (exports .glb and manifest only)",
    )
    parser.add_argument(
        "--samples",
        type=int,
        default=20,
        help="Cycles CPU samples per contact sheet tile",
    )
    return parser.parse_args(argv)


# ---------------------------------------------------------------------------
# Scene & Material Helpers (Blender 4.0.2 & 4.3.x compatible)
# ---------------------------------------------------------------------------

def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def hex_to_linear_rgba(hex_str):
    h = hex_str.lstrip("#")
    r, g, b = [int(h[i : i + 2], 16) / 255.0 for i in (0, 2, 4)]

    def s2l(c):
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

    return (s2l(r), s2l(g), s2l(b), 1.0)


def build_materials(palette_data, preview_wear=False):
    """
    Create Blender Principled BSDF materials matching exact canonical slot names.
    When `preview_wear=False`, keeps clean untextured Principled BSDF for tiny glTF export.
    When `preview_wear=True`, hooks subtle procedural Noise -> Bump/Roughness for Cycles contact sheets.
    """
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

        if preview_wear and spec.get("wearProfile", "none") not in ("none", "crtScreen", "exitSign", "radioFaceplate"):
            tex_coord = nt.nodes.new("ShaderNodeTexCoord")
            tex_coord.location = (-620, -120)
            noise = nt.nodes.new("ShaderNodeTexNoise")
            noise.location = (-400, -120)
            noise.inputs["Scale"].default_value = 85.0 if spec["category"] != "fabric" else 220.0
            noise.inputs["Detail"].default_value = 6.0
            noise.inputs["Roughness"].default_value = 0.65
            nt.links.new(tex_coord.outputs["Object"], noise.inputs["Vector"])

            # Micro-roughness variation within canonical roughnessRange
            r_lo, r_hi = spec.get("roughnessRange", [spec["roughness"] - 0.05, spec["roughness"] + 0.05])
            mr = nt.nodes.new("ShaderNodeMapRange")
            mr.location = (-160, -40)
            mr.inputs["From Min"].default_value = 0.25
            mr.inputs["From Max"].default_value = 0.75
            mr.inputs["To Min"].default_value = float(r_lo)
            mr.inputs["To Max"].default_value = float(r_hi)
            nt.links.new(noise.outputs["Fac"], mr.inputs["Value"])
            nt.links.new(mr.outputs["Result"], bsdf.inputs["Roughness"])

            bump_scale = float(spec.get("bumpScale", 0.004))
            if bump_scale > 0:
                bump = nt.nodes.new("ShaderNodeBump")
                bump.location = (-140, -240)
                bump.inputs["Strength"].default_value = min(0.35, bump_scale * 22.0)
                bump.inputs["Distance"].default_value = 0.004
                nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
                nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

        mats[name] = mat
    return mats


# ---------------------------------------------------------------------------
# BMesh Modeling Primitives (Clean Bevels + Explicit Planar UVs)
# ---------------------------------------------------------------------------

class PropBuilder:
    """
    Collects multi-material geometry parts into a single clean, beveled mesh object.
    Coordinate space is Blender-native:
      +X = right (glTF +X)
      -Y = front (glTF +Z)
      +Z = up    (glTF +Y)
    """

    def __init__(self, name, mats):
        self.name = name
        self.mats = mats
        self.parts = []

    def _finish_part(self, bm, mat_name, bevel=0.0, bevel_segs=1, smooth=False, planar_uv=None):
        bm.normal_update()
        if bevel > 0.0 and len(bm.edges) > 0:
            sharp_edges = [
                e for e in bm.edges
                if len(e.link_faces) == 2 and e.calc_face_angle(0.0) > math.radians(28)
            ]
            if sharp_edges:
                bmesh.ops.bevel(
                    bm,
                    geom=sharp_edges,
                    offset=bevel,
                    offset_type="OFFSET",
                    segments=bevel_segs,
                    profile=0.5,
                    affect="EDGES",
                    clamp_overlap=True,
                )

        uv_layer = bm.loops.layers.uv.verify()
        if planar_uv is not None:
            # Explicit upright UV projection for diegetic display/decal faces
            axis = planar_uv  # "front" (-Y normal) or "back" (+Y normal) or "top" (+Z normal)
            verts = list(bm.verts)
            xs = [v.co.x for v in verts]
            ys = [v.co.y for v in verts]
            zs = [v.co.z for v in verts]
            dx = max(1e-6, max(xs) - min(xs))
            dy = max(1e-6, max(ys) - min(ys))
            dz = max(1e-6, max(zs) - min(zs))
            min_x, min_y, min_z = min(xs), min(ys), min(zs)
            for f in bm.faces:
                for loop in f.loops:
                    co = loop.vert.co
                    if axis == "front":
                        u = (co.x - min_x) / dx
                        v = (co.z - min_z) / dz
                    elif axis == "back":
                        u = 1.0 - (co.x - min_x) / dx
                        v = (co.z - min_z) / dz
                    else:
                        u = (co.x - min_x) / dx
                        v = (co.y - min_y) / dy
                    loop[uv_layer].uv = (u, v)
        else:
            # Clean triplanar box projection in metres (scaled ~1.5x for micro-wear tiling)
            uv_scale = 1.6
            for f in bm.faces:
                n = f.normal
                ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
                for loop in f.loops:
                    co = loop.vert.co
                    if az >= ax and az >= ay:
                        u, v = co.x * uv_scale, co.y * uv_scale
                    elif ay >= ax:
                        u, v = co.x * uv_scale, co.z * uv_scale
                    else:
                        u, v = co.y * uv_scale, co.z * uv_scale
                    loop[uv_layer].uv = (u, v)

        mesh = bpy.data.meshes.new(f"{self.name}_part_{len(self.parts)}")
        bm.to_mesh(mesh)
        bm.free()

        for poly in mesh.polygons:
            poly.use_smooth = smooth

        if hasattr(mesh, "use_auto_smooth"):
            mesh.use_auto_smooth = True
            mesh.auto_smooth_angle = math.radians(38.0)

        mesh.materials.append(self.mats[mat_name])
        obj = bpy.data.objects.new(mesh.name, mesh)
        bpy.context.collection.objects.link(obj)
        self.parts.append(obj)
        return obj

    def box(self, size, center=(0, 0, 0), rot=(0, 0, 0), mat="Office putty", bevel=0.004, bevel_segs=1, planar_uv=None):
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1.0)
        sx, sy, sz = size
        mat_scale = Matrix.Diagonal((sx, sy, sz, 1.0))
        mat_rot = Euler(rot, "XYZ").to_matrix().to_4x4()
        mat_tr = Matrix.Translation(center)
        bmesh.ops.transform(bm, matrix=mat_tr @ mat_rot @ mat_scale, verts=bm.verts)
        return self._finish_part(bm, mat, bevel=bevel, bevel_segs=bevel_segs, smooth=(bevel > 0), planar_uv=planar_uv)

    def tapered_box(
        self,
        front_wh,
        back_wh,
        depth,
        center=(0, 0, 0),
        back_z_offset=0.0,
        mat="Aged CRT beige",
        bevel=0.005,
        bevel_segs=1,
    ):
        """Box tapering from front (-Y) width/height to back (+Y) width/height."""
        bm = bmesh.new()
        fw, fh = front_wh[0] / 2.0, front_wh[1] / 2.0
        bw, bh = back_wh[0] / 2.0, back_wh[1] / 2.0
        hy = depth / 2.0
        cx, cy, cz = center
        bz = cz + back_z_offset

        v = [
            bm.verts.new((cx - fw, cy - hy, cz - fh)),
            bm.verts.new((cx + fw, cy - hy, cz - fh)),
            bm.verts.new((cx + fw, cy - hy, cz + fh)),
            bm.verts.new((cx - fw, cy - hy, cz + fh)),
            bm.verts.new((cx - bw, cy + hy, bz - bh)),
            bm.verts.new((cx + bw, cy + hy, bz - bh)),
            bm.verts.new((cx + bw, cy + hy, bz + bh)),
            bm.verts.new((cx - bw, cy + hy, bz + bh)),
        ]
        bm.faces.new((v[0], v[3], v[2], v[1]))  # front (-Y)
        bm.faces.new((v[4], v[5], v[6], v[7]))  # back (+Y)
        bm.faces.new((v[0], v[1], v[5], v[4]))  # bottom
        bm.faces.new((v[3], v[7], v[6], v[2]))  # top
        bm.faces.new((v[0], v[4], v[7], v[3]))  # left
        bm.faces.new((v[1], v[2], v[6], v[5]))  # right
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        return self._finish_part(bm, mat, bevel=bevel, bevel_segs=bevel_segs, smooth=True)

    def cylinder(
        self,
        radius_bottom,
        radius_top,
        height,
        center=(0, 0, 0),
        rot=(0, 0, 0),
        segments=16,
        mat="Brushed steel",
        cap_ends=True,
        bevel=0.0,
    ):
        bm = bmesh.new()
        bmesh.ops.create_cone(
            bm,
            cap_ends=cap_ends,
            cap_tris=False,
            segments=segments,
            radius1=radius_bottom,
            radius2=radius_top,
            depth=height,
        )
        mat_rot = Euler(rot, "XYZ").to_matrix().to_4x4()
        mat_tr = Matrix.Translation(center)
        bmesh.ops.transform(bm, matrix=mat_tr @ mat_rot, verts=bm.verts)
        return self._finish_part(bm, mat, bevel=bevel, bevel_segs=1, smooth=True)

    def dome(
        self,
        radius,
        center=(0, 0, 0),
        rot=(0, 0, 0),
        segments=20,
        rings=10,
        hemisphere="bottom",
        mat="Smoked dome acrylic",
    ):
        """Creates a smooth hemisphere dome (bottom = -Z hemisphere, top = +Z hemisphere)."""
        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=segments, v_segments=rings * 2, radius=radius)
        if hemisphere == "bottom":
            del_verts = [v for v in bm.verts if v.co.z > 1e-4]
        elif hemisphere == "top":
            del_verts = [v for v in bm.verts if v.co.z < -1e-4]
        else:
            del_verts = []
        if del_verts:
            bmesh.ops.delete(bm, geom=del_verts, context="VERTS")
        mat_rot = Euler(rot, "XYZ").to_matrix().to_4x4()
        mat_tr = Matrix.Translation(center)
        bmesh.ops.transform(bm, matrix=mat_tr @ mat_rot, verts=bm.verts)
        return self._finish_part(bm, mat, bevel=0.0, smooth=True)

    def sphere(self, radius, center=(0, 0, 0), scale=(1, 1, 1), segments=14, rings=8, mat="Emissive tungsten bulb"):
        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=segments, v_segments=rings, radius=radius)
        mat_sc = Matrix.Diagonal((scale[0], scale[1], scale[2], 1.0))
        mat_tr = Matrix.Translation(center)
        bmesh.ops.transform(bm, matrix=mat_tr @ mat_sc, verts=bm.verts)
        return self._finish_part(bm, mat, bevel=0.0, smooth=True)

    def quad_face(self, width, height, center, axis="front", mat="Emissive CRT phosphor"):
        """Single planar quad with exact upright [0..1] UVs for screens, signs, LCDs, plaques."""
        bm = bmesh.new()
        hw, hh = width / 2.0, height / 2.0
        cx, cy, cz = center
        if axis == "front":
            # (+X) x (+Z) = -Y in Blender -> +Z (front) in glTF
            v0 = bm.verts.new((cx - hw, cy, cz - hh))
            v1 = bm.verts.new((cx + hw, cy, cz - hh))
            v2 = bm.verts.new((cx + hw, cy, cz + hh))
            v3 = bm.verts.new((cx - hw, cy, cz + hh))
            bm.faces.new((v0, v1, v2, v3))
        elif axis == "back":
            # (+Z) x (+X) = +Y in Blender -> -Z (back) in glTF
            v0 = bm.verts.new((cx - hw, cy, cz - hh))
            v1 = bm.verts.new((cx + hw, cy, cz - hh))
            v2 = bm.verts.new((cx + hw, cy, cz + hh))
            v3 = bm.verts.new((cx - hw, cy, cz + hh))
            bm.faces.new((v0, v3, v2, v1))
        else:
            v0 = bm.verts.new((cx - hw, cy - hh, cz))
            v1 = bm.verts.new((cx + hw, cy - hh, cz))
            v2 = bm.verts.new((cx + hw, cy + hh, cz))
            v3 = bm.verts.new((cx - hw, cy + hh, cz))
            bm.faces.new((v0, v1, v2, v3))
        return self._finish_part(bm, mat, bevel=0.0, smooth=False, planar_uv=axis)

    def finalize(self):
        bpy.ops.object.select_all(action="DESELECT")
        for o in self.parts:
            o.select_set(True)
        bpy.context.view_layer.objects.active = self.parts[0]
        bpy.ops.object.join()
        obj = bpy.context.active_object
        obj.name = self.name
        obj.data.name = self.name
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        return obj


# ---------------------------------------------------------------------------
# V0.3 Security Equipment Asset Builders (10 Hero Props)
# ---------------------------------------------------------------------------

def build_security_monitor(mats):
    """
    NS_SecurityMonitor_01 — Early-2000s 17" CRT security monitor.
    Pivot: bottom-center (0, 0, 0). Front faces -Y (glTF +Z).
    """
    b = PropBuilder("NS_SecurityMonitor_01", mats)

    # Rubber desk pads & weighted tilt-swivel pedestal base
    b.box((0.26, 0.24, 0.024), center=(0, 0.01, 0.012), mat="Aged CRT beige", bevel=0.005)
    b.box((0.24, 0.22, 0.006), center=(0, 0.01, 0.003), mat="Rubber", bevel=0.001)
    # Swivel bowl & pedestal neck
    b.cylinder(0.088, 0.068, 0.045, center=(0, 0.01, 0.042), segments=16, mat="Aged CRT beige", bevel=0.003)
    b.cylinder(0.056, 0.056, 0.026, center=(0, 0.01, 0.072), segments=14, mat="Charcoal polymer")

    # Main front CRT bezel shell (slightly tapered, beveled)
    b.box((0.415, 0.145, 0.345), center=(0, -0.025, 0.252), mat="Aged CRT beige", bevel=0.008)
    # Recessed lower chin control strip
    b.box((0.37, 0.012, 0.036), center=(0, -0.098, 0.105), mat="Office putty", bevel=0.002)
    # Tactile menu / brightness buttons
    for bx in (-0.06, -0.035, -0.01, 0.015):
        b.box((0.016, 0.008, 0.010), center=(bx, -0.103, 0.105), mat="Charcoal polymer", bevel=0.001)
    # Recessed power push-button + status LED
    b.box((0.022, 0.010, 0.016), center=(0.132, -0.103, 0.105), mat="Charcoal polymer", bevel=0.0015)
    b.box((0.014, 0.006, 0.007), center=(0.162, -0.103, 0.105), mat="LED indicator green", bevel=0.001)

    # Dark inner bezel frame + recessed phosphor glass screen
    b.box((0.362, 0.018, 0.268), center=(0, -0.094, 0.264), mat="Charcoal polymer", bevel=0.003)
    b.quad_face(0.332, 0.238, center=(0, -0.104, 0.264), axis="front", mat="Emissive CRT phosphor")

    # Tapered rear cathode tube enclosure
    b.tapered_box(
        front_wh=(0.375, 0.305),
        back_wh=(0.245, 0.205),
        depth=0.225,
        center=(0, 0.155, 0.256),
        back_z_offset=-0.012,
        mat="Aged CRT beige",
        bevel=0.007,
    )
    # Rear cathode cap collar & cooling louver ribs on top
    b.box((0.15, 0.035, 0.12), center=(0, 0.275, 0.238), mat="Office putty", bevel=0.004)
    for lx in (-0.11, -0.065, -0.02, 0.025, 0.07, 0.115):
        b.box((0.014, 0.11, 0.008), center=(lx, 0.12, 0.402), mat="Charcoal polymer", bevel=0.001)

    return b.finalize(), {"pivot": "bottom-center", "category": "desk_prop"}


def build_dispatch_radio(mats):
    """
    NS_DispatchRadio_01 — Meridian Security VHF Base Station Transceiver (Ch. 04).
    Pivot: bottom-center (0, 0, 0). Front faces -Y (glTF +Z).
    """
    b = PropBuilder("NS_DispatchRadio_01", mats)

    # Rubber isolation feet
    for fx in (-0.11, 0.11):
        for fy in (-0.075, 0.075):
            b.cylinder(0.014, 0.014, 0.010, center=(fx, fy, 0.005), segments=10, mat="Rubber")

    # Main heavy hammered-enamel transceiver chassis
    b.box((0.285, 0.205, 0.112), center=(0, 0, 0.066), mat="Hammered enamel steel", bevel=0.005)
    # Top acoustic heat-sink ridge strips (unbeveled micro-ribs to stay under 1200 tris)
    for rx in (-0.09, -0.045, 0.0, 0.045, 0.09):
        b.box((0.016, 0.15, 0.006), center=(rx, 0.005, 0.124), mat="Charcoal polymer", bevel=0.0)

    # Recessed front control faceplate
    b.box((0.264, 0.014, 0.094), center=(0, -0.104, 0.066), mat="Charcoal polymer", bevel=0.0025)

    # Left speaker louver grille slats
    for sx in (-0.102, -0.084, -0.066, -0.048, -0.030):
        b.box((0.009, 0.006, 0.064), center=(sx, -0.111, 0.066), mat="Rubber", bevel=0.0)

    # Amber frequency LCD bezel + upright backlit readout face
    b.box((0.112, 0.008, 0.038), center=(0.056, -0.110, 0.082), mat="Rubber", bevel=0.0)
    b.quad_face(0.100, 0.028, center=(0.056, -0.115, 0.082), axis="front", mat="Emissive amber readout")

    # Power LED + dual brushed-steel rotary knobs (Volume / Squelch)
    b.cylinder(0.0045, 0.0045, 0.006, center=(0.118, -0.112, 0.082), rot=(math.pi / 2, 0, 0), segments=8, mat="LED indicator green")
    for kx in (0.026, 0.072):
        b.cylinder(0.014, 0.012, 0.018, center=(kx, -0.118, 0.038), rot=(math.pi / 2, 0, 0), segments=12, mat="Brushed steel", bevel=0.0015)
        b.cylinder(0.0155, 0.0155, 0.006, center=(kx, -0.111, 0.038), rot=(math.pi / 2, 0, 0), segments=12, mat="Charcoal polymer")
    # PTT channel toggle rocker
    b.box((0.018, 0.010, 0.014), center=(0.112, -0.113, 0.038), mat="Safety crimson paint", bevel=0.0015)

    # Side handset cradle bracket + contoured VHF microphone handset
    b.box((0.022, 0.075, 0.076), center=(0.150, -0.01, 0.068), mat="Powder coated steel", bevel=0.002)
    b.box((0.034, 0.135, 0.044), center=(0.172, -0.012, 0.076), mat="Charcoal polymer", bevel=0.006)
    b.box((0.012, 0.045, 0.018), center=(0.188, -0.02, 0.078), mat="Rubber", bevel=0.0)  # PTT thumb button

    # Rear antenna coax mount + telescopic brushed-steel whip antenna
    b.cylinder(0.011, 0.009, 0.026, center=(-0.105, 0.065, 0.132), segments=10, mat="Brushed steel")
    b.cylinder(0.0045, 0.0024, 0.305, center=(-0.105, 0.065, 0.292), segments=8, mat="Brushed steel")
    b.sphere(0.005, center=(-0.105, 0.065, 0.445), segments=8, rings=6, mat="Rubber")

    return b.finalize(), {"pivot": "bottom-center", "category": "desk_prop"}


def build_keycard_scanner(mats):
    """
    NS_KeycardScanner_01 — Wall-mounted magnetic patrol checkpoint badge reader.
    Pivot: back-center (0, 0, 0), extends into -Y (glTF +Z).
    """
    b = PropBuilder("NS_KeycardScanner_01", mats)

    # Wall-flush mounting backplate
    b.box((0.140, 0.018, 0.220), center=(0, -0.009, 0), mat="Hammered enamel steel", bevel=0.003)
    # Four corner mounting screw heads
    for sx in (-0.056, 0.056):
        for sz in (-0.095, 0.095):
            b.cylinder(0.0045, 0.0045, 0.005, center=(sx, -0.019, sz), rot=(math.pi / 2, 0, 0), segments=8, mat="Brushed steel")

    # Main sloped charcoal polymer reader body
    b.box((0.114, 0.018, 0.188), center=(-0.006, -0.024, 0), mat="Charcoal polymer", bevel=0.004)
    # Right-side raised magnetic stripe swipe channel rails
    b.box((0.012, 0.022, 0.168), center=(0.044, -0.028, -0.004), mat="Brushed steel", bevel=0.002)
    b.box((0.006, 0.016, 0.164), center=(0.056, -0.025, -0.004), mat="Powder coated steel", bevel=0.0015)

    # Meridian Security brushed nameplate decal
    b.quad_face(0.078, 0.042, center=(-0.012, -0.034, 0.052), axis="front", mat="Scanner nameplate")

    # Status LED bezel + lens (amber default, overridden green when scanned)
    b.cylinder(0.010, 0.0085, 0.006, center=(-0.022, -0.034, 0.006), rot=(math.pi / 2, 0, 0), segments=12, mat="Brushed steel")
    b.cylinder(0.0065, 0.0065, 0.008, center=(-0.022, -0.036, 0.006), rot=(math.pi / 2, 0, 0), segments=12, mat="LED indicator amber")

    # Small piezoelectric beep grille slots below LED
    for gz in (-0.035, -0.048, -0.061):
        b.box((0.046, 0.004, 0.005), center=(-0.012, -0.033, gz), mat="Rubber", bevel=0.0)

    return b.finalize(), {"pivot": "back-center", "category": "wall_prop"}


def build_dome_camera(mats):
    """
    NS_DomeCamera_01 — Ceiling-mounted CCTV smoked dome camera.
    Pivot: top-center (0, 0, 0), hangs into -Z (glTF -Y).
    """
    b = PropBuilder("NS_DomeCamera_01", mats)

    # Ceiling trim flange & stepped ABS housing collar
    b.cylinder(0.104, 0.108, 0.016, center=(0, 0, -0.008), segments=20, mat="Office putty", bevel=0.002)
    b.cylinder(0.092, 0.098, 0.026, center=(0, 0, -0.029), segments=20, mat="Office putty", bevel=0.003)
    b.cylinder(0.082, 0.086, 0.010, center=(0, 0, -0.046), segments=20, mat="Charcoal polymer")

    # Internal camera lens gimbal visible softly through smoked dome
    b.cylinder(0.034, 0.038, 0.042, center=(0, -0.012, -0.062), rot=(0.45, 0, 0), segments=14, mat="Charcoal polymer")
    b.cylinder(0.020, 0.022, 0.016, center=(0, -0.028, -0.075), rot=(0.45, 0, 0), segments=14, mat="Inactive screen")

    # Tinted smoked acrylic hemisphere dome
    b.dome(0.076, center=(0, 0, -0.046), segments=20, rings=10, hemisphere="bottom", mat="Smoked dome acrylic")

    # Subtle red recording indicator LED mounted cleanly on front-right collar rim
    b.sphere(0.006, center=(0.066, -0.066, -0.034), segments=8, rings=6, mat="LED indicator red")

    return b.finalize(), {"pivot": "top-center", "category": "ceiling_prop"}


def build_breaker_panel(mats):
    """
    NS_BreakerPanel_01 — Industrial Floor 14 Auxiliary Breaker Cabinet (14-U).
    Pivot: back-center (0, 0, 0), extends into -Y (glTF +Z).
    Note: Right side leaves a clean mounting recess for the animated kinematic throw lever in R3F.
    """
    b = PropBuilder("NS_BreakerPanel_01", mats)

    # Outer flanged industrial steel box
    b.box((0.62, 0.105, 0.88), center=(0, -0.0525, 0), mat="Hammered enamel steel", bevel=0.006)
    # Recessed dead-front inner door frame
    b.box((0.54, 0.016, 0.78), center=(0, -0.106, 0), mat="Powder coated steel", bevel=0.003)
    # Dark slate breaker core panel
    b.box((0.46, 0.012, 0.66), center=(0, -0.114, -0.02), mat="Charcoal polymer", bevel=0.0)

    # Left-edge cabinet door barrel hinges (3x)
    for hz in (-0.28, 0.0, 0.28):
        b.cylinder(0.010, 0.010, 0.045, center=(-0.308, -0.098, hz), segments=8, mat="Brushed steel")

    # Top conduit knockouts / EMT pipe collars
    for cx in (-0.18, 0.0, 0.18):
        b.cylinder(0.022, 0.022, 0.028, center=(cx, -0.05, 0.452), segments=10, mat="Brushed steel")

    # Yellow/black hazard stripe header plate
    b.quad_face(0.42, 0.062, center=(0, -0.121, 0.305), axis="front", mat="Hazard yellow stripe")

    # Dual bus status pilot lamp bezels (Red tripped + Amber standby)
    b.cylinder(0.020, 0.018, 0.010, center=(-0.155, -0.121, 0.185), rot=(math.pi / 2, 0, 0), segments=10, mat="Brushed steel")
    b.cylinder(0.014, 0.014, 0.014, center=(-0.155, -0.125, 0.185), rot=(math.pi / 2, 0, 0), segments=10, mat="LED indicator red")

    b.cylinder(0.017, 0.015, 0.010, center=(-0.095, -0.121, 0.185), rot=(math.pi / 2, 0, 0), segments=10, mat="Brushed steel")
    b.cylinder(0.011, 0.011, 0.014, center=(-0.095, -0.125, 0.185), rot=(math.pi / 2, 0, 0), segments=10, mat="LED indicator amber")

    # Twin banks of early-2000s molded branch circuit breaker switches
    for rz in (-0.06, -0.175):
        for bx in (-0.14, -0.06, 0.02, 0.10):
            b.box((0.054, 0.016, 0.082), center=(bx, -0.124, rz), mat="Rubber", bevel=0.0)
            b.box((0.020, 0.018, 0.032), center=(bx, -0.135, rz + 0.01), mat="Brushed steel", bevel=0.0)

    # Right-side throw-lever mounting boss (animated handle pivots from here in R3F)
    b.box((0.065, 0.020, 0.135), center=(0.175, -0.124, 0.06), mat="Brushed steel", bevel=0.0025)

    return b.finalize(), {"pivot": "back-center", "category": "wall_prop"}


def build_emergency_flood(mats):
    """
    NS_EmergencyFlood_01 — Twin-head wall-mounted battery-backup emergency floodlight.
    Pivot: back-center (0, 0, 0), extends into -Y (glTF +Z).
    """
    b = PropBuilder("NS_EmergencyFlood_01", mats)

    # Wall mounting flange plate
    b.box((0.34, 0.016, 0.165), center=(0, -0.008, 0), mat="Hammered enamel steel", bevel=0.003)
    # Main battery-backup ABS enclosure (beveled)
    b.box((0.315, 0.092, 0.145), center=(0, -0.058, 0), mat="Aged CRT beige", bevel=0.006)
    # Front louver vents & push-to-test button + charge LED
    for vz in (-0.032, -0.016, 0.0, 0.016):
        b.box((0.095, 0.004, 0.006), center=(-0.075, -0.105, vz), mat="Charcoal polymer", bevel=0.0)
    b.cylinder(0.010, 0.010, 0.008, center=(0.085, -0.105, -0.022), rot=(math.pi / 2, 0, 0), segments=10, mat="Charcoal polymer")
    b.sphere(0.0065, center=(0.118, -0.106, -0.022), segments=8, rings=6, mat="LED indicator red")

    # Twin top-mounted gimballed halogen floodlight heads (lens aligned flush on cone local -Z)
    for sx, yaw in ((-0.112, 0.22), (0.112, -0.22)):
        # Gimbal stem & swivel knuckle
        b.cylinder(0.013, 0.015, 0.044, center=(sx, -0.055, 0.090), segments=10, mat="Charcoal polymer")
        b.sphere(0.017, center=(sx, -0.055, 0.112), segments=10, rings=6, mat="Charcoal polymer")
        # Conical lamp shell: Rx(+pi/2) maps local +Z to front (-Y), so radius2=0.048 is the wide front mouth
        rot_head = (math.pi / 2 + 0.16, 0.0, yaw)
        head_center = Vector((sx, -0.068, 0.132))
        b.cylinder(0.032, 0.048, 0.082, center=tuple(head_center), rot=rot_head, segments=16, mat="Aged CRT beige", bevel=0.002)
        # Flush recessed halogen reflector bezel & glowing lens on the front (+Z local) mouth
        rot_mat = Euler(rot_head, "XYZ").to_matrix()
        rim_center = head_center + rot_mat @ Vector((0.0, 0.0, 0.039))
        lens_center = head_center + rot_mat @ Vector((0.0, 0.0, 0.038))
        b.cylinder(0.0465, 0.0485, 0.008, center=tuple(rim_center), rot=rot_head, segments=16, mat="Charcoal polymer", cap_ends=False)
        b.cylinder(0.042, 0.043, 0.008, center=tuple(lens_center), rot=rot_head, segments=16, mat="Emissive halogen lens")

    return b.finalize(), {"pivot": "back-center", "category": "wall_prop"}


def build_emergency_strobe(mats):
    """
    NS_EmergencyStrobe_01 — Bulkhead crimson alarm strobe beacon with protective wire cage.
    Pivot: back-center (0, 0, 0), extends into -Y (glTF +Z).
    """
    b = PropBuilder("NS_EmergencyStrobe_01", mats)

    # Conduit wall junction plate
    b.box((0.115, 0.016, 0.115), center=(0, -0.008, 0), mat="Hammered enamel steel", bevel=0.003)
    # Crimson cast-metal strobe collar
    b.cylinder(0.054, 0.048, 0.032, center=(0, -0.030, 0), rot=(math.pi / 2, 0, 0), segments=16, mat="Safety crimson paint", bevel=0.002)
    # Inner reflector cone
    b.cylinder(0.028, 0.018, 0.025, center=(0, -0.052, 0), rot=(math.pi / 2, 0, 0), segments=12, mat="Brushed steel")
    # Fluted Fresnel crimson dome lens (capsule-like cylinder + hemisphere cap)
    b.cylinder(0.039, 0.036, 0.050, center=(0, -0.068, 0), rot=(math.pi / 2, 0, 0), segments=16, mat="Fluted strobe lens")
    b.dome(0.036, center=(0, -0.093, 0), rot=(math.pi / 2, 0, 0), segments=16, rings=8, hemisphere="top", mat="Fluted strobe lens")

    # Protective brushed-steel wire cage (4 longitudinal struts + front guard ring)
    for angle in (0, math.pi / 2, math.pi, 3 * math.pi / 2):
        gx = math.cos(angle) * 0.047
        gz = math.sin(angle) * 0.047
        b.cylinder(0.0032, 0.0032, 0.088, center=(gx, -0.082, gz), rot=(math.pi / 2, 0, 0), segments=8, mat="Brushed steel")
    b.cylinder(0.047, 0.047, 0.008, center=(0, -0.118, 0), rot=(math.pi / 2, 0, 0), segments=16, mat="Brushed steel", cap_ends=False)

    return b.finalize(), {"pivot": "back-center", "category": "wall_prop"}


def build_exit_sign(mats):
    """
    NS_ExitSign_01 — Ceiling-drop steel illuminated EXIT sign box.
    Pivot: top-center (0, 0, 0), hangs into -Z (glTF -Y).
    """
    b = PropBuilder("NS_ExitSign_01", mats)

    # Ceiling canopy plate + hollow steel drop conduit stem
    b.box((0.11, 0.075, 0.014), center=(0, 0, -0.007), mat="Hammered enamel steel", bevel=0.002)
    b.cylinder(0.012, 0.012, 0.145, center=(0, 0, -0.080), segments=10, mat="Hammered enamel steel")
    b.cylinder(0.018, 0.018, 0.012, center=(0, 0, -0.152), segments=12, mat="Brushed steel")

    # Main chamfered steel EXIT housing box
    b.box((0.365, 0.068, 0.205), center=(0, 0, -0.258), mat="Hammered enamel steel", bevel=0.005)
    # Front and back recessed frames + illuminated crimson EXIT panels
    b.box((0.335, 0.008, 0.175), center=(0, -0.034, -0.258), mat="Charcoal polymer", bevel=0.002)
    b.quad_face(0.312, 0.152, center=(0, -0.039, -0.258), axis="front", mat="Emissive exit face")

    b.box((0.335, 0.008, 0.175), center=(0, 0.034, -0.258), mat="Charcoal polymer", bevel=0.002)
    b.quad_face(0.312, 0.152, center=(0, 0.039, -0.258), axis="back", mat="Emissive exit face")

    return b.finalize(), {"pivot": "top-center", "category": "ceiling_prop"}


def build_desk_lamp(mats):
    """
    NS_DeskLamp_01 — Articulated tungsten security desk lamp with dark green-slate enamel shade.
    Pivot: bottom-center (0, 0, 0). Front/shade reaches and aims forward-down (-Y, -Z) onto the desk.
    """
    b = PropBuilder("NS_DeskLamp_01", mats)

    # Weighted stepped cast-metal circular base + rubber pad + rocker switch
    b.cylinder(0.104, 0.104, 0.006, center=(0, 0, 0.003), segments=18, mat="Rubber")
    b.cylinder(0.102, 0.092, 0.028, center=(0, 0, 0.020), segments=18, mat="Hammered enamel steel", bevel=0.003)
    b.cylinder(0.048, 0.036, 0.020, center=(0, 0.015, 0.042), segments=14, mat="Brushed steel")
    b.box((0.022, 0.034, 0.012), center=(0, -0.056, 0.036), mat="Charcoal polymer", bevel=0.002)

    # Lower twin tension arms leaning slightly backward (+Y)
    for sx in (-0.014, 0.014):
        b.cylinder(0.006, 0.006, 0.255, center=(sx, 0.042, 0.168), rot=(-0.22, 0, 0), segments=10, mat="Brushed steel")
    # Elbow tension knuckle joint + thumb screw
    b.cylinder(0.016, 0.016, 0.042, center=(0, 0.068, 0.292), rot=(0, math.pi / 2, 0), segments=12, mat="Charcoal polymer")
    b.cylinder(0.012, 0.012, 0.056, center=(0, 0.068, 0.292), rot=(0, math.pi / 2, 0), segments=10, mat="Brushed steel")

    # Upper arm reaching forward (-Y)
    b.cylinder(0.007, 0.007, 0.225, center=(0, -0.010, 0.365), rot=(0.68, 0, 0), segments=10, mat="Brushed steel")

    # Shade assembly rotated -0.35 rad around X so open mouth (-Z) aims forward-down (-Y, -Z) onto the desk
    shade_rot = (-0.35, 0, 0)
    shade_mat = Euler(shade_rot, "XYZ").to_matrix()
    shade_origin = Vector((0.0, -0.105, 0.388))

    cap_pos = shade_origin + shade_mat @ Vector((0.0, 0.0, 0.072))
    rim_pos = shade_origin + shade_mat @ Vector((0.0, 0.0, -0.060))
    bulb_pos = shade_origin + shade_mat @ Vector((0.0, 0.0, -0.024))

    b.cylinder(0.028, 0.022, 0.044, center=tuple(cap_pos), rot=shade_rot, segments=14, mat="Hammered enamel steel", bevel=0.002)
    b.cylinder(0.104, 0.030, 0.125, center=tuple(shade_origin), rot=shade_rot, segments=20, mat="Dark enamel shade", cap_ends=False)
    b.cylinder(0.104, 0.100, 0.010, center=tuple(rim_pos), rot=shade_rot, segments=20, mat="Brushed steel", cap_ends=False)
    b.sphere(0.030, center=tuple(bulb_pos), segments=12, rings=8, mat="Emissive tungsten bulb")

    return b.finalize(), {"pivot": "bottom-center", "category": "desk_prop"}


def build_keyboard_mouse(mats):
    """
    NS_KeyboardMouse_01 — Sculpted early-2000s mechanical keyboard + curved ball mouse & pad.
    Pivot: bottom-center (0, 0, 0), centered on keyboard with mouse to the right (+X).
    """
    b = PropBuilder("NS_KeyboardMouse_01", mats)

    # Keyboard angled wedge chassis
    b.box((0.465, 0.168, 0.028), center=(-0.095, 0, 0.016), rot=(-0.08, 0, 0), mat="Aged CRT beige", bevel=0.004)
    # Recessed dark keywell plate
    b.box((0.438, 0.128, 0.008), center=(-0.095, -0.005, 0.029), rot=(-0.08, 0, 0), mat="Charcoal polymer", bevel=0.001)
    # Distinct sculpted keycap blocks (alpha bank, function row, nav cluster, numpad)
    b.box((0.268, 0.086, 0.012), center=(-0.165, -0.016, 0.036), rot=(-0.08, 0, 0), mat="Office putty", bevel=0.002)
    b.box((0.268, 0.018, 0.011), center=(-0.165, 0.044, 0.041), rot=(-0.08, 0, 0), mat="Office putty", bevel=0.0015)
    b.box((0.056, 0.086, 0.012), center=(0.010, -0.016, 0.036), rot=(-0.08, 0, 0), mat="Office putty", bevel=0.002)
    b.box((0.074, 0.086, 0.012), center=(0.085, -0.016, 0.036), rot=(-0.08, 0, 0), mat="Office putty", bevel=0.002)
    # Spacebar ridge + Num/Caps/Scroll LEDs
    b.box((0.118, 0.015, 0.013), center=(-0.175, -0.054, 0.033), rot=(-0.08, 0, 0), mat="Aged CRT beige", bevel=0.002)
    b.box((0.010, 0.006, 0.004), center=(0.068, 0.045, 0.040), rot=(-0.08, 0, 0), mat="LED indicator green", bevel=0.0005)

    # Rubber mouse pad + sculpted 2-button early-2000s ball mouse (+X right of keyboard)
    b.box((0.185, 0.205, 0.005), center=(0.245, -0.008, 0.0025), mat="Rubber", bevel=0.0015)
    b.sphere(0.050, center=(0.245, 0.002, 0.016), scale=(0.64, 1.05, 0.42), segments=14, rings=8, mat="Aged CRT beige")
    # Scroll wheel + left/right button seam
    b.cylinder(0.008, 0.008, 0.006, center=(0.245, -0.025, 0.034), rot=(0, math.pi / 2, 0), segments=10, mat="Charcoal polymer")

    return b.finalize(), {"pivot": "bottom-center", "category": "desk_prop"}


ASSET_BUILDERS = [
    ("NS_SecurityMonitor_01", build_security_monitor),
    ("NS_DispatchRadio_01", build_dispatch_radio),
    ("NS_KeycardScanner_01", build_keycard_scanner),
    ("NS_DomeCamera_01", build_dome_camera),
    ("NS_BreakerPanel_01", build_breaker_panel),
    ("NS_EmergencyFlood_01", build_emergency_flood),
    ("NS_EmergencyStrobe_01", build_emergency_strobe),
    ("NS_ExitSign_01", build_exit_sign),
    ("NS_DeskLamp_01", build_desk_lamp),
    ("NS_KeyboardMouse_01", build_keyboard_mouse),
]


# ---------------------------------------------------------------------------
# Bounds, Export & Dual-Mood Contact Sheet Rendering
# ---------------------------------------------------------------------------

def measure_object_gltf(obj):
    """Returns glTF-space bounds (X=X, Y=Z, Z=-Y), dimensions, and triangle count."""
    depsgraph = bpy.context.evaluated_depsgraph_get()
    eval_obj = obj.evaluated_get(depsgraph)
    mesh = eval_obj.to_mesh()
    mesh.calc_loop_triangles()
    tris = len(mesh.loop_triangles)

    xs, ys, zs = [], [], []
    for v in mesh.vertices:
        w = eval_obj.matrix_world @ v.co
        # Convert Blender (x, y, z) -> glTF (+Y up): (x, z, -y)
        xs.append(w.x)
        ys.append(w.z)
        zs.append(-w.y)
    eval_obj.to_mesh_clear()

    bmin = [round(min(xs), 4), round(min(ys), 4), round(min(zs), 4)]
    bmax = [round(max(xs), 4), round(max(ys), 4), round(max(zs), 4)]
    dims = [round(bmax[i] - bmin[i], 4) for i in range(3)]
    half_extents = [round(d / 2.0, 4) for d in dims]
    center = [round((bmin[i] + bmax[i]) / 2.0, 4) for i in range(3)]
    slots = [m.name for m in obj.data.materials if m is not None]
    return {
        "triangles": tris,
        "boundsMinGltf": bmin,
        "boundsMaxGltf": bmax,
        "dimensionsMeters": dims,
        "colliderHalfExtents": half_extents,
        "colliderCenterGltf": center,
        "materialSlots": slots,
    }


def export_glb(obj, filepath):
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.export_scene.gltf(
        filepath=str(filepath),
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_apply=True,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
    )


def render_tile(obj, out_png, mode="studio", samples=20, res=320):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = samples
    scene.cycles.max_bounces = 4
    scene.cycles.diffuse_bounces = 2
    scene.cycles.glossy_bounces = 2
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.use_denoising = False

    scene.render.resolution_x = res
    scene.render.resolution_y = res
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.view_settings.view_transform = "Filmic" if mode == "studio" else "AgX"
    try:
        scene.view_settings.look = "None"
    except Exception:
        pass
    scene.view_settings.exposure = 0.25 if mode == "studio" else 0.45

    # World background
    world = bpy.data.worlds.new(f"World_{mode}")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if mode == "studio":
        bg.inputs["Color"].default_value = (0.045, 0.052, 0.060, 1.0)
        bg.inputs["Strength"].default_value = 0.9
    else:
        # Matches NIGHT SHIFT #07090b atmosphere
        bg.inputs["Color"].default_value = (0.0025, 0.0033, 0.0042, 1.0)
        bg.inputs["Strength"].default_value = 0.22

    # Compute object bounding sphere in Blender space
    corners = [obj.matrix_world @ Vector(c) for c in obj.bound_box]
    bmin = Vector((min(c.x for c in corners), min(c.y for c in corners), min(c.z for c in corners)))
    bmax = Vector((max(c.x for c in corners), max(c.y for c in corners), max(c.z for c in corners)))
    center = (bmin + bmax) * 0.5
    radius = max(0.08, (bmax - bmin).length * 0.5)

    # Camera framed at a crisp 3/4 hero angle looking at front (-Y)
    cam_data = bpy.data.cameras.new("Cam")
    cam_data.lens = 50.0
    cam_obj = bpy.data.objects.new("Cam", cam_data)
    bpy.context.collection.objects.link(cam_obj)
    scene.camera = cam_obj

    dir_vec = Vector((0.62, -1.0, 0.42)).normalized()
    cam_pos = center + dir_vec * (radius * 3.15)
    cam_obj.location = cam_pos
    cam_obj.rotation_euler = (center - cam_pos).to_track_quat("-Z", "Y").to_euler()

    def add_light(name, ltype, loc, energy, color, size=0.6):
        ld = bpy.data.lights.new(name, type=ltype)
        ld.energy = energy
        ld.color = color
        if ltype == "AREA":
            ld.size = size
        elif ltype == "SPOT":
            ld.spot_size = math.radians(46)
            ld.spot_blend = 0.45
            ld.shadow_soft_size = 0.04
        lo = bpy.data.objects.new(name, ld)
        lo.location = loc
        lo.rotation_euler = (center - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        bpy.context.collection.objects.link(lo)

    dist = radius * 3.2
    if mode == "studio":
        add_light("Key", "AREA", center + Vector((dist * 0.9, -dist, dist * 0.85)), 24.0 * radius * radius + 12.0, (0.95, 0.98, 1.0), size=radius * 1.8)
        add_light("Fill", "AREA", center + Vector((-dist * 1.1, -dist * 0.6, dist * 0.35)), 11.0 * radius * radius + 5.0, (0.85, 0.92, 1.0), size=radius * 2.2)
        add_light("Rim", "AREA", center + Vector((-dist * 0.4, dist * 1.0, dist * 0.9)), 16.0 * radius * radius + 8.0, (1.0, 0.90, 0.78), size=radius * 1.2)
    else:
        # Night Shift lighting test: cool overhead fluorescent + grazing flashlight + warm ambient rim
        add_light("Flashlight", "SPOT", cam_pos + Vector((radius * 0.25, 0.0, -radius * 0.15)), 42.0 * radius * radius + 18.0, (0.92, 0.96, 1.0))
        add_light("Fluorescent", "AREA", center + Vector((0.0, -dist * 0.25, dist * 1.2)), 10.0 * radius * radius + 4.5, (0.76, 0.88, 0.94), size=radius * 1.5)
        add_light("DeskTungsten", "POINT", center + Vector((-dist * 0.9, -dist * 0.4, dist * 0.2)), 4.5 * radius * radius + 1.8, (1.0, 0.74, 0.44))

    scene.render.filepath = str(out_png)
    bpy.ops.render.render(write_still=True)


def stitch_contact_sheet(tile_entries, out_png, title):
    from PIL import Image, ImageDraw

    cols = 5
    rows = math.ceil(len(tile_entries) / cols)
    tile_w, tile_h = 320, 320
    label_h = 54
    header_h = 58
    pad = 12

    sheet_w = cols * tile_w + (cols + 1) * pad
    sheet_h = header_h + rows * (tile_h + label_h) + (rows + 1) * pad
    sheet = Image.new("RGB", (sheet_w, sheet_h), (11, 14, 18))
    draw = ImageDraw.Draw(sheet)

    draw.text((pad, 18), title, fill=(224, 232, 236))

    for idx, entry in enumerate(tile_entries):
        r, c = divmod(idx, cols)
        x = pad + c * (tile_w + pad)
        y = header_h + pad + r * (tile_h + label_h + pad)
        im = Image.open(entry["png"]).convert("RGB")
        sheet.paste(im, (x, y))
        draw.rectangle([x, y + tile_h, x + tile_w, y + tile_h + label_h], fill=(20, 24, 30))
        dims = entry["meta"]["dimensionsMeters"]
        line1 = f"{entry['name']}  ({entry['meta']['triangles']} tris, {entry['kb']} KB)"
        line2 = f"{dims[0]:.2f}x{dims[1]:.2f}x{dims[2]:.2f}m | pivot: {entry['meta']['pivot']}"
        draw.text((x + 8, y + tile_h + 8), line1, fill=(215, 224, 228))
        draw.text((x + 8, y + tile_h + 28), line2, fill=(142, 160, 170))

    sheet.save(out_png)


# ---------------------------------------------------------------------------
# Main Pipeline
# ---------------------------------------------------------------------------

def main():
    args = parse_args()
    palette_data = json.loads(args.palette.read_text(encoding="utf-8"))

    glb_dir = args.out / "glb"
    tiles_studio_dir = args.out / "tiles_studio"
    tiles_mood_dir = args.out / "tiles_nightshift"
    glb_dir.mkdir(parents=True, exist_ok=True)
    if not args.skip_renders:
        tiles_studio_dir.mkdir(parents=True, exist_ok=True)
        tiles_mood_dir.mkdir(parents=True, exist_ok=True)

    manifest = {
        "pack": "V0.3 — Security Equipment",
        "blenderVersion": bpy.app.version_string,
        "paletteVersion": palette_data["schemaVersion"],
        "assets": {},
    }

    studio_tiles = []
    mood_tiles = []

    for name, builder_fn in ASSET_BUILDERS:
        # Pass 1: Clean canonical-slot untextured GLB export
        clear_scene()
        export_mats = build_materials(palette_data, preview_wear=False)
        obj, extra = builder_fn(export_mats)
        meta = measure_object_gltf(obj)
        meta.update(extra)

        glb_path = glb_dir / f"{name}.glb"
        export_glb(obj, glb_path)
        size_bytes = glb_path.stat().st_size
        meta["fileBytes"] = size_bytes
        meta["fileKb"] = round(size_bytes / 1024.0, 1)
        manifest["assets"][name] = meta
        print(
            f"[V0.3] Exported {name}.glb — {meta['triangles']} tris, {meta['fileKb']} KB, "
            f"dims={meta['dimensionsMeters']}, slots={len(meta['materialSlots'])}"
        )

        if args.copy_to:
            args.copy_to.mkdir(parents=True, exist_ok=True)
            shutil.copy2(glb_path, args.copy_to / f"{name}.glb")

        # Pass 2: Procedural micro-wear preview renders (Studio + Night Shift Mood)
        if not args.skip_renders:
            clear_scene()
            preview_mats = build_materials(palette_data, preview_wear=True)
            p_obj, _ = builder_fn(preview_mats)
            s_png = tiles_studio_dir / f"{name}.png"
            render_tile(p_obj, s_png, mode="studio", samples=args.samples)
            studio_tiles.append({"name": name, "png": s_png, "meta": meta, "kb": meta["fileKb"]})

            clear_scene()
            preview_mats = build_materials(palette_data, preview_wear=True)
            m_obj, _ = builder_fn(preview_mats)
            m_png = tiles_mood_dir / f"{name}.png"
            render_tile(m_obj, m_png, mode="nightshift", samples=args.samples)
            mood_tiles.append({"name": name, "png": m_png, "meta": meta, "kb": meta["fileKb"]})

    manifest_path = args.out / "v03_manifest.json"
    manifest_path.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    print(f"[V0.3] Wrote manifest to {manifest_path}")

    if not args.skip_renders:
        studio_sheet = args.out / "contact_sheet_studio.png"
        mood_sheet = args.out / "contact_sheet_nightshift.png"
        stitch_contact_sheet(
            studio_tiles,
            studio_sheet,
            f"NIGHT SHIFT - V0.3 Security Equipment (Studio 3-Point | Blender {bpy.app.version_string})",
        )
        stitch_contact_sheet(
            mood_tiles,
            mood_sheet,
            f"NIGHT SHIFT - V0.3 Security Equipment (Floor 14 Dark Flashlight Mood | Blender {bpy.app.version_string})",
        )
        print(f"[V0.3] Rendered contact sheets: {studio_sheet} & {mood_sheet}")


if __name__ == "__main__":
    main()
