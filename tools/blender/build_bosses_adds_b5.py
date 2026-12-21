"""build_bosses_adds_b5.py — Batch 5 Blender 3.6 Pack (+7 models -> 71 total!).

Sculpted cartoony models for the 3 Purgatory Headliner Bosses, 3 Malgorath Adds, & Horror Twin:
  - pgbomber  (The Demolitionist — bomb suit, hazard helmet, T-plunger, dynamite satchel)
  - pgbigpig  (The Pig — glamorous diva pig boss, tiara, snout, opera gloves, curly tail)
  - pgbigfrog (The Frog — wide stage-manager frog, eye bumps, hinged jaw, swelling throat sac)
  - mgmorsel  (Malgorath Morsel — mossy stone chomper w/ glowing magma maw & 4 stubby legs)
  - mghusk    (Malgorath Husk — charred ember-cracked humanoid w/ melted iron slag)
  - mgbloat   (Malgorath Bloater — swollen toxic-green pustule keg w/ blazing fuse)
  - twin      (Horror Twin — dark tilted-head silhouette w/ glowing pinhole eyes)

All 7 face -Y in Blender -> +Z in Three.js!

Run:
  /Applications/Blender.app/Contents/MacOS/Blender --background --python tools/blender/build_bosses_adds_b5.py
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
# 1. PGBOMBER — THE DEMOLITIONIST (authored at 1/1.5 scale, faces -Y -> +Z)
# =========================================================================
def build_pgbomber():
    col = _reset_col("pgbomber")
    suit, pad, shell, dk, black, red, yel, wood = (
        0x647a3a, 0x36492f, 0x97a654, 0x36421c, 0x161820, 0xd82c2c, 0xf5cc24, 0x7c542e
    )
    body = [
        ml.make_taper_box("pb_tr", 0.52, 0.36, 0.58, 0.40, 0.54, (0, 0, 0.69), col, suit, bevel=0.04),
        ml.make_box("pb_ch", (0.42, 0.08, 0.34), (0, -0.19, 0.70), col, pad, bevel=0.02),
        ml.make_torus("pb_cl", 0.25, 0.06, 12, 6, (0, 0, 0.94), col, pad),
        ml.make_box("pb_blt", (0.56, 0.40, 0.09), (0, 0, 0.46), col, black, bevel=0.015),
        ml.make_box("pb_bkl", (0.12, 0.05, 0.09), (0, -0.20, 0.46), col, yel, bevel=0.01),
    ]
    ml.tag_part(body, role="body", piv=(0, 0, 0), outline=0.045)

    # Helmet dome + hazard stripe + visor brow (role='helmet' under head)
    hp = (0, 0, 0.98)
    helm = [
        ml.make_icosphere("pb_hm", 0.27, (0, 0.01, 1.20), col, shell, scale=(1.02, 1.0, 0.95), subdiv=2),
        ml.make_torus("pb_hz", 0.226, 0.032, 14, 6, (0, 0.01, 1.33), col, yel),
        ml.make_box("pb_brw", (0.42, 0.10, 0.09), (0, -0.21, 1.29), col, dk, bevel=0.02),
        ml.make_box("pb_vsr", (0.34, 0.05, 0.08), (0, -0.22, 1.20), col, black, bevel=0.01),
    ]
    ml.tag_part(helm, role="helmet", piv=hp, outline=0.045)

    # Hinged chin guard (role='jaw')
    jp = (0, 0.12, 1.00)
    ml.tag_part([
        ml.make_box("pb_cg", (0.40, 0.10, 0.13), (0, -0.22, 1.07), col, dk, bevel=0.02),
    ], role="jaw", piv=jp, outline=0.04)

    # Legs (role='legL', 'legR')
    for sx, role in ((-1, "legL"), (1, "legR")):
        lp = (sx * 0.14, 0, 0.42)
        ml.tag_part([
            ml.make_taper_box(f"pb_{role}", 0.17, 0.18, 0.19, 0.19, 0.34, (sx * 0.14, 0, 0.25), col, pad, bevel=0.025),
            ml.make_box(f"pb_bt_{role}", (0.19, 0.26, 0.11), (sx * 0.14, -0.04, 0.055), col, black, bevel=0.02),
        ], role=role, piv=lp, outline=0.04)

    # Arms (role='armL', 'armR') + T-plunger on right arm
    for sx, role in ((-1, "armL"), (1, "armR")):
        ap = (sx * 0.32, 0, 0.88)
        ml.tag_part([
            ml.make_taper_box(f"pb_{role}", 0.13, 0.13, 0.16, 0.16, 0.36, (sx * 0.32, 0, 0.69), col, suit, bevel=0.025),
            ml.make_icosphere(f"pb_gl_{role}", 0.085, (sx * 0.32, 0, 0.48), col, black, subdiv=1),
        ], role=role, piv=ap, outline=0.04)

    # T-Plunger held cleanly in right hand (pointing forward/up from glove!)
    pp = (0.32, -0.10, 0.46)
    ml.tag_part([
        ml.make_cylinder("pb_ps", 0.026, 0.026, 0.36, 8, (0.32, -0.18, 0.46), col, wood, rot=(1.1, 0, 0)),
        ml.make_cylinder("pb_pt", 0.052, 0.052, 0.33, 8, (0.32, -0.34, 0.54), col, red, rot=(0, math.pi * 0.5, 0)),
    ], role="plunger", piv=pp, outline=0.035)

    # P2 Dynamite Satchel on left hip (visible from front-3/4!)
    sp = (-0.30, -0.02, 0.58)
    sat = [ml.make_box("pb_bag", (0.14, 0.20, 0.22), (-0.30, -0.02, 0.58), col, 0x6b4222, bevel=0.02)]
    for i in range(3):
        sat.append(ml.make_cylinder(f"pb_dyn{i}", 0.026, 0.026, 0.22, 8, (-0.31, -0.08 + i * 0.06, 0.70), col, red))
    ml.tag_part(sat, role="satchel", piv=sp, outline=0.035)

    ml.apply_viewport_materials(col)
    return col


# =========================================================================
# 2. PGBIGPIG — THE PIG (glamorous diva pig boss, faces -Y -> +Z)
# =========================================================================
def build_pgbigpig():
    col = _reset_col("pgbigpig")
    pink, belly, snout, dress, gold, hoof, ruby = (
        0xf5a2c0, 0xfcd0df, 0xd87ea2, 0x9c4ad6, 0xffd74a, 0x442a34, 0xff2a58
    )
    body = [
        ml.make_icosphere("pp_bd", 0.34, (0, 0, 0.68), col, pink, scale=(0.95, 0.82, 1.15), subdiv=2),
        ml.make_taper_box("pp_sk", 0.58, 0.50, 0.44, 0.38, 0.36, (0, 0, 0.44), col, dress, bevel=0.04),
        ml.make_icosphere("pp_bl", 0.19, (0, -0.17, 0.68), col, belly, scale=(0.85, 0.38, 0.96), subdiv=2),
        ml.make_torus("pp_boa", 0.205, 0.062, 14, 6, (0, 0, 1.03), col, 0xc978ff),
        ml.make_cylinder("pp_neck", 0.13, 0.13, 0.2, 8, (0, 0, 1.08), col, pink),
        ml.make_torus("pp_tl", 0.06, 0.022, 10, 5, (0, 0.30, 0.64), col, snout, rot=(0.4, 0.5, 0)),
    ]
    for sx in (-1, 1):
        body.append(ml.make_cylinder(f"pp_lg{sx}", 0.085, 0.075, 0.24, 8, (sx * 0.14, 0, 0.16), col, pink))
        body.append(ml.make_cylinder(f"pp_hf{sx}", 0.088, 0.092, 0.07, 8, (sx * 0.14, -0.01, 0.035), col, hoof))
    ml.tag_part(body, role="body", piv=(0, 0, 0), outline=0.045)

    hp = (0, 0, 1.14)
    head = [
        ml.make_icosphere("pp_hd", 0.24, (0, 0, 1.32), col, pink, scale=(1.04, 0.96, 0.92), subdiv=2),
        ml.make_cylinder("pp_sn", 0.105, 0.095, 0.12, 10, (0, -0.23, 1.28), col, snout, rot=(math.pi * 0.5, 0, 0)),
        ml.make_box("pp_n1", (0.035, 0.03, 0.05), (-0.042, -0.29, 1.28), col, hoof, bevel=0.009),
        ml.make_box("pp_n2", (0.035, 0.03, 0.05), ( 0.042, -0.29, 1.28), col, hoof, bevel=0.009),
        # Golden Diva Tiara!
        ml.make_torus("pp_tr", 0.15, 0.022, 12, 5, (0, -0.02, 1.50), col, gold),
        ml.make_cylinder("pp_tp", 0.045, 0.008, 0.12, 5, (0, -0.14, 1.56), col, gold),
    ]
    for sx in (-1, 1):
        head.append(ml.make_taper_box(f"pp_er{sx}", 0.13, 0.045, 0.06, 0.035, 0.15, (sx * 0.18, -0.02, 1.50), col, snout, rot=(0.2, -sx * 0.45, 0), bevel=0.01))
    ml.tag_part(head, role="head", piv=hp, outline=0.045)
    ml.tag_part([
        ml.make_icosphere("pp_gm", 0.035, (0, -0.16, 1.54), col, ruby, subdiv=1),
    ], role="core", piv=hp, em=True)

    # Hinged diva jaw (seated flush beneath snout!)
    jp = (0, 0.08, 1.18)
    ml.tag_part([
        ml.make_box("pp_jw", (0.24, 0.22, 0.08), (0, -0.08, 1.17), col, pink, bevel=0.018),
    ], role="jaw", piv=jp, outline=0.035)

    # Arms with purple opera gloves!
    for sx, role in ((-1, "armL"), (1, "armR")):
        ap = (sx * 0.31, 0, 0.98)
        ml.tag_part([
            ml.make_taper_box(f"pp_ua_{role}", 0.11, 0.11, 0.13, 0.13, 0.22, (sx * 0.31, 0, 0.87), col, pink, bevel=0.02),
        ], role=role, piv=ap, outline=0.04)
        ml.tag_part([
            ml.make_taper_box(f"pp_gl_{role}", 0.11, 0.11, 0.12, 0.12, 0.30, (sx * 0.31, 0, 0.62), col, dress, bevel=0.02),
            ml.make_icosphere(f"pp_ht_{role}", 0.075, (sx * 0.31, 0, 0.45), col, hoof, subdiv=1),
        ], role="glove" + role[-1], piv=ap, outline=0.04)

    ml.apply_viewport_materials(col)
    return col


# =========================================================================
# 3. PGBIGFROG — THE FROG (wide squat stage-manager frog, faces -Y -> +Z)
# =========================================================================
def build_pgbigfrog():
    col = _reset_col("pgbigfrog")
    gr, dk, belly, pink, sac_c, collar, red = (
        0x52a636, 0x357222, 0xd8e49c, 0xc83e5c, 0xe4ecaa, 0xf2f4ff, 0xd82838
    )
    body = [
        ml.make_icosphere("pf_bd", 0.32, (0, 0, 0.32), col, gr, scale=(1.15, 0.92, 0.72), subdiv=2),
        ml.make_icosphere("pf_bl", 0.22, (0, -0.19, 0.30), col, belly, scale=(0.98, 0.46, 0.68), subdiv=2),
        # Royal stage-manager bowtie neatly below the throat sac!
        ml.make_taper_box("pf_bwL", 0.045, 0.03, 0.10, 0.03, 0.09, (-0.065, -0.28, 0.25), col, red, rot=(0, math.pi * 0.5, 0), bevel=0.008),
        ml.make_taper_box("pf_bwR", 0.045, 0.03, 0.10, 0.03, 0.09, ( 0.065, -0.28, 0.25), col, red, rot=(0, -math.pi * 0.5, 0), bevel=0.008),
        ml.make_icosphere("pf_bwn", 0.035, (0, -0.29, 0.25), col, collar, subdiv=1),
    ]
    ml.tag_part(body, role="body", piv=(0, 0, 0), outline=0.045)

    hp = (0, -0.02, 0.50)
    head = [
        ml.make_icosphere("pf_hd", 0.28, (0, -0.04, 0.59), col, gr, scale=(1.22, 0.96, 0.52), subdiv=2),
        ml.make_icosphere("pf_ebL", 0.115, (-0.15, -0.10, 0.73), col, gr, subdiv=1),
        ml.make_icosphere("pf_ebR", 0.115, ( 0.15, -0.10, 0.73), col, gr, subdiv=1),
    ]
    ml.tag_part(head, role="head", piv=hp, outline=0.045)

    # Hinged lower jaw + pink mouth interior
    jp = (0, 0.16, 0.50)
    ml.tag_part([
        ml.make_taper_box("pf_jw", 0.52, 0.40, 0.48, 0.36, 0.08, (0, -0.04, 0.47), col, gr, bevel=0.02),
        ml.make_box("pf_mt", (0.42, 0.32, 0.03), (0, -0.04, 0.51), col, pink, bevel=0.01),
    ], role="jaw", piv=jp, outline=0.04)

    # Swelling croak throat sac (role='sac', clear above bowtie!)
    ml.tag_part([
        ml.make_icosphere("pf_sac", 0.125, (0, -0.21, 0.42), col, sac_c, scale=(1.05, 0.80, 0.68), subdiv=2),
    ], role="sac", piv=(0, -0.21, 0.42), outline=0.035)

    # Bent hind frog legs (legL, legR) & puppet arms (armL, armR)
    for sx, role in ((-1, "legL"), (1, "legR")):
        lp = (sx * 0.24, 0.04, 0.22)
        ml.tag_part([
            ml.make_icosphere(f"pf_th_{role}", 0.145, (sx * 0.25, 0.04, 0.18), col, gr, scale=(0.75, 1.18, 0.80), subdiv=2),
            ml.make_box(f"pf_ft_{role}", (0.21, 0.26, 0.095), (sx * 0.26, -0.07, 0.0475), col, dk, bevel=0.012),
        ], role=role, piv=lp, outline=0.04)
    for sx, role in ((-1, "armL"), (1, "armR")):
        ap = (sx * 0.26, -0.12, 0.46)
        ml.tag_part([
            ml.make_cylinder(f"pf_ar_{role}", 0.046, 0.038, 0.22, 8, (sx * 0.26, -0.14, 0.35), col, gr),
            ml.make_box(f"pf_hd_{role}", (0.11, 0.11, 0.04), (sx * 0.26, -0.17, 0.23), col, dk, bevel=0.01),
        ], role=role, piv=ap, outline=0.035)

    ml.apply_viewport_materials(col)
    return col


# =========================================================================
# 4. MGMORSEL — MALGORATH MORSEL (mossy stone chomper, faces -Y -> +Z)
# =========================================================================
def build_mgmorsel():
    col = _reset_col("mgmorsel")
    moss, stone, dark, tooth, magma = 0x5c8a34, 0x626670, 0x261414, 0xfff0d4, 0xff5a1f
    body = [
        ml.make_box("mm_cb", (1.12, 1.12, 0.96), (0, 0, 0.88), col, stone, bevel=0.06),
        ml.make_box("mm_tp", (1.16, 1.16, 0.22), (0, 0, 1.32), col, moss, bevel=0.05),
        ml.make_box("mm_mv", (0.86, 0.14, 0.36), (0, -0.54, 0.78), col, dark, bevel=0.02),
    ]
    for tx in (-0.30, -0.10, 0.10, 0.30):
        body.append(ml.make_cylinder(f"mm_tu{tx}", 0.072, 0.01, 0.18, 4, (tx, -0.58, 0.90), col, tooth, rot=(math.pi, 0, 0)))
        body.append(ml.make_cylinder(f"mm_tl{tx}", 0.06, 0.01, 0.14, 4, (tx + 0.05, -0.58, 0.66), col, tooth))
    ml.tag_part(body, role="body", piv=(0, 0, 0), outline=0.045)
    ml.tag_part([
        ml.make_box("mm_gl", (0.72, 0.08, 0.22), (0, -0.54, 0.78), col, magma, bevel=0.03),
        ml.make_icosphere("mm_eL", 0.075, (-0.28, -0.57, 1.14), col, 0xffbe2e, subdiv=1),
        ml.make_icosphere("mm_eR", 0.075, ( 0.28, -0.57, 1.14), col, 0xffbe2e, subdiv=1),
    ], role="core", piv=(0, 0, 0.9), em=True)
    for sx, role in ((-1, "legL"), (1, "legR")):
        lp = (sx * 0.36, 0, 0.40)
        ml.tag_part([
            ml.make_box(f"mm_lf_{role}", (0.26, 0.26, 0.40), (sx * 0.36, -0.32, 0.20), col, 0x523828, bevel=0.03),
            ml.make_box(f"mm_lb_{role}", (0.26, 0.26, 0.40), (sx * 0.36,  0.32, 0.20), col, 0x523828, bevel=0.03),
        ], role=role, piv=lp, outline=0.04)
    ml.apply_viewport_materials(col)
    return col


# =========================================================================
# 5. MGHUSK — MALGORATH HUSK (charred ember-cracked humanoid, faces -Y -> +Z)
# =========================================================================
def build_mghusk():
    col = _reset_col("mghusk")
    char, ash, iron, ember = 0x412822, 0x573628, 0x7a8090, 0xff7622
    ml.tag_part([
        ml.make_taper_box("mh_tr", 0.46, 0.28, 0.54, 0.32, 0.72, (0, 0, 1.02), col, char, bevel=0.035),
        ml.make_cylinder("mh_neck", 0.125, 0.125, 0.18, 8, (0, 0, 1.4), col, ash),
        ml.make_box("mh_slg", (0.58, 0.36, 0.26), (0, 0, 1.18), col, iron, bevel=0.03),
    ], role="body", piv=(0, 0, 0), outline=0.048)
    hp = (0, 0, 1.42)
    ml.tag_part([
        ml.make_box("mh_hd", (0.48, 0.46, 0.48), (0, 0, 1.66), col, ash, bevel=0.045),
        ml.make_box("mh_hm", (0.52, 0.50, 0.16), (0, 0, 1.84), col, iron, bevel=0.025),
    ], role="head", piv=hp, outline=0.048)
    ml.tag_part([
        ml.make_box("mh_eL", (0.14, 0.05, 0.10), (-0.11, -0.24, 1.68), col, ember, bevel=0.016),
        ml.make_box("mh_eR", (0.14, 0.05, 0.10), ( 0.11, -0.24, 1.68), col, ember, bevel=0.016),
        ml.make_box("mh_cr", (0.30, 0.05, 0.07), (0, -0.17, 1.02), col, 0xffae22, bevel=0.016),
    ], role="core", piv=hp, em=True)
    for sx, role in ((-1, "armL"), (1, "armR")):
        ap = (sx * 0.35, 0, 1.32)
        ml.tag_part([
            ml.make_box(f"mh_{role}", (0.17, 0.58, 0.17), (sx * 0.35, -0.26, 1.24), col, char, bevel=0.025),
        ], role=role, piv=ap, outline=0.04)
    for sx, role in ((-1, "legL"), (1, "legR")):
        lp = (sx * 0.14, 0, 0.66)
        ml.tag_part([
            ml.make_box(f"mh_{role}", (0.20, 0.22, 0.66), (sx * 0.14, 0, 0.33), col, 0x1c1210, bevel=0.025),
        ], role=role, piv=lp, outline=0.04)
    ml.apply_viewport_materials(col)
    return col


# =========================================================================
# 6. MGBLOAT — MALGORATH BLOATER (swollen toxic-green keg, faces -Y -> +Z)
# =========================================================================
def build_mgbloat():
    col = _reset_col("mgbloat")
    skin, dark, bile, spark = 0x527a24, 0x2a3c12, 0xb2ff2e, 0xffd74a
    body = [
        ml.make_icosphere("mb_bd", 0.56, (0, 0, 0.94), col, skin, scale=(1.05, 1.0, 1.15), subdiv=2),
        ml.make_torus("mb_h1", 0.54, 0.04, 14, 6, (0, 0, 0.68), col, dark),
        ml.make_torus("mb_h2", 0.52, 0.04, 14, 6, (0, 0, 1.22), col, dark),
        ml.make_cylinder("mb_fs", 0.04, 0.03, 0.24, 6, (0, 0, 1.66), col, 0x6b4a2a),
    ]
    ml.tag_part(body, role="body", piv=(0, 0, 0), outline=0.048)
    ml.tag_part([
        ml.make_icosphere("mb_p1", 0.23, (0, -0.52, 0.92), col, bile, scale=(1.1, 0.65, 1.1), subdiv=1),
        ml.make_icosphere("mb_p2", 0.12, (-0.42, -0.32, 1.10), col, 0x75b52c, subdiv=1),
        ml.make_icosphere("mb_p3", 0.13, ( 0.44, -0.26, 0.80), col, 0x75b52c, subdiv=1),
        ml.make_icosphere("mb_sp", 0.09, (0, 0, 1.80), col, spark, subdiv=1),
    ], role="core", piv=(0, 0, 0.95), em=True)
    for sx, role in ((-1, "legL"), (1, "legR")):
        lp = (sx * 0.24, 0, 0.40)
        ml.tag_part([
            ml.make_cylinder(f"mb_{role}", 0.13, 0.15, 0.40, 8, (sx * 0.24, 0, 0.20), col, dark),
        ], role=role, piv=lp, outline=0.04)
    ml.apply_viewport_materials(col)
    return col


# =========================================================================
# 7. TWIN — HORROR TWIN (eerie tilted-head shadow stalker, faces -Y -> +Z)
# =========================================================================
def build_twin():
    col = _reset_col("twin")
    skin, shirt, pants, dark = 0x8e725e, 0x7c461c, 0x1c1c24, 0x0a0810
    ml.tag_part([
        ml.make_taper_box("tw_tr", 0.44, 0.26, 0.50, 0.28, 0.72, (0, 0, 1.02), col, shirt, bevel=0.035),
        ml.make_cylinder("tw_neck", 0.105, 0.105, 0.19, 8, (0, 0, 1.4), col, skin),
    ], role="body", piv=(0, 0, 0), outline=0.05)
    hp = (0, 0, 1.40)
    ml.tag_part([
        ml.make_box("tw_hd", (0.48, 0.48, 0.48), (0.04, 0, 1.66), col, skin, rot=(0, 0.16, 0), bevel=0.045),
        ml.make_box("tw_hr", (0.50, 0.50, 0.14), (0.06, 0.02, 1.86), col, dark, rot=(0, 0.16, 0), bevel=0.02),
    ], role="head", piv=hp, outline=0.055)
    ml.tag_part([
        ml.make_box("tw_sL", (0.11, 0.04, 0.09), (-0.08, -0.245, 1.70), col, dark, rot=(0, 0.16, 0), bevel=0.014),
        ml.make_box("tw_sR", (0.11, 0.04, 0.09), ( 0.14, -0.245, 1.66), col, dark, rot=(0, 0.16, 0), bevel=0.014),
        ml.make_icosphere("tw_pL", 0.038, (-0.08, -0.265, 1.70), col, 0xffffff, subdiv=1),
        ml.make_icosphere("tw_pR", 0.038, ( 0.14, -0.265, 1.66), col, 0xffffff, subdiv=1),
    ], role="core", piv=hp, em=True)
    for sx, role in ((-1, "armL"), (1, "armR")):
        ap = (sx * 0.295, 0, 1.32)
        ml.tag_part([
            ml.make_box(f"tw_{role}", (0.16, 0.16, 0.68), (sx * 0.295, 0, 0.98), col, shirt, bevel=0.025),
        ], role=role, piv=ap, outline=0.045)
    for sx, role in ((-1, "legL"), (1, "legR")):
        lp = (sx * 0.12, 0, 0.66)
        ml.tag_part([
            ml.make_box(f"tw_{role}", (0.19, 0.20, 0.66), (sx * 0.12, 0, 0.33), col, pants, bevel=0.025),
        ], role=role, piv=lp, outline=0.045)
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

    batch5 = [
        ("pgbomber",  build_pgbomber,  '+Z', 0x161a0e, 0.045, 0.72),
        ("pgbigpig",  build_pgbigpig,  '+Z', 0x3b1428, 0.045, 0.80),
        ("pgbigfrog", build_pgbigfrog, '+Z', 0x142c12, 0.045, 0.78),
        ("mgmorsel",  build_mgmorsel,  '+Z', 0x1c1414, 0.045, 0.56),
        ("mghusk",    build_mghusk,    '+Z', 0x160c0a, 0.048, 0.48),
        ("mgbloat",   build_mgbloat,   '+Z', 0x16240c, 0.048, 0.62),
        ("twin",      build_twin,      '+Z', 0x09070e, 0.055, 0.46),
    ]

    for key, fn, face_dir, ink, ol, sr in batch5:
        col = fn()
        bpy.context.view_layer.update()
        entry = ml.export_model(col, face_dir=face_dir, ink=ink, outline=ol, shadow_r=sr)
        data[key] = entry
        print(f"  exported {key:10s}: {entry['tris']:5d} tris, {len(entry['parts']):2d} parts")
        ml.render_collection_preview(col, os.path.join(OUT_RENDERS, f"b5_{key}.png"), cam_dist=None, az_deg=145, el_deg=18, res=(512, 512))

    for c in bpy.data.collections:
        c.hide_render = False
    bpy.ops.wm.save_as_mainfile(filepath=OUT_BLEND)

    total_tris = sum(v["tris"] for v in data.values())
    payload = json.dumps(data, separators=(',', ':'))
    header = (
        "/* ---- PART 58: v7_blender_data.js ---- */\n"
        "/* Generated by build_bosses_hero + b3 + b4 + b5 (Blender 3.6.23). Do not edit by hand. */\n"
        f"/* {len(data)} sculpted cartoony models (9 BOSSES + MOBS + VEHICLES + ITEMS/WEAPONS/HATS), {total_tris} tris total. */\n"
        "const VO_BL_DATA = "
    )
    with open(OUT_JS, 'w', encoding='utf-8') as f:
        f.write(header + payload + ";\n")
    size_kb = os.path.getsize(OUT_JS) / 1024
    print(f"WROTE {OUT_JS} ({size_kb:.1f} KB, {total_tris} tris across {len(data)} models)")


if __name__ == "__main__":
    main()
