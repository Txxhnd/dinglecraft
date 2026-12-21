"""build_bosses_hero.py — Hero-Tier Blender 3.6 upgrades for ALL 6 Core/Dim Bosses!

Upgrades dking, dragon, infernis, valkyra, titan, and boss with rich sculpted silhouettes,
layered armor, double-ring halos, horned crowns, crystal shoulder clusters, runed weapons,
clawed gauntlets, and veined 3-fingered bat wings / 7-plume feathered wings.

Re-exports all 32 models (Batch 1 + Batch 2 + Hero Boss overrides) into:
  - src/visuals/v7_blender_data.js
  - out/blender/dinglecraft_models.blend
  - out/blender/renders/{dking,dragon,infernis,valkyra,titan,boss}.png

Run:
  /Applications/Blender.app/Contents/MacOS/Blender --background --python-exit-code 1 --python tools/blender/build_bosses_hero.py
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
import build_models_b2 as b2

OUT_JS = os.path.join(REPO, "src", "visuals", "v7_blender_data.js")
OUT_BLEND = os.path.join(REPO, "out", "blender", "dinglecraft_models.blend")
OUT_RENDERS = os.path.join(REPO, "out", "blender", "renders")


def build_hero_dragon(name, is_king=False):
    """HERO Dragon / THE DRAGON KING (faces Blender +Y -> Three.js -Z!)."""
    col = ml.ensure_collection(name)
    k = 1.18 if is_king else 1.02
    scale_c = 0xd9a21b if is_king else 0xb82e2e
    dark_c = 0x7a4b09 if is_king else 0x5c1414
    belly_c = 0xffe48a if is_king else 0xf2aa5a
    wing_mem = 0x7a2b8a if is_king else 0x5e1824
    spike_c = 0xc866ff if is_king else 0xff8229
    horn_c = 0xffebaa if is_king else 0xf5e8cc
    trim_c = 0xffd74a if is_king else 0x8f2424

    body_objs = [
        ml.make_taper_box("h_torso", 0.8 * k, 1.4 * k, 1.04 * k, 1.62 * k, 0.8 * k, (0, 0, 1.14 * k), col, scale_c, bevel=0.08 * k),
        ml.make_taper_box("h_chest", 0.78 * k, 0.58 * k, 0.94 * k, 0.78 * k, 0.68 * k, (0, 0.64 * k, 1.26 * k), col, scale_c, rot=(-0.2, 0, 0), bevel=0.07 * k),
        # Layered armored shoulder plates
        ml.make_box("h_shL", (0.32 * k, 0.58 * k, 0.36 * k), (-0.48 * k, 0.58 * k, 1.32 * k), col, dark_c, rot=(0, 0.25, 0), bevel=0.04 * k),
        ml.make_box("h_shR", (0.32 * k, 0.58 * k, 0.36 * k), (0.48 * k, 0.58 * k, 1.32 * k), col, dark_c, rot=(0, -0.25, 0), bevel=0.04 * k),
    ]
    # Layered belly scutes
    for i in range(4):
        body_objs.append(ml.make_box(f"scute_{i}", (0.64 * k, 0.3 * k, 0.14 * k), (0, (0.48 - i * 0.32) * k, 0.72 * k), col, belly_c, bevel=0.025 * k))
    # Muscular tucked legs + splayed talons
    for sx in (-1, 1):
        for sy in (-0.44, 0.44):
            spread = 0.54 if sy < 0 else 0.34
            body_objs.append(ml.make_taper_box(f"leg_{sx}_{sy}", 0.26 * k, 0.3 * k, 0.2 * k, 0.22 * k, 0.54 * k, (sx * spread * k, sy * k, 0.72 * k), col, dark_c, rot=(0.35, 0, 0), bevel=0.03 * k))
            for cx in (-0.08, 0.0, 0.08):
                body_objs.append(ml.make_taper_box(f"cl_{sx}_{sy}_{cx}", 0.055 * k, 0.075 * k, 0.015 * k, 0.015 * k, 0.22 * k, ((sx * spread + cx) * k, (sy + 0.14) * k, 0.46 * k), col, horn_c, rot=(-1.1, 0, 0), bevel=0.0))
    # S-curve armored neck
    body_objs.append(ml.make_horn("h_neck", [
        ((0, 0.68 * k, 1.28 * k), 0.32 * k),
        ((0, 1.0 * k, 1.48 * k), 0.28 * k),
        ((0, 1.28 * k, 1.76 * k), 0.25 * k),
    ], 8, col, scale_c))
    ml.tag_part(body_objs, role="body", piv=(0, 0, 0), outline=0.048)

    # Glowing furnace heart core + dorsal crystal crest
    core_objs = [
        ml.make_icosphere("furnace_core", 0.16 * k, (0, 0.94 * k, 1.18 * k), col, 0xff7b1c, scale=(1.0, 0.55, 1.0)),
    ]
    for i in range(6):
        h = (0.44 if i in (1, 2) else (0.34 if i == 3 else 0.24)) * k
        core_objs.append(ml.make_taper_box(f"dsp_{i}", 0.14 * k, 0.24 * k, 0.03 * k, 0.04 * k, h, (0, (0.72 - i * 0.3) * k, (1.62 if i > 0 else 1.78) * k), col, spike_c, rot=(-0.38, 0, 0), bevel=0.0))
    ml.tag_part(core_objs, role="core", piv=(0, 0, 1.56 * k), em=True, rage=True, outline=0.03)

    # Sculpted imperial horned skull + cheek frills + nasal horn + royal crown!
    hp = (0, 1.32 * k, 1.8 * k)
    head_objs = [
        ml.make_taper_box("h_skull", 0.66 * k, 0.72 * k, 0.54 * k, 0.58 * k, 0.48 * k, (0, 1.46 * k, 1.86 * k), col, scale_c, bevel=0.065 * k),
        ml.make_taper_box("h_snout", 0.48 * k, 0.62 * k, 0.36 * k, 0.46 * k, 0.3 * k, (0, 1.98 * k, 1.8 * k), col, scale_c, bevel=0.045 * k),
        ml.make_taper_box("nasal_horn", 0.09 * k, 0.12 * k, 0.02 * k, 0.02 * k, 0.26 * k, (0, 2.18 * k, 1.98 * k), col, horn_c, rot=(-0.45, 0, 0), bevel=0.0),
    ]
    for sx in (-1, 1):
        # Outer swept battle horns (cleared wide outside crown!)
        head_objs.append(ml.make_horn(f"h_horn_{sx}", [
            ((sx * 0.3 * k, 1.34 * k, 2.04 * k), 0.1 * k),
            ((sx * 0.48 * k, 1.0 * k, 2.34 * k), 0.072 * k),
            ((sx * 0.52 * k, 0.64 * k, 2.58 * k), 0.026 * k),
        ], 7, col, horn_c))
        # Cheek frills
        head_objs.append(ml.make_taper_box(f"frill_{sx}", 0.08 * k, 0.24 * k, 0.02 * k, 0.04 * k, 0.38 * k, (sx * 0.38 * k, 1.3 * k, 1.82 * k), col, dark_c, rot=(0, -sx * 0.85, -sx * 0.2), bevel=0.0))
        brow = ml.make_box(f"brow_{sx}", (0.24 * k, 0.14 * k, 0.09 * k), (sx * 0.2 * k, 1.68 * k, 2.04 * k), col, dark_c, rot=(0, -sx * 0.35, 0), bevel=0.015)
        ml.tag_part([brow], role="browL" if sx < 0 else "browR", piv=brow.location, outline=0.05)
    if is_king:
        head_objs.append(ml.make_cylinder("crown_band", 0.34 * k, 0.37 * k, 0.16 * k, 8, (0, 1.44 * k, 2.14 * k), col, 0xffd700, bevel=0.015))
        for i in range(5):
            a = i / 5 * math.tau
            head_objs.append(ml.make_taper_box(f"crsp_{i}", 0.11 * k, 0.09 * k, 0.02 * k, 0.02 * k, (0.58 if i == 0 else 0.26) * k, (math.sin(a) * 0.3 * k, 1.44 * k + math.cos(a) * 0.3 * k, (2.46 if i == 0 else 2.31) * k), col, 0xffe866, bevel=0.0))
    ml.tag_part(head_objs, role="head", piv=hp, outline=0.05)

    # Glowing eyes, magma nostrils & crown gems
    head_em = []
    eyes = []
    for sx in (-1, 1):
        eyes.append(ml.make_icosphere(f"eye_{sx}", 0.09 * k, (sx * 0.22 * k, 1.72 * k, 1.94 * k), col, 0xffe84d if is_king else 0xff7722, scale=(1.1, 0.7, 0.85), subdiv=1))
        head_em.append(ml.make_icosphere(f"nos_{sx}", 0.048 * k, (sx * 0.14 * k, 2.2 * k, 1.9 * k), col, 0xffaa22, subdiv=1))
    if is_king:
        for gx, gy, c in ((0, 1.78, 0xff2266), (-0.22, 1.66, 0xc855ff), (0.22, 1.66, 0xc855ff)):
            head_em.append(ml.make_icosphere(f"cgem_{gx}", 0.068 * k, (gx * k, gy * k, 2.18 * k), col, c, subdiv=1))
    ml.tag_part(eyes, role="eyes", piv=(0, 0, 1.94 * k), em=True)
    ml.tag_part(head_em, role="head", piv=hp, em=True)

    # Hinged fire-breathing lower jaw with fangs + bright furnace throat
    jp = (0, 1.48 * k, 1.64 * k)
    jaw_objs = [ml.make_taper_box("h_jaw", 0.44 * k, 0.6 * k, 0.32 * k, 0.44 * k, 0.15 * k, (0, 1.88 * k, 1.56 * k), col, dark_c, bevel=0.03 * k)]
    for sx in (-1, 1):
        jaw_objs.append(ml.make_taper_box(f"fang_{sx}", 0.06 * k, 0.06 * k, 0.016 * k, 0.016 * k, 0.16 * k, (sx * 0.16 * k, 2.08 * k, 1.66 * k), col, 0xfff8ea, bevel=0.0))
    ml.tag_part(jaw_objs, role="jaw", piv=jp, outline=0.035)
    ml.tag_part([ml.make_box("throat", (0.3 * k, 0.4 * k, 0.075 * k), (0, 1.82 * k, 1.65 * k), col, 0xff621a, bevel=0.0)], role="jaw", piv=jp, em=True, rage=True)

    # Sweeping 3-fingered veined bat wings with gold leading-edge trim!
    for sx, role in ((-1, "wingL"), (1, "wingR")):
        wp = (sx * 0.42 * k, 0.05 * k, 1.38 * k)
        wobjs = [
            ml.make_horn(f"{role}_arm", [
                (wp, 0.11 * k),
                ((sx * 1.5 * k, 0.4 * k, 1.66 * k), 0.09 * k),
                ((sx * 2.85 * k, 0.16 * k, 1.44 * k), 0.042 * k),
            ], 6, col, trim_c),
            ml.make_horn(f"{role}_claw", [
                ((sx * 1.5 * k, 0.38 * k, 1.64 * k), 0.07 * k),
                ((sx * 1.52 * k, 0.68 * k, 1.72 * k), 0.022 * k),
            ], 5, col, horn_c),
            ml.make_wing_membrane(f"{role}_mem", [
                (sx * 0.42 * k, 0.32 * k, 1.38 * k),
                (sx * 1.5 * k, 0.4 * k, 1.66 * k),
                (sx * 2.85 * k, 0.16 * k, 1.44 * k),
                (sx * 2.52 * k, -0.92 * k, 1.32 * k),
                (sx * 1.72 * k, -0.68 * k, 1.36 * k),
                (sx * 1.1 * k, -0.82 * k, 1.32 * k),
                (sx * 0.42 * k, -0.62 * k, 1.28 * k),
            ], 0.065 * k, col, wing_mem),
        ]
        for tx, ty in ((2.52, -0.92), (1.72, -0.68), (1.1, -0.82)):
            wobjs.append(ml.make_horn(f"{role}_rib_{ty}", [
                ((sx * 1.5 * k, 0.38 * k, 1.64 * k), 0.048 * k),
                ((sx * tx * k, ty * k, 1.34 * k), 0.02 * k),
            ], 5, col, dark_c))
        ml.tag_part(wobjs, role=role, piv=wp, outline=0.042)

    # Armored tail + double-barbed glowing spade blade!
    tp = (0, -0.72 * k, 1.06 * k)
    ml.tag_part([
        ml.make_horn("h_tail", [
            ((0, -0.7 * k, 1.06 * k), 0.3 * k),
            ((0, -1.55 * k, 0.92 * k), 0.21 * k),
            ((0, -2.42 * k, 1.04 * k), 0.14 * k),
            ((0, -3.1 * k, 1.22 * k), 0.075 * k),
        ], 7, col, scale_c),
    ], role="tail", piv=tp, outline=0.042)
    ml.tag_part([ml.make_wing_membrane("h_spade", [
        (0, -2.92 * k, 1.2 * k),
        (0.42 * k, -3.22 * k, 1.26 * k),
        (0.18 * k, -3.44 * k, 1.28 * k),
        (0, -3.86 * k, 1.34 * k),
        (-0.18 * k, -3.44 * k, 1.28 * k),
        (-0.42 * k, -3.22 * k, 1.26 * k),
    ], 0.09 * k, col, spike_c)], role="tail", piv=tp, em=True, rage=True)

    ml.apply_viewport_materials(col)
    return col


def build_hero_infernis():
    """HERO INFERNIS, THE MOLTEN DUKE (faces Blender -Y -> Three.js +Z!)."""
    col = ml.ensure_collection("infernis")
    obs, dark, lava, gold, bright = 0x2c1a22, 0x1a0e14, 0xff5a1a, 0xffbe2e, 0xffe066
    body = [
        ml.make_taper_box("i_torso", 0.72, 0.48, 1.18, 0.62, 1.12, (0, 0, 1.46), col, obs, bevel=0.08),
        ml.make_box("i_belt", (0.92, 0.56, 0.18), (0, 0, 0.94), col, gold, bevel=0.03),
        # Layered hip battle tassets
        ml.make_taper_box("tasL", 0.28, 0.48, 0.22, 0.4, 0.36, (-0.42, 0, 0.74), col, dark, rot=(0, 0.22, 0), bevel=0.03),
        ml.make_taper_box("tasR", 0.28, 0.48, 0.22, 0.4, 0.36, (0.42, 0, 0.74), col, dark, rot=(0, -0.22, 0), bevel=0.03),
        # Ribbed iron furnace bars over chest lava core
        ml.make_box("iribL", (0.08, 0.12, 0.66), (-0.16, -0.31, 1.48), col, dark, bevel=0.015),
        ml.make_box("iribR", (0.08, 0.12, 0.66), (0.16, -0.31, 1.48), col, dark, bevel=0.015),
    ]
    # Back halo of jagged basalt crown spires!
    for i in range(5):
        ang = -0.9 + i * 0.45
        sx = math.sin(ang) * 0.92
        sz = 1.9 + math.cos(ang) * 0.68
        body.append(ml.make_taper_box(f"bspire_{i}", 0.18, 0.12, 0.04, 0.04, 0.58, (sx, 0.36, sz), col, dark, rot=(0, ang * 0.8, 0), bevel=0.0))
    ml.tag_part(body, role="body", piv=(0, 0, 0), outline=0.055)
    ml.tag_part([
        ml.make_box("fiss_core", (0.36, 0.1, 0.68), (0, -0.26, 1.48), col, bright, bevel=0.0),
        ml.make_box("fiss_h", (0.82, 0.09, 0.12), (0, -0.3, 1.72), col, lava, bevel=0.0),
        ml.make_torus("back_ring", 0.72, 0.045, 16, 6, (0, 0.38, 1.98), col, lava, rot=(math.pi / 2, 0, 0)),
    ], role="core", piv=(0, 0, 1.48), em=True, rage=True)

    for sx, role in ((-1, "legL"), (1, "legR")):
        lp = (sx * 0.25, 0, 0.9)
        ml.tag_part([
            ml.make_taper_box(role, 0.36, 0.38, 0.3, 0.32, 0.88, (sx * 0.25, 0, 0.46), col, obs, bevel=0.045),
            ml.make_box(f"{role}_knee", (0.4, 0.18, 0.2), (sx * 0.25, -0.18, 0.54), col, gold, bevel=0.025),
            ml.make_box(f"{role}_boot", (0.42, 0.48, 0.22), (sx * 0.25, -0.04, 0.11), col, dark, bevel=0.03),
        ], role=role, piv=lp, outline=0.05)

    for sx, role in ((-1, "armL"), (1, "armR")):
        ap = (sx * 0.72, 0, 1.84)
        ao = [
            ml.make_taper_box(f"{role}_pauld", 0.48, 0.52, 0.62, 0.58, 0.38, (sx * 0.78, 0, 2.02), col, obs, rot=(0, -sx * 0.22, 0), bevel=0.055),
            ml.make_taper_box(role, 0.32, 0.34, 0.28, 0.3, 0.88, (sx * 0.72, 0, 1.4), col, obs, bevel=0.045),
        ]
        pe = [
            ml.make_taper_box(f"{role}_sp1", 0.14, 0.14, 0.03, 0.03, 0.48, (sx * 0.92, 0, 2.34), col, lava, rot=(0, sx * 0.28, 0), bevel=0.0),
            ml.make_taper_box(f"{role}_sp2", 0.1, 0.1, 0.02, 0.02, 0.34, (sx * 0.68, 0, 2.32), col, bright, rot=(0, sx * 0.1, 0), bevel=0.0),
        ]
        if sx > 0:
            # Colossal Runed Molten Greatsword aligned straight out of right fist!
            hx, hy, hz = 0.72, -0.06, 1.0
            so = [
                ml.make_cylinder("sw_hilt", 0.058, 0.058, 0.42, 6, (hx, hy - 0.16, hz), col, gold, rot=(math.pi / 2, 0, 0)),
                ml.make_box("sw_guard", (0.56, 0.14, 0.16), (hx, hy - 0.36, hz), col, gold, bevel=0.025),
                ml.make_taper_box("sw_gdL", 0.12, 0.16, 0.02, 0.02, 0.22, (hx - 0.25, hy - 0.44, hz), col, gold, rot=(math.pi / 2, 0, 0.4), bevel=0.0),
                ml.make_taper_box("sw_gdR", 0.12, 0.16, 0.02, 0.02, 0.22, (hx + 0.25, hy - 0.44, hz), col, gold, rot=(math.pi / 2, 0, -0.4), bevel=0.0),
            ]
            ml.tag_part(so, role=role, piv=ap, outline=0.04)
            pe.append(ml.make_taper_box("sw_blade", 0.3, 0.085, 0.06, 0.04, 1.68, (hx, hy - 1.2, hz), col, lava, rot=(math.pi / 2, 0, 0), bevel=0.0))
            pe.append(ml.make_taper_box("sw_core", 0.13, 0.105, 0.03, 0.05, 1.42, (hx, hy - 1.18, hz), col, bright, rot=(math.pi / 2, 0, 0), bevel=0.0))
            ml.turn_prop(so + pe[-2:], (hx, hy, hz), 0.42, lift=0.54)
        else:
            # Left clawed demon gauntlet
            for cx in (-0.1, 0.0, 0.1):
                ao.append(ml.make_taper_box(f"lcl_{cx}", 0.06, 0.08, 0.016, 0.016, 0.26, (-0.72 + cx, -0.17, 0.99), col, gold, rot=(math.pi / 2, 0, 0), bevel=0.0))
        ml.tag_part(ao, role=role, piv=ap, outline=0.05)
        ml.tag_part(pe, role=role, piv=ap, em=True, rage=True)

    hp = (0, 0, 2.28)
    ho = [ml.make_taper_box("i_skull", 0.66, 0.6, 0.72, 0.66, 0.62, (0, 0, 2.32), col, obs, bevel=0.065)]
    ho.append(ml.make_taper_box("i_crown_c", 0.14, 0.14, 0.03, 0.03, 0.38, (0, -0.18, 2.74), col, gold, bevel=0.0))
    for sx in (-1, 1):
        ho.append(ml.make_horn(f"ihorn_{sx}", [
            ((sx * 0.28, 0, 2.56), 0.12),
            ((sx * 0.56, -0.06, 2.84), 0.088),
            ((sx * 0.46, -0.24, 3.24), 0.028),
        ], 7, col, gold))
    ml.tag_part(ho, role="head", piv=hp, outline=0.055)
    ml.tag_part([
        ml.make_icosphere("ieL", 0.095, (-0.17, -0.32, 2.38), col, bright, scale=(1.2, 0.6, 0.7)),
        ml.make_icosphere("ieR", 0.095, (0.17, -0.32, 2.38), col, bright, scale=(1.2, 0.6, 0.7)),
    ], role="eyes", piv=(0, 0, 2.38), em=True)
    jp = (0, -0.18, 2.12)
    ml.tag_part([ml.make_box("ijaw", (0.44, 0.26, 0.15), (0, -0.22, 2.06), col, obs, bevel=0.02)], role="jaw", piv=jp, outline=0.03)
    ml.tag_part([ml.make_box("ijaw_em", (0.32, 0.08, 0.085), (0, -0.32, 2.1), col, bright, bevel=0.0)], role="jaw", piv=jp, em=True, rage=True)

    ml.apply_viewport_materials(col)
    return col


def build_hero_valkyra():
    """HERO VALKYRA OF THE HIGH ISLES (faces Blender +Y -> Three.js -Z!)."""
    col = ml.ensure_collection("valkyra")
    armor, gold, sky, skin, cape_c = 0xf4f4ff, 0xffca3a, 0x56d8ff, 0xffe4c8, 0x3262e0
    body = [
        ml.make_taper_box("v_torso", 0.5, 0.34, 0.66, 0.44, 0.86, (0, 0, 1.2), col, armor, bevel=0.055),
        ml.make_taper_box("v_cuirass", 0.58, 0.4, 0.64, 0.46, 0.32, (0, 0.02, 1.46), col, gold, bevel=0.045),
        ml.make_taper_box("v_skirt", 0.72, 0.5, 0.5, 0.36, 0.44, (0, 0, 0.68), col, cape_c, bevel=0.04),
        ml.make_box("v_trim", (0.74, 0.52, 0.08), (0, 0, 0.5), col, gold, bevel=0.015),
        ml.make_wing_membrane("v_cape", [
            (-0.32, -0.22, 1.58), (0.32, -0.22, 1.58),
            (0.48, -0.52, 0.54), (0, -0.58, 0.46), (-0.48, -0.52, 0.54),
        ], 0.05, col, cape_c),
    ]
    for sx in (-1, 1):
        body.append(ml.make_taper_box(f"vleg_{sx}", 0.21, 0.23, 0.17, 0.19, 0.68, (sx * 0.16, -0.06, 0.38), col, armor, rot=(-0.22, 0, 0), bevel=0.03))
    ml.tag_part(body, role="body", piv=(0, 0, 0), outline=0.045)
    ml.tag_part([ml.make_icosphere("vgem", 0.11, (0, 0.23, 1.46), col, sky, scale=(0.95, 0.45, 1.25))], role="core", piv=(0, 0.23, 1.46), em=True, rage=True)

    for sx, role in ((-1, "armL"), (1, "armR")):
        ap = (sx * 0.44, 0, 1.52)
        ao = [
            ml.make_taper_box(f"{role}_pauld", 0.28, 0.28, 0.22, 0.24, 0.22, (sx * 0.46, 0, 1.58), col, gold, bevel=0.035),
            ml.make_taper_box(f"{role}", 0.2, 0.2, 0.16, 0.16, 0.68, (sx * 0.44, 0, 1.18), col, armor, bevel=0.03),
        ]
        if sx > 0:
            ao.append(ml.make_cylinder("lance_shaft", 0.048, 0.048, 2.05, 6, (0.54, 0.66, 0.94), col, gold, rot=(math.pi / 2, 0, 0)))
            ao.append(ml.make_box("lance_guard", (0.34, 0.12, 0.12), (0.54, 1.54, 0.94), col, gold, bevel=0.02))
            lance_tip = ml.make_taper_box("lance_tip", 0.2, 0.14, 0.02, 0.02, 0.64, (0.54, 1.9, 0.94), col, sky, rot=(-math.pi / 2, 0, 0), bevel=0.0)
            ml.turn_prop(ao[-2:] + [lance_tip], (0.50, 0, 0.94), -0.37)
            ml.tag_part([lance_tip], role=role, piv=ap, em=True, rage=True)
        else:
            ao.append(ml.make_box("shield_grip", (0.16, 0.10, 0.14), (-0.55, 0, 1.06), col, gold, bevel=0.015))
            ao.append(ml.make_wing_membrane("shield", [
                (-0.64, 0.4, 1.38), (-0.64, -0.08, 1.38),
                (-0.64, -0.22, 1.0), (-0.64, 0.16, 0.68), (-0.64, 0.5, 1.0),
            ], 0.075, col, gold))
            sh_gem = ml.make_icosphere("sh_gem", 0.15, (-0.665, 0.16, 1.06), col, sky, scale=(0.38, 0.95, 1.15))
            ml.turn_prop(ao[-2:] + [sh_gem], (-0.50, 0, 1.06), -0.83)
            ml.tag_part([sh_gem], role=role, piv=ap, em=True, rage=True)
        ml.tag_part(ao, role=role, piv=ap, outline=0.04)

    hp = (0, 0, 1.9)
    ho = [
        ml.make_icosphere("vhead", 0.28, (0, 0, 1.9), col, skin, subdiv=2),
        ml.make_taper_box("vhelm", 0.58, 0.58, 0.5, 0.52, 0.26, (0, -0.02, 2.08), col, gold, bevel=0.04),
        ml.make_wing_membrane("vplume", [(0, 0.06, 2.2), (0, -0.34, 2.42), (0, -0.52, 2.16), (0, -0.14, 2.12)], 0.07, col, cape_c),
    ]
    for sx in (-1, 1):
        ho.append(ml.make_wing_membrane(f"hw_{sx}", [
            (sx * 0.22, 0.08, 2.08), (sx * 0.52, -0.28, 2.34),
            (sx * 0.48, -0.38, 2.08), (sx * 0.22, -0.12, 2.0),
        ], 0.05, col, 0xffffff))
    ml.tag_part(ho, role="head", piv=hp, outline=0.045)
    ml.tag_part([
        ml.make_icosphere("veyeL", 0.062, (-0.11, 0.25, 1.92), col, sky, subdiv=1),
        ml.make_icosphere("veyeR", 0.062, (0.11, 0.25, 1.92), col, sky, subdiv=1),
    ], role="eyes", piv=(0, 0, 1.92), em=True)
    # Double-ring Celestial Halo (concentric, coplanar & lifted cleanly above helmet plume!)
    ml.tag_part([
        ml.make_torus("halo_in", 0.25, 0.036, 18, 6, (0, 0, 2.76), col, gold, rot=(0.10, 0, 0)),
        ml.make_torus("halo_out", 0.41, 0.024, 20, 6, (0, 0, 2.76), col, sky, rot=(0.10, 0, 0)),
    ], role="halo", piv=(0, 0, 2.76), em=True, rage=True)

    # Double-layered 7-plume radiant wings!
    for sx, role in ((-1, "wingL"), (1, "wingR")):
        wp = (sx * 0.26, -0.16, 1.5)
        wo = []
        for i in range(7):
            flen = 1.9 - i * 0.22
            fy = -0.18 - i * 0.045
            fz = 1.76 - i * 0.19
            wo.append(ml.make_taper_box(f"{role}_f{i}", flen, 0.09, flen * 0.62, 0.05, 0.18, (sx * (0.14 + flen * 0.5), fy, fz), col, 0xffffff if i % 2 == 0 else 0xe6f4ff, rot=(0, -sx * (0.32 - i * 0.14), -sx * 0.15), bevel=0.015))
        wo.append(ml.make_horn(f"{role}_arch", [
            (wp, 0.09),
            ((sx * 0.96, -0.2, 1.84), 0.075),
            ((sx * 1.85, -0.22, 1.62), 0.035),
        ], 7, col, gold))
        ml.tag_part(wo, role=role, piv=wp, outline=0.04)

    ml.apply_viewport_materials(col)
    return col


def build_hero_titan():
    """HERO STONE TITAN (ancient rune-carved colossus + crystal shoulders, faces -Y -> +Z!)."""
    col = ml.ensure_collection("titan")
    rock, rock_d, moss, cyan = 0x8a8e98, 0x5c616c, 0x5ca84c, 0x46e2cf
    body = [
        ml.make_rock_boulder("torso", (1.42, 0.9, 1.2), (0, 0, 1.48), col, rock, seed=11),
        ml.make_rock_boulder("mossL", (0.7, 0.62, 0.28), (-0.42, 0.04, 2.02), col, moss, seed=21),
        ml.make_rock_boulder("mossR", (0.62, 0.54, 0.26), (0.4, -0.02, 1.98), col, moss, seed=31),
        ml.make_box("core_frame", (0.58, 0.22, 0.58), (0, -0.36, 1.5), col, 0x30343e, bevel=0.045),
    ]
    # 4 stone claws gripping the Titan Core!
    for cx, cz in ((-0.26, 1.74), (0.26, 1.74), (-0.26, 1.26), (0.26, 1.26)):
        body.append(ml.make_taper_box(f"claw_{cx}_{cz}", 0.12, 0.22, 0.04, 0.08, 0.2, (cx, -0.44, cz), col, rock_d, rot=(math.pi / 2, 0, 0), bevel=0.0))
    ml.tag_part(body, role="body", piv=(0, 0, 0), outline=0.055)
    core = [
        ml.make_icosphere("core_gem", 0.24, (0, -0.44, 1.5), col, cyan, subdiv=1),
        ml.make_box("runeL", (0.11, 0.09, 0.48), (-0.45, -0.4, 1.46), col, cyan, bevel=0.0),
        ml.make_box("runeR", (0.11, 0.09, 0.48), (0.45, -0.4, 1.46), col, cyan, bevel=0.0),
        # Sprouting shoulder crystal spires!
        ml.make_taper_box("tcryL", 0.16, 0.16, 0.03, 0.03, 0.52, (-0.48, 0.12, 2.28), col, cyan, rot=(0.2, 0.35, 0), bevel=0.0),
        ml.make_taper_box("tcryR", 0.14, 0.14, 0.03, 0.03, 0.42, (0.44, 0.14, 2.22), col, cyan, rot=(0.15, -0.32, 0), bevel=0.0),
    ]
    ml.tag_part(core, role="core", piv=(0, -0.44, 1.5), em=True, rage=True)
    for sx, role in ((-1, "legL"), (1, "legR")):
        lp = (sx * 0.28, 0, 1.0)
        ml.tag_part([
            ml.make_rock_boulder(f"{role}_b", (0.5, 0.54, 1.0), (sx * 0.28, 0, 0.60), col, rock_d, seed=40 + sx),
            ml.make_box(f"{role}_foot", (0.52, 0.62, 0.22), (sx * 0.28, -0.06, 0.11), col, rock, bevel=0.04),
        ], role=role, piv=lp, outline=0.05)
    for sx, role in ((-1, "armL"), (1, "armR")):
        ap = (sx * 0.68, 0, 1.7)
        ml.tag_part([
            ml.make_rock_boulder(f"{role}_sh", (0.54, 0.52, 0.74), (sx * 0.68, 0, 1.54), col, rock_d, seed=50 + sx),
            ml.make_rock_boulder(f"{role}_mid", (0.42, 0.42, 0.48), (sx * 0.78, -0.02, 1.2), col, rock_d, seed=55 + sx),
            ml.make_rock_boulder(f"{role}_fist", (0.64, 0.68, 0.6), (sx * 0.82, -0.06, 0.88), col, rock, seed=60 + sx),
        ], role=role, piv=ap, outline=0.055)
        ml.tag_part([ml.make_box(f"{role}_kgl", (0.28, 0.14, 0.16), (sx * 0.82, -0.34, 0.88), col, 0x408fa0, bevel=0.0)], role=role, piv=ap, em=True, rage=True)
    hp = (0, -0.04, 2.24)
    for sx in (-1, 1):
        brow = ml.make_box(f"tbrow_{sx}", (0.31, 0.18, 0.16), (sx * 0.155, -0.34, 2.38), col, rock_d, bevel=0.025)
        ml.tag_part([brow], role="browL" if sx < 0 else "browR", piv=brow.location, outline=0.04)
    ml.tag_part([
        ml.make_rock_boulder("thead", (0.82, 0.70, 0.72), (0, -0.04, 2.26), col, rock, seed=77),
    ], role="head", piv=hp, outline=0.05)
    ml.tag_part([
        ml.make_icosphere("teyeL", 0.105, (-0.16, -0.37, 2.26), col, cyan, scale=(1.2, 0.6, 0.7)),
        ml.make_icosphere("teyeR", 0.105, (0.16, -0.37, 2.26), col, cyan, scale=(1.2, 0.6, 0.7)),
    ], role="eyes", piv=(0, 0, 2.26), em=True, rage=True)
    ml.apply_viewport_materials(col)
    return col


def build_hero_warden():
    """HERO DUNGEON WARDEN (dread knight juggernaut + runed double warhammer, faces -Y -> +Z!)."""
    col = ml.ensure_collection("boss")
    iron, iron_d, soul = 0x535975, 0x30324a, 0x45f0ff
    body = [
        ml.make_taper_box("w_torso", 0.74, 0.48, 1.02, 0.6, 1.02, (0, 0, 1.38), col, iron, bevel=0.065),
        ml.make_box("w_belt", (0.86, 0.54, 0.16), (0, 0, 0.92), col, iron_d, bevel=0.025),
        ml.make_taper_box("wtasL", 0.28, 0.44, 0.22, 0.36, 0.34, (-0.38, 0, 0.72), col, iron_d, rot=(0, 0.2, 0), bevel=0.03),
        ml.make_taper_box("wtasR", 0.28, 0.44, 0.22, 0.36, 0.34, (0.38, 0, 0.72), col, iron_d, rot=(0, -0.2, 0), bevel=0.03),
        ml.make_wing_membrane("wcape", [(-0.38, 0.235, 1.72), (0.38, 0.235, 1.72), (0.52, 0.46, 0.48), (-0.52, 0.46, 0.48)], 0.06, col, 0x1c1e2e),
        ml.make_box("ribL", (0.085, 0.13, 0.56), (-0.15, -0.32, 1.38), col, iron_d, bevel=0.015),
        ml.make_box("ribM", (0.085, 0.13, 0.56), (0, -0.32, 1.38), col, iron_d, bevel=0.015),
        ml.make_box("ribR", (0.085, 0.13, 0.56), (0.15, -0.32, 1.38), col, iron_d, bevel=0.015),
    ]
    ml.tag_part(body, role="body", piv=(0, 0, 0), outline=0.055)
    ml.tag_part([ml.make_box("lantern", (0.48, 0.2, 0.5), (0, -0.24, 1.38), col, soul, bevel=0.02)], role="core", piv=(0, -0.24, 1.38), em=True, rage=True)
    for sx, role in ((-1, "legL"), (1, "legR")):
        lp = (sx * 0.21, 0, 0.88)
        ml.tag_part([
            ml.make_taper_box(role, 0.36, 0.38, 0.3, 0.32, 0.88, (sx * 0.21, 0, 0.44), col, iron_d, bevel=0.04),
            ml.make_box(f"{role}_gr", (0.38, 0.44, 0.2), (sx * 0.21, -0.04, 0.1), col, iron, bevel=0.025),
        ], role=role, piv=lp, outline=0.05)
    for sx, role in ((-1, "armL"), (1, "armR")):
        ap = (sx * 0.64, 0, 1.68)
        ao = [
            ml.make_taper_box(f"{role}_pauld", 0.46, 0.48, 0.36, 0.38, 0.38, (sx * 0.64, 0, 1.74), col, iron, bevel=0.045),
            ml.make_taper_box(f"{role}_psp", 0.12, 0.12, 0.03, 0.03, 0.28, (sx * 0.78, 0, 2.0), col, iron_d, rot=(0, sx * 0.35, 0), bevel=0.0),
            ml.make_taper_box(role, 0.28, 0.3, 0.24, 0.26, 0.78, (sx * 0.64, 0, 1.3), col, iron_d, bevel=0.035),
        ]
        if sx > 0:
            hx, hy, hz = 0.64, 0.0, 0.96
            ao.append(ml.make_cylinder("wh_shaft", 0.058, 0.058, 1.68, 6, (hx, hy - 0.64, hz), col, 0xb17845, rot=(math.pi / 2, 0, 0)))
            # Align the striking ends with the shoulder swing in the YZ plane.
            ao.append(ml.make_taper_box("wh_head", 0.62, 0.44, 0.68, 0.48, 0.42, (hx, hy - 1.44, hz), col, iron, rot=(math.pi / 2, math.pi / 2, 0), bevel=0.045))
            ao.append(ml.make_taper_box("wh_spL", 0.18, 0.18, 0.03, 0.03, 0.24, (hx, hy - 1.44, hz - 0.42), col, iron_d, rot=(math.pi, 0, 0), bevel=0.0))
            ao.append(ml.make_taper_box("wh_spR", 0.18, 0.18, 0.03, 0.03, 0.24, (hx, hy - 1.44, hz + 0.42), col, iron_d, bevel=0.0))
            wh_glow = ml.make_box("wh_glow", (0.16, 0.16, 0.7), (hx, hy - 1.62, hz), col, soul, bevel=0.0)
            ml.turn_prop(ao[-4:] + [wh_glow], (hx, hy, hz), 0.29, lift=1.32)
            ml.tag_part([wh_glow], role=role, piv=ap, em=True, rage=True)
        ml.tag_part(ao, role=role, piv=ap, outline=0.05)
    hp = (0, 0, 2.12)
    ho = [
        ml.make_taper_box("whelm", 0.6, 0.6, 0.54, 0.56, 0.6, (0, 0, 2.16), col, iron, bevel=0.065),
        ml.make_box("wcrest", (0.1, 0.44, 0.22), (0, 0.04, 2.5), col, iron_d, bevel=0.02),
        ml.make_box("wslit", (0.5, 0.11, 0.14), (0, -0.28, 2.16), col, 0x0b0b12, bevel=0.0),
    ]
    for sx in (-1, 1):
        ho.append(ml.make_horn(f"whorn_{sx}", [
            ((sx * 0.27, 0, 2.34), 0.095),
            ((sx * 0.48, -0.06, 2.62), 0.068),
            ((sx * 0.4, -0.1, 2.86), 0.035),
        ], 7, col, iron_d))
    ml.tag_part(ho, role="head", piv=hp, outline=0.055)
    ml.tag_part([
        ml.make_icosphere("weyeL", 0.078, (-0.13, -0.32, 2.16), col, soul, scale=(1.2, 0.5, 0.7)),
        ml.make_icosphere("weyeR", 0.078, (0.13, -0.32, 2.16), col, soul, scale=(1.2, 0.5, 0.7)),
    ], role="head", piv=hp, em=True, rage=True)
    ml.apply_viewport_materials(col)
    return col


def main():
    ml.reset_scene()
    os.makedirs(OUT_RENDERS, exist_ok=True)
    os.makedirs(os.path.dirname(OUT_BLEND), exist_ok=True)

    heroes = [
        ("dking",    lambda: build_hero_dragon("dking", True),  '-Z', 0x22101a, 0.052, 1.75),
        ("dragon",   lambda: build_hero_dragon("dragon", False), '-Z', 0x220c10, 0.048, 1.3),
        ("infernis", build_hero_infernis,                        '+Z', 0x1a0808, 0.058, 0.95),
        ("valkyra",  build_hero_valkyra,                         '-Z', 0x241e3a, 0.05,  0.9),
        ("titan",    build_hero_titan,                           '+Z', 0x1c1c24, 0.058, 1.05),
        ("boss",     build_hero_warden,                          '+Z', 0x0e0c18, 0.058, 0.9),
    ]
    others = [
        ("pig",      b1.build_pig,                              '+Z', 0x3b1721, 0.045, 0.56),
        ("cow",      b1.build_cow,                              '+Z', 0x241612, 0.045, 0.62),
        ("sheep",    b1.build_sheep,                            '+Z', 0x2a2736, 0.04,  0.58),
        ("spider",   b1.build_spider,                           '+Z', 0x120c18, 0.045, 0.85),
        ("mg_jaw",   b1.build_mg_jaw,                           '+Z', 0x0e0609, 0.05,  0.0),
        ("car",      b1.build_car,                              '-Z', 0x260c0c, 0.04,  0.0),
        ("boat",     b1.build_boat,                             '-Z', 0x24140a, 0.04,  0.0),
        ("plane",    b1.build_plane,                            '-Z', 0x261412, 0.04,  0.0),
        ("zombie",   b2.build_zombie,                           '+Z', 0x162415, 0.048, 0.48),
        ("skel",     b2.build_skel,                             '+Z', 0x1a1926, 0.045, 0.44),
        ("boomer",   b2.build_boomer,                           '+Z', 0x142614, 0.048, 0.5),
        ("alien",    b2.build_alien,                            '+Z', 0x1b3a1a, 0.045, 0.46),
        ("creep",    lambda: b2.build_keg("creep", False),      '+Z', 0x26140a, 0.048, 0.5),
        ("nuker",    lambda: b2.build_keg("nuker", True),       '+Z', 0x26140a, 0.048, 0.56),
        ("imp",      b2.build_imp,                              '+Z', 0x2a0808, 0.045, 0.38),
        ("hellhog",  b2.build_hellhog,                          '+Z', 0x2a0c0a, 0.045, 0.58),
        ("cherub",   b2.build_cherub,                           '+Z', 0x283254, 0.04,  0.36),
        ("esnail",   b2.build_esnail,                           '+Z', 0x1e1829, 0.04,  0.55),
        ("ghost",    b2.build_ghost,                            '+Z', 0x2a5482, 0.0,   0.0),
        ("cart",     b2.build_cart,                             '-Z', 0x161822, 0.04,  0.0),
        ("nuke",     b2.build_nuke_item,                        '+Z', 0x181822, 0.045, 0.0),
        ("jar_f",    b2.build_jar_item,                         '+Z', 0x3b6e88, 0.04,  0.0),
        ("compass",  b2.build_compass_item,                     '+Z', 0x3d2e14, 0.045, 0.0),
        ("grenade",  b2.build_grenade_item,                     '+Z', 0x1b2e16, 0.045, 0.0),
        ("popcorn",  b2.build_popcorn_item,                     '+Z', 0x3a1212, 0.045, 0.0),
        ("orb",      b2.build_orb_item,                         '+Z', 0x1a3852, 0.04,  0.0),
    ]

    hero_keys = {k for k, *_ in heroes}
    data = {}
    total_tris = 0
    for key, fn, face_dir, ink, ol, sr in heroes + others:
        col = fn()
        bpy.context.view_layer.update()
        entry = ml.export_model(col, face_dir=face_dir, ink=ink, outline=ol, shadow_r=sr)
        data[key] = entry
        total_tris += entry["tris"]
        print(f"  exported {key:10s}: {entry['tris']:5d} tris, {len(entry['parts']):2d} parts")
        if key in hero_keys:
            az = 145 if face_dir == '+Z' else 35
            ml.render_collection_preview(col, os.path.join(OUT_RENDERS, f"hero_{key}.png"), cam_dist=None, az_deg=az, el_deg=18, res=(512, 512))

    for c in bpy.data.collections:
        c.hide_render = False
    bpy.ops.wm.save_as_mainfile(filepath=OUT_BLEND)

    payload = json.dumps(data, separators=(',', ':'))
    header = (
        "/* ---- PART 58: v7_blender_data.js ---- */\n"
        "/* Generated by tools/blender/build_bosses_hero.py (Blender 3.6.23). Do not edit by hand. */\n"
        f"/* {len(data)} sculpted cartoony models incl. HERO BOSS EDITION, {total_tris} tris total. */\n"
        "const VO_BL_DATA = "
    )
    with open(OUT_JS, 'w', encoding='utf-8') as f:
        f.write(header + payload + ";\n")
    size_kb = os.path.getsize(OUT_JS) / 1024
    print(f"WROTE {OUT_JS} ({size_kb:.1f} KB, {total_tris} tris across {len(data)} models)")


if __name__ == "__main__":
    main()
