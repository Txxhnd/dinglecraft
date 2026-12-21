"""build_quickwins_b4.py — Batch 4 Blender 3.6 Quick-Win Pack (+20 models -> 64 total!).

Upgrades 60+ in-game assets with 20 compact sculpted models:
  - 6 Store Hats: hat_tophat, hat_cone, hat_crown, hat_prop, hat_horns, hat_halo
  - 4 Core Tools (tinted across all 5 tiers = 20 tools!): tool_pick, tool_axe, tool_shovel, tool_sword
  - 5 Core Weapons (tinted across all 3 gun tiers + Bow = 13 weapons!): wpn_pistol, wpn_shotgun, wpn_smg, wpn_sniper, wpn_bow
  - 5 High-Impact Tier 1 Items/Projectiles: arrow, meat, fish, egg, skate

Run:
  /Applications/Blender.app/Contents/MacOS/Blender --background --python tools/blender/build_quickwins_b4.py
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
# 1. SIX STORE HATS (base z=0, grows +Z, front +Y -> Three -Z)
# =========================================================================

def build_hat_tophat():
    col = _reset_col("hat_tophat")
    parts = [
        ml.make_cylinder("th_brim", 0.36, 0.34, 0.055, 14, (0, 0, 0.028), col, 0x1e1a28),
        ml.make_cylinder("th_cyl",  0.22, 0.255, 0.44, 14, (0, 0, 0.265), col, 0x262134),
        ml.make_cylinder("th_band", 0.232, 0.238, 0.095, 14, (0, 0, 0.095), col, 0xd42a3a),
    ]
    ml.tag_part(parts, role="body", piv=(0, 0, 0), outline=0.04)
    ml.tag_part([
        ml.make_box("th_bkl", (0.11, 0.045, 0.095), (0, 0.232, 0.095), col, 0xffd74a, bevel=0.01),
    ], role="core", piv=(0, 0.23, 0.095), em=True)
    ml.apply_viewport_materials(col)
    return col


def build_hat_cone():
    col = _reset_col("hat_cone")
    parts = [
        ml.make_box("cn_base", (0.56, 0.56, 0.065), (0, 0, 0.032), col, 0x2a2c36, bevel=0.015),
        ml.make_cylinder("cn_b0", 0.24, 0.16, 0.18, 12, (0, 0, 0.15), col, 0xff761a),
        ml.make_cylinder("cn_b2", 0.10, 0.03, 0.16, 12, (0, 0, 0.44), col, 0xff761a),
    ]
    ml.tag_part(parts, role="body", piv=(0, 0, 0), outline=0.04)
    ml.tag_part([
        ml.make_cylinder("cn_ref", 0.162, 0.102, 0.125, 12, (0, 0, 0.3), col, 0xffffff),
    ], role="core", piv=(0, 0, 0.3), em=True)
    ml.apply_viewport_materials(col)
    return col


def build_hat_crown():
    col = _reset_col("hat_crown")
    gold, bright = 0xffcb2e, 0xffe866
    parts = [
        ml.make_cylinder("cr_band", 0.28, 0.30, 0.16, 12, (0, 0, 0.08), col, gold),
        ml.make_torus("cr_rim", 0.285, 0.028, 14, 6, (0, 0, 0.02), col, 0xd89a14),
    ]
    for i in range(6):
        a = i / 6 * math.tau + math.pi * 0.5
        h = 0.22 if i == 0 else 0.16
        parts.append(ml.make_cylinder(f"cr_sp{i}", 0.062, 0.012, h, 5, (math.cos(a) * 0.27, math.sin(a) * 0.27, 0.16 + h * 0.45), col, bright))
    ml.tag_part(parts, role="body", piv=(0, 0, 0), outline=0.04)
    gems = [
        ml.make_icosphere("cr_g0", 0.055, (0, 0.295, 0.095), col, 0xff2848, scale=(0.85, 0.55, 1.15), subdiv=1),
        ml.make_icosphere("cr_g1", 0.042, (-0.19, 0.22, 0.095), col, 0x4ae8ff, scale=(0.85, 0.65, 1.05), subdiv=1),
        ml.make_icosphere("cr_g2", 0.042, ( 0.19, 0.22, 0.095), col, 0x4ae8ff, scale=(0.85, 0.65, 1.05), subdiv=1),
    ]
    ml.tag_part(gems, role="core", piv=(0, 0.28, 0.095), em=True)
    ml.apply_viewport_materials(col)
    return col


def build_hat_prop():
    col = _reset_col("hat_prop")
    parts = [
        ml.make_icosphere("pr_cap", 0.28, (0, 0, 0.08), col, 0x2f76ec, scale=(1.02, 1.02, 0.68), subdiv=2),
        ml.make_torus("pr_rim", 0.275, 0.032, 14, 6, (0, 0, 0.02), col, 0xffd74a),
        ml.make_cylinder("pr_btn", 0.06, 0.04, 0.08, 8, (0, 0, 0.265), col, 0xffd74a),
        ml.make_cylinder("pr_pin", 0.022, 0.022, 0.10, 6, (0, 0, 0.32), col, 0xd0d6e4),
    ]
    ml.tag_part(parts, role="body", piv=(0, 0, 0), outline=0.04)
    # Separate spinning propeller child (role='spin' -> named 'hatspin' in loader!)
    sp_piv = (0, 0, 0.36)
    ml.tag_part([
        ml.make_box("pr_b1", (0.58, 0.09, 0.028), sp_piv, col, 0xff3b3b, rot=(0.18, 0, 0), bevel=0.008),
        ml.make_box("pr_b2", (0.09, 0.58, 0.028), sp_piv, col, 0xffe04a, rot=(0, 0.18, 0), bevel=0.008),
        ml.make_icosphere("pr_hub", 0.052, sp_piv, col, 0xffffff, subdiv=1),
    ], role="spin", piv=sp_piv, em=True)
    ml.apply_viewport_materials(col)
    return col


def build_hat_horns():
    col = _reset_col("hat_horns")
    body = [ml.make_torus("hn_band", 0.275, 0.028, 14, 6, (0, 0, 0.025), col, 0x221620)]
    tips = []
    for sx in (-1, 1):
        # 3 angled tapered cylinders per horn — guaranteed symmetric and twist-free!
        body.append(ml.make_cylinder(f"hn_{sx}_0", 0.066, 0.050, 0.16, 10, (sx * 0.24, 0.03, 0.10), col, 0x24141c, rot=(-0.18, sx * 0.52, 0)))
        body.append(ml.make_cylinder(f"hn_{sx}_1", 0.050, 0.033, 0.16, 10, (sx * 0.31, 0.06, 0.24), col, 0x2a1620, rot=(-0.22, sx * 0.30, 0)))
        body.append(ml.make_cylinder(f"hn_{sx}_2", 0.033, 0.014, 0.16, 10, (sx * 0.34, 0.10, 0.38), col, 0x361a24, rot=(-0.26, sx * 0.05, 0)))
        tips.append(ml.make_icosphere(f"hnt_{sx}", 0.024, (sx * 0.345, 0.12, 0.455), col, 0xff6e24, subdiv=1))
    ml.tag_part(body, role="body", piv=(0, 0, 0), outline=0.04)
    ml.tag_part(tips, role="core", piv=(0, 0, 0.45), em=True)
    ml.apply_viewport_materials(col)
    return col


def build_hat_halo():
    col = _reset_col("hat_halo")
    ml.tag_part([
        ml.make_torus("hh_in",  0.24, 0.034, 18, 6, (0, 0, 0.46), col, 0xffe84a),
        ml.make_torus("hh_out", 0.33, 0.018, 20, 6, (0, 0, 0.46), col, 0xfff8b0),
    ], role="core", piv=(0, 0, 0.46), em=True)
    ml.apply_viewport_materials(col)
    return col


# =========================================================================
# 2. FOUR CORE TOOLS (butt at z=0, grows +Z to 1.0, head role='tint'!)
# =========================================================================

def build_tool_pick():
    col = _reset_col("tool_pick")
    handle = [
        ml.make_cylinder("pk_h", 0.042, 0.038, 0.84, 8, (0, 0, 0.42), col, 0x8f5d32),
        ml.make_cylinder("pk_pom", 0.054, 0.046, 0.07, 8, (0, 0, 0.035), col, 0x5c381c),
        ml.make_box("pk_col", (0.10, 0.09, 0.09), (0, 0, 0.79), col, 0x5c381c, bevel=0.015),
    ]
    ml.tag_part(handle, role="body", piv=(0, 0, 0), outline=0.04)
    head = [
        ml.make_box("pk_mid", (0.16, 0.125, 0.13), (0, 0, 0.90), col, 0xe8ecf4, bevel=0.02),
    ]
    for sx in (-1, 1):
        head.append(ml.make_horn(f"pk_ar_{sx}", [
            ((sx * 0.06, 0, 0.91), 0.055),
            ((sx * 0.24, 0, 0.89), 0.046),
            ((sx * 0.40, 0, 0.80), 0.028),
            ((sx * 0.48, 0, 0.70), 0.008),
        ], 5, col, 0xf2f6ff))
    ml.tag_part(head, role="tint", piv=(0, 0, 0), outline=0.045)
    ml.apply_viewport_materials(col)
    return col


def build_tool_axe():
    col = _reset_col("tool_axe")
    handle = [
        ml.make_cylinder("ax_h", 0.044, 0.04, 0.88, 8, (0, 0, 0.44), col, 0x8f5d32),
        ml.make_cylinder("ax_pom", 0.055, 0.046, 0.07, 8, (0, 0, 0.035), col, 0x5c381c),
    ]
    ml.tag_part(handle, role="body", piv=(0, 0, 0), outline=0.04)
    head = [
        ml.make_box("ax_soc", (0.13, 0.11, 0.17), (0, 0, 0.84), col, 0xd8deec, bevel=0.02),
        ml.make_taper_box("ax_bl", 0.14, 0.085, 0.34, 0.028, 0.26, (-0.17, 0, 0.85), col, 0xf2f6ff, rot=(0, math.pi * 0.5, 0), bevel=0.015),
        ml.make_box("ax_bk", (0.10, 0.085, 0.11), (0.09, 0, 0.85), col, 0xc8d0e0, bevel=0.015),
    ]
    ml.tag_part(head, role="tint", piv=(0, 0, 0), outline=0.045)
    ml.apply_viewport_materials(col)
    return col


def build_tool_shovel():
    col = _reset_col("tool_shovel")
    handle = [
        ml.make_cylinder("sh_h", 0.04, 0.036, 0.70, 8, (0, 0, 0.37), col, 0x8f5d32),
        ml.make_box("sh_t", (0.18, 0.055, 0.055), (0, 0, 0.03), col, 0x6b4222, bevel=0.012),
    ]
    ml.tag_part(handle, role="body", piv=(0, 0, 0), outline=0.04)
    head = [
        ml.make_cylinder("sh_col", 0.055, 0.045, 0.10, 8, (0, 0, 0.72), col, 0xd4dae8),
        ml.make_taper_box("sh_sc", 0.24, 0.06, 0.15, 0.04, 0.28, (0, 0, 0.88), col, 0xf2f6ff, bevel=0.015),
    ]
    ml.tag_part(head, role="tint", piv=(0, 0, 0), outline=0.045)
    ml.apply_viewport_materials(col)
    return col


def build_tool_sword():
    col = _reset_col("tool_sword")
    hilt = [
        ml.make_cylinder("sw_g", 0.038, 0.034, 0.24, 8, (0, 0, 0.16), col, 0x6b4222),
        ml.make_icosphere("sw_p", 0.062, (0, 0, 0.04), col, 0xffd74a, subdiv=1),
        ml.make_box("sw_cr", (0.28, 0.085, 0.068), (0, 0, 0.30), col, 0xffc82e, bevel=0.016),
    ]
    ml.tag_part(hilt, role="body", piv=(0, 0, 0), outline=0.04)
    blade = [
        ml.make_taper_box("sw_b", 0.145, 0.046, 0.105, 0.034, 0.54, (0, 0, 0.59), col, 0xf2f6ff, bevel=0.006),
        ml.make_taper_box("sw_t", 0.105, 0.034, 0.012, 0.010, 0.17, (0, 0, 0.935), col, 0xffffff, bevel=0.005),
    ]
    ml.tag_part(blade, role="tint", piv=(0, 0, 0), outline=0.045)
    ml.apply_viewport_materials(col)
    return col


# =========================================================================
# 3. FIVE CORE WEAPONS (aims +Y in Blender -> -Z in Three.js!)
# =========================================================================

def build_wpn_pistol():
    col = _reset_col("wpn_pistol")
    grip = [
        ml.make_box("ps_gr", (0.11, 0.14, 0.24), (0, -0.10, -0.10), col, 0x3b2a22, rot=(-0.22, 0, 0), bevel=0.018),
        ml.make_box("ps_tr", (0.05, 0.14, 0.08), (0, 0.01, -0.04), col, 0x2a2c36, bevel=0.01),
    ]
    ml.tag_part(grip, role="body", piv=(0, 0, 0), outline=0.04)
    slide = [
        ml.make_box("ps_sl", (0.125, 0.42, 0.145), (0, 0.06, 0.06), col, 0xe8ecf4, bevel=0.022),
        ml.make_cylinder("ps_br", 0.042, 0.042, 0.10, 8, (0, 0.29, 0.065), col, 0x585e70, rot=(math.pi * 0.5, 0, 0)),
        ml.make_box("ps_st", (0.04, 0.05, 0.045), (0, 0.22, 0.145), col, 0xff5a22, bevel=0.008),
    ]
    ml.tag_part(slide, role="tint", piv=(0, 0, 0), outline=0.045)
    ml.apply_viewport_materials(col)
    return col


def build_wpn_shotgun():
    col = _reset_col("wpn_shotgun")
    wood = [
        ml.make_taper_box("sg_stk", 0.11, 0.15, 0.10, 0.10, 0.34, (0, -0.26, -0.04), col, 0x8f552a, rot=(math.pi * 0.46, 0, 0), bevel=0.018),
        ml.make_box("sg_pmp", (0.13, 0.24, 0.10), (0, 0.24, -0.01), col, 0x9c6030, bevel=0.018),
    ]
    ml.tag_part(wood, role="body", piv=(0, 0, 0), outline=0.04)
    metal = [
        ml.make_box("sg_rec", (0.125, 0.26, 0.14), (0, -0.01, 0.03), col, 0xe0e6f0, bevel=0.02),
        ml.make_cylinder("sg_b1", 0.042, 0.042, 0.52, 8, (-0.032, 0.34, 0.065), col, 0xf0f4ff, rot=(math.pi * 0.5, 0, 0)),
        ml.make_cylinder("sg_b2", 0.042, 0.042, 0.52, 8, ( 0.032, 0.34, 0.065), col, 0xf0f4ff, rot=(math.pi * 0.5, 0, 0)),
    ]
    ml.tag_part(metal, role="tint", piv=(0, 0, 0), outline=0.045)
    ml.apply_viewport_materials(col)
    return col


def build_wpn_smg():
    col = _reset_col("wpn_smg")
    dark = [
        ml.make_box("sm_gr", (0.10, 0.12, 0.22), (0, -0.14, -0.10), col, 0x2a2c36, rot=(-0.2, 0, 0), bevel=0.016),
        ml.make_box("sm_mg", (0.075, 0.10, 0.26), (0, 0.12, -0.14), col, 0x3a3e4c, rot=(0.18, 0, 0), bevel=0.012),
    ]
    ml.tag_part(dark, role="body", piv=(0, 0, 0), outline=0.04)
    body = [
        ml.make_box("sm_bd", (0.135, 0.46, 0.16), (0, 0.04, 0.05), col, 0xe8ecf4, bevel=0.022),
        ml.make_cylinder("sm_br", 0.038, 0.038, 0.18, 8, (0, 0.34, 0.055), col, 0x585e70, rot=(math.pi * 0.5, 0, 0)),
        ml.make_box("sm_st", (0.06, 0.16, 0.06), (0, 0.04, 0.155), col, 0x38d8ff, bevel=0.01),
    ]
    ml.tag_part(body, role="tint", piv=(0, 0, 0), outline=0.045)
    ml.apply_viewport_materials(col)
    return col


def build_wpn_sniper():
    col = _reset_col("wpn_sniper")
    stock = [
        ml.make_box("sn_stk", (0.11, 0.34, 0.14), (0, -0.32, -0.02), col, 0x4a5a3a, bevel=0.02),
        ml.make_box("sn_gr",  (0.09, 0.11, 0.20), (0, -0.12, -0.11), col, 0x2c2e38, rot=(-0.22, 0, 0), bevel=0.015),
        ml.make_cylinder("sn_scp", 0.052, 0.058, 0.32, 10, (0, 0.04, 0.165), col, 0x262834, rot=(math.pi * 0.5, 0, 0)),
    ]
    ml.tag_part(stock, role="body", piv=(0, 0, 0), outline=0.04)
    rifle = [
        ml.make_box("sn_rec", (0.12, 0.36, 0.13), (0, 0.04, 0.035), col, 0xe8ecf4, bevel=0.02),
        ml.make_cylinder("sn_br", 0.036, 0.032, 0.60, 8, (0, 0.50, 0.055), col, 0xf2f6ff, rot=(math.pi * 0.5, 0, 0)),
        ml.make_box("sn_mz", (0.08, 0.09, 0.08), (0, 0.80, 0.055), col, 0x444858, bevel=0.012),
    ]
    ml.tag_part(rifle, role="tint", piv=(0, 0, 0), outline=0.045)
    ml.tag_part([
        ml.make_cylinder("sn_ln", 0.046, 0.046, 0.02, 8, (0, 0.205, 0.165), col, 0x45f0ff, rot=(math.pi * 0.5, 0, 0)),
    ], role="core", piv=(0, 0.20, 0.165), em=True)
    ml.apply_viewport_materials(col)
    return col


def build_wpn_bow():
    """Chunky cartoony Crossbow (matches Dinglecraft's canonical Bow/Crossbow!)."""
    col = _reset_col("wpn_bow")
    wood = [
        ml.make_box("bw_stk", (0.11, 0.62, 0.11), (0, 0.04, 0.0), col, 0x8f552a, bevel=0.02),
        ml.make_box("bw_gr",  (0.09, 0.12, 0.20), (0, -0.14, -0.10), col, 0x5c361a, rot=(-0.22, 0, 0), bevel=0.016),
    ]
    for sx in (-1, 1):
        wood.append(ml.make_horn(f"bw_lm_{sx}", [
            ((sx * 0.05, 0.30, 0.04), 0.042),
            ((sx * 0.26, 0.26, 0.055), 0.036),
            ((sx * 0.44, 0.15, 0.068), 0.022),
        ], 6, col, 0xb8763e))
    ml.tag_part(wood, role="body", piv=(0, 0, 0), outline=0.045)
    # Drawn string sits cleanly ABOVE the stock at z=0.068, nocked directly onto bolt tail!
    str_b = [
        ml.make_cylinder("bw_sL", 0.012, 0.012, 0.46, 5, (-0.22, 0.075, 0.068), col, 0xf2f6ff, rot=(0, math.pi * 0.5, -0.34)),
        ml.make_cylinder("bw_sR", 0.012, 0.012, 0.46, 5, ( 0.22, 0.075, 0.068), col, 0xf2f6ff, rot=(0, math.pi * 0.5,  0.34)),
        ml.make_cylinder("bw_blt", 0.022, 0.022, 0.44, 6, (0, 0.22, 0.068), col, 0xd8a86a, rot=(math.pi * 0.5, 0, 0)),
        ml.make_cylinder("bw_tip", 0.05, 0.008, 0.12, 4, (0, 0.46, 0.068), col, 0x45f0ff, rot=(math.pi * 0.5, 0, 0)),
    ]
    ml.tag_part(str_b, role="core", piv=(0, 0.2, 0.06), em=False)
    ml.apply_viewport_materials(col)
    return col


# =========================================================================
# 4. FIVE HIGH-VISIBILITY TIER-1 ITEMS & PROJECTILES
# =========================================================================

def build_arrow():
    """Feathered 3D arrow (tip at -Y -> Three +Z!)."""
    col = _reset_col("arrow")
    parts = [
        ml.make_cylinder("ar_sh", 0.024, 0.024, 0.64, 6, (0, 0, 0), col, 0x9c6634, rot=(math.pi * 0.5, 0, 0)),
        ml.make_cylinder("ar_hd", 0.055, 0.006, 0.14, 4, (0, -0.37, 0), col, 0xdce2ee, rot=(-math.pi * 0.5, 0, 0)),
        ml.make_box("ar_f1", (0.14, 0.16, 0.02), (0, 0.26, 0), col, 0xffffff, bevel=0.004),
        ml.make_box("ar_f2", (0.02, 0.16, 0.14), (0, 0.26, 0), col, 0xff5252, bevel=0.004),
    ]
    ml.tag_part(parts, role="body", piv=(0, 0, 0), outline=0.035)
    ml.apply_viewport_materials(col)
    return col


def build_meat():
    """Cartoon bone-in ham/drumstick chop (role='tint' for pork/beef/steak/flesh!)."""
    col = _reset_col("meat")
    ml.tag_part([
        ml.make_icosphere("mt_m", 0.145, (-0.04, 0, 0), col, 0xf4f4f8, scale=(1.25, 0.82, 0.86), subdiv=2),
    ], role="tint", piv=(0, 0, 0), outline=0.045)
    ml.tag_part([
        ml.make_cylinder("mt_bs", 0.032, 0.032, 0.20, 8, (0.14, 0, 0), col, 0xfff4e0, rot=(0, math.pi * 0.5, 0)),
        ml.make_icosphere("mt_k1", 0.038, (0.24, 0,  0.026), col, 0xfff4e0, subdiv=1),
        ml.make_icosphere("mt_k2", 0.038, (0.24, 0, -0.026), col, 0xfff4e0, subdiv=1),
    ], role="body", piv=(0, 0, 0), outline=0.035)
    ml.apply_viewport_materials(col)
    return col


def build_fish():
    """Plump cartoony fish (role='tint' for Raw / Cooked!)."""
    col = _reset_col("fish")
    body = [
        ml.make_icosphere("fs_b", 0.15, (0.02, 0, 0), col, 0xf2f6ff, scale=(1.3, 0.45, 0.78), subdiv=2),
        ml.make_taper_box("fs_t", 0.05, 0.04, 0.14, 0.035, 0.14, (-0.21, 0, 0), col, 0xdce4f4, rot=(0, -math.pi * 0.5, 0), bevel=0.008),
        ml.make_taper_box("fs_d", 0.12, 0.035, 0.05, 0.025, 0.08, (0.0, 0, 0.115), col, 0xd0daec, bevel=0.006),
    ]
    ml.tag_part(body, role="tint", piv=(0, 0, 0), outline=0.045)
    ml.tag_part([
        ml.make_icosphere("fs_eL", 0.028, (0.14, -0.052, 0.025), col, 0x12121a, subdiv=1),
        ml.make_icosphere("fs_eR", 0.028, (0.14,  0.052, 0.025), col, 0x12121a, subdiv=1),
    ], role="core", piv=(0.14, 0, 0.025), em=True)
    ml.apply_viewport_materials(col)
    return col


def build_egg():
    """Banded cartoony adventure egg (role='tint' for DEGG, VEGG, Spawn Eggs!)."""
    col = _reset_col("egg")
    ml.tag_part([
        ml.make_icosphere("eg_b", 0.145, (0, 0, 0), col, 0xf2f4f8, scale=(0.92, 0.92, 1.24), subdiv=2),
    ], role="tint", piv=(0, 0, 0), outline=0.045)
    ml.tag_part([
        ml.make_torus("eg_band", 0.132, 0.018, 16, 6, (0, 0, 0.0), col, 0xffe066),
        ml.make_torus("eg_cap",  0.072, 0.015, 14, 6, (0, 0, 0.132), col, 0xffe066),
    ], role="core", piv=(0, 0, 0), em=True)
    ml.apply_viewport_materials(col)
    return col


def build_skate():
    """Kicktail cartoony skateboard (aims +Y -> -Z!)."""
    col = _reset_col("skate")
    parts = [
        ml.make_box("sk_dk", (0.28, 0.72, 0.045), (0, 0, 0.06), col, 0xff423b, bevel=0.018),
        ml.make_box("sk_gp", (0.24, 0.64, 0.012), (0, 0, 0.085), col, 0x262834, bevel=0.004),
        ml.make_box("sk_nf", (0.25, 0.12, 0.04),  (0,  0.39, 0.082), col, 0xff423b, rot=(0.35, 0, 0), bevel=0.014),
        ml.make_box("sk_nb", (0.25, 0.12, 0.04),  (0, -0.39, 0.082), col, 0xff423b, rot=(-0.35, 0, 0), bevel=0.014),
    ]
    for sy in (-0.24, 0.24):
        parts.append(ml.make_box(f"sk_ax_{sy}", (0.26, 0.05, 0.04), (0, sy, 0.02), col, 0xc8d0e0, bevel=0.008))
        for sx in (-0.145, 0.145):
            parts.append(ml.make_cylinder(f"sk_w_{sx}_{sy}", 0.052, 0.052, 0.048, 10, (sx, sy, 0.01), col, 0xffd74a, rot=(0, math.pi * 0.5, 0)))
    ml.tag_part(parts, role="body", piv=(0, 0, 0), outline=0.04)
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

    batch4 = [
        # 6 Store Hats
        ("hat_tophat", build_hat_tophat, '-Z', 0x120e1a, 0.04, 0.0),
        ("hat_cone",   build_hat_cone,   '-Z', 0x24140a, 0.04, 0.0),
        ("hat_crown",  build_hat_crown,  '-Z', 0x3b2608, 0.04, 0.0),
        ("hat_prop",   build_hat_prop,   '-Z', 0x122244, 0.04, 0.0),
        ("hat_horns",  build_hat_horns,  '-Z', 0x160a10, 0.04, 0.0),
        ("hat_halo",   build_hat_halo,   '-Z', 0x3b2e08, 0.0,  0.0),
        # 4 Core Tools (tintable across 5 tiers = 20 tools!)
        ("tool_pick",   build_tool_pick,   '+Z', 0x1c1410, 0.045, 0.0),
        ("tool_axe",    build_tool_axe,    '+Z', 0x1c1410, 0.045, 0.0),
        ("tool_shovel", build_tool_shovel, '+Z', 0x1c1410, 0.045, 0.0),
        ("tool_sword",  build_tool_sword,  '+Z', 0x181422, 0.045, 0.0),
        # 5 Core Weapons (tintable across 3 gun tiers + Bow!)
        ("wpn_pistol",  build_wpn_pistol,  '-Z', 0x161822, 0.045, 0.0),
        ("wpn_shotgun", build_wpn_shotgun, '-Z', 0x1e1410, 0.045, 0.0),
        ("wpn_smg",     build_wpn_smg,     '-Z', 0x161822, 0.045, 0.0),
        ("wpn_sniper",  build_wpn_sniper,  '-Z', 0x161c18, 0.045, 0.0),
        ("wpn_bow",     build_wpn_bow,     '-Z', 0x24140a, 0.045, 0.0),
        # 5 High-Impact Tier-1 Items & Projectiles
        ("arrow",       build_arrow,       '+Z', 0x24140a, 0.035, 0.0),
        ("meat",        build_meat,        '+Z', 0x381214, 0.045, 0.0),
        ("fish",        build_fish,        '+Z', 0x142838, 0.045, 0.0),
        ("egg",         build_egg,         '+Z', 0x241428, 0.045, 0.0),
        ("skate",       build_skate,       '-Z', 0x261014, 0.04,  0.0),
    ]

    for key, fn, face_dir, ink, ol, sr in batch4:
        col = fn()
        bpy.context.view_layer.update()
        entry = ml.export_model(col, face_dir=face_dir, ink=ink, outline=ol, shadow_r=sr)
        data[key] = entry
        print(f"  exported {key:12s}: {entry['tris']:5d} tris, {len(entry['parts']):2d} parts")
        az = 35 if face_dir == '-Z' else 145
        ml.render_collection_preview(col, os.path.join(OUT_RENDERS, f"b4_{key}.png"), cam_dist=None, az_deg=az, el_deg=22, res=(512, 512))

    for c in bpy.data.collections:
        c.hide_render = False
    bpy.ops.wm.save_as_mainfile(filepath=OUT_BLEND)

    total_tris = sum(v["tris"] for v in data.values())
    payload = json.dumps(data, separators=(',', ':'))
    header = (
        "/* ---- PART 58: v7_blender_data.js ---- */\n"
        "/* Generated by build_bosses_hero.py + build_items_b3.py + build_quickwins_b4.py (Blender 3.6.23). */\n"
        f"/* {len(data)} sculpted cartoony models (HERO BOSSES + ITEMS + TOOLS/WEAPONS/HATS), {total_tris} tris total. */\n"
        "const VO_BL_DATA = "
    )
    with open(OUT_JS, 'w', encoding='utf-8') as f:
        f.write(header + payload + ";\n")
    size_kb = os.path.getsize(OUT_JS) / 1024
    print(f"WROTE {OUT_JS} ({size_kb:.1f} KB, {total_tris} tris across {len(data)} models)")


if __name__ == "__main__":
    main()
