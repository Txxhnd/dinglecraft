"""build_purg_cast_b8.py — Batch 8: Purgatory Cast (18 sculpted cartoony models covering all 22 P3 Mobs & NPCs).

Mobs (13 unique models covering 16 mob types):
  pgwhat (also pghollow, tintable), pgposs, pghand, pgfeltdan, pgcomic,
  pghen, pgpelican, pgdrummer, pgrat (also pgrat2/pgrat4/pgratb), pgyeti,
  pgdare, pgfrog, pgpig

NPCs (5 unique models + pgratb = all 6 NPCs):
  pgcook, pgprof, pgoldgoat, pgoldergoat, pgweather

All 18 models face -Y in Blender (+Z in Three.js), feet/base at Z = 0.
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


def _add_eyes(col, prefix, z_eye, y_face, gap, r_white, r_pupil, white_col=0xf6f3ea, pupil_col=0x111116, lid_col=None):
    objs = []
    for s in (-1, 1):
        side = "L" if s < 0 else "R"
        objs.append(ml.make_icosphere(f"{prefix}_ew{side}", r_white, (s * gap, y_face, z_eye), col, white_col, scale=(1.0, 0.65, 1.0), subdiv=2))
        pivot = (s * gap, y_face - r_white * 0.58, z_eye)
        pupil = ml.make_icosphere(f"{prefix}_ep{side}", r_pupil, pivot, col, pupil_col, scale=(1.0, 0.55, 1.0), subdiv=1)
        ml.tag_part([pupil], role="pupil" + side, piv=pivot)
        if lid_col is not None:
            objs.append(ml.make_box(f"{prefix}_el{side}", (r_white * 2.15, r_white * 1.1, r_white * 0.95), (s * gap, y_face - r_white * 0.1, z_eye + r_white * 0.52), col, lid_col, bevel=0.012))
    return objs


# ---------------------------------------------------------------------------
# 1. pgwhat — Blank (Felt Hand Puppet, tintable; also reused for pghollow)
# ---------------------------------------------------------------------------
def build_pgwhat():
    col = _clean_col("pgwhat")
    FELT = 0xffffff  # tinted per-instance by loader (PM_FELT)
    CUFF = 0x1a1820
    MOUTH = 0x421018
    ROD = 0x18181e

    # Body sleeve (tapered soft felt tube + black arm cuff)
    body = [
        ml.make_taper_box("pw_body", 0.48, 0.42, 0.42, 0.36, 0.50, (0, 0, 0.27), col, FELT, bevel=0.04),
        ml.make_cylinder("pw_neck", 0.14, 0.14, 0.32, 8, (0, 0.06, 0.62), col, FELT),
        ml.make_box("pw_cuff", (0.52, 0.46, 0.07), (0, 0, 0.035), col, CUFF, bevel=0.015),
    ]
    ml.tag_part(body[:2], role="body_tint", piv=(0, 0, 0), outline=0.036)
    ml.tag_part(body[2:], role="body", piv=(0, 0, 0), outline=0.032)

    # Head upper dome + mouth interior
    h_piv = (0, 0, 0.50)
    head_t = [
        ml.make_taper_box("pw_head", 0.60, 0.54, 0.56, 0.50, 0.34, (0, 0, 0.87), col, FELT, bevel=0.055),
        ml.make_icosphere("pw_crown", 0.28, (0, 0, 1.02), col, FELT, scale=(1.02, 0.90, 0.35), subdiv=2),
    ]
    head_s = [
        ml.make_box("pw_mouth", (0.50, 0.44, 0.06), (0, -0.02, 0.70), col, MOUTH, bevel=0.01),
    ]
    ml.tag_part(head_t, role="head_tint", piv=h_piv, outline=0.038)
    ml.tag_part(head_s, role="head", piv=h_piv, outline=0.0)

    # Hinged lower jaw (pivot at back of mouth y=+0.26, z=0.70)
    j_piv = (0, 0.26, 0.70)
    jaw = [
        ml.make_taper_box("pw_jaw", 0.54, 0.48, 0.58, 0.52, 0.19, (0, 0.0, 0.60), col, FELT, bevel=0.045),
    ]
    ml.tag_part(jaw, role="jaw_tint", piv=j_piv, outline=0.036)

    # Felt mitts + puppeteer rods
    for s, rn, rt in ((-1, "armL", "armL_tint"), (1, "armR", "armR_tint")):
        ap = (s * 0.32, -0.05, 0.42)
        mt = [
            ml.make_icosphere(f"pw_mitt{rn}", 0.095, (s * 0.32, -0.06, 0.42), col, FELT, scale=(0.88, 0.72, 1.05), subdiv=2),
            ml.make_icosphere(f"pw_th{rn}", 0.045, (s * 0.25, -0.09, 0.46), col, FELT, scale=(0.8, 0.8, 1.1), subdiv=1),
        ]
        rd = [
            ml.make_cylinder(f"pw_rod{rn}", 0.012, 0.012, 0.395, 6, (s * 0.32, -0.06, 0.1975), col, ROD),
        ]
        ml.tag_part(mt, role=rt, piv=ap, outline=0.028)
        ml.tag_part(rd, role=rn, piv=ap, outline=0.0)
    return col


# ---------------------------------------------------------------------------
# 2. pgposs — Possessed Hollow (Purple Felt Puppet + chest lump + 4 finger legs)
# ---------------------------------------------------------------------------
def build_pgposs():
    col = _clean_col("pgposs")
    FELT = 0x7a4fa0
    FELT_DK = 0x5c367d
    SKIN = 0xe8b9a0
    NAIL = 0xd6c2a8
    CUFF = 0x1a1820
    MOUTH = 0x3a0c16
    ROD = 0x18181e

    # Body lifted to z=0.38 so 4 finger legs run underneath
    body = [
        ml.make_taper_box("pp_body", 0.48, 0.42, 0.42, 0.36, 0.50, (0, 0, 0.65), col, FELT, bevel=0.045),
        ml.make_cylinder("pp_neck", 0.14, 0.14, 0.32, 8, (0, 0.06, 1.0), col, FELT),
        ml.make_box("pp_cuff", (0.52, 0.46, 0.07), (0, 0, 0.40), col, CUFF, bevel=0.015),
    ]
    ml.tag_part(body, role="body", piv=(0, 0, 0.38), outline=0.036)

    # Pulsing chest lump
    lump = [ml.make_icosphere("pp_lump", 0.12, (0.04, -0.20, 0.68), col, FELT_DK, scale=(1.05, 0.85, 0.95), subdiv=2)]
    ml.tag_part(lump, role="lump", piv=(0, 0, 0.38), outline=0.025)

    # Head with wide creepy googly eyes
    h_piv = (0, 0, 0.88)
    head = [
        ml.make_taper_box("pp_head", 0.62, 0.54, 0.58, 0.50, 0.34, (0, 0, 1.25), col, FELT, bevel=0.055),
        ml.make_icosphere("pp_crown", 0.28, (0, 0, 1.40), col, FELT, scale=(1.04, 0.90, 0.34), subdiv=2),
        ml.make_box("pp_mouth", (0.50, 0.44, 0.06), (0, -0.02, 1.08), col, MOUTH, bevel=0.01),
    ] + _add_eyes(col, "pp", 1.30, -0.27, 0.14, 0.095, 0.042, 0xf8f5eb, 0x100c14)
    ml.tag_part(head, role="head", piv=h_piv, outline=0.036)

    jaw = [ml.make_taper_box("pp_jaw", 0.56, 0.48, 0.58, 0.52, 0.19, (0, 0.0, 0.98), col, FELT_DK, bevel=0.045)]
    ml.tag_part(jaw, role="jaw", piv=(0, 0.26, 1.08), outline=0.034)

    for s, rn in ((-1, "armL"), (1, "armR")):
        ap = (s * 0.33, -0.05, 0.80)
        m = [
            ml.make_icosphere(f"pp_mitt{rn}", 0.095, (s * 0.33, -0.06, 0.80), col, FELT, scale=(0.88, 0.72, 1.05), subdiv=2),
            ml.make_cylinder(f"pp_rod{rn}", 0.012, 0.012, 0.45, 6, (s * 0.33, -0.06, 0.55), col, ROD),
        ]
        ml.tag_part(m, role=rn, piv=ap, outline=0.028)

    # 4 Pale human fingertip legs poking out beneath sleeve
    for i in range(4):
        lx = -0.18 + i * 0.12
        ly = -(i % 2) * 0.05
        lp = (lx, ly, 0.40)
        lg = [
            ml.make_cylinder(f"pp_fl{i}", 0.038, 0.044, 0.38, 8, (lx, ly, 0.21), col, SKIN, bevel=0.01),
            ml.make_icosphere(f"pp_ft{i}", 0.040, (lx, ly, 0.03), col, SKIN, scale=(1.0, 1.15, 0.8), subdiv=1),
            ml.make_box(f"pp_fn{i}", (0.046, 0.028, 0.045), (lx, ly - 0.034, 0.05), col, NAIL, bevel=0.006),
        ]
        ml.tag_part(lg, role=f"leg{i}", piv=lp, outline=0.022)
    return col


# ---------------------------------------------------------------------------
# 3. pghand — The Hands (Disembodied pale hand scuttling on 4 articulated fingers)
# ---------------------------------------------------------------------------
def build_pghand():
    col = _clean_col("pghand")
    SKIN = 0xe8b9a0
    SKIN_DK = 0xd29a80
    PALM_LT = 0xf2cfb8
    NAIL = 0xdfd0bc
    CUFF = 0x16161c

    p_piv = (0, 0, 0.42)
    palm = [
        ml.make_box("ph_palm", (0.46, 0.50, 0.15), (0, 0, 0.42), col, SKIN, bevel=0.045, segs=2),
        ml.make_box("ph_under", (0.42, 0.26, 0.04), (0, -0.08, 0.34), col, PALM_LT, bevel=0.01),
        ml.make_box("ph_cuff", (0.38, 0.14, 0.22), (0, 0.30, 0.44), col, CUFF, bevel=0.025),
    ]
    for i in range(4):
        palm.append(ml.make_icosphere(f"ph_kn{i}", 0.048, (-0.15 + i * 0.10, -0.20, 0.50), col, SKIN_DK, scale=(1.0, 1.0, 0.72), subdiv=1))
    ml.tag_part(palm, role="palm", piv=p_piv, outline=0.032)

    # Raised thumb like a head
    th_piv = (0.23, -0.10, 0.46)
    thumb = [
        ml.make_cylinder("ph_th", 0.052, 0.044, 0.30, 8, (0.26, -0.10, 0.61), col, SKIN, rot=(0, 0.22, 0), bevel=0.012),
        ml.make_icosphere("ph_thtip", 0.045, (0.29, -0.10, 0.75), col, SKIN, subdiv=1),
        ml.make_box("ph_thnail", (0.055, 0.026, 0.065), (0.28, -0.142, 0.72), col, NAIL, bevel=0.006),
    ]
    ml.tag_part(thumb, role="thumb", piv=th_piv, outline=0.025)

    # 4 Articulated fingers (proximal f{i}a + distal f{i}b)
    for i in range(4):
        fx = -0.165 + i * 0.11
        piv_a = (fx, -0.22, 0.42)
        fa = [
            ml.make_cylinder(f"ph_fa{i}", 0.044, 0.038, 0.26, 8, (fx, -0.35, 0.42), col, SKIN, rot=(math.pi / 2, 0, 0), bevel=0.01),
            ml.make_icosphere(f"ph_fj{i}", 0.042, (fx, -0.48, 0.42), col, SKIN_DK, subdiv=1),
        ]
        ml.tag_part(fa, role=f"f{i}a", piv=piv_a, outline=0.022)

        piv_b = (fx, -0.48, 0.42)
        fb = [
            ml.make_cylinder(f"ph_fb{i}", 0.035, 0.040, 0.32, 8, (fx, -0.48, 0.26), col, SKIN, bevel=0.01),
            ml.make_icosphere(f"ph_ft{i}", 0.037, (fx, -0.48, 0.09), col, SKIN, subdiv=1),
            ml.make_box(f"ph_fn{i}", (0.044, 0.024, 0.052), (fx, -0.515, 0.12), col, NAIL, bevel=0.005),
        ]
        ml.tag_part(fb, role=f"f{i}b", piv=piv_b, outline=0.022)
    return col


# ---------------------------------------------------------------------------
# 4. pgfeltdan — Felt Dan (Burlap ragdoll Dan with button eyes & giant fist)
# ---------------------------------------------------------------------------
def build_pgfeltdan():
    col = _clean_col("pgfeltdan")
    BURLAP = 0xa87e52
    BURLAP_DK = 0x7a5a36
    FIST = 0xb88c5e
    STITCH = 0xf4f2e6
    BTN = 0x261a12
    THREAD = 0x8a7052

    # Legs
    for s, rn in ((-1, "legL"), (1, "legR")):
        lp = (s * 0.13, 0, 0.72)
        lg = [
            ml.make_taper_box(f"fd_{rn}", 0.22, 0.24, 0.24, 0.25, 0.70, (s * 0.13, 0, 0.36), col, BURLAP_DK, bevel=0.035),
        ]
        ml.tag_part(lg, role=rn, piv=lp, outline=0.034)

    # Torso + center seam stitches + patch
    body = [
        ml.make_taper_box("fd_torso", 0.48, 0.28, 0.54, 0.30, 0.76, (0, 0, 1.06), col, BURLAP, bevel=0.04),
        ml.make_box("fd_patch", (0.14, 0.03, 0.14), (-0.12, -0.155, 1.14), col, BURLAP_DK, bevel=0.008),
    ]
    for k in range(5):
        body.append(ml.make_box(f"fd_st{k}", (0.07, 0.025, 0.024), (0, -0.15, 0.82 + k * 0.12), col, STITCH, bevel=0.004))
    ml.tag_part(body, role="body", piv=(0, 0, 0), outline=0.038)

    # Left normal burlap arm
    aL = [ml.make_taper_box("fd_aL", 0.18, 0.20, 0.21, 0.22, 0.66, (-0.37, 0, 1.05), col, BURLAP, bevel=0.032)]
    ml.tag_part(aL, role="armL", piv=(-0.37, 0, 1.36), outline=0.034)

    # Right arm + GIANT oversized burlap fist!
    aR = [
        ml.make_taper_box("fd_aR", 0.20, 0.22, 0.22, 0.23, 0.56, (0.37, 0, 1.10), col, BURLAP, bevel=0.032),
        ml.make_box("fd_fist", (0.44, 0.44, 0.44), (0.37, -0.04, 0.64), col, FIST, bevel=0.07, segs=2),
        ml.make_box("fd_fkn1", (0.12, 0.08, 0.12), (0.24, -0.24, 0.58), col, BURLAP_DK, bevel=0.02),
        ml.make_box("fd_fkn2", (0.12, 0.08, 0.12), (0.37, -0.25, 0.58), col, BURLAP_DK, bevel=0.02),
        ml.make_box("fd_fkn3", (0.12, 0.08, 0.12), (0.50, -0.24, 0.58), col, BURLAP_DK, bevel=0.02),
    ]
    ml.tag_part(aR, role="armR", piv=(0.37, 0, 1.36), outline=0.038)

    # Stitched head + button eyes + stitched frown
    hp = (0, 0, 1.40)
    head = [
        ml.make_box("fd_head", (0.50, 0.50, 0.50), (0, 0, 1.65), col, BURLAP, bevel=0.055, segs=2),
        ml.make_box("fd_mouth", (0.24, 0.03, 0.035), (0, -0.255, 1.53), col, 0x4a3018, bevel=0.005),
    ]
    for s in (-1, 1):
        head.append(ml.make_cylinder(f"fd_btn{s}", 0.085, 0.085, 0.035, 10, (s * 0.125, -0.26, 1.69), col, BTN, rot=(math.pi / 2, 0, 0), bevel=0.008))
        head.append(ml.make_box(f"fd_th1{s}", (0.07, 0.02, 0.018), (s * 0.125, -0.28, 1.69), col, THREAD, rot=(0, 0.78, 0), bevel=0.006))
        head.append(ml.make_box(f"fd_th2{s}", (0.07, 0.02, 0.018), (s * 0.125, -0.28, 1.69), col, THREAD, rot=(0, -0.78, 0), bevel=0.006))
    for k in range(3):
        head.append(ml.make_box(f"fd_hst{k}", (0.022, 0.022, 0.07), (-0.12 + k * 0.12, -0.255, 1.85), col, STITCH, bevel=0.007))
    ml.tag_part(head, role="head", piv=hp, outline=0.038)
    return col


# ---------------------------------------------------------------------------
# 5. pgcomic — The Comic (Basset hound hand puppet with drooping ears & mic)
# ---------------------------------------------------------------------------
def build_pgcomic():
    col = _clean_col("pgcomic")
    TAN = 0xc89a5a
    EAR = 0x764624
    CHEST = 0xe8d4aa
    CUFF = 0x1a1820
    NOSE = 0x18161a
    MIC_HD = 0x9aa0aa
    MIC_BD = 0x2a2a32
    MOUTH = 0x421018

    body = [
        ml.make_taper_box("pc_body", 0.52, 0.44, 0.46, 0.38, 0.52, (0, 0, 0.28), col, TAN, bevel=0.045),
        ml.make_cylinder("pc_neck", 0.13, 0.13, 0.33, 8, (0, 0.04, 0.64), col, TAN),
        ml.make_box("pc_chest", (0.28, 0.06, 0.30), (0, -0.20, 0.32), col, CHEST, bevel=0.02),
        ml.make_box("pc_cuff", (0.56, 0.48, 0.07), (0, 0, 0.035), col, CUFF, bevel=0.015),
    ]
    ml.tag_part(body, role="body", piv=(0, 0, 0), outline=0.036)

    hp = (0, 0, 0.54)
    head = [
        ml.make_taper_box("pc_head", 0.58, 0.54, 0.54, 0.50, 0.34, (0, 0, 0.90), col, TAN, bevel=0.055),
        ml.make_box("pc_muzz", (0.32, 0.22, 0.16), (0, -0.34, 0.80), col, TAN, bevel=0.04),
        ml.make_icosphere("pc_nose", 0.075, (0, -0.45, 0.84), col, NOSE, scale=(1.15, 0.85, 0.78), subdiv=2),
        ml.make_box("pc_mouth", (0.48, 0.42, 0.05), (0, -0.02, 0.73), col, MOUTH, bevel=0.016),
    ] + _add_eyes(col, "pc", 0.94, -0.27, 0.135, 0.078, 0.036, 0xf6f2e4, 0x141216, lid_col=0xa6743e)
    for s in (-1, 1):
        head.append(ml.make_taper_box(f"pc_ear{s}", 0.11, 0.24, 0.07, 0.18, 0.52, (s * 0.33, 0.02, 0.74), col, EAR, rot=(0, s * 0.12, 0), bevel=0.025))
    ml.tag_part(head, role="head", piv=hp, outline=0.036)

    jaw = [
        ml.make_taper_box("pc_jaw", 0.54, 0.50, 0.58, 0.54, 0.18, (0, -0.02, 0.64), col, 0xb88a4e, bevel=0.04),
        ml.make_icosphere("pc_jwL", 0.08, (-0.18, -0.26, 0.68), col, TAN, scale=(0.85, 1.1, 0.95), subdiv=1),
        ml.make_icosphere("pc_jwR", 0.08, (0.18, -0.26, 0.68), col, TAN, scale=(0.85, 1.1, 0.95), subdiv=1),
    ]
    ml.tag_part(jaw, role="jaw", piv=(0, 0.27, 0.73), outline=0.034)

    aL = [
        ml.make_icosphere("pc_mL", 0.095, (-0.34, -0.06, 0.42), col, TAN, scale=(0.88, 0.75, 1.05), subdiv=2),
        ml.make_cylinder("pc_rL", 0.012, 0.012, 0.39, 6, (-0.34, -0.06, 0.195), col, 0x18181e),
    ]
    ml.tag_part(aL, role="armL", piv=(-0.34, -0.06, 0.42), outline=0.026)

    aR = [
        ml.make_icosphere("pc_mR", 0.095, (0.34, -0.06, 0.42), col, TAN, scale=(0.88, 0.75, 1.05), subdiv=2),
        ml.make_cylinder("pc_rR", 0.012, 0.012, 0.39, 6, (0.34, -0.06, 0.195), col, 0x18181e),
        ml.make_cylinder("pc_micH", 0.024, 0.028, 0.22, 8, (0.37, -0.115, 0.52), col, MIC_BD),
        ml.make_icosphere("pc_micT", 0.055, (0.37, -0.115, 0.65), col, MIC_HD, subdiv=2),
    ]
    ml.tag_part(aR, role="armR", piv=(0.34, -0.06, 0.42), outline=0.028)
    return col


# ---------------------------------------------------------------------------
# 6. pghen — Rubber Hen (Squeaky yellow rubber chicken with comb & open beak)
# ---------------------------------------------------------------------------
def build_pghen():
    col = _clean_col("pghen")
    YEL = 0xf4d438
    YEL_DK = 0xe4be28
    OR = 0xe88a1e
    RED = 0xd6281e

    for s, rn in ((-1, "legL"), (1, "legR")):
        lp = (s * 0.08, 0, 0.24)
        lg = [
            ml.make_cylinder(f"pn_{rn}", 0.022, 0.024, 0.22, 6, (s * 0.08, 0, 0.13), col, OR),
            ml.make_box(f"pn_ft{rn}", (0.08, 0.12, 0.03), (s * 0.08, -0.03, 0.018), col, OR, bevel=0.008),
        ]
        ml.tag_part(lg, role=rn, piv=lp, outline=0.02)

    body = [
        ml.make_icosphere("pn_body", 0.24, (0, 0.02, 0.39), col, YEL, scale=(0.82, 1.12, 0.72), subdiv=2),
        ml.make_taper_box("pn_tail", 0.14, 0.08, 0.06, 0.04, 0.18, (0, 0.26, 0.46), col, YEL_DK, rot=(-0.65, 0, 0), bevel=0.015),
    ]
    ml.tag_part(body, role="body", piv=(0, 0, 0), outline=0.03)

    for s, rn in ((-1, "wingL"), (1, "wingR")):
        wg = [ml.make_taper_box(f"pn_{rn}", 0.05, 0.28, 0.04, 0.20, 0.20, (s * 0.174, 0.0, 0.36), col, YEL_DK, bevel=0.015)]
        ml.tag_part(wg, role=rn, piv=(s * 0.16, 0, 0.44), outline=0.022)

    neck = [ml.make_cylinder("pn_neck", 0.068, 0.054, 0.38, 8, (0, -0.18, 0.69), col, YEL, rot=(0.12, 0, 0), bevel=0.012)]
    ml.tag_part(neck, role="neck", piv=(0, -0.20, 0.50), outline=0.026)

    hp = (0, -0.22, 0.88)
    head = [
        ml.make_icosphere("pn_head", 0.11, (0, -0.22, 0.95), col, YEL, scale=(0.92, 1.08, 0.95), subdiv=2),
        ml.make_box("pn_comb1", (0.04, 0.16, 0.09), (0, -0.20, 1.07), col, RED, bevel=0.015),
        ml.make_icosphere("pn_comb2", 0.045, (0, -0.25, 1.09), col, RED, subdiv=1),
        ml.make_taper_box("pn_bku", 0.09, 0.06, 0.04, 0.03, 0.16, (0, -0.37, 0.96), col, OR, rot=(math.pi / 2, 0, 0), bevel=0.01),
    ] + _add_eyes(col, "pn", 0.98, -0.30, 0.065, 0.038, 0.019)
    ml.tag_part(head, role="head", piv=hp, outline=0.026)

    jaw = [ml.make_taper_box("pn_bkl", 0.08, 0.05, 0.04, 0.03, 0.14, (0, -0.36, 0.90), col, OR, rot=(math.pi / 2 + 0.45, 0, 0), bevel=0.01)]
    ml.tag_part(jaw, role="jaw", piv=(0, -0.30, 0.93), outline=0.02)
    return col


# ---------------------------------------------------------------------------
# 7. pgpelican — The Pelican (White water bird, huge orange pouch beak, fish)
# ---------------------------------------------------------------------------
def build_pgpelican():
    col = _clean_col("pgpelican")
    WH = 0xf4f4ee
    WH_DK = 0xdad8d0
    OR = 0xe8902a
    POUCH = 0xf2c258
    TIP = 0x26262e
    FISH = 0x789cb4
    FISH_DK = 0x54768c

    for s, rn in ((-1, "legL"), (1, "legR")):
        lp = (s * 0.12, 0, 0.68)
        lg = [
            ml.make_cylinder(f"pl_{rn}", 0.040, 0.048, 0.68, 8, (s * 0.12, 0, 0.37), col, OR),
            ml.make_box(f"pl_ft{rn}", (0.12, 0.20, 0.05), (s * 0.12, -0.05, 0.028), col, OR, bevel=0.012),
        ]
        ml.tag_part(lg, role=rn, piv=lp, outline=0.026)

    body = [
        ml.make_icosphere("pl_body", 0.37, (0, 0.02, 0.94), col, WH, scale=(0.88, 0.84, 0.96), subdiv=2),
        ml.make_taper_box("pl_tail", 0.28, 0.16, 0.16, 0.08, 0.24, (0, 0.32, 0.78), col, WH_DK, rot=(-0.8, 0, 0), bevel=0.025),
        ml.make_cylinder("pl_neck", 0.11, 0.095, 0.28, 8, (0, -0.04, 1.33), col, WH, bevel=0.015),
    ]
    ml.tag_part(body, role="body", piv=(0, 0, 0), outline=0.038)

    for s, rn in ((-1, "armL"), (1, "armR")):
        ap = (s * 0.32, 0, 1.14)
        wg = [
            ml.make_taper_box(f"pl_{rn}", 0.09, 0.32, 0.11, 0.36, 0.52, (s * 0.33, 0.03, 0.88), col, WH, bevel=0.025),
            ml.make_taper_box(f"pl_tip{rn}", 0.075, 0.22, 0.10, 0.30, 0.18, (s * 0.33, 0.05, 0.56), col, TIP, bevel=0.02),
        ]
        ml.tag_part(wg, role=rn, piv=ap, outline=0.032)

    # Fish held in right wing (separate toggleable part!)
    fish = [
        ml.make_icosphere("pl_fishb", 0.12, (0.33, -0.24, 0.54), col, FISH, scale=(0.45, 1.75, 0.72), subdiv=2),
        ml.make_taper_box("pl_fisht", 0.04, 0.06, 0.04, 0.18, 0.14, (0.33, -0.02, 0.54), col, FISH_DK, rot=(math.pi / 2, 0, 0), bevel=0.008),
    ]
    ml.turn_prop(fish, (0.33, -0.10, 0.54), 0.78)
    ml.tag_part(fish, role="fish", piv=(0.33, -0.10, 0.54), outline=0.022)

    hp = (0, -0.04, 1.44)
    head = [
        ml.make_icosphere("pl_head", 0.19, (0, -0.04, 1.62), col, WH, scale=(0.90, 0.96, 0.92), subdiv=2),
        ml.make_taper_box("pl_bku", 0.20, 0.07, 0.13, 0.05, 0.50, (0, -0.40, 1.60), col, OR, rot=(math.pi / 2, 0, 0), bevel=0.015),
        ml.make_box("pl_bkh", (0.07, 0.05, 0.07), (0, -0.65, 1.56), col, 0xc86a14, bevel=0.01),
    ] + _add_eyes(col, "pl", 1.67, -0.19, 0.095, 0.045, 0.022)
    ml.tag_part(head, role="head", piv=hp, outline=0.032)

    jaw = [
        ml.make_taper_box("pl_pouch", 0.16, 0.18, 0.08, 0.08, 0.48, (0, -0.39, 1.50), col, POUCH, rot=(math.pi / 2, 0, 0), bevel=0.025),
    ]
    ml.tag_part(jaw, role="jaw", piv=(0, -0.18, 1.54), outline=0.028)
    return col


# ---------------------------------------------------------------------------
# 8. pgdrummer — The Drummer (Burly charcoal gorilla with brow & drumsticks)
# ---------------------------------------------------------------------------
def build_pgdrummer():
    col = _clean_col("pgdrummer")
    FUR = 0x535466
    SKIN = 0x6a6460
    DK = 0x24242a
    WOOD = 0xd8b878
    TOOTH = 0xf4f0e0

    for s, rn in ((-1, "legL"), (1, "legR")):
        lp = (s * 0.19, 0, 0.50)
        lg = [
            ml.make_taper_box(f"pd_{rn}", 0.24, 0.26, 0.28, 0.28, 0.48, (s * 0.19, 0, 0.26), col, FUR, bevel=0.04),
            ml.make_box(f"pd_ft{rn}", (0.28, 0.36, 0.10), (s * 0.19, -0.05, 0.05), col, DK, bevel=0.025),
        ]
        ml.tag_part(lg, role=rn, piv=lp, outline=0.036)

    body = [
        ml.make_taper_box("pd_torso", 0.72, 0.48, 0.86, 0.56, 0.84, (0, 0, 0.88), col, FUR, bevel=0.065),
        ml.make_cylinder("pd_neck", 0.13, 0.13, 0.34, 8, (0, 0.04, 1.4), col, FUR),
        ml.make_box("pd_chest", (0.46, 0.08, 0.42), (0, -0.26, 0.94), col, SKIN, bevel=0.03),
        ml.make_icosphere("pd_shL", 0.18, (-0.42, 0, 1.22), col, FUR, subdiv=1),
        ml.make_icosphere("pd_shR", 0.18, (0.42, 0, 1.22), col, FUR, subdiv=1),
    ]
    ml.tag_part(body, role="body", piv=(0, 0, 0), outline=0.042)

    for s, rn, sn in ((-1, "armL", "stickL"), (1, "armR", "stickR")):
        ap = (s * 0.50, 0, 1.22)
        arm = [
            ml.make_taper_box(f"pd_{rn}", 0.26, 0.28, 0.24, 0.26, 0.84, (s * 0.50, 0, 0.80), col, FUR, bevel=0.045),
            ml.make_box(f"pd_hd{rn}", (0.24, 0.26, 0.16), (s * 0.50, -0.02, 0.34), col, DK, bevel=0.035),
        ]
        ml.tag_part(arm, role=rn, piv=ap, outline=0.038)
        stk = [
            ml.make_cylinder(f"pd_{sn}", 0.024, 0.018, 0.50, 6, (s * 0.50, -0.28, 0.36), col, WOOD, rot=(math.pi / 2, 0, 0)),
            ml.make_icosphere(f"pd_st{sn}", 0.045, (s * 0.50, -0.53, 0.36), col, WOOD, subdiv=1),
        ]
        ml.turn_prop(stk, (s * 0.50, -0.06, 0.36), s * 0.52)
        ml.tag_part(stk, role=sn, piv=(s * 0.50, -0.06, 0.36), outline=0.018)

    hp = (0, 0, 1.30)
    head = [
        ml.make_taper_box("pd_head", 0.52, 0.46, 0.46, 0.42, 0.36, (0, 0, 1.66), col, FUR, bevel=0.055),
        ml.make_box("pd_brow", (0.58, 0.16, 0.10), (0, -0.24, 1.76), col, DK, bevel=0.025),
        ml.make_box("pd_muzz", (0.36, 0.16, 0.14), (0, -0.26, 1.56), col, SKIN, bevel=0.03),
    ] + _add_eyes(col, "pd", 1.67, -0.23, 0.11, 0.055, 0.026, 0xf6f0de, 0x1a0e08)
    ml.tag_part(head, role="head", piv=hp, outline=0.038)

    jaw = [
        ml.make_taper_box("pd_jaw", 0.44, 0.42, 0.48, 0.46, 0.18, (0, -0.04, 1.40), col, 0x544e4a, bevel=0.035),
    ]
    for i in range(4):
        jaw.append(ml.make_box(f"pd_t{i}", (0.055, 0.04, 0.07), (-0.12 + i * 0.08, -0.24, 1.49), col, TOOTH, bevel=0.008))
    ml.tag_part(jaw, role="jaw", piv=(0, 0.22, 1.48), outline=0.034)
    return col


# ---------------------------------------------------------------------------
# 9. pgrat — Lab Rat (also pgrat2/pgrat4/pgratb! Lab coat, snout, whiskers)
# ---------------------------------------------------------------------------
def build_pgrat():
    col = _clean_col("pgrat")
    FUR = 0xb9aaa4
    COAT = 0xf8f8f4
    PANTS = 0x8591ac
    PINK = 0xe89ca6
    NOSE = 0xe87688
    PEN = 0x3a6aa8

    for s, rn in ((-1, "legL"), (1, "legR")):
        lp = (s * 0.095, 0, 0.70)
        lg = [
            ml.make_taper_box(f"pr_{rn}", 0.15, 0.16, 0.17, 0.18, 0.66, (s * 0.095, 0, 0.36), col, PANTS, bevel=0.025),
            ml.make_box(f"pr_ft{rn}", (0.16, 0.24, 0.07), (s * 0.095, -0.04, 0.035), col, PINK, bevel=0.02),
        ]
        ml.tag_part(lg, role=rn, piv=lp, outline=0.028)

    body = [
        ml.make_taper_box("pr_coat", 0.44, 0.30, 0.38, 0.26, 0.86, (0, 0, 0.90), col, COAT, bevel=0.035),
        ml.make_box("pr_pen", (0.07, 0.035, 0.16), (0.10, -0.145, 1.12), col, PEN, bevel=0.005),
        ml.make_horn("pr_tail", [((0, 0.15, 0.56), 0.036), ((0, 0.38, 0.48), 0.028), ((0.06, 0.60, 0.56), 0.018)], 6, col, PINK),
    ]
    ml.tag_part(body, role="body", piv=(0, 0, 0), outline=0.034)

    for s, rn in ((-1, "armL"), (1, "armR")):
        ap = (s * 0.25, 0, 1.26)
        arm = [
            ml.make_taper_box(f"pr_{rn}", 0.12, 0.14, 0.14, 0.16, 0.54, (s * 0.25, 0, 0.99), col, COAT, bevel=0.022),
            ml.make_icosphere(f"pr_pw{rn}", 0.065, (s * 0.25, 0, 0.69), col, PINK, subdiv=1),
        ]
        ml.tag_part(arm, role=rn, piv=ap, outline=0.026)

    hp = (0, 0, 1.32)
    head = [
        ml.make_icosphere("pr_head", 0.20, (0, 0, 1.48), col, FUR, scale=(0.95, 1.0, 0.90), subdiv=2),
        ml.make_taper_box("pr_snout", 0.22, 0.18, 0.10, 0.09, 0.28, (0, -0.26, 1.43), col, FUR, rot=(math.pi / 2, 0, 0), bevel=0.025),
        ml.make_icosphere("pr_nose", 0.062, (0, -0.41, 1.44), col, NOSE, subdiv=1),
        ml.make_box("pr_tooth", (0.045, 0.02, 0.045), (0, -0.31, 1.35), col, 0xfffef0, bevel=0.005),
    ] + _add_eyes(col, "pr", 1.54, -0.17, 0.095, 0.046, 0.024)
    for s in (-1, 1):
        head.append(ml.make_cylinder(f"pr_eo{s}", 0.125, 0.125, 0.035, 10, (s * 0.15, 0.02, 1.67), col, FUR, rot=(math.pi / 2, 0, 0), bevel=0.008))
        head.append(ml.make_cylinder(f"pr_ei{s}", 0.09, 0.09, 0.020, 8, (s * 0.15, 0.0, 1.67), col, PINK, rot=(math.pi / 2, 0, 0)))
    ml.tag_part(head, role="head", piv=hp, outline=0.03)

    # Whiskers (separate `hair` role so pmSinge scales them!)
    hair = []
    for s in (-1, 1):
        for j in (-1, 1):
            hair.append(ml.make_cylinder(f"pr_wh{s}_{j}", 0.011, 0.008, 0.22, 5, (s * 0.14, -0.33, 1.43 + j * 0.035), col, 0x594652, rot=(0, math.pi / 2 - s * j * 0.24, 0)))
    ml.tag_part(hair, role="hair", piv=(0, -0.33, 1.43), outline=0.0)
    return col


# ---------------------------------------------------------------------------
# 10. pgyeti — The Yeti (2.6m shaggy white brute + blue face + dirty sneakers)
# ---------------------------------------------------------------------------
def build_pgyeti():
    col = _clean_col("pgyeti")
    FUR = 0xeceae4
    FUR_DK = 0xd2d0c6
    FACE = 0x7688a2
    NOSE = 0x48566a
    SHOE = 0xe4e2d8
    LACE = 0x86867c
    SOLE = 0x585046
    TOOTH = 0xf4f0de

    for s, rn in ((-1, "legL"), (1, "legR")):
        lp = (s * 0.28, 0, 0.60)
        lg = [
            ml.make_taper_box(f"py_{rn}", 0.34, 0.36, 0.38, 0.38, 0.44, (s * 0.28, 0, 0.38), col, FUR, bevel=0.05),
            ml.make_box(f"py_sh{rn}", (0.36, 0.56, 0.16), (s * 0.28, -0.08, 0.11), col, SHOE, bevel=0.035),
            ml.make_box(f"py_lc{rn}", (0.28, 0.18, 0.04), (s * 0.28, -0.18, 0.19), col, LACE, bevel=0.008),
            ml.make_box(f"py_sl{rn}", (0.37, 0.58, 0.05), (s * 0.28, -0.08, 0.025), col, SOLE, bevel=0.01),
        ]
        ml.tag_part(lg, role=rn, piv=lp, outline=0.042)

    body = [
        ml.make_taper_box("py_torso", 1.12, 0.82, 1.24, 0.88, 1.28, (0, 0, 1.24), col, FUR, bevel=0.10, segs=2),
    ]
    for i in range(5):
        body.append(ml.make_taper_box(f"py_tf{i}", 0.06, 0.06, 0.20, 0.12, 0.28, (-0.42 + i * 0.21, -0.43, 0.62), col, FUR_DK, bevel=0.02))
    ml.tag_part(body, role="body", piv=(0, 0, 0), outline=0.046)

    for s, rn in ((-1, "armL"), (1, "armR")):
        ap = (s * 0.74, 0, 1.80)
        arm = [
            ml.make_taper_box(f"py_{rn}", 0.28, 0.34, 0.45, 0.46, 1.10, (s * 0.74, 0, 1.32), col, FUR, bevel=0.055),
            ml.make_box(f"py_hd{rn}", (0.35, 0.36, 0.29), (s * 0.74, -0.02, 0.76), col, FACE, bevel=0.045),
        ]
        ml.tag_part(arm, role=rn, piv=ap, outline=0.042)

    hp = (0, 0, 1.86)
    head = [
        ml.make_taper_box("py_head", 0.98, 0.76, 0.88, 0.70, 0.54, (0, 0, 2.38), col, FUR, bevel=0.09, segs=2),
        ml.make_box("py_face", (0.80, 0.08, 0.34), (0, -0.38, 2.38), col, FACE, bevel=0.03),
        ml.make_box("py_brow", (0.94, 0.22, 0.14), (0, -0.40, 2.58), col, FUR_DK, bevel=0.025),
        ml.make_box("py_nose", (0.20, 0.12, 0.12), (0, -0.44, 2.30), col, NOSE, bevel=0.025),
    ] + _add_eyes(col, "py", 2.45, -0.42, 0.20, 0.055, 0.026)
    for i in range(5):
        head.append(ml.make_box(f"py_ut{i}", (0.09, 0.06, 0.09), (-0.24 + i * 0.12, -0.39, 2.13), col, TOOTH, bevel=0.012))
    ml.tag_part(head, role="head", piv=hp, outline=0.046)

    jaw = [
        ml.make_taper_box("py_jaw", 0.88, 0.72, 0.94, 0.76, 0.28, (0, -0.02, 1.98), col, FUR_DK, bevel=0.06),
    ]
    for i in range(5):
        jaw.append(ml.make_box(f"py_lt{i}", (0.09, 0.06, 0.10), (-0.24 + i * 0.12, -0.37, 2.12), col, TOOTH, bevel=0.012))
    ml.tag_part(jaw, role="jaw", piv=(0, 0.38, 2.14), outline=0.042)
    return col


# ---------------------------------------------------------------------------
# 11. pgdare — The Daredevil (Yellow crash-test dummy, stunt suit, red helmet)
# ---------------------------------------------------------------------------
def build_pgdare():
    col = _clean_col("pgdare")
    YEL = 0xf2c81e
    SUIT = 0xf4f4f0
    RED = 0xd62a2a
    BLK = 0x1c1c22

    for s, rn in ((-1, "legL"), (1, "legR")):
        lp = (s * 0.12, 0, 0.66)
        lg = [
            ml.make_taper_box(f"pr2_{rn}", 0.19, 0.21, 0.21, 0.22, 0.62, (s * 0.12, 0, 0.35), col, SUIT, bevel=0.03),
            ml.make_box(f"pr2_bt{rn}", (0.21, 0.30, 0.11), (s * 0.12, -0.04, 0.055), col, BLK, bevel=0.022),
        ]
        ml.tag_part(lg, role=rn, piv=lp, outline=0.032)

    body = [
        ml.make_taper_box("pr2_torso", 0.48, 0.28, 0.54, 0.32, 0.64, (0, 0, 0.98), col, SUIT, bevel=0.04),
        ml.make_box("pr2_str", (0.13, 0.34, 0.65), (0, 0, 0.98), col, RED, bevel=0.01),
        ml.make_cylinder("pr2_tgt", 0.095, 0.095, 0.025, 10, (0.14, -0.16, 1.12), col, YEL, rot=(math.pi / 2, 0, 0)),
        ml.make_box("pr2_tq1", (0.055, 0.03, 0.055), (0.115, -0.168, 1.145), col, BLK, bevel=0.009),
        ml.make_box("pr2_tq2", (0.055, 0.03, 0.055), (0.165, -0.168, 1.095), col, BLK, bevel=0.009),
    ]
    ml.tag_part(body, role="body", piv=(0, 0, 0), outline=0.036)

    for s, rn in ((-1, "armL"), (1, "armR")):
        ap = (s * 0.34, 0, 1.24)
        arm = [
            ml.make_taper_box(f"pr2_{rn}", 0.16, 0.18, 0.18, 0.20, 0.56, (s * 0.34, 0, 0.96), col, SUIT, bevel=0.028),
            ml.make_icosphere(f"pr2_hd{rn}", 0.08, (s * 0.34, 0, 0.64), col, YEL, subdiv=1),
        ]
        ml.tag_part(arm, role=rn, piv=ap, outline=0.03)

    hp = (0, 0, 1.30)
    head = [
        ml.make_box("pr2_head", (0.44, 0.44, 0.30), (0, 0, 1.59), col, YEL, bevel=0.05, segs=2),
        ml.make_icosphere("pr2_helm", 0.275, (0, 0.01, 1.66), col, RED, scale=(1.04, 1.06, 0.85), subdiv=2),
        ml.make_box("pr2_hstr", (0.09, 0.54, 0.26), (0, 0.01, 1.78), col, SUIT, bevel=0.02),
        ml.make_box("pr2_vis", (0.46, 0.12, 0.05), (0, -0.25, 1.68), col, RED, bevel=0.012),
    ] + _add_eyes(col, "pr2", 1.57, -0.22, 0.105, 0.055, 0.026)
    ml.tag_part(head, role="head", piv=hp, outline=0.036)

    jaw = [ml.make_box("pr2_jaw", (0.42, 0.42, 0.15), (0, 0, 1.38), col, 0xe0b818, bevel=0.035)]
    ml.tag_part(jaw, role="jaw", piv=(0, 0.21, 1.45), outline=0.032)
    return col


# ---------------------------------------------------------------------------
# 12. pgfrog — Thieving Frog (Plump green felt frog, perched eyes, pink tongue)
# ---------------------------------------------------------------------------
def build_pgfrog():
    col = _clean_col("pgfrog")
    GR = 0x3f9a3a
    GR_DK = 0x2e782a
    BELLY = 0x8cc868
    TONG = 0xef6a8a

    body = [
        ml.make_icosphere("pf_body", 0.22, (0, 0.02, 0.14), col, GR, scale=(1.05, 1.05, 0.56), subdiv=2),
        ml.make_icosphere("pf_belly", 0.18, (0, -0.02, 0.10), col, BELLY, scale=(0.95, 0.90, 0.42), subdiv=1),
        ml.make_icosphere("pf_hlL", 0.11, (-0.18, 0.10, 0.09), col, GR_DK, scale=(0.70, 1.25, 0.72), subdiv=1),
        ml.make_icosphere("pf_hlR", 0.11, (0.18, 0.10, 0.09), col, GR_DK, scale=(0.70, 1.25, 0.72), subdiv=1),
    ]
    ml.tag_part(body, role="body", piv=(0, 0, 0), outline=0.026)

    hp = (0, -0.17, 0.14)
    head = [
        ml.make_box("pf_head", (0.34, 0.20, 0.11), (0, -0.17, 0.24), col, GR, bevel=0.03),
    ] + _add_eyes(col, "pf", 0.33, -0.18, 0.095, 0.062, 0.028)
    ml.tag_part(head, role="head", piv=hp, outline=0.026)

    jaw = [ml.make_box("pf_jaw", (0.32, 0.18, 0.07), (0, -0.17, 0.16), col, GR_DK, bevel=0.022)]
    ml.tag_part(jaw, role="jaw", piv=(0, -0.08, 0.19), outline=0.024)

    tongue = [ml.make_box("pf_tng", (0.065, 1.0, 0.032), (0, -0.685, 0.20), col, TONG, bevel=0.008)]
    ml.tag_part(tongue, role="tongue", piv=(0, -0.185, 0.20), outline=0.014)
    return col


# ---------------------------------------------------------------------------
# 13. pgpig — Chorus Pig (Pink felt quadruped pig with snout & curly tail)
# ---------------------------------------------------------------------------
def build_pgpig():
    col = _clean_col("pgpig")
    PK = 0xf2a6c1
    PK_DK = 0xe48cab
    SNOUT = 0xde7698
    NOSTRIL = 0x762638

    leg_defs = [
        ("legFL", (-0.20, -0.32, 0.30)),
        ("legFR", ( 0.20, -0.32, 0.30)),
        ("legBL", (-0.20,  0.32, 0.30)),
        ("legBR", ( 0.20,  0.32, 0.30)),
    ]
    for rn, lp in leg_defs:
        lg = [ml.make_taper_box(f"pg_{rn}", 0.14, 0.14, 0.17, 0.17, 0.30, (lp[0], lp[1], 0.15), col, PK_DK, bevel=0.025)]
        ml.tag_part(lg, role=rn, piv=lp, outline=0.026)

    body = [
        ml.make_box("pg_body", (0.60, 0.90, 0.44), (0, 0, 0.52), col, PK, bevel=0.08, segs=2),
        ml.make_horn("pg_tail", [((0, 0.44, 0.62), 0.03), ((0.05, 0.52, 0.70), 0.025), ((-0.02, 0.50, 0.76), 0.02)], 6, col, PK_DK),
    ]
    ml.tag_part(body, role="body", piv=(0, 0, 0), outline=0.036)

    hp = (0, -0.50, 0.60)
    head = [
        ml.make_box("pg_head", (0.44, 0.38, 0.40), (0, -0.54, 0.60), col, PK, bevel=0.065, segs=2),
        ml.make_box("pg_snout", (0.22, 0.10, 0.15), (0, -0.74, 0.56), col, SNOUT, bevel=0.025),
        ml.make_box("pg_nL", (0.035, 0.03, 0.045), (-0.045, -0.79, 0.56), col, NOSTRIL, bevel=0.009),
        ml.make_box("pg_nR", (0.035, 0.03, 0.045), (0.045, -0.79, 0.56), col, NOSTRIL, bevel=0.009),
        ml.make_box("pg_eL", (0.145, 0.065, 0.175), (-0.18, -0.50, 0.82), col, PK_DK, rot=(0, -0.65, 0), bevel=0.015),
        ml.make_box("pg_eR", (0.145, 0.065, 0.175), (0.18, -0.50, 0.82), col, PK_DK, rot=(0, 0.65, 0), bevel=0.015),
    ] + _add_eyes(col, "pg", 0.68, -0.72, 0.115, 0.046, 0.022)
    ml.tag_part(head, role="head", piv=hp, outline=0.034)
    return col


# ---------------------------------------------------------------------------
# 14. pgcook — The Cook (Crocodile chef in white jacket, real human hands, cleaver)
# ---------------------------------------------------------------------------
def build_pgcook():
    col = _clean_col("pgcook")
    CROC = 0x4a8a3a
    CROC_DK = 0x2f6a2a
    JACK = 0xf6f6f2
    APRON = 0xe8e4d8
    PANTS = 0xd6d2ca
    SHOE = 0x26262c
    SKIN = 0xe8b9a0
    STEEL = 0xc8ced8
    WOOD = 0x5c3a1e
    TOOTH = 0xf6f2de

    for s, rn in ((-1, "legL"), (1, "legR")):
        lp = (s * 0.125, 0, 0.74)
        lg = [
            ml.make_taper_box(f"ck_{rn}", 0.21, 0.22, 0.24, 0.24, 0.68, (s * 0.125, 0, 0.40), col, PANTS, bevel=0.032),
            ml.make_box(f"ck_sh{rn}", (0.24, 0.34, 0.10), (s * 0.125, -0.04, 0.05), col, SHOE, bevel=0.02),
        ]
        ml.tag_part(lg, role=rn, piv=lp, outline=0.034)

    body = [
        ml.make_taper_box("ck_jack", 0.56, 0.34, 0.60, 0.36, 0.72, (0, 0, 1.09), col, JACK, bevel=0.045),
        ml.make_cylinder("ck_neck", 0.13, 0.13, 0.26, 8, (0, 0.04, 1.52), col, JACK),
        ml.make_box("ck_apron", (0.48, 0.05, 0.52), (0, -0.18, 0.99), col, APRON, bevel=0.015),
    ]
    ml.tag_part(body, role="body", piv=(0, 0, 0), outline=0.038)

    for s, rn in ((-1, "armL"), (1, "armR")):
        ap = (s * 0.38, 0, 1.38)
        arm = [
            ml.make_taper_box(f"ck_{rn}", 0.18, 0.20, 0.20, 0.22, 0.58, (s * 0.38, 0, 1.09), col, JACK, bevel=0.03),
            ml.make_box(f"ck_hd{rn}", (0.16, 0.18, 0.15), (s * 0.38, -0.02, 0.73), col, SKIN, bevel=0.03),
            ml.make_box(f"ck_fg{rn}", (0.15, 0.08, 0.12), (s * 0.38, -0.06, 0.61), col, SKIN, bevel=0.02),
        ]
        ml.tag_part(arm, role=rn, piv=ap, outline=0.032)

    # Cleaver (child of armR) + Ladle (child of armL, hidden by default)
    cleaver = [
        ml.make_box("ck_clh", (0.045, 0.20, 0.06), (0.38, -0.16, 0.70), col, WOOD, bevel=0.01),
        ml.make_box("ck_clb", (0.025, 0.28, 0.22), (0.38, -0.36, 0.77), col, STEEL, bevel=0.008),
    ]
    ml.turn_prop(cleaver, (0.38, -0.08, 0.70), 0.64)
    ml.tag_part(cleaver, role="cleaver", piv=(0.38, -0.08, 0.70), outline=0.02)

    ladle = [
        ml.make_cylinder("ck_ldh", 0.016, 0.016, 0.48, 6, (-0.38, -0.32, 0.70), col, 0xb8bcc4, rot=(math.pi / 2, 0, 0)),
        ml.make_icosphere("ck_ldb", 0.095, (-0.38, -0.58, 0.67), col, 0xb8bcc4, scale=(1.0, 1.0, 0.55), subdiv=1),
    ]
    ml.tag_part(ladle, role="ladle", piv=(-0.38, -0.08, 0.70), outline=0.02)

    hp = (0, 0, 1.44)
    head = [
        ml.make_box("ck_head", (0.44, 0.42, 0.24), (0, 0, 1.70), col, CROC, bevel=0.045),
        ml.make_taper_box("ck_snout", 0.32, 0.13, 0.22, 0.10, 0.42, (0, -0.40, 1.65), col, CROC, rot=(math.pi / 2, 0, 0), bevel=0.025),
        ml.make_box("ck_cap", (0.38, 0.34, 0.14), (0, 0.04, 1.90), col, 0xfbfbf8, bevel=0.025),
        ml.make_box("ck_capb", (0.40, 0.36, 0.04), (0, 0.04, 1.83), col, 0xdcd8cc, bevel=0.01),
    ] + _add_eyes(col, "ck", 1.84, -0.18, 0.11, 0.062, 0.026, 0xe8e0a0, 0x1a1a0a)
    for s in (-1, 1):
        head.append(ml.make_icosphere(f"ck_eb{s}", 0.075, (s * 0.11, -0.14, 1.82), col, CROC, subdiv=1))
        for i in range(4):
            head.append(ml.make_box(f"ck_ut{s}{i}", (0.032, 0.032, 0.055), (s * 0.125, -0.26 - i * 0.09, 1.58), col, TOOTH, bevel=0.01))
    ml.tag_part(head, role="head", piv=hp, outline=0.034)

    jaw = [
        ml.make_taper_box("ck_jaw", 0.36, 0.58, 0.30, 0.58, 0.12, (0, -0.29, 1.52), col, CROC_DK, bevel=0.025),
    ]
    for s in (-1, 1):
        for i in range(4):
            jaw.append(ml.make_box(f"ck_lt{s}{i}", (0.03, 0.03, 0.05), (s * 0.115, -0.26 - i * 0.09, 1.58), col, TOOTH, bevel=0.01))
    ml.tag_part(jaw, role="jaw", piv=(0, -0.04, 1.58), outline=0.03)
    return col


# ---------------------------------------------------------------------------
# 15. pgprof — The Professor (Brown owl in lab coat & round spectacles)
# ---------------------------------------------------------------------------
def build_pgprof():
    col = _clean_col("pgprof")
    OWL = 0x8a6440
    OWL_DK = 0x6c4c2e
    DISC = 0xd4b68e
    COAT = 0xf4f4f0
    TIE = 0x8c2628
    PANTS = 0x3a3a48
    BEAK = 0xe0a030
    SPEC = 0x222228

    for s, rn in ((-1, "legL"), (1, "legR")):
        lp = (s * 0.11, 0, 0.68)
        lg = [
            ml.make_taper_box(f"pf2_{rn}", 0.19, 0.20, 0.21, 0.22, 0.64, (s * 0.11, 0, 0.36), col, PANTS, bevel=0.028),
            ml.make_box(f"pf2_sh{rn}", (0.21, 0.30, 0.09), (s * 0.11, -0.04, 0.045), col, 0x1a1a20, bevel=0.02),
        ]
        ml.tag_part(lg, role=rn, piv=lp, outline=0.032)

    body = [
        ml.make_taper_box("pf2_coat", 0.52, 0.32, 0.50, 0.30, 0.68, (0, 0, 1.00), col, COAT, bevel=0.04),
        ml.make_taper_box("pf2_tie", 0.08, 0.03, 0.12, 0.03, 0.32, (0, -0.165, 1.08), col, TIE, bevel=0.008),
        ml.make_cylinder("pf2_neck", 0.14, 0.13, 0.18, 10, (0, 0, 1.39), col, OWL_DK, bevel=0.015),
    ]
    ml.tag_part(body, role="body", piv=(0, 0, 0), outline=0.036)

    for s, rn in ((-1, "armL"), (1, "armR")):
        ap = (s * 0.33, 0, 1.27)
        arm = [
            ml.make_taper_box(f"pf2_{rn}", 0.16, 0.18, 0.18, 0.20, 0.56, (s * 0.33, 0, 0.99), col, COAT, bevel=0.028),
            ml.make_icosphere(f"pf2_hd{rn}", 0.075, (s * 0.33, 0, 0.67), col, OWL_DK, subdiv=1),
        ]
        ml.tag_part(arm, role=rn, piv=ap, outline=0.03)

    hp = (0, 0, 1.34)
    head = [
        ml.make_icosphere("pf2_head", 0.30, (0, 0, 1.62), col, OWL, scale=(0.98, 0.90, 0.88), subdiv=2),
        ml.make_icosphere("pf2_disc", 0.25, (0, -0.20, 1.64), col, DISC, scale=(0.96, 0.36, 0.62), subdiv=2),
        ml.make_taper_box("pf2_beak", 0.10, 0.10, 0.04, 0.04, 0.14, (0, -0.30, 1.54), col, BEAK, rot=(0.45, 0, 0), bevel=0.012),
        ml.make_box("pf2_brdg", (0.08, 0.025, 0.025), (0, -0.285, 1.66), col, SPEC, bevel=0.008),
    ] + _add_eyes(col, "pf2", 1.66, -0.255, 0.125, 0.068, 0.032, 0xf2d070, 0x141008)
    for s in (-1, 1):
        head.append(ml.make_torus(f"pf2_gl{s}", 0.087, 0.020, 12, 6, (s * 0.125, -0.285, 1.66), col, SPEC, rot=(math.pi / 2, 0, 0)))
        head.append(ml.make_box(f"pf2_ta{s}", (0.018, 0.24, 0.020), (s * 0.21, -0.165, 1.66), col, SPEC, bevel=0.006))
        head.append(ml.make_taper_box(f"pf2_tf{s}", 0.11, 0.10, 0.04, 0.04, 0.18, (s * 0.21, 0.0, 1.88), col, OWL_DK, rot=(0, s * 0.35, 0), bevel=0.015))
    ml.tag_part(head, role="head", piv=hp, outline=0.036)

    jaw = [ml.make_icosphere("pf2_jaw", 0.18, (0, -0.02, 1.42), col, OWL_DK, scale=(1.02, 0.92, 0.42), subdiv=1)]
    ml.tag_part(jaw, role="jaw", piv=(0, 0.14, 1.46), outline=0.028)
    return col


# ---------------------------------------------------------------------------
# 16 & 17. pgoldgoat / pgoldergoat — Old Goats in crimson theater box seats
# ---------------------------------------------------------------------------
def _build_goat(name, older=False):
    col = _clean_col(name)
    SEAT = 0x721624
    SEAT_DK = 0x54101a
    SUIT = 0x5a4a36 if older else 0x3a3e54
    SHIRT = 0xeae2ca if older else 0xf2f2f2
    FUR = 0xe8e4dc if older else 0xa8a49c
    FUR_DK = 0xc8c2b6 if older else 0x7e7a72
    BEARD = 0xf8f6f0 if older else 0x6e6a64
    HORN = 0x7a6a4a

    s_piv = (0, 0.20, 0.0)
    seat = [
        ml.make_box(f"{name}_base", (0.68, 0.56, 0.44), (0, 0.12, 0.22), col, 0x3a2416, bevel=0.025),
        ml.make_box(f"{name}_cush", (0.86, 0.64, 0.14), (0, 0.10, 0.50), col, SEAT, bevel=0.03),
        ml.make_box(f"{name}_back", (0.86, 0.14, 0.92), (0, 0.42, 0.96), col, SEAT_DK, bevel=0.035),
        ml.make_box(f"{name}_armL", (0.10, 0.60, 0.32), (-0.42, 0.12, 0.68), col, SEAT_DK, bevel=0.025),
        ml.make_box(f"{name}_armR", (0.10, 0.60, 0.32), (0.42, 0.12, 0.68), col, SEAT_DK, bevel=0.025),
    ]
    ml.tag_part(seat, role="seat", piv=s_piv, outline=0.038)

    b_piv = (0, 0.20, 0.56)
    body = [
        ml.make_taper_box(f"{name}_torso", 0.48, 0.30, 0.50, 0.32, 0.62, (0, 0.24, 0.88), col, SUIT, bevel=0.04),
        ml.make_cylinder(f"{name}_neck", 0.115, 0.115, 0.26, 8, (0, 0.20, 1.25), col, FUR),
        ml.make_box(f"{name}_shirt", (0.15, 0.04, 0.36), (0, 0.08, 0.94), col, SHIRT, bevel=0.008),
    ]
    ml.tag_part(body, role="body", piv=b_piv, outline=0.036)

    lg_piv = (0, 0.10, 0.58)
    legsG = []
    for s in (-1, 1):
        legsG.extend([
            ml.make_box(f"{name}_th{s}", (0.17, 0.48, 0.17), (s * 0.13, -0.10, 0.58), col, SUIT, bevel=0.03),
            ml.make_box(f"{name}_sh{s}", (0.16, 0.16, 0.42), (s * 0.13, -0.32, 0.32), col, SUIT, bevel=0.03),
            ml.make_box(f"{name}_ft{s}", (0.18, 0.25, 0.09), (s * 0.13, -0.38, 0.075), col, 0x1a1a20, bevel=0.02),
        ])
    ml.tag_part(legsG, role="legsG", piv=lg_piv, outline=0.032)

    for s, rn in ((-1, "armL"), (1, "armR")):
        ap = (s * 0.29, 0.20, 1.12)
        arm = [
            ml.make_taper_box(f"{name}_{rn}", 0.14, 0.16, 0.15, 0.17, 0.46, (s * 0.29, 0.12, 0.90), col, SUIT, rot=(-0.45, 0, 0), bevel=0.025),
        ]
        ml.tag_part(arm, role=rn, piv=ap, outline=0.03)

    hp = (0, 0.20, 1.20)
    head = [
        ml.make_box(f"{name}_head", (0.40, 0.42, 0.28), (0, 0.18, 1.46), col, FUR, bevel=0.05),
        ml.make_taper_box(f"{name}_muzz", 0.24, 0.12, 0.16, 0.10, 0.26, (0, -0.10, 1.40), col, FUR, rot=(math.pi / 2, 0, 0), bevel=0.025),
        ml.make_box(f"{name}_nose", (0.11, 0.04, 0.05), (0, -0.24, 1.43), col, 0x4a3a3a, bevel=0.01),
    ] + _add_eyes(col, name, 1.48, -0.04, 0.105, 0.048, 0.022, 0xe8c860, 0x2a1a08)
    for s in (-1, 1):
        horn = [(s * 0.11, 0.18, 1.60), (s * 0.18, 0.30, 1.80), (s * 0.22, 0.44, 1.69)]
        if older:
            horn = [(s * 0.11, 0.18, 1.60), (s * 0.28, 0.21, 1.85),
                    (s * 0.36, 0.12, 1.73), (s * 0.31, 0.06, 1.61)]
        head.append(ml.make_horn(f"{name}_hn{s}", [(pt, 0.055 - j * 0.012) for j, pt in enumerate(horn)], 6, col, HORN))
        head.append(ml.make_box(f"{name}_ear{s}", (0.18, 0.08, 0.05), (s * 0.27, 0.18, 1.48), col, FUR, rot=(0, s * 0.55, 0), bevel=0.012))
    ml.tag_part(head, role="head", piv=hp, outline=0.034)

    bd_h = 0.34 if older else 0.19
    jaw = [
        ml.make_box(f"{name}_jaw", (0.34, 0.38, 0.14), (0, 0.08, 1.26), col, FUR_DK, bevel=0.03),
        ml.make_taper_box(f"{name}_brd", 0.05, 0.05, 0.20 if older else 0.14, 0.10, bd_h, (0, -0.14, 1.20 - bd_h * 0.45), col, BEARD, bevel=0.02),
    ]
    ml.tag_part(jaw, role="jaw", piv=(0, 0.24, 1.33), outline=0.03)
    return col


def build_pgoldgoat():
    return _build_goat("pgoldgoat", older=False)


def build_pgoldergoat():
    return _build_goat("pgoldergoat", older=True)


# ---------------------------------------------------------------------------
# 18. pgweather — The Weatherman (Green parrot news anchor, chart & pointer)
# ---------------------------------------------------------------------------
def build_pgweather():
    col = _clean_col("pgweather")
    GR = 0x2fa04a
    SUIT = 0x3a4a6a
    PANTS = 0x2a3248
    TIE = 0xa82222
    SHIRT = 0xf2f2f0
    BEAK = 0xe8dcb8
    BEAK_DK = 0xd4c298
    CHART = 0xc8dff4

    for s, rn in ((-1, "legL"), (1, "legR")):
        lp = (s * 0.12, 0, 0.72)
        lg = [
            ml.make_taper_box(f"wx_{rn}", 0.20, 0.21, 0.22, 0.23, 0.66, (s * 0.12, 0, 0.39), col, PANTS, bevel=0.03),
            ml.make_box(f"wx_sh{rn}", (0.22, 0.32, 0.09), (s * 0.12, -0.04, 0.045), col, 0x16161c, bevel=0.02),
        ]
        ml.tag_part(lg, role=rn, piv=lp, outline=0.032)

    body = [
        ml.make_taper_box("wx_suit", 0.52, 0.30, 0.56, 0.32, 0.66, (0, 0, 1.05), col, SUIT, bevel=0.04),
        ml.make_box("wx_shrt", (0.22, 0.03, 0.16), (0, -0.16, 1.30), col, SHIRT, bevel=0.006),
        ml.make_taper_box("wx_tie", 0.07, 0.03, 0.10, 0.03, 0.32, (0, -0.17, 1.12), col, TIE, bevel=0.008),
        ml.make_cylinder("wx_neck", 0.12, 0.11, 0.16, 10, (0, 0, 1.42), col, GR, bevel=0.015),
    ]
    ml.tag_part(body, role="body", piv=(0, 0, 0), outline=0.036)

    # Left arm holding weather chart cleanly out in front of hand
    aL = [
        ml.make_taper_box("wx_aL", 0.16, 0.18, 0.18, 0.20, 0.58, (-0.36, 0, 1.04), col, SUIT, bevel=0.028),
        ml.make_icosphere("wx_hL", 0.07, (-0.36, -0.075, 0.71), col, GR, subdiv=1),
        ml.make_box("wx_chrt", (0.42, 0.03, 0.32), (-0.36, -0.123, 0.82), col, CHART, bevel=0.008),
        ml.make_icosphere("wx_sun", 0.055, (-0.45, -0.143, 0.89), col, 0xf2c81e, scale=(1, 0.35, 1), subdiv=1),
        ml.make_box("wx_cld", (0.14, 0.025, 0.07), (-0.28, -0.143, 0.83), col, 0xf8f8f8, bevel=0.01),
    ]
    ml.tag_part(aL, role="armL", piv=(-0.36, 0, 1.33), outline=0.03)

    # Right arm holding pointer stick
    aR = [
        ml.make_taper_box("wx_aR", 0.16, 0.18, 0.18, 0.20, 0.58, (0.36, 0, 1.04), col, SUIT, bevel=0.028),
        ml.make_icosphere("wx_hR", 0.07, (0.36, -0.04, 0.71), col, GR, subdiv=1),
        ml.make_cylinder("wx_ptr", 0.022, 0.018, 0.58, 6, (0.36, -0.36, 0.71), col, 0x26262c, rot=(math.pi / 2, 0, 0)),
        ml.make_icosphere("wx_ptip", 0.044, (0.36, -0.66, 0.71), col, 0xd62a2a, subdiv=1),
    ]
    ml.turn_prop(aR[-2:], (0.36, -0.04, 0.71), 0.63)
    ml.tag_part(aR, role="armR", piv=(0.36, 0, 1.33), outline=0.03)

    hp = (0, 0, 1.38)
    head = [
        ml.make_icosphere("wx_head", 0.24, (0, 0, 1.60), col, GR, scale=(0.94, 0.94, 0.96), subdiv=2),
        ml.make_box("wx_chk", (0.36, 0.05, 0.18), (0, -0.21, 1.58), col, 0xf6f6f2, bevel=0.018),
        ml.make_taper_box("wx_bku", 0.16, 0.14, 0.10, 0.08, 0.18, (0, -0.29, 1.56), col, BEAK, rot=(math.pi / 2 + 0.3, 0, 0), bevel=0.02),
        ml.make_taper_box("wx_bkt", 0.10, 0.08, 0.04, 0.04, 0.10, (0, -0.36, 1.48), col, BEAK_DK, rot=(0.4, 0, 0), bevel=0.01),
    ] + _add_eyes(col, "wx", 1.64, -0.21, 0.14, 0.048, 0.024)
    for i, c in enumerate((0xd62a2a, 0xebc222, 0xd62a2a)):
        head.append(ml.make_taper_box(f"wx_cr{i}", 0.06, 0.06, 0.03, 0.03, 0.16 + i * 0.03, (-0.06 + i * 0.06, 0.04, 1.86), col, c, rot=(-0.4, 0, 0), bevel=0.01))
    ml.tag_part(head, role="head", piv=hp, outline=0.034)

    jaw = [ml.make_box("wx_jaw", (0.14, 0.16, 0.09), (0, -0.22, 1.44), col, 0x3a3a40, bevel=0.02)]
    ml.tag_part(jaw, role="jaw", piv=(0, -0.17, 1.48), outline=0.024)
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

    batch8 = [
        ("pgwhat",      build_pgwhat,      '+Z', 0x162414, 0.036, 0.42),
        ("pgposs",      build_pgposs,      '+Z', 0x221430, 0.036, 0.42),
        ("pghand",      build_pghand,      '+Z', 0x321c16, 0.032, 0.36),
        ("pgfeltdan",   build_pgfeltdan,   '+Z', 0x261a10, 0.038, 0.44),
        ("pgcomic",     build_pgcomic,     '+Z', 0x2a1c12, 0.036, 0.42),
        ("pghen",       build_pghen,       '+Z', 0x36240c, 0.030, 0.30),
        ("pgpelican",   build_pgpelican,   '+Z', 0x1c2026, 0.038, 0.44),
        ("pgdrummer",   build_pgdrummer,   '+Z', 0x121218, 0.042, 0.52),
        ("pgrat",       build_pgrat,       '+Z', 0x242024, 0.034, 0.36),
        ("pgyeti",      build_pgyeti,      '+Z', 0x1a202c, 0.046, 0.72),
        ("pgdare",      build_pgdare,      '+Z', 0x2a1414, 0.036, 0.44),
        ("pgfrog",      build_pgfrog,      '+Z', 0x142812, 0.026, 0.28),
        ("pgpig",       build_pgpig,       '+Z', 0x3a1828, 0.036, 0.48),
        ("pgcook",      build_pgcook,      '+Z', 0x142614, 0.038, 0.46),
        ("pgprof",      build_pgprof,      '+Z', 0x241a10, 0.036, 0.44),
        ("pgoldgoat",   build_pgoldgoat,   '+Z', 0x241218, 0.038, 0.54),
        ("pgoldergoat", build_pgoldergoat, '+Z', 0x261816, 0.038, 0.54),
        ("pgweather",   build_pgweather,   '+Z', 0x14241c, 0.036, 0.44),
    ]

    for key, fn, face_dir, ink, ol, sr in batch8:
        col = fn()
        bpy.context.view_layer.update()
        entry = ml.export_model(col, face_dir=face_dir, ink=ink, outline=ol, shadow_r=sr)
        data[key] = entry
        print(f"  exported {key:12s}: {entry['tris']:5d} tris, {len(entry['parts']):2d} parts")
        ml.render_collection_preview(col, os.path.join(OUT_RENDERS, f"b8_{key}.png"), cam_dist=None, az_deg=145, el_deg=18, res=(512, 512))

    for c in bpy.data.collections:
        c.hide_render = False
    bpy.ops.wm.save_as_mainfile(filepath=OUT_BLEND)

    total_tris = sum(v["tris"] for v in data.values())
    payload = json.dumps(data, separators=(',', ':'))
    header = (
        "/* ---- PART 58: v7_blender_data.js ---- */\n"
        "/* Generated by build_bosses_hero + b3..b8 (Blender 3.6.23). Do not edit by hand. */\n"
        f"/* {len(data)} sculpted cartoony models (9 BOSSES + PURGATORY CAST + MOBS + PLAYER/BOTS + VEHICLES + ALL CORE ITEMS/TOOLS/WEAPONS/GADGETS/HATS), {total_tris} tris total. */\n"
        "const VO_BL_DATA = "
    )
    with open(OUT_JS, 'w', encoding='utf-8') as f:
        f.write(header + payload + ";\n")
    size_kb = os.path.getsize(OUT_JS) / 1024
    print(f"WROTE {OUT_JS} ({size_kb:.1f} KB, {total_tris} tris across {len(data)} models)")


if __name__ == "__main__":
    main()
