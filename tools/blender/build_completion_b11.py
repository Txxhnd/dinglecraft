"""build_completion_b11.py — Batch 11 (100% Blender Todo Completion Sweep):
  - Blockling sculpted foot (`blockling_foot`)
  - Purgatory Armor specials (`armor_wig`, `armor_tiara`, `armor_skirt`)
  - Remaining Purgatory Stage Props (`pgtip`, `pgelbow`, `pgshand`)
  - Novelty Weapon & Projectile (`subbtn`, `bobber`)
  - All 14 Purgatory Craft/Drop & Food models covering all 24+ Purgatory items:
    `pg_programme`, `pg_cloth`, `pg_rod`, `pg_eye`, `pg_stuff`, `pg_grease`,
    `pg_card`, `pg_hanger`, `pg_coil`, `pg_sequin`, `pg_knuckle`, `pg_pins`,
    `pg_drumstick`, `pg_tomato`

Total: +23 sculpted Blender 3.6 models (152 -> 175 models).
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


# 1. blockling_foot (hangs from hip pivot at z=0 down to z=-0.24)
def build_blockling_foot():
    col = _clean_col("blockling_foot")
    objs = [
        ml.make_taper_box("bf_lg", 0.13, 0.13, 0.15, 0.15, 0.18, (0, 0, -0.09), col, 0x343440, bevel=0.025),
        ml.make_box("bf_sh", (0.16, 0.22, 0.08), (0, 0.03, -0.20), col, 0x22222c, bevel=0.022),
    ]
    ml.tag_part(objs, role="static", piv=(0, 0, 0), outline=0.024)
    return col


# 2. armor_wig (wild tufted Fright Wig centered on head origin)
def build_armor_wig():
    col = _clean_col("armor_wig")
    objs = [
        ml.make_icosphere("aw_bs", 0.34, (0, -0.04, 0.24), col, 0xffffff, scale=(1.05, 1.05, 0.72), subdiv=2),
        ml.make_icosphere("aw_t1", 0.20, (-0.28, -0.02, 0.42), col, 0xffffff, scale=(0.95, 0.95, 1.15), subdiv=1),
        ml.make_icosphere("aw_t2", 0.22, ( 0.00,  0.02, 0.48), col, 0xffffff, scale=(1.05, 0.95, 1.15), subdiv=1),
        ml.make_icosphere("aw_t3", 0.20, ( 0.28, -0.02, 0.42), col, 0xffffff, scale=(0.95, 0.95, 1.15), subdiv=1),
        ml.make_icosphere("aw_b1", 0.20, (-0.22, -0.26, 0.26), col, 0xffffff, subdiv=1),
        ml.make_icosphere("aw_b2", 0.20, ( 0.22, -0.26, 0.26), col, 0xffffff, subdiv=1),
    ]
    ml.tag_part(objs, role="tint", piv=(0, 0, 0), outline=0.03)
    return col


# 3. armor_tiara (sparkling Sequin Gown Tiara centered on head origin)
def build_armor_tiara():
    col = _clean_col("armor_tiara")
    band = [
        ml.make_torus("at_bd", 0.29, 0.035, 16, 6, (0, 0, 0.28), col, 0xffd74a),
        ml.make_taper_box("at_pk", 0.14, 0.06, 0.04, 0.04, 0.18, (0, 0.28, 0.38), col, 0xffd74a, bevel=0.01),
    ]
    gems = [
        ml.make_icosphere("at_g0", 0.065, (0, 0.31, 0.42), col, 0xff62e0, scale=(0.85, 0.55, 1.25), subdiv=1),
        ml.make_icosphere("at_gL", 0.045, (-0.18, 0.24, 0.35), col, 0x8ef5ff, subdiv=1),
        ml.make_icosphere("at_gR", 0.045, ( 0.18, 0.24, 0.35), col, 0x8ef5ff, subdiv=1),
    ]
    ml.tag_part(band, role="static", piv=(0, 0, 0), outline=0.024)
    ml.tag_part(gems, role="em", piv=(0, 0, 0), em=True, outline=0.0)
    return col


# 4. armor_skirt (pleated Sequin Gown bodice + skirt centered on chest origin y=1.0)
def build_armor_skirt():
    col = _clean_col("armor_skirt")
    bodice = [
        ml.make_taper_box("as_bd", 0.56, 0.34, 0.60, 0.36, 0.66, (0, 0, 0.02), col, 0xffffff, bevel=0.04),
        ml.make_taper_box("as_sk", 0.78, 0.52, 0.56, 0.36, 0.34, (0, 0, -0.34), col, 0xffffff, bevel=0.04),
    ]
    sparkles = [
        ml.make_box("as_blt", (0.60, 0.38, 0.07), (0, 0, -0.18), col, 0xffe4ff, bevel=0.012),
        ml.make_icosphere("as_gm", 0.06, (0, 0.20, 0.14), col, 0xffe86a, scale=(1.0, 0.4, 1.0), subdiv=1),
    ]
    ml.tag_part(bodice, role="tint", piv=(0, 0, 0), outline=0.03)
    ml.tag_part(sparkles, role="em", piv=(0, 0, 0), em=True, outline=0.0)
    return col


# 5. pgtip (Frog's pink tongue tip pad)
def build_pgtip():
    col = _clean_col("pgtip")
    objs = [
        ml.make_cylinder("pt_bs", 0.22, 0.20, 0.08, 12, (0, 0, 0.04), col, 0xb43264, bevel=0.015),
        ml.make_icosphere("pt_tp", 0.19, (0, 0, 0.13), col, 0xee6490, scale=(1.05, 1.05, 0.62), subdiv=2),
    ]
    ml.tag_part(objs, role="body", piv=(0, 0, 0), outline=0.024)
    return col


# 6. pgelbow (Colossal Stage Elbow — cylindrical shaft + flush dome cap & external crease ring)
def build_pgelbow():
    col = _clean_col("pgelbow")
    objs = [
        ml.make_cylinder("pe_bd", 0.82, 0.76, 1.24, 14, (0, 0, 0.62), col, 0xe8b9a0, bevel=0.04),
        ml.make_icosphere("pe_cp", 0.73, (0, 0, 1.22), col, 0xd4a088, scale=(1.0, 1.0, 0.50), subdiv=2),
        ml.make_torus("pe_cr", 0.75, 0.055, 14, 6, (0, 0, 1.16), col, 0xc28e76),
    ]
    ml.tag_part(objs, role="body", piv=(0, 0, 0), outline=0.05)
    return col


# 7. Stagehand. Blender -Y points along the fingers (game +Z).
def build_pgshand():
    col = _clean_col("pgshand")
    skin, crease, nail = 0xe8b9a0, 0xc99a84, 0xf4d6bf
    palm = [
        ml.make_box("sh_palm", (6, 6.5, 1.6), (0, 0, 1.6), col, skin, bevel=0.52, segs=3),
        ml.make_box("sh_cuff", (4, 4, 1.6), (0, 4.8, 1.6), col, 0x292839, bevel=0.24, segs=2),
        ml.make_box("sh_wrist", (6.2, 1.4, 0.4), (0, 3, 2.4), col, crease, bevel=0.16),
        ml.make_box("sh_thumb", (1.4, 3.2, 1.3), (3.34, -1.23, 1.54), col, skin,
                    rot=(0, 0, 0.48), bevel=0.52, segs=3),
        ml.make_box("sh_thumbnail", (0.88, 0.88, 0.18), (3.76, -2.04, 2.14), col, nail,
                    rot=(0, 0, 0.48), bevel=0.08),
    ]
    ml.tag_part(palm, role="palm", outline=0.048)
    for i, length in enumerate((3.18, 3.62, 3.48, 2.94)):
        x = -2.25 + 1.5 * i
        pivot = (x, -3.2, 1.6)
        tip = -3.2 - length
        finger = [
            ml.make_box(f"sh_f{i}", (1.25, length + 0.42, 1.2),
                        (x, tip + (length + 0.42) / 2, 1.6), col, skin, bevel=0.48, segs=3),
            ml.make_box(f"sh_n{i}", (0.86, 0.74, 0.18), (x, tip + 0.54, 2.14), col, nail, bevel=0.08),
            ml.make_box(f"sh_k{i}", (0.76, 0.09, 0.08), (x, -4.32, 2.18), col, crease, bevel=0.03),
        ]
        ml.tag_part(finger, role=f"finger{i}", piv=pivot, outline=0.048)
        wrap = ml.make_box(f"sh_wrap{i}", (1.36, 0.84, 1.34), (x, tip + 0.99, 1.6),
                           col, 0xf4f4ee, bevel=0.26, segs=2)
        ml.tag_part([wrap], role=f"bandage{i}", piv=pivot, outline=0.028)
    ml.apply_viewport_materials(col)
    return col


# 8. subbtn (Subscribe Button — iconic red YouTube-style button + crisp white play triangle!)
def build_subbtn():
    col = _clean_col("subbtn")
    body = [
        ml.make_box("sb_bd", (0.64, 0.14, 0.44), (0, 0, 0.24), col, 0xe41e26, bevel=0.055, segs=2),
        ml.make_box("sb_rm", (0.68, 0.08, 0.48), (0, -0.04, 0.24), col, 0xb0141c, bevel=0.04),
    ]
    play = [
        ml.make_taper_box("sb_tri", 0.24, 0.06, 0.02, 0.06, 0.24, (0.02, 0.075, 0.24), col, 0xffffff, rot=(0, -math.pi / 2, 0), bevel=0.008),
    ]
    ml.tag_part(body, role="static", piv=(0, 0, 0), outline=0.026)
    ml.tag_part(play, role="em", piv=(0, 0, 0), em=True, outline=0.0)
    return col


# 9. bobber (Red-and-White Fishing Bobber with crisp equator band & clear brass eyelet)
def build_bobber():
    col = _clean_col("bobber")
    objs = [
        ml.make_icosphere("bb_red", 0.14, (0, 0, 0.17), col, 0xe42228, scale=(1.0, 1.0, 0.88), subdiv=2),
        ml.make_icosphere("bb_wh",  0.14, (0, 0, 0.11), col, 0xf6f6f2, scale=(0.99, 0.99, 0.78), subdiv=2),
        ml.make_torus("bb_eq",      0.136, 0.014, 14, 6, (0, 0, 0.14), col, 0x22222a),
        ml.make_cylinder("bb_st",   0.022, 0.020, 0.10, 8, (0, 0, 0.33), col, 0xf6f6f2),
        ml.make_torus("bb_rg",      0.034, 0.010, 10, 6, (0, 0, 0.415), col, 0xe0b840, rot=(math.pi / 2, 0, 0)),
    ]
    ml.tag_part(objs, role="static", piv=(0, 0, 0), outline=0.02)
    return col


# 10–23. ALL 14 PURGATORY CRAFT/DROP & FOOD MODELS
def build_pg_programme():
    col = _clean_col("pg_programme")
    objs = [
        ml.make_box("pg_pr_bk", (0.30, 0.05, 0.40), (0, 0, 0.22), col, 0xf4ecd0, bevel=0.012),
        ml.make_box("pg_pr_sp", (0.05, 0.06, 0.41), (-0.14, 0, 0.22), col, 0xc81e1e, bevel=0.01),
        ml.make_icosphere("pg_pr_st", 0.075, (0.02, 0.03, 0.29), col, 0xd82020, scale=(1.0, 0.35, 1.0), subdiv=1),
        ml.make_box("pg_pr_ln", (0.18, 0.02, 0.03), (0.02, 0.03, 0.14), col, 0x4a3a2a),
    ]
    ml.tag_part(objs, role="static", piv=(0, 0, 0), outline=0.022)
    return col


def build_pg_cloth():
    col = _clean_col("pg_cloth")
    # Folded stitched plush fabric swatch (tintable for FELT, FLEECE, SEQCLOTH, SATIN, SHAGFUR!)
    objs = [
        ml.make_box("pg_cl1", (0.34, 0.30, 0.07), (0, 0, 0.08), col, 0xffffff, bevel=0.022),
        ml.make_box("pg_cl2", (0.32, 0.28, 0.07), (0.01, -0.01, 0.15), col, 0xffffff, rot=(0, 0, 0.08), bevel=0.022),
        ml.make_box("pg_cl3", (0.30, 0.26, 0.06), (-0.01, 0.01, 0.21), col, 0xffffff, rot=(0, 0, -0.06), bevel=0.02),
    ]
    ml.tag_part(objs, role="tint", piv=(0, 0, 0), outline=0.022)
    return col


def build_pg_rod():
    col = _clean_col("pg_rod")
    objs = [
        ml.make_cylinder("pg_rd_s", 0.022, 0.018, 0.56, 8, (0, 0, 0.28), col, 0x1a1820, rot=(0, 0.35, 0)),
        ml.make_cylinder("pg_rd_g", 0.034, 0.034, 0.14, 8, (-0.09, 0, 0.06), col, 0x4ca82b, rot=(0, 0.35, 0), bevel=0.008),
    ]
    ml.tag_part(objs, role="static", piv=(0, 0, 0), outline=0.018)
    return col


def build_pg_eye():
    col = _clean_col("pg_eye")
    objs = [
        ml.make_cylinder("pg_ey_rm", 0.17, 0.17, 0.06, 14, (0, 0, 0.18), col, 0x26262c, rot=(math.pi / 2, 0, 0), bevel=0.012),
        ml.make_cylinder("pg_ey_wh", 0.15, 0.15, 0.075, 14, (0, 0.005, 0.18), col, 0xfbf8ee, rot=(math.pi / 2, 0, 0)),
        ml.make_icosphere("pg_ey_pp", 0.068, (0.03, 0.048, 0.16), col, 0x101016, scale=(1.0, 0.45, 1.0), subdiv=1),
    ]
    ml.tag_part(objs, role="static", piv=(0, 0, 0), outline=0.022)
    return col


def build_pg_stuff():
    col = _clean_col("pg_stuff")
    # Fluffy puff cloud (tintable for STUFFING, FOAMCHUNK, FOAMDUST!)
    objs = [
        ml.make_icosphere("pg_st1", 0.16, ( 0.00, 0.00, 0.18), col, 0xffffff, subdiv=2),
        ml.make_icosphere("pg_st2", 0.12, (-0.12, 0.03, 0.14), col, 0xffffff, subdiv=1),
        ml.make_icosphere("pg_st3", 0.12, ( 0.12, -0.02, 0.16), col, 0xffffff, subdiv=1),
        ml.make_icosphere("pg_st4", 0.10, ( 0.02, 0.04, 0.28), col, 0xffffff, subdiv=1),
    ]
    ml.tag_part(objs, role="tint", piv=(0, 0, 0), outline=0.022)
    return col


def build_pg_grease():
    col = _clean_col("pg_grease")
    objs = [
        ml.make_cylinder("pg_gr_tn", 0.16, 0.17, 0.14, 12, (0, 0, 0.10), col, 0x9aa0aa, bevel=0.015),
        ml.make_cylinder("pg_gr_ol", 0.145, 0.145, 0.05, 12, (0, 0, 0.165), col, 0xd89428),
        ml.make_icosphere("pg_gr_sw", 0.07, (0.02, 0.01, 0.20), col, 0xf0b43c, scale=(1.1, 1.1, 0.5), subdiv=1),
    ]
    ml.tag_part(objs, role="static", piv=(0, 0, 0), outline=0.022)
    return col


def build_pg_card():
    col = _clean_col("pg_card")
    # Corrugated Cardboard / Laminate Chip (tintable!)
    objs = [
        ml.make_box("pg_cd_bd", (0.36, 0.06, 0.28), (0, 0, 0.18), col, 0xffffff, bevel=0.015),
        ml.make_box("pg_cd_s1", (0.30, 0.07, 0.025), (0, 0, 0.22), col, 0x6a4828),
        ml.make_box("pg_cd_s2", (0.30, 0.07, 0.025), (0, 0, 0.14), col, 0x6a4828),
    ]
    ml.tag_part(objs[:1], role="tint", piv=(0, 0, 0), outline=0.022)
    ml.tag_part(objs[1:], role="static", piv=(0, 0, 0), outline=0.0)
    return col


def build_pg_hanger():
    col = _clean_col("pg_hanger")
    WIRE = 0x9aa0aa
    objs = [
        ml.make_cylinder("pg_hg_b", 0.018, 0.018, 0.42, 6, (0, 0, 0.10), col, WIRE, rot=(0, math.pi / 2, 0)),
        ml.make_cylinder("pg_hg_L", 0.018, 0.018, 0.25, 6, (-0.105, 0, 0.165), col, WIRE, rot=(0, 1.05, 0)),
        ml.make_cylinder("pg_hg_R", 0.018, 0.018, 0.25, 6, ( 0.105, 0, 0.165), col, WIRE, rot=(0, -1.05, 0)),
        ml.make_horn("pg_hg_hk", [
            ((0.0, 0, 0.22), 0.018),
            ((0.0, 0, 0.30), 0.017),
            ((0.05, 0, 0.35), 0.016),
            ((0.02, 0, 0.41), 0.016),
            ((-0.045, 0, 0.38), 0.014),
        ], 6, col, WIRE),
    ]
    ml.tag_part(objs, role="static", piv=(0, 0, 0), outline=0.018)
    return col


def build_pg_coil():
    col = _clean_col("pg_coil")
    # Stacked metallic wire / burner / copper coil (tintable!)
    objs = [
        ml.make_torus("pg_co1", 0.16, 0.030, 14, 6, (0, 0, 0.08), col, 0xffffff),
        ml.make_torus("pg_co2", 0.13, 0.028, 14, 6, (0, 0, 0.14), col, 0xffffff),
        ml.make_torus("pg_co3", 0.09, 0.026, 12, 6, (0, 0, 0.20), col, 0xffffff),
    ]
    ml.tag_part(objs, role="tint", piv=(0, 0, 0), outline=0.02)
    return col


def build_pg_sequin():
    col = _clean_col("pg_sequin")
    # Faceted octagonal sequin / mirror shard (tintable!)
    objs = [
        ml.make_cylinder("pg_sq_d", 0.18, 0.18, 0.04, 8, (0, 0, 0.20), col, 0xffffff, rot=(math.pi / 2, 0, 0), bevel=0.01),
        ml.make_icosphere("pg_sq_c", 0.06, (0, 0.02, 0.20), col, 0xfffce0, scale=(1.0, 0.5, 1.0), subdiv=1),
    ]
    ml.tag_part(objs[:1], role="tint", piv=(0, 0, 0), outline=0.022)
    ml.tag_part(objs[1:], role="em", piv=(0, 0, 0), em=True, outline=0.0)
    return col


def build_pg_knuckle():
    col = _clean_col("pg_knuckle")
    objs = [
        ml.make_cylinder("pg_kn_s", 0.085, 0.075, 0.34, 10, (0, 0, 0.20), col, 0xe8b9a0, bevel=0.018),
        ml.make_icosphere("pg_kn_t", 0.076, (0, 0, 0.37), col, 0xe8b9a0, subdiv=1),
        ml.make_box("pg_kn_n", (0.09, 0.035, 0.10), (0, 0.075, 0.32), col, 0xdfd0bc, bevel=0.008),
        ml.make_torus("pg_kn_r", 0.085, 0.018, 10, 6, (0, 0, 0.18), col, 0xcc9a82),
    ]
    ml.tag_part(objs, role="static", piv=(0, 0, 0), outline=0.022)
    return col


def build_pg_pins():
    col = _clean_col("pg_pins")
    objs = []
    for i, (px, hc) in enumerate(((-0.09, 0xd82020), (0.0, 0x2a6ad8), (0.09, 0xf2d24a))):
        objs.append(ml.make_cylinder(f"pg_pn_s{i}", 0.012, 0.006, 0.32, 6, (px, 0, 0.16), col, 0xc8ced8))
        objs.append(ml.make_icosphere(f"pg_pn_h{i}", 0.044, (px, 0, 0.34), col, hc, subdiv=1))
    ml.tag_part(objs, role="static", piv=(0, 0, 0), outline=0.018)
    return col


def build_pg_drumstick():
    col = _clean_col("pg_drumstick")
    objs = [
        ml.make_cylinder("pg_ds_s", 0.030, 0.018, 0.56, 8, (0, 0, 0.26), col, 0xd8b07a, rot=(0, 0.42, 0), bevel=0.006),
        ml.make_icosphere("pg_ds_t", 0.034, (0.12, 0, 0.52), col, 0xecd098, subdiv=1),
    ]
    ml.tag_part(objs, role="static", piv=(0, 0, 0), outline=0.02)
    return col


def build_pg_tomato():
    col = _clean_col("pg_tomato")
    objs = [
        ml.make_icosphere("pg_tm_b", 0.17, (0, 0, 0.16), col, 0xdc241c, scale=(1.08, 1.08, 0.88), subdiv=2),
        ml.make_cylinder("pg_tm_s", 0.022, 0.018, 0.08, 6, (0, 0, 0.32), col, 0x368628),
        ml.make_box("pg_tm_l1", (0.15, 0.04, 0.025), (0, 0, 0.30), col, 0x3ea030, rot=(0, 0, 0.4)),
        ml.make_box("pg_tm_l2", (0.15, 0.04, 0.025), (0, 0, 0.30), col, 0x3ea030, rot=(0, 0, -0.4)),
    ]
    ml.tag_part(objs, role="static", piv=(0, 0, 0), outline=0.022)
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

    batch11 = [
        ("blockling_foot", build_blockling_foot, '-Z', 0x181822, 0.024, 0.18),
        ("armor_wig",      build_armor_wig,      '-Z', 0x1e1828, 0.030, 0.34),
        ("armor_tiara",    build_armor_tiara,    '-Z', 0x302410, 0.024, 0.28),
        ("armor_skirt",    build_armor_skirt,    '-Z', 0x2e1424, 0.030, 0.36),
        ("pgtip",          build_pgtip,          '+Z', 0x381020, 0.024, 0.26),
        ("pgelbow",        build_pgelbow,        '+Z', 0x321c16, 0.050, 0.85),
        ("pgshand",        build_pgshand,        '+Z', 0x321c16, 0.048, 0.85),
        ("subbtn",         build_subbtn,         '-Z', 0x2c0c10, 0.026, 0.30),
        ("bobber",         build_bobber,         '-Z', 0x281014, 0.020, 0.18),
        ("pg_programme",   build_pg_programme,   '-Z', 0x2e1414, 0.022, 0.22),
        ("pg_cloth",       build_pg_cloth,       '-Z', 0x1c1c24, 0.022, 0.22),
        ("pg_rod",         build_pg_rod,         '-Z', 0x14141c, 0.018, 0.20),
        ("pg_eye",         build_pg_eye,         '-Z', 0x1a1a22, 0.022, 0.20),
        ("pg_stuff",       build_pg_stuff,       '-Z', 0x24242c, 0.022, 0.20),
        ("pg_grease",      build_pg_grease,      '-Z', 0x281e10, 0.022, 0.20),
        ("pg_card",        build_pg_card,        '-Z', 0x261a10, 0.022, 0.20),
        ("pg_hanger",      build_pg_hanger,      '-Z', 0x1c1e26, 0.018, 0.22),
        ("pg_coil",        build_pg_coil,        '-Z', 0x241c14, 0.020, 0.20),
        ("pg_sequin",      build_pg_sequin,      '-Z', 0x2c2410, 0.022, 0.20),
        ("pg_knuckle",     build_pg_knuckle,     '-Z', 0x301c16, 0.022, 0.20),
        ("pg_pins",        build_pg_pins,        '-Z', 0x1c1c26, 0.018, 0.20),
        ("pg_drumstick",   build_pg_drumstick,   '-Z', 0x2a1e12, 0.020, 0.20),
        ("pg_tomato",      build_pg_tomato,      '-Z', 0x30100e, 0.022, 0.20),
    ]

    for key, fn, face_dir, ink, ol, sr in batch11:
        col = fn()
        bpy.context.view_layer.update()
        entry = ml.export_model(col, face_dir=face_dir, ink=ink, outline=ol, shadow_r=sr)
        data[key] = entry
        print(f"  exported {key:16s}: {entry['tris']:5d} tris, {len(entry['parts']):2d} parts")
        az = 145 if face_dir == '+Z' else 35
        ml.render_collection_preview(col, os.path.join(OUT_RENDERS, f"b11_{key}.png"), cam_dist=None, az_deg=az, el_deg=18, res=(512, 512))

    for c in bpy.data.collections:
        c.hide_render = False
    bpy.ops.wm.save_as_mainfile(filepath=OUT_BLEND)

    total_tris = sum(v["tris"] for v in data.values())
    payload = json.dumps(data, separators=(',', ':'))
    header = (
        "/* ---- PART 58: v7_blender_data.js ---- */\n"
        "/* Generated by build_bosses_hero + b3..b11 (Blender 3.6.23). Do not edit by hand. */\n"
        f"/* {len(data)} sculpted cartoony models (100% BLENDER TODO COMPLETE: ALL 10 HERO BOSSES, ALL MOBS/NPCS/PROPS, PLAYER/BOTS/ARMOR/HATS, VEHICLES & ITEMS), {total_tris} tris total. */\n"
        "const VO_BL_DATA = "
    )
    with open(OUT_JS, 'w', encoding='utf-8') as f:
        f.write(header + payload + ";\n")
    size_kb = os.path.getsize(OUT_JS) / 1024
    print(f"WROTE {OUT_JS} ({size_kb:.1f} KB, {total_tris} tris across {len(data)} models)")


if __name__ == "__main__":
    main()
