"""build_models_b2.py — Blender 3.6 Batch 2 (18 more sculpted cartoony models -> 32 total!).

Adds:
  - Core Hostiles & NPC (4): zombie, skel, boomer, alien
  - Kegs (2): creep, nuker
  - Dimension Mobs (3): imp, hellhog, cherub
  - Horror (2): esnail, ghost
  - Vehicle (1): cart
  - Hero Items (6): nuke, jar_f, compass, grenade, popcorn, orb

Runs BOTH Batch 1 (from build_models.py) and Batch 2 together, writing:
  - src/visuals/v7_blender_data.js
  - out/blender/dinglecraft_models.blend
  - out/blender/renders/*.png  (all 18 new Batch 2 previews)

Run:
  /Applications/Blender.app/Contents/MacOS/Blender --background --python-exit-code 1 --python tools/blender/build_models_b2.py
"""
import json
import math
import os
import sys
import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", ".."))
if HERE not in sys.path:
    sys.path.insert(0, HERE)

import dc_meshlib as ml
import build_models as b1

OUT_JS = os.path.join(REPO, "src", "visuals", "v7_blender_data.js")
OUT_BLEND = os.path.join(REPO, "out", "blender", "dinglecraft_models.blend")
OUT_RENDERS = os.path.join(REPO, "out", "blender", "renders")


def build_zombie():
    """Slouching cartoony zombie (faces Blender -Y -> Three.js +Z!)."""
    col = ml.ensure_collection("zombie")
    skin, dskin, shirt, pants = 0x6ea44e, 0x4f7c34, 0x3b7ea1, 0x433b5c
    ml.tag_part([
        ml.make_taper_box("z_body", 0.5, 0.28, 0.56, 0.34, 0.74, (0, 0, 1.11), col, shirt, bevel=0.045),
        ml.make_box("z_tear", (0.2, 0.04, 0.14), (0.04, -0.17, 1.18), col, 0x87aec0, bevel=0.0),
    ], role="body", piv=(0, 0, 0), outline=0.048)
    for sx, role in ((-1, "legL"), (1, "legR")):
        lp = (sx * 0.135, 0, 0.74)
        ml.tag_part([
            ml.make_taper_box(role, 0.23, 0.24, 0.2, 0.22, 0.72, (sx * 0.135, 0, 0.38), col, pants, bevel=0.03),
            ml.make_box(f"{role}_sh", (0.24, 0.28, 0.14), (sx * 0.135, -0.02, 0.07), col, 0x262133, bevel=0.02),
        ], role=role, piv=lp, outline=0.045)
    for sx, role in ((-1, "armL"), (1, "armR")):
        ap = (sx * 0.35, 0, 1.38)
        ml.tag_part([
            ml.make_cylinder(f"{role}_sl", 0.115, 0.105, 0.26, 6, (sx * 0.35, -0.12, 1.38), col, shirt, rot=(math.pi / 2, 0, 0)),
            ml.make_cylinder(f"{role}_hn", 0.1, 0.095, 0.44, 6, (sx * 0.35, -0.44, 1.38), col, skin, rot=(math.pi / 2, 0, 0)),
        ], role=role, piv=ap, outline=0.045)
    hp = (0, -0.04, 1.66)
    for sx in (-1, 1):
        brow = ml.make_box(f"z_brow_{sx}", (0.22, 0.07, 0.08), (sx * 0.11, -0.31, 1.84), col, 0x26441b, bevel=0.01)
        ml.tag_part([brow], role="browL" if sx < 0 else "browR", piv=brow.location, outline=0.04)
    ml.tag_part([
        ml.make_taper_box("z_head", 0.52, 0.52, 0.54, 0.5, 0.52, (0, -0.04, 1.72), col, skin, bevel=0.06),
        ml.make_box("z_hair", (0.55, 0.54, 0.14), (0, -0.03, 1.94), col, dskin, bevel=0.025),
    ], role="head", piv=hp, outline=0.048)
    ml.tag_part([
        ml.make_icosphere("zeL", 0.075, (-0.13, -0.31, 1.75), col, 0xc2ff66, scale=(1.1, 0.5, 0.8)),
        ml.make_icosphere("zeR", 0.075, (0.13, -0.31, 1.75), col, 0xc2ff66, scale=(1.1, 0.5, 0.8)),
    ], role="eyes", piv=(0, 0, 1.75), em=True)
    ml.tag_part([
        ml.make_box("z_jaw", (0.34, 0.22, 0.12), (0, -0.22, 1.5), col, dskin, bevel=0.02),
    ], role="jaw", piv=(0, -0.14, 1.54), outline=0.035)
    ml.apply_viewport_materials(col)
    return col


def build_skel():
    """Sculpted cartoony skeleton with ribcage, skull, jaw & 3D bow (faces -Y -> +Z!)."""
    col = ml.ensure_collection("skel")
    bone, bone_d = 0xf2eee6, 0xcfc9ba
    body = [
        ml.make_box("pelvis", (0.44, 0.24, 0.15), (0, 0, 0.8), col, bone_d, bevel=0.03),
        ml.make_cylinder("spine", 0.065, 0.065, 0.76, 6, (0, 0.02, 1.19), col, bone_d),
        ml.make_box("clavicle", (0.62, 0.12, 0.09), (0, 0, 1.38), col, bone, bevel=0.02),
    ]
    for i in range(3):
        body.append(ml.make_torus(f"rib_{i}", 0.2, 0.04, 10, 5, (0, 0, 1.02 + i * 0.14), col, bone, rot=(0, 0, 0)))
    ml.tag_part(body, role="body", piv=(0, 0, 0), outline=0.045)
    for sx, role in ((-1, "legL"), (1, "legR")):
        lp = (sx * 0.14, 0, 0.74)
        ml.tag_part([ml.make_cylinder(role, 0.068, 0.06, 0.74, 6, (sx * 0.14, 0, 0.37), col, bone)], role=role, piv=lp, outline=0.045)
    for sx, role in ((-1, "armL"), (1, "armR")):
        ap = (sx * 0.28, 0, 1.38)
        ao = [ml.make_cylinder(role, 0.062, 0.056, 0.62, 6, (sx * 0.28, 0, 1.08), col, bone)]
        if sx > 0:
            ao.append(ml.make_cylinder("bow_grip", 0.043, 0.043, 0.35, 6, (0.30, -0.17, 0.84), col, 0x8a562c, rot=(math.pi / 2, 0, 0.12)))
            ao.append(ml.make_horn("sbow", [
                ((0.32, -0.18, 1.12), 0.032),
                ((0.32, -0.34, 0.84), 0.04),
                ((0.32, -0.18, 0.56), 0.032),
            ], 5, col, 0x8a562c))
            ao.append(ml.make_cylinder("bstr", 0.014, 0.014, 0.56, 4, (0.32, -0.18, 0.84), col, 0xfff8ea))
        ml.tag_part(ao, role=role, piv=ap, outline=0.04)
    hp = (0, 0, 1.7)
    ml.tag_part([
        ml.make_icosphere("skull", 0.28, (0, 0, 1.76), col, bone, scale=(0.98, 0.96, 1.0), subdiv=2),
        ml.make_box("sockL", (0.14, 0.06, 0.12), (-0.11, -0.25, 1.76), col, 0x1e1928, bevel=0.01),
        ml.make_box("sockR", (0.14, 0.06, 0.12), (0.11, -0.25, 1.76), col, 0x1e1928, bevel=0.01),
    ], role="head", piv=hp, outline=0.045)
    ml.tag_part([
        ml.make_icosphere("sepL", 0.038, (-0.11, -0.285, 1.76), col, 0xb8f4ff, subdiv=1),
        ml.make_icosphere("sepR", 0.038, (0.11, -0.285, 1.76), col, 0xb8f4ff, subdiv=1),
    ], role="eyes", piv=(0, 0, 1.76), em=True)
    ml.tag_part([ml.make_box("sjaw", (0.3, 0.24, 0.12), (0, -0.08, 1.54), col, bone, bevel=0.025)], role="jaw", piv=(0, 0, 1.58), outline=0.035)
    ml.apply_viewport_materials(col)
    return col


def build_boomer():
    """Chunky mossy cartoony boomer with glowing chest crack (faces -Y -> +Z!)."""
    col = ml.ensure_collection("boomer")
    moss, dmoss = 0x52b846, 0x357c2e
    ml.tag_part([
        ml.make_icosphere("torso", 0.36, (0, 0, 0.96), col, moss, scale=(1.21, 1.06, 1.15), subdiv=2),
    ], role="body", piv=(0, 0, 0), outline=0.05)
    ml.tag_part([ml.make_box("bcrack", (0.18, 0.09, 0.44), (0, -0.36, 0.96), col, 0xffe066, bevel=0.0)], role="core", piv=(0, -0.36, 0.96), em=True)
    for sx, role in ((-1, "legL"), (1, "legR")):
        lp = (sx * 0.125, 0, 0.72)
        ml.tag_part([ml.make_cylinder(role, 0.115, 0.1, 0.72, 7, (sx * 0.125, 0, 0.36), col, dmoss)], role=role, piv=lp, outline=0.045)
    for sx, role in ((-1, "armL"), (1, "armR")):
        ap = (sx * 0.34, 0, 1.2)
        ml.tag_part([ml.make_cylinder(role, 0.105, 0.09, 0.46, 6, (sx * 0.34, -0.2, 1.2), col, moss, rot=(math.pi / 2, 0, 0))], role=role, piv=ap, outline=0.045)
    hp = (0, 0, 1.54)
    brow = ml.make_box("bbrowL", (0.18, 0.06, 0.06), (-0.14, -0.27, 1.72), col, 0x1e4a1c, rot=(0, -0.35, 0), bevel=0.0)
    ml.tag_part([brow], role="browL", piv=brow.location, outline=0.04)
    brow = ml.make_box("bbrowR", (0.18, 0.06, 0.06), (0.14, -0.27, 1.72), col, 0x1e4a1c, rot=(0, 0.35, 0), bevel=0.0)
    ml.tag_part([brow], role="browR", piv=brow.location, outline=0.04)
    ml.tag_part([
        ml.make_taper_box("bhead", 0.54, 0.52, 0.52, 0.5, 0.52, (0, 0, 1.58), col, moss, bevel=0.07),
        ml.make_box("bfrown", (0.28, 0.06, 0.09), (0, -0.27, 1.46), col, 0x142414, bevel=0.01),
    ], role="head", piv=hp, outline=0.048)
    ml.tag_part([
        ml.make_icosphere("beL", 0.075, (-0.14, -0.28, 1.62), col, 0xbaff4a, scale=(1.0, 0.6, 1.0)),
        ml.make_icosphere("beR", 0.075, (0.14, -0.28, 1.62), col, 0xbaff4a, scale=(1.0, 0.6, 1.0)),
    ], role="eyes", piv=(0, 0, 1.62), em=True)
    ml.apply_viewport_materials(col)
    return col


def build_alien():
    """Retro sci-fi cartoony alien with oversized head & glowing antennae (faces -Y -> +Z!)."""
    col = ml.ensure_collection("alien")
    green, suit, cyan = 0x7ee359, 0x454e7a, 0x5ff0ff
    ml.tag_part([
        ml.make_taper_box("abody", 0.44, 0.28, 0.54, 0.32, 0.72, (0, 0, 1.08), col, suit, bevel=0.05),
        ml.make_cylinder("alien_neck", 0.13, 0.13, 0.18, 8, (0, 0, 1.45), col, green),
        ml.make_torus("acollar", 0.28, 0.065, 12, 6, (0, 0, 1.44), col, 0xd8e8ff),
    ], role="body", piv=(0, 0, 0), outline=0.045)
    ml.tag_part([ml.make_icosphere("abadge", 0.09, (0, -0.18, 1.18), col, cyan, scale=(1.0, 0.45, 1.0))], role="core", piv=(0, -0.18, 1.18), em=True)
    for sx, role in ((-1, "legL"), (1, "legR")):
        lp = (sx * 0.13, 0, 0.72)
        ml.tag_part([ml.make_cylinder(role, 0.105, 0.095, 0.72, 6, (sx * 0.13, 0, 0.36), col, suit)], role=role, piv=lp, outline=0.042)
    for sx, role in ((-1, "armL"), (1, "armR")):
        ap = (sx * 0.3, 0, 1.34)
        ml.tag_part([
            ml.make_cylinder(role, 0.088, 0.075, 0.54, 6, (sx * 0.3, 0, 1.06), col, suit),
            ml.make_icosphere(f"{role}_h", 0.095, (sx * 0.3, 0, 0.75), col, green, subdiv=1),
        ], role=role, piv=ap, outline=0.04)
    hp = (0, 0, 1.72)
    ml.tag_part([
        ml.make_icosphere("ahead", 0.34, (0, 0, 1.78), col, green, scale=(1.08, 0.94, 0.98), subdiv=2),
        ml.make_horn("antL", [((-0.15, 0, 2.04), 0.03), ((-0.22, 0, 2.34), 0.022)], 5, col, green),
        ml.make_horn("antR", [((0.15, 0, 2.04), 0.03), ((0.22, 0, 2.34), 0.022)], 5, col, green),
    ], role="head", piv=hp, outline=0.045)
    ml.tag_part([
        ml.make_icosphere("aeL", 0.115, (-0.15, -0.3, 1.78), col, 0x121426, scale=(0.95, 0.45, 1.2), subdiv=1),
        ml.make_icosphere("aeR", 0.115, (0.15, -0.3, 1.78), col, 0x121426, scale=(0.95, 0.45, 1.2), subdiv=1),
        ml.make_icosphere("agL", 0.042, (-0.16, -0.345, 1.82), col, cyan, subdiv=1),
        ml.make_icosphere("agR", 0.042, (0.14, -0.345, 1.82), col, cyan, subdiv=1),
    ], role="eyes", piv=(0, 0, 1.78), em=True)
    ml.tag_part([
        ml.make_icosphere("atL", 0.07, (-0.22, 0, 2.38), col, cyan, subdiv=1),
        ml.make_icosphere("atR", 0.07, (0.22, 0, 2.38), col, cyan, subdiv=1),
    ], role="head", piv=hp, em=True)
    ml.apply_viewport_materials(col)
    return col


def build_keg(name, armed=False):
    """Curved wooden gunpowder barrel Nuke Keg / Armed Nuke Keg (faces -Y -> +Z!)."""
    col = ml.ensure_collection(name)
    wood, hoop, yellow, dark = 0x8a5a2e, 0x3b3d4a, 0xf2c81e, 0x18141c
    bh = 0.96 if not armed else 0.94
    leg_h = 0.42 if not armed else 0.5
    fuse_h = 0.47 if armed else 0.28
    body = [
        ml.make_cylinder("barrel", 0.34 if not armed else 0.37, 0.32 if not armed else 0.35, bh, 12, (0, 0, leg_h + bh * 0.5), col, wood, bevel=0.03),
        ml.make_torus("hoopB", 0.345 if not armed else 0.375, 0.04, 12, 5, (0, 0, leg_h + 0.12), col, hoop),
        ml.make_torus("hoopT", 0.335 if not armed else 0.365, 0.04, 12, 5, (0, 0, leg_h + bh - 0.12), col, hoop),
        ml.make_cylinder("fuse", 0.047 if armed else 0.03, 0.03, fuse_h, 5, (0.06, 0, leg_h + bh + fuse_h / 2 - 0.01), col, 0x3a2618),
    ]
    if armed:
        body.append(ml.make_cylinder("haz", 0.405, 0.395, 0.22, 12, (0, 0, leg_h + bh * 0.5), col, yellow))
    else:
        body.append(ml.make_torus("hoopM", 0.35, 0.04, 12, 5, (0, 0, leg_h + bh * 0.5), col, hoop))
    ml.tag_part(body, role="body", piv=(0, 0, 0), outline=0.048)
    # Eyes + grin + glowing fuse spark + trefoil on armed!
    ml.tag_part([
        ml.make_icosphere("keL", 0.075, (-0.12, -0.31 if not armed else -0.34, leg_h + bh * 0.72), col, 0xf8f4e6, scale=(1.0, 0.45, 1.0)),
        ml.make_icosphere("keR", 0.075, (0.12, -0.31 if not armed else -0.34, leg_h + bh * 0.72), col, 0xf8f4e6, scale=(1.0, 0.45, 1.0)),
    ], role="eyes", piv=(0, 0, leg_h + bh * 0.72), em=True)
    em = [
        ml.make_icosphere("kspark", 0.134 if armed else 0.085, (0.06, 0, leg_h + bh + fuse_h), col, 0xffaa22, subdiv=1),
        ml.make_box("kgrin", (0.28, 0.04, 0.05), (0, -0.32 if not armed else -0.35, leg_h + bh * 0.56), col, dark, bevel=0.0),
    ]
    if armed:
        for i in range(3):
            angle = i * math.tau / 3
            em.append(ml.make_taper_box(f"hazard_{i}", 0.075, 0.06, 0.025, 0.05, 0.078,
                (-0.06 * math.sin(angle), -0.399, leg_h + bh * 0.5 - 0.06 * math.cos(angle)),
                col, dark, rot=(0, angle, 0), bevel=0))
    ml.tag_part(em, role="core", piv=(0, 0, leg_h + bh * 0.5), em=True)
    if not armed:
        for sx, sy, role in ((-1, -1, "legL"), (1, -1, "legR"), (-1, 1, "legR"), (1, 1, "legL")):
            x = sx * (0.21 if sy < 0 else 0.115)
            lp = (x, sy * 0.16, leg_h)
            ml.tag_part([ml.make_cylinder(f"l_{sx}_{sy}", 0.095, 0.085, leg_h + 0.03, 6, (x, sy * 0.16, leg_h * 0.5 + 0.015), col, 0x6e4522)], role=role, piv=lp, outline=0.04)
    else:
        for sx, role in ((-1, "legL"), (1, "legR")):
            lp = (sx * 0.16, 0, leg_h)
            ml.tag_part([ml.make_cylinder(role, 0.115, 0.105, leg_h + 0.04, 6, (sx * 0.16, 0, leg_h * 0.5 + 0.02), col, 0x6e4522)], role=role, piv=lp, outline=0.045)
        for sx, role in ((-1, "armL"), (1, "armR")):
            ap = (sx * 0.38, 0, leg_h + bh * 0.72)
            ml.tag_part([ml.make_cylinder(role, 0.095, 0.085, 0.54, 6, (sx * 0.51, -0.20, leg_h + bh * 0.72), col, wood, rot=(math.pi / 2, 0, sx * 0.58))], role=role, piv=ap, outline=0.04)
    ml.apply_viewport_materials(col)
    return col


def build_imp():
    """Mischievous little Nether Imp with bat wings, horns & spade tail (faces -Y -> +Z!)."""
    col = ml.ensure_collection("imp")
    red, dark, amber = 0xc22b2b, 0x6b1414, 0xffbe2e
    ml.tag_part([ml.make_taper_box("ibody", 0.34, 0.24, 0.42, 0.28, 0.46, (0, 0, 0.65), col, red, bevel=0.04)], role="body", piv=(0, 0, 0), outline=0.045)
    for sx, role in ((-1, "legL"), (1, "legR")):
        lp = (sx * 0.1, 0, 0.44)
        ml.tag_part([ml.make_cylinder(role, 0.075, 0.06, 0.44, 6, (sx * 0.1, 0, 0.22), col, dark)], role=role, piv=lp, outline=0.04)
    for sx, role in ((-1, "armL"), (1, "armR")):
        ap = (sx * 0.225, 0, 0.82)
        ml.tag_part([ml.make_cylinder(role, 0.065, 0.055, 0.38, 6, (sx * 0.225, 0, 0.64), col, red)], role=role, piv=ap, outline=0.04)
    for sx, role in ((-1, "wingL"), (1, "wingR")):
        wp = (sx * 0.16, 0.12, 0.74)
        ml.tag_part([ml.make_wing_membrane(role, [
            wp, (sx * 0.40, 0.18, 1.02), (sx * 0.66, 0.26, 0.94),
            (sx * 0.56, 0.20, 0.52), (sx * 0.38, 0.16, 0.65), (sx * 0.16, 0.12, 0.6)
        ], 0.04, col, dark)], role=role, piv=wp, outline=0.035)
    ml.tag_part([
        ml.make_horn("itail", [((0, 0.12, 0.48), 0.035), ((0, 0.36, 0.4), 0.025), ((0, 0.54, 0.48), 0.018)], 5, col, dark),
    ], role="tail", piv=(0, 0.12, 0.48), outline=0.03)
    ml.tag_part([ml.make_taper_box("ispade", 0.12, 0.05, 0.02, 0.02, 0.16, (0, 0.58, 0.5), col, amber, rot=(-math.pi / 2, 0, 0), bevel=0.0)], role="tail", piv=(0, 0.12, 0.48), em=True)
    hp = (0, 0, 1.04)
    ml.tag_part([
        ml.make_icosphere("ihead", 0.24, (0, 0, 1.06), col, red, scale=(1.05, 0.95, 0.95), subdiv=2),
        ml.make_horn("ihL", [((-0.14, 0, 1.24), 0.05), ((-0.22, 0.04, 1.44), 0.016)], 5, col, dark),
        ml.make_horn("ihR", [((0.14, 0, 1.24), 0.05), ((0.22, 0.04, 1.44), 0.016)], 5, col, dark),
    ], role="head", piv=hp, outline=0.045)
    ml.tag_part([
        ml.make_icosphere("ieL", 0.06, (-0.1, -0.21, 1.08), col, amber, subdiv=1),
        ml.make_icosphere("ieR", 0.06, (0.1, -0.21, 1.08), col, amber, subdiv=1),
    ], role="eyes", piv=(0, 0, 1.08), em=True)
    ml.apply_viewport_materials(col)
    return col


def build_hellhog():
    """Quadruped Nether war-boar with swept tusks & blazing spine mohawk (faces -Y -> +Z!)."""
    col = ml.ensure_collection("hellhog")
    hide, dark, mane = 0xc2493a, 0x82281e, 0xff7b1c
    ml.tag_part([ml.make_icosphere("body", 0.46, (0, 0, 0.62), col, hide, scale=(0.94, 1.32, 0.78), subdiv=2)], role="body", piv=(0, 0, 0), outline=0.045)
    ml.tag_part([
        ml.make_taper_box(f"m_{i}", 0.12, 0.22, 0.03, 0.04, 0.22, (0, -0.34 + i * 0.22, 0.96), col, mane, bevel=0.0) for i in range(4)
    ], role="core", piv=(0, 0, 0.96), em=True)
    hp = (0, -0.56, 0.7)
    ml.tag_part([
        ml.make_icosphere("hhead", 0.32, (0, -0.68, 0.7), col, hide, scale=(1.08, 0.96, 0.92), subdiv=2),
        ml.make_cylinder("hsnout", 0.18, 0.16, 0.16, 8, (0, -0.96, 0.64), col, dark, rot=(math.pi / 2, 0, 0)),
        ml.make_horn("tuskL", [((-0.22, -0.82, 0.6), 0.05), ((-0.3, -0.98, 0.72), 0.035), ((-0.26, -0.96, 0.88), 0.014)], 5, col, 0xfff4d6),
        ml.make_horn("tuskR", [((0.22, -0.82, 0.6), 0.05), ((0.3, -0.98, 0.72), 0.035), ((0.26, -0.96, 0.88), 0.014)], 5, col, 0xfff4d6),
    ], role="head", piv=hp, outline=0.045)
    ml.tag_part([
        ml.make_icosphere("heL", 0.055, (-0.16, -0.94, 0.78), col, 0xffe066, subdiv=1),
        ml.make_icosphere("heR", 0.055, (0.16, -0.94, 0.78), col, 0xffe066, subdiv=1),
    ], role="eyes", piv=(0, 0, 0.78), em=True)
    ml.tag_part([
        ml.make_icosphere("hnL", 0.03, (-0.07, -1.04, 0.64), col, 0x451524, subdiv=1),
        ml.make_icosphere("hnR", 0.03, (0.07, -1.04, 0.64), col, 0x451524, subdiv=1),
    ], role="head", piv=hp, em=True)
    for sx, sy, role in ((-1, -1, "legL"), (1, -1, "legR"), (-1, 1, "legR"), (1, 1, "legL")):
        lp = (sx * 0.24, sy * 0.36, 0.48)
        ml.tag_part([ml.make_cylinder(f"hl_{sx}_{sy}", 0.11, 0.095, 0.48, 6, (sx * 0.24, sy * 0.36, 0.24), col, dark)], role=role, piv=lp, outline=0.04)
    ml.apply_viewport_materials(col)
    return col


def build_cherub():
    """Adorable floating Aether cherub with puffy wings & spinning halo (faces -Y -> +Z!)."""
    col = ml.ensure_collection("cherub")
    robe, gold, skin, sky = 0xfafbff, 0xffd74a, 0xffe8cc, 0x6ce5ff
    ml.tag_part([
        ml.make_taper_box("crobe", 0.44, 0.32, 0.34, 0.26, 0.54, (0, 0, 0.6), col, robe, bevel=0.05),
        ml.make_torus("csash", 0.22, 0.04, 10, 5, (0, 0, 0.46), col, gold),
    ], role="body", piv=(0, 0, 0), outline=0.04)
    for sx, role in ((-1, "legL"), (1, "legR")):
        lp = (sx * 0.1, 0, 0.36)
        ml.tag_part([ml.make_cylinder(role, 0.075, 0.065, 0.36, 6, (sx * 0.1, 0, 0.18), col, 0xd8dff2)], role=role, piv=lp, outline=0.035)
    for sx, role in ((-1, "armL"), (1, "armR")):
        ap = (sx * 0.26, 0, 0.78)
        ml.tag_part([ml.make_cylinder(role, 0.07, 0.06, 0.36, 6, (sx * 0.26, 0, 0.6), col, robe)], role=role, piv=ap, outline=0.035)
    for sx, role in ((-1, "wingL"), (1, "wingR")):
        wp = (sx * 0.15, 0.11, 0.72)
        ml.tag_part([
            ml.make_icosphere(f"{role}_p1", 0.24, (sx * 0.365, 0.135, 0.78), col, 0xc0d7f6, scale=(1.2, 0.35, 0.75), subdiv=1),
            ml.make_icosphere(f"{role}_p2", 0.18, (sx * 0.54, 0.2, 0.66), col, 0x849fcf, scale=(1.1, 0.35, 0.65), subdiv=1),
        ], role=role, piv=wp, outline=0.035)
    hp = (0, 0, 1.06)
    ml.tag_part([ml.make_icosphere("chead", 0.24, (0, 0, 1.08), col, skin, subdiv=2)], role="head", piv=hp, outline=0.04)
    ml.tag_part([
        ml.make_icosphere("ceL", 0.055, (-0.1, -0.22, 1.1), col, sky, subdiv=1),
        ml.make_icosphere("ceR", 0.055, (0.1, -0.22, 1.1), col, sky, subdiv=1),
    ], role="eyes", piv=(0, 0, 1.1), em=True)
    ml.tag_part([ml.make_torus("chalo", 0.22, 0.034, 14, 5, (0, 0, 1.44), col, gold)], role="halo", piv=(0, 0, 1.44), em=True)
    ml.apply_viewport_materials(col)
    return col


def build_esnail():
    """The Eternal Snail: swirled cartoon shell + tall curved eyestalks (faces -Y -> +Z!)."""
    col = ml.ensure_collection("esnail")
    body_c, shell_a, shell_b, cream = 0x8cd98c, 0xc26038, 0xeb9256, 0xffe49e
    ml.tag_part([
        ml.make_icosphere("sbody", 0.22, (0, -0.05, 0.154), col, body_c, scale=(0.95, 2.1, 0.7), subdiv=2),
        ml.make_cylinder("shell", 0.32, 0.32, 0.44, 12, (0, 0.12, 0.46), col, shell_a, rot=(0, math.pi / 2, 0), bevel=0.04),
        ml.make_cylinder("swirl", 0.21, 0.21, 0.47, 10, (0, 0.12, 0.46), col, shell_b, rot=(0, math.pi / 2, 0)),
        ml.make_cylinder("swirl2", 0.1, 0.1, 0.5, 8, (0, 0.12, 0.46), col, cream, rot=(0, math.pi / 2, 0)),
        ml.make_horn("stalkL", [((-0.1, -0.34, 0.2), 0.035), ((-0.14, -0.44, 0.58), 0.028)], 5, col, body_c),
        ml.make_horn("stalkR", [((0.1, -0.34, 0.2), 0.035), ((0.14, -0.40, 0.63), 0.028)], 5, col, body_c),
        ml.make_icosphere("eballL", 0.085, (-0.14, -0.45, 0.62), col, 0xffffff, subdiv=1),
        ml.make_icosphere("eballR", 0.085, (0.14, -0.41, 0.67), col, 0xffffff, subdiv=1),
    ], role="body", piv=(0, 0, 0), outline=0.04)
    ml.tag_part([
        ml.make_icosphere("epupL", 0.042, (-0.14, -0.52, 0.62), col, 0x1a1324, subdiv=1),
        ml.make_icosphere("epupR", 0.042, (0.14, -0.48, 0.67), col, 0x1a1324, subdiv=1),
    ], role="core", piv=(0, 0, 0.62), em=True)
    ml.apply_viewport_materials(col)
    return col


def build_ghost():
    """Cartoony scalloped flowing sheet Guilt Ghost (faces -Y -> +Z!)."""
    col = ml.ensure_collection("ghost")
    c_body, c_eye = 0xd6f2ff, 0x2a5482
    body = [
        ml.make_icosphere("gtop", 0.38, (0, 0, 1.16), col, c_body, scale=(0.95, 0.88, 1.08), subdiv=2),
        ml.make_cylinder("gskirt", 0.39, 0.35, 0.56, 12, (0, 0, 0.84), col, c_body),
        ml.make_icosphere("garmL", 0.14, (-0.37, -0.06, 0.98), col, c_body, scale=(0.82, 1.35, 0.78), subdiv=2),
        ml.make_icosphere("garmR", 0.14, (0.37, -0.06, 0.98), col, c_body, scale=(0.82, 1.35, 0.78), subdiv=2),
    ]
    for i in range(6):
        a = i / 6 * math.tau + 0.25
        body.append(ml.make_icosphere(f"gw_{i}", 0.165, (math.cos(a) * 0.23, math.sin(a) * 0.22, 0.58), col, c_body, scale=(1.02, 1.02, 1.15), subdiv=2))
    ml.tag_part(body, role="body", piv=(0, 0, 0), outline=0.0)
    ml.tag_part([
        ml.make_icosphere("geL", 0.08, (-0.14, -0.35, 1.2), col, c_eye, scale=(0.8, 0.5, 1.25)),
        ml.make_icosphere("geR", 0.08, (0.14, -0.35, 1.2), col, c_eye, scale=(0.8, 0.5, 1.25)),
        ml.make_icosphere("gmo", 0.075, (0, -0.37, 0.98), col, c_eye, scale=(0.85, 0.45, 0.85)),
    ], role="core", piv=(0, 0, 1.12), em=True)
    ml.apply_viewport_materials(col)
    return col


def build_cart():
    """Hollowed beveled iron Coaster Cart with racing rim, lamp & 4 wheels (faces +Y -> -Z!)."""
    col = ml.ensure_collection("cart")
    iron, yellow, seat, dark = 0x565c6e, 0xffc82e, 0x8f3832, 0x242632
    objs = [
        ml.make_box("cfloor", (0.86, 1.16, 0.1), (0, 0, 0.2), col, iron, bevel=0.02),
        ml.make_box("cwL", (0.1, 1.18, 0.36), (-0.4, 0, 0.4), col, iron, bevel=0.02),
        ml.make_box("cwR", (0.1, 1.18, 0.36), (0.4, 0, 0.4), col, iron, bevel=0.02),
        ml.make_box("cwF", (0.88, 0.1, 0.36), (0, 0.56, 0.4), col, iron, bevel=0.02),
        ml.make_box("cwB", (0.88, 0.1, 0.36), (0, -0.56, 0.4), col, iron, bevel=0.02),
        ml.make_box("crimL", (0.13, 1.24, 0.08), (-0.41, 0, 0.58), col, yellow, bevel=0.015),
        ml.make_box("crimR", (0.13, 1.24, 0.08), (0.41, 0, 0.58), col, yellow, bevel=0.015),
        ml.make_box("crimF", (0.94, 0.13, 0.08), (0, 0.58, 0.58), col, yellow, bevel=0.015),
        ml.make_box("crimB", (0.94, 0.13, 0.08), (0, -0.58, 0.58), col, yellow, bevel=0.015),
        ml.make_box("cseat", (0.64, 0.52, 0.1), (0, -0.1, 0.3), col, seat, bevel=0.02),
    ]
    ml.tag_part(objs, role="body", piv=(0, 0, 0), outline=0.04)
    ml.tag_part([ml.make_icosphere("clamp", 0.11, (0, 0.64, 0.4), col, 0xfff5aa, scale=(1.1, 0.5, 0.9))], role="em", piv=(0, 0, 0), em=True)
    for idx, (sx, sy) in enumerate(((-0.46, 0.4), (0.46, 0.4), (-0.46, -0.4), (0.46, -0.4))):
        wp = (sx, sy, 0.16)
        ml.tag_part([ml.make_cylinder(f"cwhl_{idx}", 0.17, 0.17, 0.16, 10, wp, col, dark, rot=(0, math.pi / 2, 0))], role=f"wheel{idx}", piv=wp, outline=0.035)
    ml.apply_viewport_materials(col)
    return col


def build_nuke_item():
    col = ml.ensure_collection("nuke")
    ml.tag_part([
        ml.make_icosphere("nbomb", 0.18, (0, 0, 0), col, 0x2c2e3a, subdiv=2),
        ml.make_cylinder("ncap", 0.06, 0.05, 0.09, 8, (0, 0, 0.19), col, 0x555866),
    ], role="body", piv=(0, 0, 0), outline=0.05)
    ml.tag_part([
        ml.make_torus("nband", 0.18, 0.032, 14, 5, (0, 0, 0), col, 0xffcc22),
        ml.make_icosphere("nspark", 0.065, (0, 0, 0.28), col, 0xff6b22, subdiv=1),
    ], role="core", piv=(0, 0, 0), em=True)
    ml.apply_viewport_materials(col)
    return col


def build_jar_item():
    col = ml.ensure_collection("jar_f")
    ml.tag_part([
        ml.make_cylinder("jbody", 0.13, 0.11, 0.28, 10, (0, 0, 0), col, 0xaef0ff, bevel=0.02),
        ml.make_cylinder("jcork", 0.085, 0.095, 0.08, 8, (0, 0, 0.18), col, 0xb88652, bevel=0.01),
    ], role="body", piv=(0, 0, 0), outline=0.04)
    ml.tag_part([ml.make_icosphere("jmob", 0.075, (0, 0, -0.02), col, 0xff77aa, subdiv=1)], role="core", piv=(0, 0, 0), em=True)
    ml.apply_viewport_materials(col)
    return col


def build_compass_item():
    col = ml.ensure_collection("compass")
    ml.tag_part([
        ml.make_torus("cring", 0.16, 0.042, 14, 6, (0, 0, 0), col, 0xffcc4d),
        ml.make_cylinder("cdial", 0.15, 0.15, 0.04, 12, (0, 0, 0), col, 0xfff8e8),
        ml.make_taper_box("ctail", 0.042, 0.11, 0.012, 0.02, 0.028, (0, -0.055, 0.042), col, 0x5c6478, rot=(0, 0, math.pi), bevel=0.0),
    ], role="body", piv=(0, 0, 0), outline=0.045)
    ml.tag_part([
        ml.make_taper_box("cneedle", 0.045, 0.125, 0.012, 0.02, 0.03, (0, 0.055, 0.045), col, 0xff2b48, bevel=0.0),
        ml.make_icosphere("cpiv", 0.028, (0, 0, 0.05), col, 0xffd74a, subdiv=1),
    ], role="core", piv=(0, 0, 0.045), em=True)
    ml.apply_viewport_materials(col)
    return col


def build_grenade_item():
    col = ml.ensure_collection("grenade")
    ml.tag_part([
        ml.make_icosphere("grbody", 0.13, (0, 0, 0), col, 0x4c7c3e, scale=(0.95, 0.95, 1.2), subdiv=2),
        ml.make_cylinder("grcap", 0.05, 0.05, 0.09, 6, (0, 0, 0.175), col, 0x555866),
    ], role="body", piv=(0, 0, 0), outline=0.05)
    ml.tag_part([ml.make_torus("grpin", 0.05, 0.013, 12, 5, (0.095, 0, 0.21), col, 0xffd74a, rot=(math.pi / 2, 0, 0))], role="core", piv=(0, 0, 0), em=True)
    ml.apply_viewport_materials(col)
    return col


def build_popcorn_item():
    col = ml.ensure_collection("popcorn")
    objs = [
        ml.make_taper_box("ptub", 0.18, 0.18, 0.25, 0.25, 0.28, (0, 0, -0.02), col, 0xd83232, bevel=0.02),
        ml.make_taper_box("pstr", 0.056, 0.181, 0.080, 0.251, 0.28, (0, 0, -0.02), col, 0xffffff, bevel=0.02),
    ]
    for i, (px, py, pz, r) in enumerate(((-0.065, -0.045, 0.135, 0.052), (0.065, -0.04, 0.145, 0.06), (0, 0.03, 0.165, 0.062), (-0.035, 0.055, 0.13, 0.048), (0.05, 0.05, 0.145, 0.054), (0, -0.06, 0.15, 0.05))):
        objs.append(ml.make_icosphere(f"pk_{i}", r, (px, py, pz), col, 0xffe875, subdiv=1))
    ml.tag_part(objs, role="body", piv=(0, 0, 0), outline=0.045)
    ml.apply_viewport_materials(col)
    return col


def build_orb_item():
    col = ml.ensure_collection("orb")
    ml.tag_part([ml.make_icosphere("ocore", 0.13, (0, 0, 0), col, 0x4ae8ff, subdiv=2)], role="body", piv=(0, 0, 0), outline=0.04)
    ml.tag_part([
        ml.make_torus("oring", 0.21, 0.022, 16, 6, (0, 0, 0), col, 0xffd74a, rot=(0.45, 0.25, 0)),
        ml.make_icosphere("ogem", 0.07, (0, 0, 0), col, 0xfff08a, subdiv=1),
    ], role="core", piv=(0, 0, 0), em=True)
    ml.apply_viewport_materials(col)
    return col


def main():
    ml.reset_scene()
    os.makedirs(OUT_RENDERS, exist_ok=True)
    os.makedirs(os.path.dirname(OUT_BLEND), exist_ok=True)

    batch1 = [
        ("dking",    lambda: b1.build_dragon("dking", True),  '-Z', 0x22101a, 0.05,  1.7),
        ("dragon",   lambda: b1.build_dragon("dragon", False), '-Z', 0x220c10, 0.045, 1.25),
        ("infernis", b1.build_infernis,                         '+Z', 0x1a0808, 0.055, 0.9),
        ("valkyra",  b1.build_valkyra,                          '-Z', 0x241e3a, 0.048, 0.85),
        ("titan",    b1.build_titan,                            '+Z', 0x1c1c24, 0.055, 1.0),
        ("boss",     b1.build_warden,                           '+Z', 0x0e0c18, 0.055, 0.85),
        ("pig",      b1.build_pig,                              '+Z', 0x3b1721, 0.045, 0.56),
        ("cow",      b1.build_cow,                              '+Z', 0x241612, 0.045, 0.62),
        ("sheep",    b1.build_sheep,                            '+Z', 0x2a2736, 0.04,  0.58),
        ("spider",   b1.build_spider,                           '+Z', 0x120c18, 0.045, 0.85),
        ("mg_jaw",   b1.build_mg_jaw,                           '+Z', 0x0e0609, 0.05,  0.0),
        ("car",      b1.build_car,                              '-Z', 0x260c0c, 0.04,  0.0),
        ("boat",     b1.build_boat,                             '-Z', 0x24140a, 0.04,  0.0),
        ("plane",    b1.build_plane,                            '-Z', 0x261412, 0.04,  0.0),
    ]
    batch2 = [
        ("zombie",   build_zombie,                   '+Z', 0x162415, 0.048, 0.48),
        ("skel",     build_skel,                     '+Z', 0x1a1926, 0.045, 0.44),
        ("boomer",   build_boomer,                   '+Z', 0x142614, 0.048, 0.5),
        ("alien",    build_alien,                    '+Z', 0x1b3a1a, 0.045, 0.46),
        ("creep",    lambda: build_keg("creep", False), '+Z', 0x26140a, 0.048, 0.5),
        ("nuker",    lambda: build_keg("nuker", True),  '+Z', 0x26140a, 0.048, 0.56),
        ("imp",      build_imp,                      '+Z', 0x2a0808, 0.045, 0.38),
        ("hellhog",  build_hellhog,                  '+Z', 0x2a0c0a, 0.045, 0.58),
        ("cherub",   build_cherub,                   '+Z', 0x283254, 0.04,  0.36),
        ("esnail",   build_esnail,                   '+Z', 0x1e1829, 0.04,  0.55),
        ("ghost",    build_ghost,                    '+Z', 0x2a5482, 0.0,   0.0),
        ("cart",     build_cart,                     '-Z', 0x161822, 0.04,  0.0),
        ("nuke",     build_nuke_item,                '+Z', 0x181822, 0.045, 0.0),
        ("jar_f",    build_jar_item,                 '+Z', 0x3b6e88, 0.04,  0.0),
        ("compass",  build_compass_item,             '+Z', 0x3d2e14, 0.045, 0.0),
        ("grenade",  build_grenade_item,             '+Z', 0x1b2e16, 0.045, 0.0),
        ("popcorn",  build_popcorn_item,             '+Z', 0x3a1212, 0.045, 0.0),
        ("orb",      build_orb_item,                 '+Z', 0x1a3852, 0.04,  0.0),
    ]

    data = {}
    total_tris = 0
    all_builders = batch1 + batch2
    b2_keys = {k for k, *_ in batch2}
    for key, fn, face_dir, ink, ol, sr in all_builders:
        col = fn()
        bpy.context.view_layer.update()
        entry = ml.export_model(col, face_dir=face_dir, ink=ink, outline=ol, shadow_r=sr)
        data[key] = entry
        total_tris += entry["tris"]
        print(f"  exported {key:10s}: {entry['tris']:5d} tris, {len(entry['parts']):2d} parts")
        if key in b2_keys:
            az = 145 if face_dir == '+Z' else 35
            ml.render_collection_preview(col, os.path.join(OUT_RENDERS, f"{key}.png"), cam_dist=None, az_deg=az, el_deg=20, res=(384, 384))

    for c in bpy.data.collections:
        c.hide_render = False
    bpy.ops.wm.save_as_mainfile(filepath=OUT_BLEND)

    payload = json.dumps(data, separators=(',', ':'))
    header = (
        "/* ---- PART 58: v7_blender_data.js ---- */\n"
        "/* Generated by tools/blender/build_models_b2.py (Blender 3.6.23). Do not edit by hand. */\n"
        f"/* {len(data)} sculpted cartoony models (Batch 1 + Batch 2), {total_tris} triangles total. */\n"
        "const VO_BL_DATA = "
    )
    with open(OUT_JS, 'w', encoding='utf-8') as f:
        f.write(header + payload + ";\n")
    size_kb = os.path.getsize(OUT_JS) / 1024
    print(f"WROTE {OUT_JS} ({size_kb:.1f} KB, {total_tris} tris across {len(data)} models)")


if __name__ == "__main__":
    main()
