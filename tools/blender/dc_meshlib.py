"""dc_meshlib.py — reusable Blender 3.6 stylized cartoony sculpting & Dinglecraft Int16 packer.

Converts Blender (Z-up, +Y forward) to Three.js (Y-up, -Z forward) via pure +90deg X rotation:
  three = (bx, bz, -by)   (det = +1, preserves counter-clockwise triangle winding!)

Exports compact articulated part dictionaries into JS (`VO_BL_DATA`) with:
  - n: vertex count (flat-split per triangle for razor-sharp cartoony facets)
  - p: Int16LE xyz * 1000, base64 (1 mm precision, +-32.7 m range)
  - i: Uint16LE triangle indices, base64
  - v: Uint8 palette index per vertex, base64
  - pal: [0xRRGGBB, ...]
  - role, piv (Three.js coords), em (bool), rage (bool), outline (float)
"""
import base64
import json
import math
import os
import struct
import warnings
import bpy
import bmesh
from mathutils import Vector, Matrix, Euler


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def ensure_collection(name):
    if name in bpy.data.collections:
        col = bpy.data.collections[name]
    else:
        col = bpy.data.collections.new(name)
        bpy.context.scene.collection.children.link(col)
    return col


def _link(obj, col):
    for c in list(obj.users_collection):
        c.objects.unlink(obj)
    col.objects.link(obj)


def _new_mesh_obj(name, bm, col, color=0xffffff):
    mesh = bpy.data.meshes.new(name)
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    _link(obj, col)
    # Assign flat face color metadata via vertex color attribute
    obj["dc_col"] = int(color)
    return obj


def _set_color(obj, color):
    obj["dc_col"] = int(color)


def bevel_obj(obj, width=0.04, segments=1):
    mod = obj.modifiers.new(name="Bevel", type='BEVEL')
    mod.width = width
    mod.segments = segments
    mod.limit_method = 'ANGLE'
    mod.angle_limit = math.radians(32)
    mod.use_clamp_overlap = True
    return obj


def make_box(name, size, loc, col, color=0xffffff, rot=(0, 0, 0), bevel=0.04, segs=1):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=Vector(size), verts=bm.verts)
    obj = _new_mesh_obj(name, bm, col, color)
    obj.location = Vector(loc)
    obj.rotation_euler = Euler(rot, 'XYZ')
    if bevel > 0:
        bevel_obj(obj, bevel, segs)
    return obj


def make_taper_box(name, sx0, sy0, sx1, sy1, height, loc, col, color=0xffffff, rot=(0, 0, 0), bevel=0.025, segs=1):
    """Tapered prism along local Z (bottom at -h/2, top at +h/2) — great for torsos, snouts, blades, tails, legs!"""
    bm = bmesh.new()
    hz = height * 0.5
    b = [
        bm.verts.new((-sx0 * 0.5, -sy0 * 0.5, -hz)),
        bm.verts.new(( sx0 * 0.5, -sy0 * 0.5, -hz)),
        bm.verts.new(( sx0 * 0.5,  sy0 * 0.5, -hz)),
        bm.verts.new((-sx0 * 0.5,  sy0 * 0.5, -hz)),
    ]
    t = [
        bm.verts.new((-sx1 * 0.5, -sy1 * 0.5,  hz)),
        bm.verts.new(( sx1 * 0.5, -sy1 * 0.5,  hz)),
        bm.verts.new(( sx1 * 0.5,  sy1 * 0.5,  hz)),
        bm.verts.new((-sx1 * 0.5,  sy1 * 0.5,  hz)),
    ]
    bm.faces.new((b[3], b[2], b[1], b[0]))
    bm.faces.new((t[0], t[1], t[2], t[3]))
    for k in range(4):
        kn = (k + 1) % 4
        bm.faces.new((b[k], b[kn], t[kn], t[k]))
    obj = _new_mesh_obj(name, bm, col, color)
    obj.location = Vector(loc)
    obj.rotation_euler = Euler(rot, 'XYZ')
    if bevel > 0:
        bevel_obj(obj, bevel, segs)
    return obj


def make_icosphere(name, radius, loc, col, color=0xffffff, scale=(1, 1, 1), subdiv=1, rot=(0, 0, 0)):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=subdiv, radius=radius)
    bmesh.ops.scale(bm, vec=Vector(scale), verts=bm.verts)
    obj = _new_mesh_obj(name, bm, col, color)
    obj.location = Vector(loc)
    obj.rotation_euler = Euler(rot, 'XYZ')
    return obj


def make_cylinder(name, r1, r2, depth, verts, loc, col, color=0xffffff, rot=(0, 0, 0), bevel=0.0):
    bm = bmesh.new()
    bmesh.ops.create_cone(
        bm, cap_ends=True, cap_tris=False, segments=verts,
        radius1=r1, radius2=r2, depth=depth
    )
    obj = _new_mesh_obj(name, bm, col, color)
    obj.location = Vector(loc)
    obj.rotation_euler = Euler(rot, 'XYZ')
    if bevel > 0:
        bevel_obj(obj, bevel, 1)
    return obj


def make_horn(name, pts_radii, segs, col, color=0xffffff):
    """Swept curved horn/tusk/tail along list of ((x,y,z), radius) points in Blender coords."""
    bm = bmesh.new()
    rings = []
    n = len(pts_radii)
    for idx, (pt, rad) in enumerate(pts_radii):
        p = Vector(pt)
        if idx == 0:
            tan = (Vector(pts_radii[1][0]) - p).normalized()
        elif idx == n - 1:
            tan = (p - Vector(pts_radii[-2][0])).normalized()
        else:
            tan = (Vector(pts_radii[idx + 1][0]) - Vector(pts_radii[idx - 1][0])).normalized()
        up = Vector((0, 0, 1)) if abs(tan.z) < 0.92 else Vector((1, 0, 0))
        side = tan.cross(up).normalized()
        up2 = side.cross(tan).normalized()
        ring = []
        for s in range(segs):
            a = s / segs * math.tau
            v = p + (side * math.cos(a) + up2 * math.sin(a)) * rad
            ring.append(bm.verts.new(v))
        rings.append(ring)
    for i in range(n - 1):
        r0, r1 = rings[i], rings[i + 1]
        for s in range(segs):
            sn = (s + 1) % segs
            bm.faces.new((r0[s], r0[sn], r1[sn], r1[s]))
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return _new_mesh_obj(name, bm, col, color)


def make_wing_membrane(name, pts, thickness, col, color=0xffffff):
    """Extruded flat polygon wing/feather/blade from 3D outline points."""
    bm = bmesh.new()
    v_top = [bm.verts.new(Vector(p)) for p in pts]
    f = bm.faces.new(v_top)
    if f.normal.length > 0 and f.normal.z < 0:
        bmesh.ops.reverse_faces(bm, faces=[f])
    ret = bmesh.ops.extrude_face_region(bm, geom=[f])
    ext_verts = [g for g in ret["geom"] if isinstance(g, bmesh.types.BMVert)]
    nrm = f.normal.normalized() if f.normal.length > 0 else Vector((0, 0, 1))
    bmesh.ops.translate(bm, verts=ext_verts, vec=-nrm * thickness)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return _new_mesh_obj(name, bm, col, color)


def make_torus(name, major_r, minor_r, maj_seg, min_seg, loc, col, color=0xffffff, rot=(0, 0, 0)):
    bm = bmesh.new()
    rings = []
    for i in range(maj_seg):
        a = i / maj_seg * math.tau
        ca, sa = math.cos(a), math.sin(a)
        center = Vector((ca * major_r, sa * major_r, 0))
        rad_dir = Vector((ca, sa, 0))
        ring = []
        for j in range(min_seg):
            b = j / min_seg * math.tau
            p = center + rad_dir * (math.cos(b) * minor_r) + Vector((0, 0, math.sin(b) * minor_r))
            ring.append(bm.verts.new(p))
        rings.append(ring)
    for i in range(maj_seg):
        inext = (i + 1) % maj_seg
        for j in range(min_seg):
            jnext = (j + 1) % min_seg
            bm.faces.new((rings[i][j], rings[inext][j], rings[inext][jnext], rings[i][jnext]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    obj = _new_mesh_obj(name, bm, col, color)
    obj.location = Vector(loc)
    obj.rotation_euler = Euler(rot, 'XYZ')
    return obj


def make_rock_boulder(name, size, loc, col, color=0xffffff, seed=1, bevel=0.08):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=2, radius=0.5)
    for idx, v in enumerate(bm.verts):
        h = math.sin(idx * 12.9898 + seed * 78.233) * 43758.5453
        f = 0.86 + (h - math.floor(h)) * 0.28
        v.co.x *= size[0] * f
        v.co.y *= size[1] * f
        v.co.z *= size[2] * f
    obj = _new_mesh_obj(name, bm, col, color)
    obj.location = Vector(loc)
    return obj


def _to_three(vec):
    """Blender (Z-up, +Y forward) -> Three.js (Y-up, -Z forward), det = +1."""
    return (vec[0], vec[2], -vec[1])


def turn_prop(objects, grip, angle, lift=0):
    """Turn a complete prop around its grip without moving its animation pivot."""
    center = Vector(grip)
    turn = Matrix.Rotation(-lift, 3, 'X') @ Matrix.Rotation(angle, 3, 'Z')
    for obj in objects:
        obj.location = center + turn @ (obj.location - center)
        obj.rotation_euler.rotate(turn)


def tag_part(objs, role="static", piv=(0, 0, 0), em=False, rage=False, outline=0.0):
    """Tag a list of Blender objects as belonging to one exported articulated part."""
    for o in objs:
        o["dc_role"] = role
        o["dc_piv"] = list(piv)
        o["dc_em"] = bool(em)
        o["dc_rage"] = bool(rage)
        o["dc_ol"] = float(outline)


def _apply_and_triangulate(obj):
    depsgraph = bpy.context.evaluated_depsgraph_get()
    eo = obj.evaluated_get(depsgraph)
    mesh = eo.to_mesh()
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.transform(bm, matrix=obj.matrix_world, verts=bm.verts)
    bmesh.ops.triangulate(bm, faces=bm.faces)
    eo.to_mesh_clear()
    return bm


def export_model(col, face_dir='-Z', ink=0x16111e, outline=0.045, shadow_r=0.55):
    """Pack all mesh objects in a collection grouped by (role, piv, em, rage, outline)."""
    groups = {}
    total_tris = 0
    for obj in col.objects:
        if obj.type != 'MESH':
            continue
        role = obj.get("dc_role", "body")
        piv_b = tuple(obj.get("dc_piv", [0.0, 0.0, 0.0]))
        em = bool(obj.get("dc_em", False))
        rage = bool(obj.get("dc_rage", False))
        ol = float(obj.get("dc_ol", outline if not em else 0.0))
        color = int(obj.get("dc_col", 0xffffff))
        key = (role, round(piv_b[0], 4), round(piv_b[1], 4), round(piv_b[2], 4), em, rage, round(ol, 4))
        groups.setdefault(key, []).append((obj, color))

    parts = []
    for (role, px, py, pz, em, rage, ol), items in groups.items():
        piv_t = _to_three((px, py, pz))
        pal = []
        pal_map = {}
        pos_i16 = []
        idxs = []
        vcol = []
        vc = 0
        for obj, color in items:
            if color not in pal_map:
                pal_map[color] = len(pal)
                pal.append(color)
            ci = pal_map[color]
            bm = _apply_and_triangulate(obj)
            if vc + 3 * len(bm.faces) > 65535:
                bm.free()
                raise ValueError(f"{col.name}/{role}: part exceeds 65535 vertices")
            collapsed = 0
            for f in bm.faces:
                triangle = []
                for v in f.verts:
                    tx, ty, tz = _to_three(v.co)
                    rx, ry, rz = tx - piv_t[0], ty - piv_t[1], tz - piv_t[2]
                    point = tuple(round(c * 1000) for c in (rx, ry, rz))
                    if any(abs(c) > 32767 for c in point):
                        bm.free()
                        raise ValueError(f"{col.name}/{role}/{obj.name}: vertex out of range {point}")
                    triangle.append(point)
                # Test the actual packed coordinates. Rounding can flatten a valid Blender face.
                a, b, c = triangle
                x, y, z = (b[i] - a[i] for i in range(3))
                u, v, w = (c[i] - a[i] for i in range(3))
                if y*w == z*v and z*u == x*w and x*v == y*u:
                    collapsed += 1
                for point in triangle:
                    pos_i16.extend(point)
                    vcol.append(ci)
                idxs.extend((vc, vc + 1, vc + 2))
                vc += 3
                total_tris += 1
            bm.free()
            if collapsed:
                warnings.warn(f"{col.name}/{role}/{obj.name}: {collapsed} zero-area triangles after packing")
        if vc == 0:
            continue
        p_b64 = base64.b64encode(struct.pack('<' + 'h' * len(pos_i16), *pos_i16)).decode('ascii')
        i_b64 = base64.b64encode(struct.pack('<' + 'H' * len(idxs), *idxs)).decode('ascii')
        v_b64 = base64.b64encode(bytes(vcol)).decode('ascii')
        parts.append({
            "role": role,
            "piv": [round(piv_t[0], 4), round(piv_t[1], 4), round(piv_t[2], 4)],
            "em": 1 if em else 0,
            "rage": 1 if rage else 0,
            "ol": ol,
            "n": vc,
            "pal": pal,
            "p": p_b64,
            "i": i_b64,
            "v": v_b64,
        })
    return {
        "face": face_dir,
        "ink": int(ink),
        "sr": round(float(shadow_r), 3),
        "tris": total_tris,
        "parts": parts,
    }


def apply_viewport_materials(col):
    """Give Blender objects clean vertex-color/solid Principled BSDF materials so Workbench renders match game colors."""
    cache = {}
    for obj in col.objects:
        if obj.type != 'MESH':
            continue
        c = int(obj.get("dc_col", 0xffffff))
        em = bool(obj.get("dc_em", False))
        key = (c, em)
        if key not in cache:
            mat = bpy.data.materials.new(name=f"dc_{c:06x}_{int(em)}")
            r = ((c >> 16) & 255) / 255.0
            g = ((c >> 8) & 255) / 255.0
            b = (c & 255) / 255.0
            mat.diffuse_color = (r, g, b, 1.0)
            mat.use_nodes = True
            bsdf = mat.node_tree.nodes.get("Principled BSDF")
            if bsdf:
                bsdf.inputs["Base Color"].default_value = (r, g, b, 1.0)
                if em and "Emission" in bsdf.inputs:
                    bsdf.inputs["Emission"].default_value = (r, g, b, 1.0)
                    if "Emission Strength" in bsdf.inputs:
                        bsdf.inputs["Emission Strength"].default_value = 1.6
            cache[key] = mat
        obj.data.materials.clear()
        obj.data.materials.append(cache[key])


def render_collection_preview(col, out_png, cam_dist=4.5, az_deg=35, el_deg=22, res=(512, 512)):
    """Render a fast crisp Workbench preview PNG (no GPU required, works 100% headless)."""
    scene = bpy.context.scene
    # Hide other collections
    for c in bpy.data.collections:
        c.hide_render = (c != col)
    # Compute bbox center
    mn = Vector((1e9, 1e9, 1e9))
    mx = Vector((-1e9, -1e9, -1e9))
    for o in col.objects:
        if o.type != 'MESH':
            continue
        for corner in o.bound_box:
            wc = o.matrix_world @ Vector(corner)
            mn.x, mn.y, mn.z = min(mn.x, wc.x), min(mn.y, wc.y), min(mn.z, wc.z)
            mx.x, mx.y, mx.z = max(mx.x, wc.x), max(mx.y, wc.y), max(mx.z, wc.z)
    center = (mn + mx) * 0.5
    span = max((mx - mn).length, 0.5)
    dist = span * 1.45 if cam_dist is None else max(cam_dist, span * 1.25)

    az = math.radians(az_deg)
    el = math.radians(el_deg)
    cam_pos = center + Vector((
        math.sin(az) * math.cos(el) * dist,
        math.cos(az) * math.cos(el) * dist,
        math.sin(el) * dist,
    ))
    cam_data = bpy.data.cameras.new("PreviewCam")
    cam_data.lens = 45
    cam = bpy.data.objects.new("PreviewCam", cam_data)
    scene.collection.objects.link(cam)
    cam.location = cam_pos
    direction = center - cam_pos
    cam.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
    scene.camera = cam

    scene.render.engine = 'BLENDER_WORKBENCH'
    scene.display.shading.light = 'STUDIO'
    scene.display.shading.color_type = 'MATERIAL'
    scene.display.shading.show_object_outline = True
    scene.display.shading.object_outline_color = (0.08, 0.05, 0.12)
    scene.display.shading.show_cavity = True
    scene.render.resolution_x = res[0]
    scene.render.resolution_y = res[1]
    scene.render.film_transparent = False
    scene.world = bpy.data.worlds.get("World") or bpy.data.worlds.new("World")
    scene.world.color = (0.22, 0.25, 0.34)
    scene.render.filepath = out_png
    bpy.ops.render.render(write_still=True)

    scene.collection.objects.unlink(cam)
    bpy.data.objects.remove(cam)
    bpy.data.cameras.remove(cam_data)
