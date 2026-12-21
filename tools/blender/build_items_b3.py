"""build_items_b3.py — Batch 3 Blender 3.6 sculpted cartoony 3D items (+12 models -> 44 total!).

Run:
  /Applications/Blender.app/Contents/MacOS/Blender --background --python tools/blender/build_items_b3.py

Opens out/blender/dinglecraft_models.blend, creates/rebuilds 12 hero & core item collections,
renders 512x512 Workbench previews to out/blender/renders/item_*.png, saves the .blend file,
and merges the 12 new models cleanly into src/visuals/v7_blender_data.js (preserving all 32
existing Hero Bosses, mobs, vehicles, and Batch 1/2 items untouched!).
"""
import json
import math
import os
import re
import sys
import bpy

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(SCRIPT_DIR, "..", ".."))
if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)
import dc_meshlib as ml

OUT_BLEND = os.path.join(REPO, "out", "blender", "dinglecraft_models.blend")
OUT_RENDERS = os.path.join(REPO, "out", "blender", "renders")
OUT_JS = os.path.join(REPO, "src", "visuals", "v7_blender_data.js")


def _reset_col(name):
    if name in bpy.data.collections:
        col = bpy.data.collections[name]
        for obj in list(col.objects):
            bpy.data.objects.remove(obj, do_unlink=True)
        return col
    return ml.ensure_collection(name)


def _make_hollow_bucket(name, liquid=None):
    import bmesh
    col = _reset_col(name)
    iron_l, iron_m, iron_d = 0xd4dae8, 0x9aa4b8, 0x5c6476
    # Single watertight hollowed lathe pail (12 sides, zero panel clipping or bottom gaps!)
    bm = bmesh.new()
    segs = 12
    prof = [(0.112, -0.115), (0.146, 0.115), (0.122, 0.115), (0.092, -0.088)]
    rings = []
    for r, z in prof:
        rings.append([bm.verts.new((math.cos(i / segs * math.tau) * r, math.sin(i / segs * math.tau) * r, z)) for i in range(segs)])
    for r_i in range(len(rings) - 1):
        ra, rb = rings[r_i], rings[r_i + 1]
        for i in range(segs):
            inext = (i + 1) % segs
            bm.faces.new((ra[i], ra[inext], rb[inext], rb[i]))
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    pail = ml._new_mesh_obj(f"{name}_pail", bm, col, iron_m)
    parts = [
        pail,
        ml.make_torus(f"{name}_rim", 0.138, 0.017, 14, 6, (0, 0, 0.114), col, iron_l),
        ml.make_torus(f"{name}_band", 0.122, 0.012, 14, 5, (0, 0, -0.025), col, iron_d),
    ]
    for sx in (-1, 1):
        parts.append(ml.make_box(f"{name}_lug{sx}", (0.035, 0.04, 0.048), (sx * 0.146, 0, 0.105), col, iron_d, bevel=0.008))
    parts.append(ml.make_horn(f"{name}_hdl", [
        ((-0.146, 0, 0.118), 0.014),
        ((-0.125, -0.04, 0.215), 0.013),
        ((0, -0.06, 0.248), 0.015),
        ((0.125, -0.04, 0.215), 0.013),
        ((0.146, 0, 0.118), 0.014),
    ], 5, col, iron_d))
    ml.tag_part(parts, role="body", piv=(0, 0, 0), outline=0.045)

    if liquid == "water":
        ml.tag_part([
            ml.make_cylinder(f"{name}_liq", 0.12, 0.12, 0.028, 12, (0, 0, 0.088), col, 0x2ca8ff),
            ml.make_icosphere(f"{name}_sp0", 0.026, (-0.04, -0.02, 0.102), col, 0xa8efff, scale=(1.1, 0.9, 0.45), subdiv=1),
            ml.make_icosphere(f"{name}_sp1", 0.019, (0.048, 0.028, 0.102), col, 0xd8f8ff, scale=(1.05, 0.95, 0.4), subdiv=1),
        ], role="core", piv=(0, 0, 0.09), em=True)
    elif liquid == "lava":
        ml.tag_part([
            ml.make_cylinder(f"{name}_liq", 0.12, 0.12, 0.03, 12, (0, 0, 0.088), col, 0xff5a1f),
            ml.make_icosphere(f"{name}_b0", 0.032, (-0.038, 0.022, 0.106), col, 0xffe066, subdiv=1),
            ml.make_icosphere(f"{name}_b1", 0.025, (0.045, -0.025, 0.104), col, 0xffae22, subdiv=1),
            ml.make_icosphere(f"{name}_b2", 0.02, (0.008, 0.048, 0.102), col, 0xfff4a0, subdiv=1),
        ], role="core", piv=(0, 0, 0.09), em=True)

    ml.apply_viewport_materials(col)
    return col


def build_jar_empty():
    col = _reset_col("jar_e")
    glass, neck, cork = 0xbef2ff, 0x86c8e0, 0xb88248
    parts = [
        ml.make_cylinder("je_body", 0.112, 0.118, 0.24, 14, (0, 0, -0.02), col, glass),
        ml.make_cylinder("je_shld", 0.118, 0.082, 0.06, 14, (0, 0, 0.12), col, glass),
        ml.make_torus("je_lip", 0.082, 0.017, 14, 6, (0, 0, 0.155), col, neck),
        ml.make_cylinder("je_cork", 0.064, 0.076, 0.075, 12, (0, 0, 0.19), col, cork),
    ]
    ml.tag_part(parts, role="body", piv=(0, 0, 0), outline=0.04)
    ml.apply_viewport_materials(col)
    return col


def _make_rod(name, reverse=False):
    col = _reset_col(name)
    wood = 0x7c3ae8 if reverse else 0x9c6634
    tip_c = 0x45e8ff if reverse else 0xd8a86a
    metal = 0xffd74a if reverse else 0xd0d6e4
    bob_t = 0x3ef0ff if reverse else 0xff3b32
    bob_b = 0xffe066 if reverse else 0xffffff
    parts = [
        ml.make_horn(f"{name}_shaft", [
            ((0, 0.14, -0.22), 0.026),
            ((0, 0.02, 0.0), 0.02),
            ((0, -0.14, 0.2), 0.014),
            ((0, -0.28, 0.34), 0.01),
        ], 6, col, wood),
        ml.make_cylinder(f"{name}_grip", 0.032, 0.028, 0.14, 8, (0, 0.1, -0.15), col, 0x3d2414 if not reverse else 0x2b184a, rot=(0.68, 0, 0)),
        ml.make_cylinder(f"{name}_reel", 0.048, 0.048, 0.052, 10, (0.042, 0.04, -0.04), col, metal, rot=(0, math.pi * 0.5, 0)),
        ml.make_box(f"{name}_crk", (0.045, 0.016, 0.06), (0.072, 0.04, -0.02), col, 0x2c2e38, bevel=0.005),
        ml.make_cylinder(f"{name}_line", 0.007, 0.007, 0.28, 5, (0, -0.28, 0.19), col, tip_c),
    ]
    ml.tag_part(parts, role="body", piv=(0, 0, 0), outline=0.04)
    bob = [
        ml.make_icosphere(f"{name}_bt", 0.042, (0, -0.28, 0.055), col, bob_t, scale=(1, 1, 0.9), subdiv=1),
        ml.make_icosphere(f"{name}_bb", 0.04, (0, -0.28, 0.025), col, bob_b, scale=(1, 1, 0.85), subdiv=1),
    ]
    ml.tag_part(bob, role="core", piv=(0, -0.28, 0.04), em=reverse)
    ml.apply_viewport_materials(col)
    return col


def build_apple():
    col = _reset_col("apple")
    red, stem, leaf = 0xe82e36, 0x6b4222, 0x4ad64a
    parts = [
        ml.make_icosphere("ap_l", 0.118, (-0.024, 0, -0.008), col, red, scale=(0.98, 0.98, 1.02), subdiv=2),
        ml.make_icosphere("ap_r", 0.118, (0.024, 0, -0.008), col, red, scale=(0.98, 0.98, 1.02), subdiv=2),
        ml.make_horn("ap_st", [((0, 0, 0.08), 0.017), ((0.022, -0.01, 0.175), 0.012)], 5, col, stem),
        ml.make_icosphere("ap_lf", 0.065, (0.068, -0.015, 0.14), col, leaf, scale=(1.25, 0.6, 0.32), subdiv=1, rot=(0.25, -0.45, 0.3)),
    ]
    ml.tag_part(parts, role="body", piv=(0, 0, 0), outline=0.045)
    ml.apply_viewport_materials(col)
    return col


def build_diamond():
    col = _reset_col("diamond")
    body = [
        ml.make_cylinder("di_top", 0.155, 0.095, 0.085, 8, (0, 0, 0.07), col, 0x42f0ff),
        ml.make_cylinder("di_bot", 0.012, 0.155, 0.175, 8, (0, 0, -0.06), col, 0x1cb2d8),
    ]
    ml.tag_part(body, role="body", piv=(0, 0, 0), outline=0.045)
    ml.tag_part([
        ml.make_cylinder("di_gl", 0.09, 0.09, 0.012, 8, (0, 0, 0.11), col, 0x9cf8ff),
    ], role="core", piv=(0, 0, 0.11), em=True)
    ml.apply_viewport_materials(col)
    return col


def _make_ingot(name, c_top, c_side):
    col = _reset_col(name)
    parts = [
        ml.make_taper_box(f"{name}_b", 0.32, 0.17, 0.24, 0.125, 0.11, (0, 0, 0), col, c_side, bevel=0.018),
        ml.make_box(f"{name}_t", (0.195, 0.088, 0.014), (0, 0, 0.05), col, c_top, bevel=0.004),
    ]
    ml.tag_part(parts, role="body", piv=(0, 0, 0), outline=0.045)
    ml.apply_viewport_materials(col)
    return col


def build_dscale():
    col = _reset_col("dscale")
    parts = [
        ml.make_icosphere("ds_p0", 0.145, (0, 0.012, 0.065), col, 0x6e1ea6, scale=(1.06, 0.4, 0.94), subdiv=1, rot=(0.2, 0, 0)),
        ml.make_icosphere("ds_p1", 0.132, (0, -0.008, -0.015), col, 0x9e34db, scale=(0.98, 0.38, 0.92), subdiv=1, rot=(0.24, 0, 0)),
        ml.make_icosphere("ds_p2", 0.11,  (0, -0.024, -0.082), col, 0xc952f5, scale=(0.92, 0.36, 0.9), subdiv=1, rot=(0.28, 0, 0)),
        ml.make_taper_box("ds_keel", 0.044, 0.044, 0.02, 0.032, 0.16, (0, -0.046, -0.05), col, 0x2e0f48, rot=(0.24, 0, 0), bevel=0.005),
    ]
    ml.tag_part(parts, role="body", piv=(0, 0, 0), outline=0.048)
    ml.tag_part([
        ml.make_icosphere("ds_gem", 0.042, (0, -0.062, 0.068), col, 0xff4fd8, scale=(0.82, 0.55, 1.2), subdiv=1, rot=(0.2, 0, 0)),
    ], role="core", piv=(0, -0.062, 0.068), em=True)
    ml.apply_viewport_materials(col)
    return col


def build_crystal():
    col = _reset_col("crystal")
    ml.tag_part([
        ml.make_cylinder("cr_m", 0.072, 0.012, 0.34, 6, (0, 0, 0.06), col, 0x9b4dff),
        ml.make_cylinder("cr_l", 0.048, 0.01, 0.21, 6, (-0.078, 0.015, 0.01), col, 0x45e2ff, rot=(0.14, -0.3, 0)),
        ml.make_cylinder("cr_r", 0.045, 0.01, 0.19, 6, (0.072, -0.012, 0.005), col, 0xff4fd8, rot=(-0.12, 0.28, 0)),
        ml.make_icosphere("cr_bs", 0.105, (0, 0, -0.105), col, 0x2c2240, scale=(1.35, 1.1, 0.65), subdiv=1),
    ], role="core", piv=(0, 0, 0), em=True)
    ml.apply_viewport_materials(col)
    return col


def main():
    os.makedirs(OUT_RENDERS, exist_ok=True)
    bpy.ops.wm.open_mainfile(filepath=OUT_BLEND)

    # Read existing JS payload so all 32 existing models (incl. Hero Bosses) stay 100% intact!
    with open(OUT_JS, 'r', encoding='utf-8') as f:
        raw = f.read()
    m = re.search(r'const VO_BL_DATA = (\{.*\});', raw, re.DOTALL)
    if not m:
        raise RuntimeError("Could not parse VO_BL_DATA in " + OUT_JS)
    data = json.loads(m.group(1))

    batch3 = [
        ("bucket",   lambda: _make_hollow_bucket("bucket", None),    '+Z', 0x202430, 0.045, 0.0),
        ("bucket_w", lambda: _make_hollow_bucket("bucket_w", "water"), '+Z', 0x162c3c, 0.045, 0.0),
        ("bucket_l", lambda: _make_hollow_bucket("bucket_l", "lava"),  '+Z', 0x2e140c, 0.045, 0.0),
        ("jar_e",    build_jar_empty,                                '+Z', 0x3b6e88, 0.04,  0.0),
        ("rod",      lambda: _make_rod("rod", False),                '+Z', 0x2b1a0c, 0.04,  0.0),
        ("rod_r",    lambda: _make_rod("rod_r", True),               '+Z', 0x241238, 0.04,  0.0),
        ("apple",    build_apple,                                    '+Z', 0x380c0c, 0.045, 0.0),
        ("diamond",  build_diamond,                                  '+Z', 0x0c3442, 0.045, 0.0),
        ("ingot_g",  lambda: _make_ingot("ingot_g", 0xfff08a, 0xffba1a), '+Z', 0x3d2808, 0.045, 0.0),
        ("ingot_i",  lambda: _make_ingot("ingot_i", 0xf2f6ff, 0x9aa4b8), '+Z', 0x222634, 0.045, 0.0),
        ("dscale",   build_dscale,                                   '+Z', 0x260c38, 0.048, 0.0),
        ("crystal",  build_crystal,                                  '+Z', 0x221038, 0.04,  0.0),
    ]

    for key, fn, face_dir, ink, ol, sr in batch3:
        col = fn()
        bpy.context.view_layer.update()
        entry = ml.export_model(col, face_dir=face_dir, ink=ink, outline=ol, shadow_r=sr)
        data[key] = entry
        print(f"  exported {key:10s}: {entry['tris']:5d} tris, {len(entry['parts']):2d} parts")
        ml.render_collection_preview(col, os.path.join(OUT_RENDERS, f"item_{key}.png"), cam_dist=None, az_deg=145, el_deg=24, res=(512, 512))

    for c in bpy.data.collections:
        c.hide_render = False
    bpy.ops.wm.save_as_mainfile(filepath=OUT_BLEND)

    total_tris = sum(v["tris"] for v in data.values())
    payload = json.dumps(data, separators=(',', ':'))
    header = (
        "/* ---- PART 58: v7_blender_data.js ---- */\n"
        "/* Generated by build_bosses_hero.py + build_items_b3.py (Blender 3.6.23). Do not edit by hand. */\n"
        f"/* {len(data)} sculpted cartoony models incl. HERO BOSS EDITION + ITEMS PACK, {total_tris} tris total. */\n"
        "const VO_BL_DATA = "
    )
    with open(OUT_JS, 'w', encoding='utf-8') as f:
        f.write(header + payload + ";\n")
    size_kb = os.path.getsize(OUT_JS) / 1024
    print(f"WROTE {OUT_JS} ({size_kb:.1f} KB, {total_tris} tris across {len(data)} models)")


if __name__ == "__main__":
    main()
