"""build_gadgets_items_b6.py — Batch 6 Blender 3.6 Pack (+22 models -> 93 total!).

Completes ALL 10 Dungeon Gadgets AND ALL 12 remaining Tier-1 Core Items:
  - 10 Dungeon Gadgets: gd_dj, gd_jet, gd_grap, gd_glide, gd_mag, gd_claw, gd_tramp, gd_blink, gd_grav, gd_pig
  - 12 Tier-1 Core Items: stick, coal, clayball, brick, gunpowder, string, bullet, shell, wheel, door, figurine, dsph

Run:
  /Applications/Blender.app/Contents/MacOS/Blender --background --python tools/blender/build_gadgets_items_b6.py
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


# =========================================================================
# 1. TEN DUNGEON GADGETS (aim +Y -> Three -Z)
# =========================================================================

def build_gd_dj():
    """Double-Jump Boots: chunky leather boots + glowing sky-blue wings & steel soles."""
    col = _reset_col("gd_dj")
    brn, sole, wing = 0x8f5628, 0xc8d0e0, 0x5ae2ff
    parts = []
    wings = []
    for sx in (-1, 1):
        parts.append(ml.make_box(f"dj_sh_{sx}", (0.14, 0.14, 0.22), (sx * 0.12, -0.02, 0.04), col, brn, bevel=0.02))
        parts.append(ml.make_box(f"dj_ft_{sx}", (0.15, 0.24, 0.10), (sx * 0.12,  0.03, -0.06), col, brn, bevel=0.02))
        parts.append(ml.make_box(f"dj_sl_{sx}", (0.16, 0.25, 0.04), (sx * 0.12,  0.03, -0.12), col, sole, bevel=0.008))
        wings.append(ml.make_taper_box(f"dj_wg_{sx}", 0.03, 0.10, 0.02, 0.18, 0.14, (sx * 0.21, -0.05, 0.08), col, wing, rot=(0.25, -sx * 0.35, 0), bevel=0.006))
    ml.tag_part(parts, role="body", piv=(0, 0, 0), outline=0.04)
    ml.tag_part(wings, role="core", piv=(0, 0, 0.08), em=True)
    ml.apply_viewport_materials(col)
    return col


def build_gd_jet():
    """Jetpack: twin beveled steel thrusters + red harness + glowing amber exhaust nozzles."""
    col = _reset_col("gd_jet")
    steel, dark, red, fire = 0x9aa4b8, 0x3a3e4c, 0xd83232, 0xff9a22
    parts = [
        ml.make_box("jp_bar", (0.28, 0.08, 0.18), (0, 0.02, 0.02), col, red, bevel=0.015),
    ]
    flames = []
    for sx in (-1, 1):
        parts.append(ml.make_cylinder(f"jp_tk_{sx}", 0.078, 0.078, 0.34, 10, (sx * 0.11, 0, 0.02), col, steel))
        parts.append(ml.make_icosphere(f"jp_cp_{sx}", 0.076, (sx * 0.11, 0, 0.19), col, dark, scale=(1, 1, 0.65), subdiv=1))
        parts.append(ml.make_cylinder(f"jp_nz_{sx}", 0.062, 0.042, 0.08, 8, (sx * 0.11, 0, -0.17), col, dark))
        flames.append(ml.make_cylinder(f"jp_fl_{sx}", 0.012, 0.048, 0.12, 6, (sx * 0.11, 0, -0.25), col, fire))
    ml.tag_part(parts, role="body", piv=(0, 0, 0), outline=0.04)
    ml.tag_part(flames, role="core", piv=(0, 0, -0.24), em=True)
    ml.apply_viewport_materials(col)
    return col


def build_gd_grap():
    """Grappling Anchor: heavy forged iron shank + curved twin flukes + brass top ring."""
    col = _reset_col("gd_grap")
    iron, gold = 0x5c6678, 0xffd74a
    parts = [
        ml.make_cylinder("gr_sh", 0.036, 0.032, 0.36, 8, (0, 0, 0.02), col, iron),
        ml.make_box("gr_cr", (0.24, 0.055, 0.055), (0, 0, 0.12), col, iron, bevel=0.012),
        ml.make_torus("gr_rg", 0.068, 0.02, 12, 6, (0, 0, 0.24), col, gold, rot=(math.pi * 0.5, 0, 0)),
        ml.make_box("gr_bs", (0.28, 0.07, 0.07), (0, 0, -0.14), col, iron, bevel=0.018),
    ]
    for sx in (-1, 1):
        parts.append(ml.make_taper_box(f"gr_fl_{sx}", 0.064, 0.058, 0.014, 0.025, 0.19, (sx * 0.135, 0, -0.075), col, 0x8a94a8, rot=(0, -sx * 0.36, 0), bevel=0.008))
    ml.tag_part(parts, role="body", piv=(0, 0, 0), outline=0.045)
    ml.apply_viewport_materials(col)
    return col


def build_gd_glide():
    """Hang Glider: sweeping red/orange delta wing + dark carbon frame & trapeze bar."""
    col = _reset_col("gd_glide")
    red, org, dark = 0xe84832, 0xff9228, 0x36343c
    parts = [
        ml.make_wing_membrane("gl_wL", [(0, 0.22, 0.06), (-0.42, -0.14, 0.02), (-0.14, -0.10, 0.06)], 0.032, col, red),
        ml.make_wing_membrane("gl_wR", [(0, 0.22, 0.06), ( 0.14, -0.10, 0.06), ( 0.42, -0.14, 0.02)], 0.032, col, red),
        ml.make_wing_membrane("gl_md", [(0, 0.22, 0.065), (-0.16, -0.10, 0.065), (0.16, -0.10, 0.065)], 0.034, col, org),
        ml.make_cylinder("gl_k", 0.02, 0.02, 0.34, 6, (0, 0.04, 0.03), col, dark, rot=(math.pi * 0.5, 0, 0)),
        ml.make_cylinder("gl_tL", 0.016, 0.016, 0.20, 6, (-0.06, 0.0, -0.06), col, dark, rot=(0,  0.32, 0)),
        ml.make_cylinder("gl_tR", 0.016, 0.016, 0.20, 6, ( 0.06, 0.0, -0.06), col, dark, rot=(0, -0.32, 0)),
        ml.make_cylinder("gl_tb", 0.018, 0.018, 0.22, 6, (0, 0.0, -0.15), col, dark, rot=(0, math.pi * 0.5, 0)),
    ]
    ml.tag_part(parts, role="body", piv=(0, 0, 0), outline=0.04)
    ml.apply_viewport_materials(col)
    return col


def build_gd_mag():
    """Loot Magnet: chunky red U-shaped horseshoe magnet with bright silver poles."""
    col = _reset_col("gd_mag")
    red, tip = 0xe82e36, 0xe8eef8
    parts = [
        ml.make_box("mg_tp", (0.28, 0.09, 0.09), (0, 0, 0.13), col, red, bevel=0.022),
    ]
    for sx in (-1, 1):
        parts.append(ml.make_box(f"mg_a_{sx}", (0.085, 0.09, 0.20), (sx * 0.098, 0, 0.01), col, red, bevel=0.018))
        parts.append(ml.make_box(f"mg_t_{sx}", (0.088, 0.092, 0.08), (sx * 0.098, 0, -0.11), col, tip, bevel=0.012))
    ml.tag_part(parts, role="body", piv=(0, 0, 0), outline=0.045)
    ml.apply_viewport_materials(col)
    return col


def build_gd_claw():
    """Climbing Claws: leather knuckle gauntlet + 3 curved steel claws."""
    col = _reset_col("gd_claw")
    lth, steel = 0x6b4624, 0xdce2ee
    parts = [
        ml.make_box("cl_gl", (0.26, 0.12, 0.11), (0, -0.04, -0.08), col, lth, bevel=0.022),
        ml.make_box("cl_bd", (0.28, 0.13, 0.04), (0, -0.04, -0.01), col, 0x3e2a18, bevel=0.008),
    ]
    for sx in (-0.085, 0.0, 0.085):
        parts.append(ml.make_taper_box(f"cl_t_{sx}", 0.036, 0.045, 0.01, 0.016, 0.24, (sx, 0.02, 0.09), col, steel, rot=(-0.38, 0, 0), bevel=0.006))
    ml.tag_part(parts, role="body", piv=(0, 0, 0), outline=0.045)
    ml.apply_viewport_materials(col)
    return col


def build_gd_tramp():
    """Pocket Trampoline: bright blue spring mat + yellow rim + 4 dark angled legs."""
    col = _reset_col("gd_tramp")
    blue, yel, dark = 0x3474f0, 0xffd74a, 0x262834
    parts = [
        ml.make_cylinder("tr_mt", 0.24, 0.24, 0.04, 14, (0, 0, 0.04), col, blue),
        ml.make_torus("tr_rm", 0.25, 0.032, 16, 6, (0, 0, 0.04), col, yel),
    ]
    for i in range(4):
        a = i * math.pi * 0.5 + math.pi * 0.25
        parts.append(ml.make_cylinder(f"tr_l{i}", 0.022, 0.024, 0.16, 6, (math.cos(a) * 0.21, math.sin(a) * 0.21, -0.05), col, dark))
    ml.tag_part(parts, role="body", piv=(0, 0, 0), outline=0.04)
    ml.apply_viewport_materials(col)
    return col


def build_gd_blink():
    """Blink Pearl: glowing cyan-violet teleport pearl inside a gold filigree ring."""
    col = _reset_col("gd_blink")
    ml.tag_part([
        ml.make_torus("bl_r1", 0.175, 0.018, 16, 6, (0, 0, 0), col, 0xffd74a, rot=(0.55, 0.3, 0)),
    ], role="body", piv=(0, 0, 0), outline=0.035)
    ml.tag_part([
        ml.make_icosphere("bl_orb", 0.125, (0, 0, 0), col, 0x4ae8ff, subdiv=2),
        ml.make_icosphere("bl_in",  0.065, (0, 0, 0), col, 0xe8fbff, subdiv=1),
    ], role="core", piv=(0, 0, 0), em=True)
    ml.apply_viewport_materials(col)
    return col


def build_gd_grav():
    """Anti-Gravity Belt: thick brown leather belt + glowing gold/cyan levitation buckle."""
    col = _reset_col("gd_grav")
    parts = [
        ml.make_torus("gv_bt", 0.20, 0.042, 16, 6, (0, 0, 0), col, 0x5a3a1c),
        ml.make_box("gv_bk", (0.14, 0.07, 0.12), (0, 0.21, 0), col, 0xffd74a, bevel=0.018),
    ]
    ml.tag_part(parts, role="body", piv=(0, 0, 0), outline=0.04)
    ml.tag_part([
        ml.make_icosphere("gv_gm", 0.045, (0, 0.25, 0), col, 0x45f0ff, subdiv=1),
    ], role="core", piv=(0, 0.24, 0), em=True)
    ml.apply_viewport_materials(col)
    return col


def build_gd_pig():
    """Pig Cannon: chunky dark iron hand-cannon with pink pig-snout muzzle & wood stock!"""
    col = _reset_col("gd_pig")
    iron, wood, pink, dark = 0x444858, 0x8f552a, 0xff9eb4, 0x1a1a24
    parts = [
        ml.make_box("pc_st", (0.12, 0.28, 0.12), (0, -0.18, -0.06), col, wood, rot=(-0.2, 0, 0), bevel=0.02),
        ml.make_cylinder("pc_br", 0.115, 0.13, 0.42, 12, (0, 0.10, 0.04), col, iron, rot=(math.pi * 0.5, 0, 0)),
        ml.make_torus("pc_rg", 0.125, 0.024, 12, 6, (0, 0.28, 0.04), col, pink, rot=(math.pi * 0.5, 0, 0)),
        ml.make_cylinder("pc_sn", 0.095, 0.095, 0.05, 10, (0, 0.32, 0.04), col, pink, rot=(math.pi * 0.5, 0, 0)),
        ml.make_box("pc_n1", (0.032, 0.03, 0.045), (-0.038, 0.345, 0.04), col, dark),
        ml.make_box("pc_n2", (0.032, 0.03, 0.045), ( 0.038, 0.345, 0.04), col, dark),
    ]
    ml.tag_part(parts, role="body", piv=(0, 0, 0), outline=0.045)
    ml.apply_viewport_materials(col)
    return col


# =========================================================================
# 2. TWELVE REMAINING TIER-1 CORE ITEMS (faces -Y -> +Z)
# =========================================================================

def build_stick():
    col = _reset_col("stick")
    parts = [
        ml.make_cylinder("st_m", 0.028, 0.022, 0.44, 7, (0, 0, 0), col, 0x9c6634, rot=(0, 0.65, 0)),
        ml.make_cylinder("st_t", 0.015, 0.010, 0.10, 6, (0.09, 0, 0.06), col, 0xb87e46, rot=(0, -0.45, 0)),
    ]
    ml.tag_part(parts, role="body", piv=(0, 0, 0), outline=0.04)
    ml.apply_viewport_materials(col)
    return col


def build_coal():
    col = _reset_col("coal")
    parts = [
        ml.make_icosphere("cl_1", 0.13, (-0.02, 0, 0), col, 0x2a2c36, scale=(1.15, 0.92, 0.88), subdiv=1),
        ml.make_icosphere("cl_2", 0.09, ( 0.07, -0.04, 0.04), col, 0x3e4250, scale=(0.95, 0.85, 0.9), subdiv=1),
    ]
    ml.tag_part(parts, role="body", piv=(0, 0, 0), outline=0.045)
    ml.apply_viewport_materials(col)
    return col


def build_clayball():
    col = _reset_col("clayball")
    ml.tag_part([
        ml.make_icosphere("cb_1", 0.135, (0, 0, 0), col, 0x96a6c0, scale=(1.05, 0.98, 0.95), subdiv=2),
    ], role="body", piv=(0, 0, 0), outline=0.045)
    ml.apply_viewport_materials(col)
    return col


def build_brick():
    col = _reset_col("brick")
    ml.tag_part([
        ml.make_box("br_1", (0.28, 0.15, 0.11), (0, 0, 0), col, 0xc4543a, bevel=0.018),
    ], role="body", piv=(0, 0, 0), outline=0.045)
    ml.apply_viewport_materials(col)
    return col


def build_gunpowder():
    col = _reset_col("gunpowder")
    parts = [
        ml.make_cylinder("gp_m", 0.17, 0.03, 0.16, 10, (0, 0, 0), col, 0x484a56),
        ml.make_icosphere("gp_g1", 0.038, (-0.07, -0.06, -0.05), col, 0x767a8a, subdiv=1),
        ml.make_icosphere("gp_g2", 0.034, ( 0.08, -0.04, -0.05), col, 0x2e303a, subdiv=1),
    ]
    ml.tag_part(parts, role="body", piv=(0, 0, 0), outline=0.045)
    ml.apply_viewport_materials(col)
    return col


def build_string():
    col = _reset_col("string")
    parts = [
        ml.make_torus("sg_1", 0.12, 0.036, 14, 6, (0, 0,  0.02), col, 0xf2f4ff),
        ml.make_torus("sg_2", 0.11, 0.032, 14, 6, (0, 0, -0.025), col, 0xd8deec, rot=(0.2, 0.15, 0)),
    ]
    ml.tag_part(parts, role="body", piv=(0, 0, 0), outline=0.04)
    ml.apply_viewport_materials(col)
    return col


def build_bullet():
    col = _reset_col("bullet")
    parts = [
        ml.make_cylinder("bu_cs", 0.055, 0.055, 0.18, 10, (0, 0, -0.04), col, 0xe8b22e),
        ml.make_cylinder("bu_rm", 0.062, 0.062, 0.024, 10, (0, 0, -0.13), col, 0xc48c1a),
        ml.make_cylinder("bu_tp", 0.052, 0.008, 0.11, 10, (0, 0,  0.105), col, 0xd4dae8),
    ]
    ml.tag_part(parts, role="body", piv=(0, 0, 0), outline=0.045)
    ml.apply_viewport_materials(col)
    return col


def build_shell():
    col = _reset_col("shell")
    parts = [
        ml.make_cylinder("sh_bd", 0.062, 0.062, 0.18, 10, (0, 0,  0.04), col, 0xd82e32),
        ml.make_cylinder("sh_br", 0.064, 0.064, 0.08, 10, (0, 0, -0.09), col, 0xf0ba2e),
        ml.make_cylinder("sh_rm", 0.072, 0.072, 0.022, 10, (0, 0, -0.13), col, 0xc48c1a),
    ]
    ml.tag_part(parts, role="body", piv=(0, 0, 0), outline=0.045)
    ml.apply_viewport_materials(col)
    return col


def build_wheel():
    col = _reset_col("wheel")
    parts = [
        ml.make_torus("wh_tr", 0.13, 0.055, 14, 7, (0, 0, 0), col, 0x1e2028, rot=(math.pi * 0.5, 0, 0)),
        ml.make_cylinder("wh_hb", 0.088, 0.088, 0.07, 10, (0, 0, 0), col, 0xdce2f0, rot=(math.pi * 0.5, 0, 0)),
        ml.make_cylinder("wh_cp", 0.036, 0.036, 0.085, 8, (0, 0, 0), col, 0x484c5c, rot=(math.pi * 0.5, 0, 0)),
    ]
    ml.tag_part(parts, role="body", piv=(0, 0, 0), outline=0.04)
    ml.apply_viewport_materials(col)
    return col


def build_door_item():
    col = _reset_col("door")
    parts = [
        ml.make_box("dr_bd", (0.22, 0.05, 0.36), (0, 0, 0), col, 0x9c6634, bevel=0.014),
        ml.make_box("dr_p1", (0.14, 0.06, 0.11), (0, 0,  0.085), col, 0x7a4c22, bevel=0.008),
        ml.make_box("dr_p2", (0.14, 0.06, 0.11), (0, 0, -0.085), col, 0x7a4c22, bevel=0.008),
        ml.make_icosphere("dr_kb", 0.024, (0.075, -0.035, 0), col, 0xffd74a, subdiv=1),
    ]
    ml.tag_part(parts, role="body", piv=(0, 0, 0), outline=0.04)
    ml.apply_viewport_materials(col)
    return col


def build_figurine():
    col = _reset_col("figurine")
    parts = [
        ml.make_cylinder("fg_bs", 0.13, 0.11, 0.06, 10, (0, 0, -0.14), col, 0x6b4222),
        ml.make_taper_box("fg_bd", 0.10, 0.08, 0.12, 0.09, 0.16, (0, 0, -0.03), col, 0xffcb2e, bevel=0.015),
        ml.make_icosphere("fg_hd", 0.075, (0, 0, 0.11), col, 0xffe866, subdiv=2),
    ]
    ml.tag_part(parts, role="body", piv=(0, 0, 0), outline=0.045)
    ml.apply_viewport_materials(col)
    return col


def build_dsph():
    """Disaster Sphere: swirling dark-violet orb with glowing magenta core rings."""
    col = _reset_col("dsph")
    ml.tag_part([
        ml.make_icosphere("ds_ob", 0.145, (0, 0, 0), col, 0x521c96, subdiv=2),
    ], role="body", piv=(0, 0, 0), outline=0.045)
    ml.tag_part([
        ml.make_torus("ds_r1", 0.168, 0.018, 16, 6, (0, 0, 0), col, 0xff4fd8, rot=(0.45, 0.25, 0)),
        ml.make_torus("ds_r2", 0.212, 0.016, 18, 6, (0, 0, 0), col, 0xfff08a, rot=(-0.55, 0.75, 0)),
    ], role="core", piv=(0, 0, 0), em=True)
    ml.apply_viewport_materials(col)
    return col


def main():
    os.makedirs(OUT_RENDERS, exist_ok=True)
    bpy.ops.wm.open_mainfile(filepath=OUT_BLEND)

    with open(OUT_JS, 'r', encoding='utf-8') as f:
        raw = f.read()
    m = re.search(r'const VO_BL_DATA = (\{.*\});', raw, re.DOTALL)
    if not m:
        raise RuntimeError("Could not parse VO_BL_DATA in " + OUT_JS)
    data = json.loads(m.group(1))

    batch6 = [
        # 10 Dungeon Gadgets
        ("gd_dj",     build_gd_dj,     '-Z', 0x26140a, 0.04,  0.0),
        ("gd_jet",    build_gd_jet,    '-Z', 0x1a1c26, 0.04,  0.0),
        ("gd_grap",   build_gd_grap,   '-Z', 0x1a1e28, 0.045, 0.0),
        ("gd_glide",  build_gd_glide,  '-Z', 0x2e120c, 0.04,  0.0),
        ("gd_mag",    build_gd_mag,    '-Z', 0x360c10, 0.045, 0.0),
        ("gd_claw",   build_gd_claw,   '-Z', 0x24160c, 0.045, 0.0),
        ("gd_tramp",  build_gd_tramp,  '-Z', 0x122244, 0.04,  0.0),
        ("gd_blink",  build_gd_blink,  '-Z', 0x123244, 0.035, 0.0),
        ("gd_grav",   build_gd_grav,   '-Z', 0x26180a, 0.04,  0.0),
        ("gd_pig",    build_gd_pig,    '-Z', 0x1e1824, 0.045, 0.0),
        # 12 Tier-1 Core Items
        ("stick",     build_stick,     '+Z', 0x2a180a, 0.04,  0.0),
        ("coal",      build_coal,      '+Z', 0x0e0f14, 0.045, 0.0),
        ("clayball",  build_clayball,  '+Z', 0x242c3c, 0.045, 0.0),
        ("brick",     build_brick,     '+Z', 0x38140c, 0.045, 0.0),
        ("gunpowder", build_gunpowder, '+Z', 0x161820, 0.045, 0.0),
        ("string",    build_string,    '+Z', 0x323646, 0.04,  0.0),
        ("bullet",    build_bullet,    '+Z', 0x2c2008, 0.045, 0.0),
        ("shell",     build_shell,     '+Z', 0x380c0c, 0.045, 0.0),
        ("wheel",     build_wheel,     '+Z', 0x0e0f14, 0.04,  0.0),
        ("door",      build_door_item, '+Z', 0x2a180a, 0.04,  0.0),
        ("figurine",  build_figurine,  '+Z', 0x382608, 0.045, 0.0),
        ("dsph",      build_dsph,      '+Z', 0x1e0834, 0.045, 0.0),
    ]

    for key, fn, face_dir, ink, ol, sr in batch6:
        col = fn()
        bpy.context.view_layer.update()
        entry = ml.export_model(col, face_dir=face_dir, ink=ink, outline=ol, shadow_r=sr)
        data[key] = entry
        print(f"  exported {key:10s}: {entry['tris']:5d} tris, {len(entry['parts']):2d} parts")
        az = 35 if face_dir == '-Z' else 145
        ml.render_collection_preview(col, os.path.join(OUT_RENDERS, f"b6_{key}.png"), cam_dist=None, az_deg=az, el_deg=22, res=(512, 512))

    for c in bpy.data.collections:
        c.hide_render = False
    bpy.ops.wm.save_as_mainfile(filepath=OUT_BLEND)

    total_tris = sum(v["tris"] for v in data.values())
    payload = json.dumps(data, separators=(',', ':'))
    header = (
        "/* ---- PART 58: v7_blender_data.js ---- */\n"
        "/* Generated by build_bosses_hero + b3 + b4 + b5 + b6 (Blender 3.6.23). Do not edit by hand. */\n"
        f"/* {len(data)} sculpted cartoony models (9 BOSSES + MOBS + VEHICLES + ALL CORE ITEMS/TOOLS/WEAPONS/GADGETS/HATS), {total_tris} tris total. */\n"
        "const VO_BL_DATA = "
    )
    with open(OUT_JS, 'w', encoding='utf-8') as f:
        f.write(header + payload + ";\n")
    size_kb = os.path.getsize(OUT_JS) / 1024
    print(f"WROTE {OUT_JS} ({size_kb:.1f} KB, {total_tris} tris across {len(data)} models)")


if __name__ == "__main__":
    main()
