"""build_purg_gear_props_b9.py — Batch 9: Purgatory Gear (18 models covering all 30 Purgatory tools/weapons/gadgets)
+ Boss Stage Props & Hero Hog (7 models covering pghog, pgstation, pgcleat, pgbigone, pgspot, pgbundle, pgfinger).

Total: +25 sculpted cartoony Blender 3.6 models (116 -> 141 models).
Merges cleanly into out/blender/dinglecraft_models.blend and src/visuals/v7_blender_data.js.
"""
import json
import math
import os
import re
import sys
import bpy

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)
import dc_meshlib as ml

REPO = os.path.abspath(os.path.join(SCRIPT_DIR, "..", ".."))
OUT_BLEND = os.path.join(REPO, "out", "blender", "dinglecraft_models.blend")
OUT_JS = os.path.join(REPO, "src", "visuals", "v7_blender_data.js")
OUT_RENDERS = os.path.join(REPO, "out", "blender", "renders")


def _clean_col(name):
    if name in bpy.data.collections:
        col = bpy.data.collections[name]
        for obj in list(col.objects):
            bpy.data.objects.remove(obj, do_unlink=True)
        return col
    return ml.ensure_collection(name)


# ===========================================================================
# PART A — PURGATORY TOOLS & WEAPONS (Y-up in Three.js = Z-up in Blender)
# ===========================================================================

def build_pg_pick():
    col = _clean_col("pg_pick")
    # Tintable curved cartoon pickaxe (covers pg_floppy, pg_larppick, pg_hpick, pg_disco)
    shaft = [
        ml.make_cylinder("pgp_sh", 0.036, 0.042, 0.88, 8, (0, 0, 0.24), col, 0x26222c, bevel=0.008),
        ml.make_box("pgp_col", (0.14, 0.14, 0.14), (0, 0, 0.66), col, 0x545864, bevel=0.025),
    ]
    head = [
        ml.make_taper_box("pgp_hL", 0.11, 0.11, 0.04, 0.05, 0.42, (-0.23, 0, 0.62), col, 0xffffff, rot=(0, -math.pi / 2 - 0.24, 0), bevel=0.015),
        ml.make_taper_box("pgp_hR", 0.11, 0.11, 0.04, 0.05, 0.42, (0.23, 0, 0.62), col, 0xffffff, rot=(0, math.pi / 2 + 0.24, 0), bevel=0.015),
    ]
    ml.tag_part(shaft, role="static", piv=(0, 0, 0), outline=0.024)
    ml.tag_part(head, role="tint", piv=(0, 0, 0), outline=0.028)
    return col


def build_pg_shears():
    col = _clean_col("pg_shears")
    # Tintable crossed pinking shears / clippers / snips (blades cross cleanly at pivot z=0.30!)
    blades = [
        ml.make_taper_box("pgs_bL", 0.075, 0.028, 0.024, 0.018, 0.56, (-0.045, -0.012, 0.50), col, 0xd8dce4, rot=(0, -0.18, 0), bevel=0.005),
        ml.make_taper_box("pgs_bR", 0.075, 0.028, 0.024, 0.018, 0.56, (0.045,  0.012, 0.50), col, 0xd8dce4, rot=(0,  0.18, 0), bevel=0.005),
        ml.make_cylinder("pgs_piv", 0.048, 0.048, 0.075, 10, (0, 0, 0.30), col, 0x585e68, rot=(math.pi / 2, 0, 0)),
    ]
    handles = [
        ml.make_box("pgs_sL", (0.045, 0.036, 0.16), (-0.045, 0, 0.23), col, 0xffffff, rot=(0, 0.35, 0), bevel=0.008),
        ml.make_box("pgs_sR", (0.045, 0.036, 0.16), ( 0.045, 0, 0.23), col, 0xffffff, rot=(0, -0.35, 0), bevel=0.008),
        ml.make_torus("pgs_hL", 0.085, 0.026, 12, 6, (-0.10, 0, 0.12), col, 0xffffff, rot=(math.pi / 2, 0, 0)),
        ml.make_torus("pgs_hR", 0.085, 0.026, 12, 6, ( 0.10, 0, 0.12), col, 0xffffff, rot=(math.pi / 2, 0, 0)),
    ]
    ml.tag_part(blades, role="static", piv=(0, 0, 0), outline=0.022)
    ml.tag_part(handles, role="tint", piv=(0, 0, 0), outline=0.024)
    return col


def build_pg_scoop():
    col = _clean_col("pg_scoop")
    # Tintable cupped spade / felt scoop (pg_fscoop, pg_larpspade, pg_hscoop, pg_gscoop)
    shaft = [
        ml.make_cylinder("pgc_sh", 0.036, 0.040, 0.78, 8, (0, 0, 0.22), col, 0x24202a, bevel=0.008),
    ]
    blade = [
        ml.make_taper_box("pgc_bl", 0.34, 0.06, 0.24, 0.04, 0.42, (0, -0.02, 0.78), col, 0xffffff, bevel=0.018),
        ml.make_box("pgc_lip", (0.34, 0.10, 0.055), (0, -0.05, 0.60), col, 0xffffff, bevel=0.012),
    ]
    ml.tag_part(shaft, role="static", piv=(0, 0, 0), outline=0.024)
    ml.tag_part(blade, role="tint", piv=(0, 0, 0), outline=0.028)
    return col


def build_pg_slapper():
    col = _clean_col("pg_slapper")
    # Sock Slapper: striped sock puppet on stick with eyes & crimson jaw
    objs = [
        ml.make_cylinder("slp_st", 0.032, 0.036, 0.56, 8, (0, 0, 0.18), col, 0x1a1820),
        ml.make_taper_box("slp_hd", 0.22, 0.22, 0.24, 0.24, 0.40, (0, 0, 0.64), col, 0xeeeef4, bevel=0.045),
        ml.make_box("slp_r1", (0.25, 0.25, 0.05), (0, 0, 0.56), col, 0xd82020, bevel=0.01),
        ml.make_box("slp_r2", (0.25, 0.25, 0.05), (0, 0, 0.70), col, 0xd82020, bevel=0.01),
        ml.make_box("slp_jaw", (0.22, 0.18, 0.07), (0, -0.06, 0.48), col, 0xc41a3a, bevel=0.018),
        ml.make_icosphere("slp_eL", 0.042, (-0.065, -0.125, 0.76), col, 0x141418, subdiv=1),
        ml.make_icosphere("slp_eR", 0.042, (0.065, -0.125, 0.76), col, 0x141418, subdiv=1),
    ]
    ml.tag_part(objs, role="static", piv=(0, 0, 0), outline=0.026)
    return col


def build_pg_bat():
    col = _clean_col("pg_bat")
    # Foam LARP Bat: silver grip + chunky golden padded foam barrel
    objs = [
        ml.make_cylinder("bat_gr", 0.045, 0.042, 0.30, 8, (0, 0, 0.08), col, 0x9aa0aa, bevel=0.008),
        ml.make_cylinder("bat_pm", 0.062, 0.050, 0.06, 8, (0, 0, -0.07), col, 0x6a707a, bevel=0.01),
        ml.make_cylinder("bat_bd", 0.058, 0.115, 0.68, 10, (0, 0, 0.56), col, 0xd8b649, bevel=0.025),
        ml.make_icosphere("bat_tp", 0.112, (0, 0, 0.90), col, 0xd8b649, scale=(1, 1, 0.7), subdiv=2),
    ]
    ml.tag_part(objs, role="static", piv=(0, 0, 0), outline=0.028)
    return col


def build_pg_rapier():
    col = _clean_col("pg_rapier")
    # Coat-Hanger Rapier: continuous grip -> bolster -> twisted wire guard -> needle blade
    objs = [
        ml.make_cylinder("rap_gr", 0.038, 0.036, 0.30, 8, (0, 0, 0.08), col, 0x1a1822),
        ml.make_box("rap_blst", (0.10, 0.08, 0.06), (0, 0, 0.22), col, 0x8e949c, bevel=0.015),
        ml.make_torus("rap_gd", 0.12, 0.024, 12, 6, (0, 0, 0.22), col, 0x8e949c, rot=(math.pi / 2, 0, 0)),
        ml.make_taper_box("rap_bl", 0.048, 0.028, 0.012, 0.012, 0.92, (0, 0, 0.68), col, 0xd2d8e2, bevel=0.005),
    ]
    ml.tag_part(objs, role="static", piv=(0, 0, 0), outline=0.022)
    return col


def build_pg_stiletto():
    col = _clean_col("pg_stiletto")
    # Disco Stiletto: hot-pink sequin heel club with stiletto spike
    objs = [
        ml.make_cylinder("stl_hd", 0.036, 0.036, 0.62, 8, (0, 0, 0.28), col, 0xd8b07a, bevel=0.008),
        ml.make_taper_box("stl_sh", 0.17, 0.42, 0.15, 0.34, 0.14, (0, -0.06, 0.66), col, 0xb81a6e, bevel=0.03),
        ml.make_box("stl_str", (0.18, 0.12, 0.05), (0, -0.18, 0.74), col, 0xe44a9c, bevel=0.012),
        ml.make_cylinder("stl_spk", 0.014, 0.026, 0.30, 8, (0, 0.11, 0.50), col, 0x16161c),
        ml.make_icosphere("stl_gm", 0.038, (0, -0.22, 0.75), col, 0xffe45c, subdiv=1),
    ]
    ml.tag_part(objs, role="static", piv=(0, 0, 0), outline=0.026)
    return col


# ===========================================================================
# PART B — SIGNATURE PURGATORY GADGETS & SOUVENIRS
# ===========================================================================

def build_pg_gauntlet():
    col = _clean_col("pg_gauntlet")
    SKIN, CUFF, PEARL = 0xe8b9a0, 0x1a1820, 0xf6f2fa
    objs = [
        ml.make_box("gnt_plm", (0.30, 0.18, 0.28), (0, 0, 0.30), col, SKIN, bevel=0.04),
        ml.make_box("gnt_cuf", (0.33, 0.21, 0.10), (0, 0, 0.12), col, CUFF, bevel=0.02),
        ml.make_cylinder("gnt_th", 0.038, 0.034, 0.18, 8, (0.18, 0, 0.34), col, SKIN, rot=(0, 0.35, 0)),
    ]
    for i in range(4):
        fx = -0.11 + i * 0.073
        objs.append(ml.make_cylinder(f"gnt_f{i}", 0.034, 0.030, 0.22, 8, (fx, 0, 0.53), col, SKIN))
        objs.append(ml.make_box(f"gnt_n{i}", (0.048, 0.052, 0.04), (fx, -0.01, 0.65), col, 0x4a3424, bevel=0.008))
    for i in range(5):
        objs.append(ml.make_icosphere(f"gnt_p{i}", 0.024, (-0.12 + i * 0.06, -0.11, 0.12), col, PEARL, subdiv=1))
    ml.tag_part(objs, role="static", piv=(0, 0, 0), outline=0.026)
    return col


def build_pg_chopglove():
    col = _clean_col("pg_chopglove")
    # Tintable martial-arts glove (crimson for pg_chopglove, leather brown for pg_svglove)
    objs = [
        ml.make_box("cg_plm", (0.24, 0.15, 0.34), (0, 0, 0.50), col, 0xffffff, bevel=0.045),
        ml.make_box("cg_th", (0.10, 0.11, 0.18), (0.15, -0.02, 0.44), col, 0xffffff, rot=(0, 0.38, 0), bevel=0.028),
        ml.make_taper_box("cg_cuf", 0.18, 0.13, 0.21, 0.14, 0.34, (0, 0, 0.19), col, 0xffffff, bevel=0.025),
        ml.make_box("cg_trm", (0.21, 0.15, 0.06), (0, 0, 0.02), col, 0xe8d4b0, bevel=0.012),
    ]
    ml.tag_part(objs[:3], role="tint", piv=(0, 0, 0), outline=0.026)
    ml.tag_part(objs[3:], role="static", piv=(0, 0, 0), outline=0.022)
    return col


def build_pg_mitt():
    col = _clean_col("pg_mitt")
    # Diva's Sequined Oven Mitt
    objs = [
        ml.make_box("mt_bd", (0.32, 0.16, 0.38), (0, 0, 0.46), col, 0xf2a6c1, bevel=0.055),
        ml.make_box("mt_th", (0.12, 0.12, 0.18), (0.20, 0, 0.42), col, 0xf2a6c1, rot=(0, 0.3, 0), bevel=0.03),
        ml.make_box("mt_cf", (0.34, 0.18, 0.11), (0, 0, 0.22), col, 0xd886a6, bevel=0.025),
    ]
    for i in range(6):
        objs.append(ml.make_icosphere(f"mt_sq{i}", 0.024, (-0.10 + (i % 3) * 0.10, -0.09, 0.38 + (i // 3) * 0.14), col, 0xffe86a if i % 2 else 0xffffff, subdiv=1))
    ml.tag_part(objs, role="static", piv=(0, 0, 0), outline=0.028)
    return col


def build_pg_vmirror():
    col = _clean_col("pg_vmirror")
    # Vanity Mirror with glowing dressing-room bulbs
    frame = [
        ml.make_cylinder("vm_hd", 0.04, 0.035, 0.40, 8, (0, 0, 0.22), col, 0xf27ab0, bevel=0.008),
        ml.make_box("vm_fr", (0.44, 0.06, 0.48), (0, 0, 0.66), col, 0xffd36a, bevel=0.025),
        ml.make_box("vm_gl", (0.34, 0.07, 0.38), (0, -0.01, 0.66), col, 0xc8daf0, bevel=0.01),
    ]
    bulbs = []
    for x, z in ((-0.20, 0.88), (0, 0.90), (0.20, 0.88), (-0.22, 0.66), (0.22, 0.66), (-0.20, 0.44), (0.20, 0.44)):
        bulbs.append(ml.make_icosphere(f"vm_b{x}_{z}", 0.032, (x, -0.035, z), col, 0xfff6b0, subdiv=1))
    ml.tag_part(frame, role="static", piv=(0, 0, 0), outline=0.026)
    ml.tag_part(bulbs, role="em", piv=(0, 0, 0), em=True, outline=0.0)
    return col


def build_pg_fly():
    col = _clean_col("pg_fly")
    # Felt Fly projectile/item (wings embedded cleanly into back!)
    objs = [
        ml.make_icosphere("fly_bd", 0.125, (0, 0, 0.40), col, 0x2e7a18, scale=(0.88, 1.15, 0.80), subdiv=2),
        ml.make_icosphere("fly_wL", 0.11, (-0.11, 0.02, 0.46), col, 0xdcefff, scale=(1.15, 0.65, 0.16), rot=(0, -0.22, 0), subdiv=1),
        ml.make_icosphere("fly_wR", 0.11, ( 0.11, 0.02, 0.46), col, 0xdcefff, scale=(1.15, 0.65, 0.16), rot=(0,  0.22, 0), subdiv=1),
        ml.make_icosphere("fly_eL", 0.042, (-0.055, -0.11, 0.44), col, 0xf6f6f0, subdiv=1),
        ml.make_icosphere("fly_eR", 0.042, ( 0.055, -0.11, 0.44), col, 0xf6f6f0, subdiv=1),
        ml.make_icosphere("fly_pL", 0.020, (-0.055, -0.145, 0.44), col, 0x111116, subdiv=1),
        ml.make_icosphere("fly_pR", 0.020, ( 0.055, -0.145, 0.44), col, 0x111116, subdiv=1),
    ]
    ml.tag_part(objs, role="static", piv=(0, 0, 0), outline=0.022)
    return col


def build_pg_pie():
    col = _clean_col("pg_pie")
    # Cream Pie in tin pan
    objs = [
        ml.make_cylinder("pie_tn", 0.18, 0.21, 0.06, 12, (0, 0, 0.30), col, 0xb8bec8, bevel=0.01),
        ml.make_cylinder("pie_cr", 0.19, 0.19, 0.05, 12, (0, 0, 0.35), col, 0xd8a654, bevel=0.015),
        ml.make_icosphere("pie_wh", 0.17, (0, 0, 0.40), col, 0xfff8de, scale=(1.0, 1.0, 0.58), subdiv=2),
        ml.make_icosphere("pie_tp", 0.065, (0, 0, 0.50), col, 0xffffff, scale=(0.9, 0.9, 1.15), subdiv=1),
    ]
    ml.tag_part(objs, role="static", piv=(0, 0, 0), outline=0.026)
    return col


def build_pg_charge():
    col = _clean_col("pg_charge")
    # Stage Charge pack with green felt band, googly eye & glowing fuse
    base = [
        ml.make_box("chg_bd", (0.26, 0.16, 0.22), (0, 0, 0.35), col, 0xc81e1e, bevel=0.03),
        ml.make_box("chg_bn", (0.28, 0.18, 0.06), (0, 0, 0.32), col, 0x4ca82b, bevel=0.012),
        ml.make_icosphere("chg_ew", 0.036, (-0.06, -0.09, 0.40), col, 0xf6f6f0, subdiv=1),
        ml.make_icosphere("chg_ep", 0.018, (-0.06, -0.12, 0.40), col, 0x111116, subdiv=1),
        ml.make_cylinder("chg_fz", 0.015, 0.015, 0.12, 6, (0.06, 0, 0.50), col, 0x7a5c3a),
    ]
    spark = [ml.make_icosphere("chg_sp", 0.038, (0.06, 0, 0.58), col, 0xff5a1a, subdiv=1)]
    ml.tag_part(base, role="static", piv=(0, 0, 0), outline=0.026)
    ml.tag_part(spark, role="em", piv=(0, 0, 0), em=True, outline=0.0)
    return col


def build_pg_plunger():
    col = _clean_col("pg_plunger")
    # Detonator Plunger (tintable trim for pg_plunger wood vs pg_svplunger gold!)
    base = [
        ml.make_box("plg_bx", (0.36, 0.26, 0.24), (0, 0, 0.25), col, 0x6a4424, bevel=0.03),
        ml.make_box("plg_bd", (0.14, 0.03, 0.06), (0, -0.14, 0.25), col, 0xc81e1e, bevel=0.008),
        ml.make_cylinder("plg_rd", 0.026, 0.026, 0.34, 8, (0, 0, 0.54), col, 0x8e949c),
        ml.make_cylinder("plg_th", 0.034, 0.034, 0.32, 8, (0, 0, 0.72), col, 0x1a1820, rot=(0, math.pi / 2, 0), bevel=0.008),
    ]
    trim = [ml.make_box("plg_tr", (0.38, 0.28, 0.05), (0, 0, 0.38), col, 0xffffff, bevel=0.012)]
    ml.tag_part(base, role="static", piv=(0, 0, 0), outline=0.026)
    ml.tag_part(trim, role="tint", piv=(0, 0, 0), outline=0.022)
    return col


def build_pg_stapler():
    col = _clean_col("pg_stapler")
    # Industrial Stapler
    objs = [
        ml.make_box("stp_bd", (0.13, 0.48, 0.16), (0, 0, 0.48), col, 0x5c6878, bevel=0.025),
        ml.make_box("stp_tp", (0.13, 0.50, 0.05), (0, 0, 0.58), col, 0x8a96a6, bevel=0.012),
        ml.make_box("stp_gr", (0.11, 0.13, 0.28), (0, 0.12, 0.28), col, 0x262a32, bevel=0.02),
        ml.make_box("stp_tr", (0.11, 0.20, 0.08), (0, -0.06, 0.37), col, 0xd82020, bevel=0.015),
    ]
    ml.tag_part(objs, role="static", piv=(0, 0, 0), outline=0.024)
    return col


def build_pg_svfrog():
    col = _clean_col("pg_svfrog")
    # Souvenir Frog hand puppet
    objs = [
        ml.make_icosphere("svf_hd", 0.20, (0, 0, 0.34), col, 0x5a9a3a, scale=(1.02, 0.95, 0.78), subdiv=2),
        ml.make_box("svf_jw", (0.34, 0.30, 0.07), (0, -0.03, 0.20), col, 0x3e7a2a, bevel=0.02),
        ml.make_icosphere("svf_eL", 0.065, (-0.10, -0.10, 0.50), col, 0xf6f6f0, subdiv=1),
        ml.make_icosphere("svf_eR", 0.065, (0.10, -0.10, 0.50), col, 0xf6f6f0, subdiv=1),
        ml.make_icosphere("svf_pL", 0.032, (-0.10, -0.15, 0.50), col, 0x111116, subdiv=1),
        ml.make_icosphere("svf_pR", 0.032, (0.10, -0.15, 0.50), col, 0x111116, subdiv=1),
    ]
    ml.tag_part(objs, role="static", piv=(0, 0, 0), outline=0.026)
    return col


def build_pg_boa():
    col = _clean_col("pg_boa")
    # Diva's Feather Boa (fluffy swirling pink puffs)
    objs = []
    for i in range(8):
        a = i * 0.85
        objs.append(ml.make_icosphere(f"boa_{i}", 0.085, (math.sin(a) * 0.11, math.cos(a) * 0.06, 0.12 + i * 0.085), col, 0xf27ab0 if i % 2 else 0xffbedc, subdiv=1))
    ml.tag_part(objs, role="static", piv=(0, 0, 0), outline=0.024)
    return col


def build_pg_pearls():
    col = _clean_col("pg_pearls")
    # Glossy Pearl Necklace loop threaded on a connecting cord
    objs = [
        ml.make_torus("prl_cd", 0.17, 0.018, 16, 6, (0, 0, 0.44), col, 0xd8d2e0, rot=(math.pi / 2, 0, 0)),
    ]
    for i in range(12):
        a = i / 12.0 * math.tau
        objs.append(ml.make_icosphere(f"prl_{i}", 0.050, (math.cos(a) * 0.17, 0, 0.44 + math.sin(a) * 0.17), col, 0xf6f2fa, subdiv=1))
    ml.tag_part(objs, role="static", piv=(0, 0, 0), outline=0.018)
    return col


# ===========================================================================
# PART C — PURGATORY BOSS STAGE PROPS & HERO HOG (facing -Y = +Z Three.js)
# ===========================================================================

def build_pghog():
    col = _clean_col("pghog")
    # The Hero Hog: standing brown boar with tusks, spiky crest & red superhero cape!
    HIDE, DK, SNOUT, TUSK, CAPE = 0x6c4c3a, 0x4c3428, 0x9c6c5c, 0xf4ecd4, 0xd02828
    objs = [
        ml.make_taper_box("hg_bd", 0.44, 0.30, 0.48, 0.32, 0.62, (0, 0, 0.85), col, HIDE, bevel=0.05),
        ml.make_taper_box("hg_lL", 0.15, 0.17, 0.17, 0.18, 0.54, (-0.13, 0, 0.28), col, DK, bevel=0.03),
        ml.make_taper_box("hg_lR", 0.15, 0.17, 0.17, 0.18, 0.54, (0.13, 0, 0.28), col, DK, bevel=0.03),
        ml.make_taper_box("hg_aL", 0.13, 0.15, 0.14, 0.15, 0.48, (-0.275, 0, 0.86), col, HIDE, bevel=0.025),
        ml.make_taper_box("hg_aR", 0.13, 0.15, 0.14, 0.15, 0.48, (0.275, 0, 0.86), col, HIDE, bevel=0.025),
        ml.make_taper_box("hg_cp", 0.58, 0.05, 0.48, 0.05, 0.68, (0, 0.20, 0.80), col, CAPE, rot=(0.14, 0, 0), bevel=0.015),
        ml.make_box("hg_cl", (0.50, 0.14, 0.07), (0, 0.12, 1.15), col, CAPE, bevel=0.015),
        ml.make_box("hg_hd", (0.38, 0.36, 0.34), (0, 0, 1.32), col, HIDE, bevel=0.055),
        ml.make_box("hg_sn", (0.22, 0.14, 0.14), (0, -0.22, 1.24), col, SNOUT, bevel=0.03),
        ml.make_box("hg_cr", (0.09, 0.34, 0.11), (0, 0.02, 1.52), col, DK, bevel=0.02),
        ml.make_icosphere("hg_eL", 0.038, (-0.09, -0.18, 1.38), col, 0x141418, subdiv=1),
        ml.make_icosphere("hg_eR", 0.038, (0.09, -0.18, 1.38), col, 0x141418, subdiv=1),
        ml.make_taper_box("hg_tL", 0.045, 0.045, 0.015, 0.015, 0.14, (-0.11, -0.28, 1.28), col, TUSK, rot=(0, -0.35, 0), bevel=0.006),
        ml.make_taper_box("hg_tR", 0.045, 0.045, 0.015, 0.015, 0.14, (0.11, -0.28, 1.28), col, TUSK, rot=(0, 0.35, 0), bevel=0.006),
    ]
    ml.tag_part(objs, role="body", piv=(0, 0, 0), outline=0.036)
    return col


def build_pgstation():
    col = _clean_col("pgstation")
    # TNT Plunger Station with animated handle pivot
    base = [
        ml.make_box("st_bx", (0.62, 0.52, 0.42), (0, 0, 0.21), col, 0x7c1e1e, bevel=0.035),
        ml.make_box("st_tp", (0.54, 0.44, 0.07), (0, 0, 0.45), col, 0x9a9ca6, bevel=0.015),
    ]
    handle = [
        ml.make_cylinder("st_rd", 0.04, 0.04, 0.60, 8, (0, 0, 0.75), col, 0x9a9ca6),
        ml.make_cylinder("st_hd", 0.055, 0.055, 0.72, 8, (0, 0, 1.07), col, 0x6e4c2a, rot=(0, math.pi / 2, 0), bevel=0.012),
    ]
    ml.tag_part(base, role="base", piv=(0, 0, 0), outline=0.034)
    ml.tag_part(handle, role="handle", piv=(0, 0, 0.45), outline=0.028)
    return col


def build_pgcleat():
    col = _clean_col("pgcleat")
    # Dual-mode Stage Lever (lever + arm) & Lamp Cleat (cleat)
    lever = [ml.make_box("cl_lb", (0.32, 0.32, 0.25), (0, 0, 0.125), col, 0x3a3a42, bevel=0.03)]
    arm = [
        ml.make_cylinder("cl_ar", 0.035, 0.035, 0.55, 8, (0, 0, 0.52), col, 0x545660),
        ml.make_icosphere("cl_kn", 0.10, (0, 0, 0.83), col, 0xd42222, subdiv=2),
    ]
    cleat = [
        ml.make_box("cl_cb", (0.14, 0.14, 0.30), (0, 0, 0.15), col, 0x7c5c34, bevel=0.02),
        ml.make_taper_box("cl_ch", 0.12, 0.14, 0.08, 0.10, 0.54, (0, 0, 0.31), col, 0x7c5c34, rot=(0, math.pi / 2, 0), bevel=0.02),
        ml.make_torus("cl_rp", 0.10, 0.035, 10, 6, (0.08, 0, 0.36), col, 0xdcc890, rot=(math.pi / 2, 0, 0)),
    ]
    ml.tag_part(lever, role="lever", piv=(0, 0, 0), outline=0.028)
    ml.tag_part(arm, role="arm", piv=(0, 0, 0.25), outline=0.026)
    ml.tag_part(cleat, role="cleat", piv=(0, 0, 0), outline=0.028)
    return col


def build_pgbigone():
    col = _clean_col("pgbigone")
    # The Big One: colossal spherical cartoon bomb with iron cap & sizzling fuse!
    body = [
        ml.make_icosphere("bo_sp", 1.38, (0, 0, 1.36), col, 0x16161c, subdiv=2),
        ml.make_cylinder("bo_cp", 0.36, 0.42, 0.38, 10, (0, 0, 2.72), col, 0x32323c, bevel=0.03),
        ml.make_icosphere("bo_sk", 0.32, (-0.42, -1.32, 1.62), col, 0xf4f1e6, scale=(0.95, 0.25, 0.95), subdiv=1),
    ]
    fuse = [
        ml.make_cylinder("bo_fz1", 0.06, 0.055, 0.36, 8, (0.04, 0, 3.06), col, 0x766240, rot=(0, 0.24, 0)),
        ml.make_cylinder("bo_fz2", 0.055, 0.045, 0.32, 8, (0.16, 0, 3.34), col, 0x766240, rot=(0, 0.52, 0)),
        ml.make_icosphere("bo_sp2", 0.14, (0.26, 0, 3.48), col, 0xff7a1a, subdiv=1),
    ]
    ml.tag_part(body, role="body", piv=(0, 0, 0), outline=0.055)
    ml.tag_part(fuse[:2], role="fuse", piv=(0, 0, 2.90), outline=0.025)
    ml.tag_part(fuse[2:], role="fuse_em", piv=(0, 0, 2.90), em=True, outline=0.0)
    return col


def build_pgspot():
    col = _clean_col("pgspot")
    # Theater Followspot (yoke + tilting spotlight can + glowing lens)
    yoke = [
        ml.make_box("sp_bs", (0.44, 0.44, 0.08), (0, 0, 0.04), col, 0x26262e, bevel=0.015),
        ml.make_box("sp_yL", (0.08, 0.10, 0.38), (-0.26, 0, 0.24), col, 0x2a2a34, bevel=0.015),
        ml.make_box("sp_yR", (0.08, 0.10, 0.38), (0.26, 0, 0.24), col, 0x2a2a34, bevel=0.015),
    ]
    can = [
        ml.make_cylinder("sp_cn", 0.24, 0.26, 0.80, 12, (0, 0, 0.40), col, 0x26262e, rot=(math.pi / 2, 0, 0), bevel=0.025),
    ]
    lens = [
        ml.make_cylinder("sp_ln", 0.21, 0.21, 0.06, 12, (0, -0.41, 0.40), col, 0xfff4c8, rot=(math.pi / 2, 0, 0)),
    ]
    ml.tag_part(yoke, role="yoke", piv=(0, 0, 0), outline=0.026)
    ml.tag_part(can, role="can", piv=(0, 0, 0.40), outline=0.028)
    ml.tag_part(lens, role="can_em", piv=(0, 0, 0.40), em=True, outline=0.0)
    return col


def build_pgbundle():
    col = _clean_col("pgbundle")
    # Dynamite Bundle: 5 tied red sticks of TNT + sparking fuse
    base = [
        ml.make_box("bn_st1", (0.34, 0.34, 0.05), (0, 0, 0.22), col, 0x1a1820, bevel=0.01),
        ml.make_box("bn_st2", (0.34, 0.34, 0.05), (0, 0, 0.44), col, 0x1a1820, bevel=0.01),
        ml.make_cylinder("bn_fz", 0.02, 0.02, 0.22, 6, (0, 0, 0.66), col, 0x7a6240),
    ]
    for x, y in ((0, 0), (-0.11, -0.09), (0.11, -0.09), (-0.11, 0.09), (0.11, 0.09)):
        base.append(ml.make_cylinder(f"bn_d{x}_{y}", 0.065, 0.065, 0.56, 8, (x, y, 0.32), col, 0xcc2020, bevel=0.01))
    spark = [ml.make_icosphere("bn_sp", 0.06, (0, 0, 0.78), col, 0xff8a22, subdiv=1)]
    ml.tag_part(base, role="body", piv=(0, 0, 0), outline=0.028)
    ml.tag_part(spark, role="em", piv=(0, 0, 0), em=True, outline=0.0)
    return col


def build_pgfinger():
    col = _clean_col("pgfinger")
    # Giant Stage Finger with fingernail & knuckle creases
    objs = [
        ml.make_cylinder("fg_sh", 0.41, 0.36, 1.27, 12, (0, 0, 0.635), col, 0xe8b9a0, bevel=0.04),
        ml.make_icosphere("fg_tp", 0.36, (0, 0, 1.27), col, 0xe8b9a0, scale=(1.0, 1.0, 0.635), subdiv=2),
        ml.make_box("fg_nl", (0.44, 0.12, 0.32), (0, 0.34, 1.21), col, 0xdccbb4, bevel=0.03),
        ml.make_torus("fg_kn", 0.40, 0.045, 12, 6, (0, 0, 0.88), col, 0xcc9a82),
    ]
    ml.tag_part(objs, role="body", piv=(0, 0, 0), outline=0.042)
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

    batch9 = [
        # Purgatory Tools & Weapons
        ("pg_pick",      build_pg_pick,      '-Z', 0x1a1824, 0.026, 0.30),
        ("pg_shears",    build_pg_shears,    '-Z', 0x1c1c24, 0.024, 0.28),
        ("pg_scoop",     build_pg_scoop,     '-Z', 0x1a1824, 0.026, 0.28),
        ("pg_slapper",   build_pg_slapper,   '-Z', 0x2a141c, 0.026, 0.28),
        ("pg_bat",       build_pg_bat,       '-Z', 0x2c2210, 0.028, 0.28),
        ("pg_rapier",    build_pg_rapier,    '-Z', 0x1c1e26, 0.022, 0.26),
        ("pg_stiletto",  build_pg_stiletto,  '-Z', 0x2c1020, 0.026, 0.28),
        # Signature Purgatory Gadgets & Souvenirs
        ("pg_gauntlet",  build_pg_gauntlet,  '-Z', 0x2e1c16, 0.026, 0.28),
        ("pg_chopglove", build_pg_chopglove, '-Z', 0x2c1414, 0.026, 0.28),
        ("pg_mitt",      build_pg_mitt,      '-Z', 0x341626, 0.028, 0.28),
        ("pg_vmirror",   build_pg_vmirror,   '-Z', 0x322610, 0.026, 0.30),
        ("pg_fly",       build_pg_fly,       '-Z', 0x142810, 0.022, 0.22),
        ("pg_pie",       build_pg_pie,       '-Z', 0x2e2414, 0.026, 0.26),
        ("pg_charge",    build_pg_charge,    '-Z', 0x2e1212, 0.026, 0.26),
        ("pg_plunger",   build_pg_plunger,   '-Z', 0x281c10, 0.026, 0.28),
        ("pg_stapler",   build_pg_stapler,   '-Z', 0x181c24, 0.024, 0.26),
        ("pg_svfrog",    build_pg_svfrog,    '-Z', 0x142812, 0.026, 0.26),
        ("pg_boa",       build_pg_boa,       '-Z', 0x361628, 0.024, 0.26),
        ("pg_pearls",    build_pg_pearls,    '-Z', 0x24202a, 0.018, 0.24),
        # Boss Stage Props & Hero Hog
        ("pghog",        build_pghog,        '+Z', 0x281814, 0.036, 0.44),
        ("pgstation",    build_pgstation,    '+Z', 0x2a1010, 0.034, 0.45),
        ("pgcleat",      build_pgcleat,      '+Z', 0x1c1a20, 0.028, 0.35),
        ("pgbigone",     build_pgbigone,     '+Z', 0x0c0c12, 0.055, 1.30),
        ("pgspot",       build_pgspot,       '+Z', 0x14141a, 0.028, 0.40),
        ("pgbundle",     build_pgbundle,     '+Z', 0x2c1010, 0.028, 0.32),
        ("pgfinger",     build_pgfinger,     '+Z', 0x321c16, 0.042, 0.45),
    ]

    for key, fn, face_dir, ink, ol, sr in batch9:
        col = fn()
        bpy.context.view_layer.update()
        entry = ml.export_model(col, face_dir=face_dir, ink=ink, outline=ol, shadow_r=sr)
        data[key] = entry
        print(f"  exported {key:14s}: {entry['tris']:5d} tris, {len(entry['parts']):2d} parts")
        az = 145 if face_dir == '+Z' else 35
        ml.render_collection_preview(col, os.path.join(OUT_RENDERS, f"b9_{key}.png"), cam_dist=None, az_deg=az, el_deg=18, res=(512, 512))

    for c in bpy.data.collections:
        c.hide_render = False
    bpy.ops.wm.save_as_mainfile(filepath=OUT_BLEND)

    total_tris = sum(v["tris"] for v in data.values())
    payload = json.dumps(data, separators=(',', ':'))
    header = (
        "/* ---- PART 58: v7_blender_data.js ---- */\n"
        "/* Generated by build_bosses_hero + b3..b9 (Blender 3.6.23). Do not edit by hand. */\n"
        f"/* {len(data)} sculpted cartoony models (9 BOSSES + PURGATORY CAST/GEAR/PROPS + MOBS + PLAYER/BOTS + VEHICLES + ALL CORE ITEMS/TOOLS/WEAPONS/GADGETS/HATS), {total_tris} tris total. */\n"
        "const VO_BL_DATA = "
    )
    with open(OUT_JS, 'w', encoding='utf-8') as f:
        f.write(header + payload + ";\n")
    size_kb = os.path.getsize(OUT_JS) / 1024
    print(f"WROTE {OUT_JS} ({size_kb:.1f} KB, {total_tris} tris across {len(data)} models)")


if __name__ == "__main__":
    main()
