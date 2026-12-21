"""build_chars_b7.py — Batch 7 Blender 3.6 Hero Character Cast (+5 models -> 98 total!).

Sculpted cartoony character rigs facing +Y in Blender -> -Z in Three.js,
matching exact voPlayerModel / voBotModel pivots for hats, armor, tools, and wings:
  - char_dan     (3rd-person Dan: orange hoodie, collar, drawstrings, sneakers, hair tuft)
  - bot_brad     (BunkerBrad: olive tactical vest + pockets, steel helmet + glowing amber visor)
  - bot_creepah  (xx_lilcreepah_xx: stitched green creeper hoodie + glowing lime eyes & teeth)
  - bot_honeybee (honeybee_mc: striped bee sweater, bouncing antennae, translucent wings)
  - hand_dan     (1st-person sculpted orange hoodie sleeve, cuff, thumb & cartoon fist)

Run:
  /Applications/Blender.app/Contents/MacOS/Blender --background --python tools/blender/build_chars_b7.py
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


def _add_limbs(col, prefix, shirt, cuff, skin, pants, shoe, sole=0xfff6ea, arm_x=0.35):
    for sx, role in ((-1, "armL"), (1, "armR")):
        ap = (sx * arm_x, 0, 1.32)
        ao = [
            ml.make_taper_box(f"{prefix}_sl_{role}", 0.175, 0.175, 0.195, 0.195, 0.44, (sx * arm_x, 0, 1.10), col, shirt, bevel=0.025),
            ml.make_box(f"{prefix}_cf_{role}", (0.195, 0.195, 0.075), (sx * arm_x, 0, 0.85), col, cuff, bevel=0.015),
            ml.make_box(f"{prefix}_hd_{role}", (0.165, 0.165, 0.15), (sx * arm_x, 0.005, 0.74), col, skin, bevel=0.03),
        ]
        ml.tag_part(ao, role=role, piv=ap, outline=0.042)

    for sx, role in ((-1, "legL"), (1, "legR")):
        lp = (sx * 0.13, 0, 0.66)
        lo = [
            ml.make_taper_box(f"{prefix}_lg_{role}", 0.195, 0.195, 0.215, 0.215, 0.52, (sx * 0.13, 0, 0.40), col, pants, bevel=0.025),
            ml.make_box(f"{prefix}_sh_{role}", (0.225, 0.285, 0.115), (sx * 0.13, 0.035, 0.085), col, shoe, bevel=0.025),
            ml.make_box(f"{prefix}_so_{role}", (0.235, 0.295, 0.042), (sx * 0.13, 0.035, 0.021), col, sole, bevel=0.01),
        ]
        ml.tag_part(lo, role=role, piv=lp, outline=0.042)


# =========================================================================
# 1. CHAR_DAN — 3RD-PERSON DAN (orange hoodie, sneakers, hair tuft)
# =========================================================================
def build_char_dan():
    col = _reset_col("char_dan")
    skin, shirt, shirt_d, pants, shoe, hair = (
        0xf0be92, 0xe88a2e, 0xc46918, 0x363642, 0x262630, 0x4d3020
    )
    body = [
        ml.make_taper_box("dn_tr", 0.46, 0.26, 0.52, 0.29, 0.70, (0, 0, 1.01), col, shirt, bevel=0.035),
        ml.make_box("dn_pk", (0.34, 0.06, 0.20), (0, 0.145, 0.80), col, shirt_d, bevel=0.018),
        ml.make_torus("dn_cl", 0.22, 0.055, 14, 6, (0, -0.02, 1.35), col, shirt_d),
        ml.make_box("dn_hd_bk", (0.36, 0.12, 0.22), (0, -0.17, 1.24), col, shirt_d, bevel=0.03),
    ]
    for sx in (-0.09, 0.09):
        body.append(ml.make_cylinder(f"dn_dr_{sx}", 0.018, 0.018, 0.20, 6, (sx, 0.155, 1.21), col, 0xfff5e0))
    ml.tag_part(body, role="body", piv=(0, 0, 0), outline=0.042)

    hp = (0, 0, 1.62)
    head = [
        ml.make_box("dn_hd", (0.48, 0.48, 0.48), (0, 0, 1.62), col, skin, bevel=0.055),
        ml.make_box("dn_hr", (0.52, 0.52, 0.16), (0, -0.01, 1.82), col, hair, bevel=0.04),
        ml.make_box("dn_hb", (0.51, 0.18, 0.24), (0, -0.18, 1.68), col, hair, bevel=0.03),
        ml.make_box("dn_tf", (0.16, 0.16, 0.11), (-0.08, 0.08, 1.92), col, hair, rot=(0, -0.22, 0), bevel=0.025),
        ml.make_box("dn_sm", (0.13, 0.03, 0.035), (0, 0.245, 1.51), col, 0x7a4232),
    ]
    ml.tag_part(head, role="head", piv=hp, outline=0.042)

    _add_limbs(col, "dn", shirt, shirt_d, skin, pants, shoe)
    ml.apply_viewport_materials(col)
    return col


# =========================================================================
# 2. BOT_BRAD — BUNKERBRAD (olive tactical vest, steel helmet, amber visor)
# =========================================================================
def build_bot_brad():
    col = _reset_col("bot_brad")
    skin, shirt, vest, vest_d, pants, shoe, helm, amber = (
        0xe8b88f, 0x4f5d3a, 0x3b4826, 0x2a331b, 0x343a2e, 0x22241f, 0x43542a, 0xffbe2e
    )
    body = [
        ml.make_taper_box("br_tr", 0.46, 0.26, 0.52, 0.29, 0.70, (0, 0, 1.01), col, shirt, bevel=0.035),
        ml.make_box("br_vs", (0.48, 0.34, 0.38), (0, 0, 1.08), col, vest, bevel=0.03),
        ml.make_box("br_pL", (0.13, 0.07, 0.14), (-0.14, 0.18, 0.90), col, vest_d, bevel=0.015),
        ml.make_box("br_pR", (0.13, 0.07, 0.14), ( 0.14, 0.18, 0.90), col, vest_d, bevel=0.015),
    ]
    ml.tag_part(body, role="body", piv=(0, 0, 0), outline=0.042)

    hp = (0, 0, 1.62)
    head = [
        ml.make_box("br_hd", (0.48, 0.48, 0.48), (0, 0, 1.62), col, skin, bevel=0.055),
        ml.make_icosphere("br_hm", 0.355, (0, -0.01, 1.80), col, helm, scale=(1.04, 1.04, 0.68), subdiv=2),
        ml.make_torus("br_rm", 0.325, 0.038, 14, 6, (0, -0.01, 1.74), col, vest_d),
    ]
    ml.tag_part(head, role="head", piv=hp, outline=0.042)
    ml.tag_part([
        ml.make_box("br_vsr", (0.38, 0.08, 0.10), (0, 0.32, 1.76), col, amber, bevel=0.018),
    ], role="core", piv=hp, em=True)

    _add_limbs(col, "br", shirt, vest_d, skin, pants, shoe, sole=0x3a3d34)
    ml.apply_viewport_materials(col)
    return col


# =========================================================================
# 3. BOT_CREEPAH — XX_LILCREEPAH_XX (stitched green creeper hoodie)
# =========================================================================
def build_bot_creepah():
    col = _reset_col("bot_creepah")
    skin, shirt, hood, dark, pants, shoe, lime = (
        0xe8b88f, 0x3a8c36, 0x2c7828, 0x161a16, 0x2a3428, 0x1e1f24, 0xc8ff54
    )
    body = [
        ml.make_taper_box("cr_tr", 0.46, 0.26, 0.52, 0.29, 0.70, (0, 0, 1.01), col, shirt, bevel=0.035),
        ml.make_box("cr_pk", (0.34, 0.06, 0.20), (0, 0.145, 0.80), col, hood, bevel=0.018),
        ml.make_torus("cr_cl", 0.22, 0.052, 14, 6, (0, -0.02, 1.35), col, hood),
    ]
    ml.tag_part(body, role="body", piv=(0, 0, 0), outline=0.042)

    hp = (0, 0, 1.62)
    head = [
        ml.make_box("cr_hd", (0.48, 0.48, 0.48), (0, 0, 1.62), col, skin, bevel=0.055),
        ml.make_box("cr_h1", (0.55, 0.34, 0.55), (0, -0.11, 1.65), col, shirt, bevel=0.045),
        ml.make_box("cr_h2", (0.56, 0.56, 0.15), (0, 0, 1.87), col, shirt, bevel=0.04),
    ]
    ml.tag_part(head, role="head", piv=hp, outline=0.042)
    em = []
    for sx in (-0.11, 0.11):
        em.append(ml.make_box(f"cr_e_{sx}", (0.09, 0.05, 0.09), (sx, 0.28, 1.89), col, lime, bevel=0.01))
    for i in range(4):
        em.append(ml.make_box(f"cr_t_{i}", (0.055, 0.04, 0.05), (-0.09 + i * 0.06, 0.28, 1.79), col, 0xf8f8ea))
    ml.tag_part(em, role="core", piv=hp, em=True)

    _add_limbs(col, "cr", shirt, hood, skin, pants, shoe, sole=0x5ce052)
    ml.apply_viewport_materials(col)
    return col


# =========================================================================
# 4. BOT_HONEYBEE — HONEYBEE_MC (striped bee sweater, antennae, wings!)
# =========================================================================
def build_bot_honeybee():
    col = _reset_col("bot_honeybee")
    skin, yel, blk, pants, shoe, wing = (
        0xf0c8a0, 0xf2c12e, 0x24202a, 0x2b2832, 0x1f1d24, 0xd8f4ff
    )
    body = [
        ml.make_taper_box("hb_tr", 0.46, 0.26, 0.52, 0.29, 0.70, (0, 0, 1.01), col, yel, bevel=0.035),
        ml.make_box("hb_s1", (0.53, 0.31, 0.10), (0, 0, 0.84), col, blk, bevel=0.015),
        ml.make_box("hb_s2", (0.54, 0.31, 0.10), (0, 0, 1.08), col, blk, bevel=0.015),
        ml.make_box("hb_s3", (0.54, 0.31, 0.09), (0, 0, 1.29), col, blk, bevel=0.015),
    ]
    ml.tag_part(body, role="body", piv=(0, 0, 0), outline=0.042)

    hp = (0, 0, 1.62)
    head = [
        ml.make_box("hb_hd", (0.48, 0.48, 0.48), (0, 0, 1.62), col, skin, bevel=0.055),
        ml.make_box("hb_hr", (0.52, 0.52, 0.15), (0, -0.01, 1.82), col, blk, bevel=0.04),
    ]
    ml.tag_part(head, role="head", piv=hp, outline=0.042)

    # Bouncing antennae (antL, antR)
    for sx, role in ((-1, "antL"), (1, "antR")):
        ap = (sx * 0.13, 0, 1.88)
        ml.tag_part([
            ml.make_cylinder(f"hb_as_{role}", 0.022, 0.018, 0.26, 6, (sx * 0.13, 0, 2.01), col, blk),
        ], role=role, piv=ap, outline=0.03)
        ml.tag_part([
            ml.make_icosphere(f"hb_at_{role}", 0.062, (sx * 0.13, 0, 2.16), col, 0xffe44a, subdiv=1),
        ], role=role, piv=ap, em=True)

    # Fluttering bee wings (wingL, wingR)
    for sx, role in ((-1, "wingL"), (1, "wingR")):
        wp = (sx * 0.12, -0.16, 1.18)
        ml.tag_part([
            ml.make_icosphere(f"hb_wg_{role}", 0.24, (sx * 0.36, -0.20, 1.24), col, wing, scale=(1.15, 0.16, 0.62), subdiv=2),
        ], role=role, piv=wp, em=False, outline=0.0)

    _add_limbs(col, "hb", yel, blk, skin, pants, shoe, sole=0xffd74a)
    ml.apply_viewport_materials(col)
    return col


# =========================================================================
# 5. HAND_DAN — 1ST-PERSON SCULPTED ARM & FIST
# =========================================================================
def build_hand_dan():
    """1st-person Dan arm built cleanly collinear along +Y (sleeve -> cuff -> fist -> thumb)."""
    col = _reset_col("hand_dan")
    shirt, cuff, skin = 0xe88a2e, 0xc46918, 0xf0be92
    parts = [
        ml.make_box("hd_sl", (0.165, 0.36, 0.165), (0, -0.17, 0), col, shirt, bevel=0.025),
        ml.make_box("hd_cf", (0.180, 0.075, 0.180), (0, 0.02, 0), col, cuff, bevel=0.018),
        ml.make_box("hd_fs", (0.155, 0.165, 0.155), (0, 0.13, 0), col, skin, bevel=0.035),
        ml.make_box("hd_th", (0.058, 0.095, 0.068), (-0.088, 0.125, 0.032), col, skin, rot=(0, 0.28, 0), bevel=0.018),
    ]
    # Apply identical subtle 1P tilt to all 4 collinear parts!
    for o in parts:
        o.rotation_euler = (o.rotation_euler[0] - 0.20, o.rotation_euler[1], o.rotation_euler[2] + 0.18)
    ml.tag_part(parts, role="body", piv=(0, 0, 0), outline=0.042)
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

    batch7 = [
        ("char_dan",     build_char_dan,     '-Z', 0x261614, 0.042, 0.45),
        ("bot_brad",     build_bot_brad,     '-Z', 0x1a2214, 0.042, 0.45),
        ("bot_creepah",  build_bot_creepah,  '-Z', 0x122612, 0.042, 0.45),
        ("bot_honeybee", build_bot_honeybee, '-Z', 0x241c12, 0.042, 0.45),
        ("hand_dan",     build_hand_dan,     '-Z', 0x2b150c, 0.042, 0.0),
    ]

    for key, fn, face_dir, ink, ol, sr in batch7:
        col = fn()
        bpy.context.view_layer.update()
        entry = ml.export_model(col, face_dir=face_dir, ink=ink, outline=ol, shadow_r=sr)
        data[key] = entry
        print(f"  exported {key:14s}: {entry['tris']:5d} tris, {len(entry['parts']):2d} parts")
        ml.render_collection_preview(col, os.path.join(OUT_RENDERS, f"b7_{key}.png"), cam_dist=None, az_deg=35, el_deg=18, res=(512, 512))

    for c in bpy.data.collections:
        c.hide_render = False
    bpy.ops.wm.save_as_mainfile(filepath=OUT_BLEND)

    total_tris = sum(v["tris"] for v in data.values())
    payload = json.dumps(data, separators=(',', ':'))
    header = (
        "/* ---- PART 58: v7_blender_data.js ---- */\n"
        "/* Generated by build_bosses_hero + b3..b7 (Blender 3.6.23). Do not edit by hand. */\n"
        f"/* {len(data)} sculpted cartoony models (9 BOSSES + MOBS + PLAYER/BOTS + VEHICLES + ALL CORE ITEMS/TOOLS/WEAPONS/GADGETS/HATS), {total_tris} tris total. */\n"
        "const VO_BL_DATA = "
    )
    with open(OUT_JS, 'w', encoding='utf-8') as f:
        f.write(header + payload + ";\n")
    size_kb = os.path.getsize(OUT_JS) / 1024
    print(f"WROTE {OUT_JS} ({size_kb:.1f} KB, {total_tris} tris across {len(data)} models)")


if __name__ == "__main__":
    main()
