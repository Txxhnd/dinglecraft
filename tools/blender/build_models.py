"""build_models.py — Headless Blender 3.6 generator for Dinglecraft's sculpted cartoony 3D models.

Authors 14 high-craft stylized voxel/low-poly cartoony models in Blender:
  - Hero Bosses (6): dking, dragon, infernis, valkyra, titan, boss
  - Iconic Mobs (4): pig, cow, sheep, spider
  - Signature Item (1): mg_jaw (Malgorath's Jaw)
  - Vehicles (3): car, boat, plane

Outputs:
  - src/visuals/v7_blender_data.js   (compact Int16 base64 mesh pack, PART 58)
  - out/blender/dinglecraft_models.blend
  - out/blender/renders/*.png        (fast Workbench previews)

Run:
  /Applications/Blender.app/Contents/MacOS/Blender --background --python tools/blender/build_models.py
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

OUT_JS = os.path.join(REPO, "src", "visuals", "v7_blender_data.js")
OUT_BLEND = os.path.join(REPO, "out", "blender", "dinglecraft_models.blend")
OUT_RENDERS = os.path.join(REPO, "out", "blender", "renders")


def build_dragon(name, is_king=False):
    """Sculpted Dragon / THE DRAGON KING (faces Blender +Y -> Three.js -Z!)."""
    col = ml.ensure_collection(name)
    k = 1.15 if is_king else 1.0
    scale_c = 0xd9a21b if is_king else 0xb8302e
    dark_c = 0x8f5b0d if is_king else 0x6b1818
    belly_c = 0xffe48a if is_king else 0xf0a65a
    wing_mem = 0x7b2c82 if is_king else 0x5c1a24
    spike_c = 0xc666ff if is_king else 0xff8229
    horn_c = 0xffe69a if is_king else 0xf5e8cc

    body_objs = [
        ml.make_taper_box("body", 0.78 * k, 1.35 * k, 0.98 * k, 1.55 * k, 0.76 * k, (0, 0, 1.12 * k), col, scale_c, bevel=0.07 * k),
        ml.make_taper_box("chest", 0.72 * k, 0.55 * k, 0.86 * k, 0.72 * k, 0.62 * k, (0, 0.62 * k, 1.24 * k), col, scale_c, rot=(-0.22, 0, 0), bevel=0.06 * k),
        ml.make_taper_box("belly", 0.66 * k, 1.32 * k, 0.54 * k, 1.18 * k, 0.18 * k, (0, 0.04 * k, 0.72 * k), col, belly_c, bevel=0.04 * k),
    ]
    # Tucked muscular legs + curved claws
    for sx in (-1, 1):
        for sy in (-0.42, 0.42):
            body_objs.append(ml.make_taper_box(f"leg_{sx}_{sy}", 0.24 * k, 0.28 * k, 0.18 * k, 0.2 * k, 0.5 * k, (sx * 0.44 * k, sy * k, 0.72 * k), col, dark_c, rot=(0.35, 0, 0), bevel=0.03 * k))
            for cx in (-0.07, 0.07):
                body_objs.append(ml.make_horn(f"claw_{sx}_{sy}_{cx}", [((sx * 0.44 + cx) * k, (sy + 0.1) * k, 0.48 * k), 0.055 * k], 5, col, horn_c) if False else
                                 ml.make_taper_box(f"claw_{sx}_{sy}_{cx}", 0.06 * k, 0.08 * k, 0.02 * k, 0.02 * k, 0.2 * k, ((sx * 0.44 + cx) * k, (sy + 0.14) * k, 0.46 * k), col, horn_c, rot=(-1.1, 0, 0), bevel=0.0))
    ml.tag_part(body_objs, role="body", piv=(0, 0, 0), outline=0.045)

    # Dorsal crystal spikes (rage glow on Dragon King!)
    dorsal = []
    for i in range(5):
        h = (0.38 if i in (1, 2) else 0.26) * k
        dorsal.append(ml.make_taper_box(f"spike_{i}", 0.14 * k, 0.24 * k, 0.03 * k, 0.04 * k, h, (0, (0.58 - i * 0.34) * k, 1.56 * k), col, spike_c, rot=(-0.38, 0, 0), bevel=0.0))
    ml.tag_part(dorsal, role="core", piv=(0, 0, 1.56 * k), em=True, rage=is_king, outline=0.03)

    # S-curve neck + sculpted skull + horns + royal crown
    neck_objs = [
        ml.make_horn("neck", [
            ((0, 0.66 * k, 1.26 * k), 0.30 * k),
            ((0, 0.98 * k, 1.46 * k), 0.26 * k),
            ((0, 1.26 * k, 1.72 * k), 0.24 * k),
        ], 7, col, scale_c),
    ]
    ml.tag_part(neck_objs, role="body", piv=(0, 0, 0), outline=0.045)

    hp = (0, 1.32 * k, 1.78 * k)
    head_objs = [
        ml.make_taper_box("skull", 0.62 * k, 0.68 * k, 0.52 * k, 0.56 * k, 0.46 * k, (0, 1.44 * k, 1.84 * k), col, scale_c, bevel=0.06 * k),
        ml.make_taper_box("snout", 0.46 * k, 0.58 * k, 0.34 * k, 0.42 * k, 0.28 * k, (0, 1.92 * k, 1.78 * k), col, scale_c, bevel=0.04 * k),
    ]
    for sx in (-1, 1):
        head_objs.append(ml.make_horn(f"horn_{sx}", [
            ((sx * 0.28 * k, 1.32 * k, 2.02 * k), 0.095 * k),
            ((sx * 0.42 * k, 1.0 * k, 2.28 * k), 0.065 * k),
            ((sx * 0.46 * k, 0.7 * k, 2.48 * k), 0.024 * k),
        ], 6, col, horn_c))
        # Fierce brow ridge
        head_objs.append(ml.make_box(f"brow_{sx}", (0.22 * k, 0.12 * k, 0.08 * k), (sx * 0.19 * k, 1.66 * k, 2.0 * k), col, dark_c, rot=(0, -sx * 0.35, 0), bevel=0.015))
    if is_king:
        head_objs.append(ml.make_cylinder("crown_base", 0.32 * k, 0.35 * k, 0.16 * k, 8, (0, 1.4 * k, 2.12 * k), col, 0xffd700, bevel=0.015))
        for i in range(5):
            a = i / 5 * math.tau
            head_objs.append(ml.make_taper_box(f"crpt_{i}", 0.1 * k, 0.08 * k, 0.02 * k, 0.02 * k, 0.26 * k, (math.sin(a) * 0.28 * k, 1.4 * k + math.cos(a) * 0.28 * k, 2.28 * k), col, 0xffe866, bevel=0.0))
    ml.tag_part(head_objs, role="head", piv=hp, outline=0.048)

    # Glowing eyes & magma nostrils
    head_em = []
    for sx in (-1, 1):
        head_em.append(ml.make_icosphere(f"eye_{sx}", 0.085 * k, (sx * 0.21 * k, 1.68 * k, 1.92 * k), col, 0xffe84d if is_king else 0xff7722, scale=(1.1, 0.7, 0.8), subdiv=1))
        head_em.append(ml.make_icosphere(f"nostril_{sx}", 0.045 * k, (sx * 0.13 * k, 2.14 * k, 1.88 * k), col, 0xffaa22, subdiv=1))
    if is_king:
        head_em.append(ml.make_icosphere("crown_gem", 0.075 * k, (0, 1.72 * k, 2.15 * k), col, 0xff2266, subdiv=1))
    ml.tag_part(head_em, role="head", piv=hp, em=True)

    # Hinged fire-breathing lower jaw + glowing furnace throat!
    jp = (0, 1.46 * k, 1.62 * k)
    jaw_objs = [
        ml.make_taper_box("jaw", 0.42 * k, 0.56 * k, 0.3 * k, 0.4 * k, 0.14 * k, (0, 1.84 * k, 1.56 * k), col, dark_c, bevel=0.03 * k),
    ]
    for sx in (-1, 1):
        jaw_objs.append(ml.make_taper_box(f"fang_{sx}", 0.055 * k, 0.055 * k, 0.015 * k, 0.015 * k, 0.14 * k, (sx * 0.15 * k, 2.04 * k, 1.64 * k), col, 0xfff8ea, bevel=0.0))
    ml.tag_part(jaw_objs, role="jaw", piv=jp, outline=0.035)
    throat = [ml.make_box("throat", (0.28 * k, 0.38 * k, 0.07 * k), (0, 1.78 * k, 1.64 * k), col, 0xff621a, bevel=0.0)]
    ml.tag_part(throat, role="jaw", piv=jp, em=True, rage=True)

    # Sculpted 2-joint veined bat wings with curved finger spars!
    for sx, role in ((-1, "wingL"), (1, "wingR")):
        wp = (sx * 0.42 * k, 0.05 * k, 1.38 * k)
        wobjs = [
            ml.make_horn(f"{role}_arm", [
                (wp, 0.1 * k),
                ((sx * 1.45 * k, 0.38 * k, 1.62 * k), 0.08 * k),
                ((sx * 2.55 * k, 0.16 * k, 1.42 * k), 0.04 * k),
            ], 6, col, dark_c),
            ml.make_horn(f"{role}_claw", [
                ((sx * 1.45 * k, 0.36 * k, 1.60 * k), 0.065 * k),
                ((sx * 1.48 * k, 0.62 * k, 1.68 * k), 0.022 * k),
            ], 5, col, horn_c),
            ml.make_wing_membrane(f"{role}_mem", [
                (sx * 0.42 * k, 0.3 * k, 1.38 * k),
                (sx * 1.45 * k, 0.38 * k, 1.62 * k),
                (sx * 2.55 * k, 0.16 * k, 1.42 * k),
                (sx * 2.25 * k, -0.78 * k, 1.3 * k),
                (sx * 1.45 * k, -0.62 * k, 1.34 * k),
                (sx * 0.42 * k, -0.58 * k, 1.28 * k),
            ], 0.06 * k, col, wing_mem),
        ]
        # Wing finger ribs
        for tx, ty in ((2.25, -0.78), (1.45, -0.62)):
            wobjs.append(ml.make_horn(f"{role}_rib_{ty}", [
                ((sx * 1.45 * k, 0.38 * k, 1.62 * k), 0.045 * k),
                ((sx * tx * k, ty * k, 1.32 * k), 0.02 * k),
            ], 5, col, dark_c))
        ml.tag_part(wobjs, role=role, piv=wp, outline=0.04)

    # Sweeping tapered tail + glowing spade blade!
    tp = (0, -0.7 * k, 1.05 * k)
    tail_objs = [
        ml.make_horn("tail", [
            ((0, -0.68 * k, 1.05 * k), 0.28 * k),
            ((0, -1.45 * k, 0.92 * k), 0.2 * k),
            ((0, -2.25 * k, 1.02 * k), 0.13 * k),
            ((0, -2.85 * k, 1.18 * k), 0.07 * k),
        ], 6, col, scale_c),
    ]
    ml.tag_part(tail_objs, role="tail", piv=tp, outline=0.04)
    spade = [ml.make_wing_membrane("tail_spade", [
        (0, -2.7 * k, 1.18 * k),
        (0.32 * k, -3.05 * k, 1.24 * k),
        (0, -3.5 * k, 1.3 * k),
        (-0.32 * k, -3.05 * k, 1.24 * k),
    ], 0.08 * k, col, spike_c)]
    ml.tag_part(spade, role="tail", piv=tp, em=True, rage=is_king)

    ml.apply_viewport_materials(col)
    return col


def build_infernis():
    """INFERNIS, THE MOLTEN DUKE (faces Blender -Y -> Three.js +Z!)."""
    col = ml.ensure_collection("infernis")
    obs, lava, gold, bright = 0x2c1b22, 0xff621a, 0xffbe2e, 0xffe066

    # Muscular tapered obsidian torso + golden belt
    body = [
        ml.make_taper_box("torso", 0.68, 0.44, 1.08, 0.58, 1.08, (0, 0, 1.44), col, obs, bevel=0.07),
        ml.make_box("belt", (0.86, 0.52, 0.16), (0, 0, 0.94), col, gold, bevel=0.03),
    ]
    ml.tag_part(body, role="body", piv=(0, 0, 0), outline=0.055)
    fissures = [
        ml.make_box("fiss_v", (0.2, 0.08, 0.68), (0, -0.28, 1.46), col, bright, bevel=0.0),
        ml.make_box("fiss_h1", (0.72, 0.08, 0.11), (0, -0.29, 1.66), col, lava, bevel=0.0),
        ml.make_box("fiss_h2", (0.54, 0.08, 0.09), (0, -0.27, 1.24), col, lava, bevel=0.0),
    ]
    ml.tag_part(fissures, role="core", piv=(0, 0, 1.44), em=True, rage=True)

    # Legs
    for sx, role in ((-1, "legL"), (1, "legR")):
        lp = (sx * 0.24, 0, 0.9)
        lo = [
            ml.make_taper_box(f"{role}", 0.34, 0.36, 0.28, 0.3, 0.88, (sx * 0.24, 0, 0.46), col, obs, bevel=0.04),
            ml.make_box(f"{role}_boot", (0.38, 0.44, 0.2), (sx * 0.24, -0.04, 0.1), col, 0x1b1016, bevel=0.03),
        ]
        ml.tag_part(lo, role=role, piv=lp, outline=0.05)

    # Floating horned pauldrons + arms + colossal molten greatsword!
    for sx, role in ((-1, "armL"), (1, "armR")):
        ap = (sx * 0.68, 0, 1.82)
        ao = [
            ml.make_taper_box(f"{role}_pauld", 0.42, 0.46, 0.54, 0.52, 0.34, (sx * 0.72, 0, 1.98), col, obs, rot=(0, -sx * 0.22, 0), bevel=0.05),
            ml.make_taper_box(f"{role}", 0.3, 0.32, 0.26, 0.28, 0.88, (sx * 0.68, 0, 1.38), col, obs, bevel=0.04),
        ]
        ml.tag_part(ao, role=role, piv=ap, outline=0.05)
        pe = [ml.make_taper_box(f"{role}_spike", 0.14, 0.14, 0.03, 0.03, 0.42, (sx * 0.86, 0, 2.26), col, lava, rot=(0, sx * 0.3, 0), bevel=0.0)]
        if sx > 0:
            # Molten Greatsword aligned cleanly out of the right fist!
            hx, hy, hz = 0.68, -0.05, 0.98
            so = [
                ml.make_cylinder("sw_hilt", 0.055, 0.055, 0.38, 6, (hx, hy - 0.14, hz), col, gold, rot=(math.pi / 2, 0, 0)),
                ml.make_box("sw_guard", (0.44, 0.12, 0.14), (hx, hy - 0.32, hz), col, gold, bevel=0.02),
            ]
            ml.tag_part(so, role=role, piv=ap, outline=0.04)
            # Blade points straight forward along -Y (taper_box local +Z rotated -pi/2 around X -> -Y!)
            pe.append(ml.make_taper_box("sw_blade", 0.26, 0.08, 0.06, 0.04, 1.48, (hx, hy - 1.06, hz), col, lava, rot=(math.pi / 2, 0, 0), bevel=0.0))
            pe.append(ml.make_taper_box("sw_core", 0.12, 0.095, 0.03, 0.05, 1.24, (hx, hy - 1.04, hz), col, bright, rot=(math.pi / 2, 0, 0), bevel=0.0))
        ml.tag_part(pe, role=role, piv=ap, em=True, rage=True)

    # Horned crown head + roaring jaw
    hp = (0, 0, 2.24)
    ho = [
        ml.make_taper_box("skull", 0.62, 0.56, 0.68, 0.62, 0.6, (0, 0, 2.28), col, obs, bevel=0.06),
    ]
    for sx in (-1, 1):
        ho.append(ml.make_horn(f"ihorn_{sx}", [
            ((sx * 0.26, 0, 2.52), 0.11),
            ((sx * 0.52, -0.06, 2.76), 0.08),
            ((sx * 0.44, -0.22, 3.12), 0.025),
        ], 6, col, gold))
    ml.tag_part(ho, role="head", piv=hp, outline=0.055)
    he = [
        ml.make_icosphere("ieyeL", 0.09, (-0.16, -0.3, 2.34), col, bright, scale=(1.2, 0.6, 0.7)),
        ml.make_icosphere("ieyeR", 0.09, (0.16, -0.3, 2.34), col, bright, scale=(1.2, 0.6, 0.7)),
    ]
    ml.tag_part(he, role="head", piv=hp, em=True)
    jp = (0, -0.18, 2.1)
    ml.tag_part([ml.make_box("ijaw", (0.42, 0.24, 0.14), (0, -0.22, 2.04), col, obs, bevel=0.02)], role="jaw", piv=jp, outline=0.03)
    ml.tag_part([ml.make_box("ijaw_em", (0.3, 0.08, 0.08), (0, -0.31, 2.08), col, bright, bevel=0.0)], role="jaw", piv=jp, em=True, rage=True)

    ml.apply_viewport_materials(col)
    return col


def build_valkyra():
    """VALKYRA OF THE HIGH ISLES (faces Blender +Y -> Three.js -Z!)."""
    col = ml.ensure_collection("valkyra")
    armor, gold, sky, skin, cape_c = 0xf4f4ff, 0xffca3a, 0x56d8ff, 0xffe4c8, 0x3b6ee8

    body = [
        ml.make_taper_box("torso", 0.48, 0.32, 0.64, 0.42, 0.84, (0, 0, 1.18), col, armor, bevel=0.05),
        ml.make_taper_box("cuirass", 0.56, 0.38, 0.6, 0.44, 0.3, (0, 0.02, 1.44), col, gold, bevel=0.04),
        ml.make_taper_box("skirt", 0.66, 0.46, 0.48, 0.34, 0.4, (0, 0, 0.68), col, cape_c, bevel=0.04),
        ml.make_wing_membrane("cape", [
            (-0.3, -0.2, 1.56), (0.3, -0.2, 1.56),
            (0.42, -0.45, 0.58), (-0.42, -0.45, 0.58),
        ], 0.05, col, cape_c),
    ]
    for sx in (-1, 1):
        body.append(ml.make_taper_box(f"leg_{sx}", 0.2, 0.22, 0.16, 0.18, 0.66, (sx * 0.16, -0.06, 0.38), col, armor, rot=(-0.25, 0, 0), bevel=0.03))
    ml.tag_part(body, role="body", piv=(0, 0, 0), outline=0.045)
    ml.tag_part([ml.make_icosphere("vgem", 0.1, (0, 0.22, 1.44), col, sky, scale=(0.9, 0.5, 1.2))], role="core", piv=(0, 0.22, 1.44), em=True, rage=True)

    # Arms + Aether Lance (right) + Crest Shield (left)
    for sx, role in ((-1, "armL"), (1, "armR")):
        ap = (sx * 0.42, 0, 1.5)
        ao = [ml.make_taper_box(f"{role}", 0.2, 0.2, 0.16, 0.16, 0.68, (sx * 0.42, 0, 1.18), col, armor, bevel=0.03)]
        if sx > 0:
            ao.append(ml.make_cylinder("lance_shaft", 0.045, 0.045, 1.9, 6, (0.52, 0.62, 0.92), col, gold, rot=(math.pi / 2, 0, 0)))
            ml.tag_part([ml.make_taper_box("lance_tip", 0.18, 0.12, 0.02, 0.02, 0.58, (0.52, 1.78, 0.92), col, sky, rot=(-math.pi / 2, 0, 0), bevel=0.0)], role=role, piv=ap, em=True, rage=True)
        else:
            ao.append(ml.make_wing_membrane("shield", [
                (-0.62, 0.36, 1.32), (-0.62, -0.06, 1.32),
                (-0.62, -0.18, 0.98), (-0.62, 0.14, 0.72), (-0.62, 0.44, 0.98),
            ], 0.07, col, gold))
            ml.tag_part([ml.make_icosphere("sh_gem", 0.13, (-0.68, 0.14, 1.06), col, sky, scale=(0.4, 0.9, 1.1))], role=role, piv=ap, em=True, rage=True)
        ml.tag_part(ao, role=role, piv=ap, outline=0.04)

    # Winged golden helm + torus halo + eyes
    hp = (0, 0, 1.88)
    ho = [
        ml.make_icosphere("vhead", 0.28, (0, 0, 1.88), col, skin, subdiv=2),
        ml.make_taper_box("vhelm", 0.56, 0.56, 0.48, 0.5, 0.24, (0, -0.02, 2.06), col, gold, bevel=0.04),
    ]
    for sx in (-1, 1):
        ho.append(ml.make_wing_membrane(f"hw_{sx}", [
            (sx * 0.28, 0.06, 2.06), (sx * 0.44, -0.24, 2.28),
            (sx * 0.42, -0.34, 2.06), (sx * 0.28, -0.12, 1.98),
        ], 0.05, col, 0xffffff))
    ml.tag_part(ho, role="head", piv=hp, outline=0.045)
    ml.tag_part([
        ml.make_icosphere("veyeL", 0.06, (-0.11, 0.25, 1.9), col, sky, subdiv=1),
        ml.make_icosphere("veyeR", 0.06, (0.11, 0.25, 1.9), col, sky, subdiv=1),
    ], role="head", piv=hp, em=True)
    ml.tag_part([ml.make_torus("halo", 0.28, 0.04, 16, 6, (0, 0, 2.38), col, gold)], role="halo", piv=(0, 0, 2.38), em=True, rage=True)

    # Huge feathered celestial wings (wingL / wingR -> dragonBrain legs[0..1]!)
    for sx, role in ((-1, "wingL"), (1, "wingR")):
        wp = (sx * 0.26, -0.16, 1.48)
        wo = []
        for i in range(5):
            flen = 1.65 - i * 0.24
            fy = -0.18 - i * 0.05
            fz = 1.68 - i * 0.22
            wo.append(ml.make_taper_box(f"{role}_f{i}", flen, 0.09, flen * 0.65, 0.05, 0.19, (sx * (0.12 + flen * 0.5), fy, fz), col, 0xffffff if i % 2 == 0 else 0xe6f2ff, rot=(0, -sx * (0.28 - i * 0.17), -sx * 0.15), bevel=0.015))
        wo.append(ml.make_horn(f"{role}_arch", [
            (wp, 0.085),
            ((sx * 0.85, -0.18, 1.76), 0.07),
            ((sx * 1.55, -0.2, 1.58), 0.035),
        ], 6, col, gold))
        ml.tag_part(wo, role=role, piv=wp, outline=0.04)

    ml.apply_viewport_materials(col)
    return col


def build_titan():
    """STONE TITAN (craggy sculpted boulders + glowing Titan Core, faces -Y -> +Z!)."""
    col = ml.ensure_collection("titan")
    rock, rock_d, moss, cyan = 0x8a8e98, 0x626772, 0x5ca84c, 0x46e2cf
    body = [
        ml.make_rock_boulder("torso", (1.35, 0.85, 1.15), (0, 0, 1.45), col, rock, seed=11),
        ml.make_rock_boulder("mossL", (0.65, 0.58, 0.26), (-0.38, 0.04, 1.98), col, moss, seed=21),
        ml.make_rock_boulder("mossR", (0.55, 0.5, 0.24), (0.36, -0.02, 1.94), col, moss, seed=31),
        ml.make_box("core_frame", (0.52, 0.18, 0.52), (0, -0.34, 1.48), col, 0x363a44, bevel=0.04),
    ]
    ml.tag_part(body, role="body", piv=(0, 0, 0), outline=0.055)
    core = [
        ml.make_icosphere("core_gem", 0.22, (0, -0.4, 1.48), col, cyan, subdiv=1),
        ml.make_box("runeL", (0.1, 0.08, 0.44), (-0.42, -0.38, 1.45), col, cyan, bevel=0.0),
        ml.make_box("runeR", (0.1, 0.08, 0.44), (0.42, -0.38, 1.45), col, cyan, bevel=0.0),
    ]
    ml.tag_part(core, role="core", piv=(0, -0.4, 1.48), em=True, rage=True)
    for sx, role in ((-1, "legL"), (1, "legR")):
        lp = (sx * 0.28, 0, 0.98)
        ml.tag_part([
            ml.make_rock_boulder(f"{role}_b", (0.48, 0.52, 1.08), (sx * 0.28, 0, 0.54), col, rock_d, seed=40 + sx),
        ], role=role, piv=lp, outline=0.05)
    for sx, role in ((-1, "armL"), (1, "armR")):
        ap = (sx * 0.66, 0, 1.68)
        ml.tag_part([
            ml.make_rock_boulder(f"{role}_sh", (0.5, 0.48, 0.72), (sx * 0.66, 0, 1.52), col, rock_d, seed=50 + sx),
            ml.make_rock_boulder(f"{role}_mid", (0.38, 0.4, 0.46), (sx * 0.74, -0.02, 1.18), col, rock_d, seed=55 + sx),
            ml.make_rock_boulder(f"{role}_fist", (0.56, 0.58, 0.54), (sx * 0.78, -0.05, 0.88), col, rock, seed=60 + sx),
        ], role=role, piv=ap, outline=0.055)
    hp = (0, -0.04, 2.2)
    ml.tag_part([
        ml.make_rock_boulder("thead", (0.68, 0.64, 0.64), (0, -0.04, 2.22), col, rock, seed=77),
        ml.make_box("tbrow", (0.58, 0.16, 0.14), (0, -0.32, 2.34), col, rock_d, bevel=0.02),
    ], role="head", piv=hp, outline=0.05)
    ml.tag_part([
        ml.make_icosphere("teyeL", 0.08, (-0.15, -0.32, 2.22), col, cyan, scale=(1.2, 0.6, 0.7)),
        ml.make_icosphere("teyeR", 0.08, (0.15, -0.32, 2.22), col, cyan, scale=(1.2, 0.6, 0.7)),
    ], role="head", piv=hp, em=True, rage=True)

    ml.apply_viewport_materials(col)
    return col


def build_warden():
    """DUNGEON WARDEN (horned knight juggernaut + soul lantern + warhammer, faces -Y -> +Z!)."""
    col = ml.ensure_collection("boss")
    iron, iron_d, soul = 0x3b3e52, 0x242636, 0x45f0ff
    body = [
        ml.make_taper_box("torso", 0.7, 0.44, 0.96, 0.56, 0.98, (0, 0, 1.36), col, iron, bevel=0.06),
        ml.make_box("ribL", (0.08, 0.12, 0.54), (-0.14, -0.3, 1.36), col, iron_d, bevel=0.015),
        ml.make_box("ribM", (0.08, 0.12, 0.54), (0, -0.3, 1.36), col, iron_d, bevel=0.015),
        ml.make_box("ribR", (0.08, 0.12, 0.54), (0.14, -0.3, 1.36), col, iron_d, bevel=0.015),
    ]
    ml.tag_part(body, role="body", piv=(0, 0, 0), outline=0.055)
    ml.tag_part([ml.make_box("lantern", (0.44, 0.18, 0.46), (0, -0.22, 1.36), col, soul, bevel=0.02)], role="core", piv=(0, -0.22, 1.36), em=True, rage=True)
    for sx, role in ((-1, "legL"), (1, "legR")):
        lp = (sx * 0.2, 0, 0.86)
        ml.tag_part([ml.make_taper_box(role, 0.34, 0.36, 0.28, 0.3, 0.86, (sx * 0.2, 0, 0.43), col, iron_d, bevel=0.04)], role=role, piv=lp, outline=0.05)
    for sx, role in ((-1, "armL"), (1, "armR")):
        ap = (sx * 0.62, 0, 1.66)
        ao = [
            ml.make_taper_box(f"{role}_pauld", 0.42, 0.44, 0.32, 0.34, 0.34, (sx * 0.62, 0, 1.72), col, iron, bevel=0.04),
            ml.make_taper_box(role, 0.26, 0.28, 0.22, 0.24, 0.78, (sx * 0.62, 0, 1.3), col, iron_d, bevel=0.03),
        ]
        if sx > 0:
            # Dungeon warhammer aligned straight forward out of right fist!
            hx, hy, hz = 0.62, 0.0, 0.96
            ao.append(ml.make_cylinder("wh_shaft", 0.055, 0.055, 1.55, 6, (hx, hy - 0.58, hz), col, 0x5c3c24, rot=(math.pi / 2, 0, 0)))
            ao.append(ml.make_taper_box("wh_head", 0.54, 0.4, 0.6, 0.44, 0.36, (hx, hy - 1.32, hz), col, iron, rot=(math.pi / 2, 0, 0), bevel=0.04))
            ml.tag_part([ml.make_box("wh_glow", (0.62, 0.14, 0.14), (hx, hy - 1.32, hz), col, soul, bevel=0.0)], role=role, piv=ap, em=True, rage=True)
        ml.tag_part(ao, role=role, piv=ap, outline=0.05)
    hp = (0, 0, 2.08)
    ho = [
        ml.make_taper_box("whelm", 0.56, 0.56, 0.5, 0.52, 0.58, (0, 0, 2.12), col, iron, bevel=0.06),
        ml.make_box("wslit", (0.48, 0.1, 0.14), (0, -0.26, 2.12), col, 0x0b0b12, bevel=0.0),
    ]
    for sx in (-1, 1):
        ho.append(ml.make_horn(f"whorn_{sx}", [
            ((sx * 0.25, 0, 2.28), 0.088),
            ((sx * 0.44, -0.05, 2.52), 0.062),
            ((sx * 0.38, -0.08, 2.74), 0.032),
        ], 6, col, 0x1a1c28))
    ml.tag_part(ho, role="head", piv=hp, outline=0.05)
    ml.tag_part([
        ml.make_icosphere("weyeL", 0.07, (-0.12, -0.3, 2.12), col, soul, scale=(1.2, 0.5, 0.6)),
        ml.make_icosphere("weyeR", 0.07, (0.12, -0.3, 2.12), col, soul, scale=(1.2, 0.5, 0.6)),
    ], role="head", piv=hp, em=True, rage=True)

    ml.apply_viewport_materials(col)
    return col


def build_pig():
    col = ml.ensure_collection("pig")
    pink, dpink, hoof = 0xffa6b2, 0xe87b8c, 0x5c343d
    ml.tag_part([ml.make_icosphere("body", 0.46, (0, 0, 0.64), col, pink, scale=(0.94, 1.32, 0.78), subdiv=2)], role="body", piv=(0, 0, 0), outline=0.045)
    ml.tag_part([ml.make_horn("tail", [((0, 0.56, 0.68), 0.05), ((0.08, 0.68, 0.76), 0.04), ((0.02, 0.76, 0.84), 0.03)], 5, col, dpink)], role="tail", piv=(0, 0.56, 0.68), outline=0.04)
    hp = (0, -0.58, 0.72)
    ml.tag_part([
        ml.make_icosphere("head", 0.31, (0, -0.68, 0.74), col, pink, scale=(1.05, 0.96, 0.96), subdiv=2),
        ml.make_cylinder("snout", 0.16, 0.14, 0.16, 8, (0, -0.96, 0.68), col, 0xff8ea0, rot=(math.pi / 2, 0, 0), bevel=0.02),
        ml.make_wing_membrane("earL", [(-0.22, -0.62, 0.94), (-0.38, -0.66, 0.8), (-0.28, -0.78, 0.74)], 0.05, col, dpink),
        ml.make_wing_membrane("earR", [(0.22, -0.62, 0.94), (0.38, -0.66, 0.8), (0.28, -0.78, 0.74)], 0.05, col, dpink),
    ], role="head", piv=hp, outline=0.045)
    ml.tag_part([
        ml.make_icosphere("eyeL", 0.06, (-0.15, -0.92, 0.82), col, 0x1a1424, subdiv=1),
        ml.make_icosphere("eyeR", 0.06, (0.15, -0.92, 0.82), col, 0x1a1424, subdiv=1),
    ], role="eyes", piv=(0, 0, 0.82), em=True)
    ml.tag_part([
        ml.make_icosphere("nosL", 0.028, (-0.06, -1.04, 0.69), col, 0x612734, subdiv=1),
        ml.make_icosphere("nosR", 0.028, (0.06, -1.04, 0.69), col, 0x612734, subdiv=1),
    ], role="head", piv=hp, em=True)
    for sx, sy, role in ((-1, -1, "legL"), (1, -1, "legR"), (-1, 1, "legR"), (1, 1, "legL")):
        lp = (sx * 0.24, sy * 0.34, 0.46)
        ml.tag_part([
            ml.make_cylinder(f"leg_{sx}_{sy}", 0.115, 0.095, 0.46, 6, (sx * 0.24, sy * 0.34, 0.28), col, dpink),
            ml.make_cylinder(f"hoof_{sx}_{sy}", 0.14, 0.125, 0.09, 6, (sx * 0.24, sy * 0.34, 0.045), col, hoof),
        ], role=role, piv=lp, outline=0.04)
    ml.apply_viewport_materials(col)
    return col


def build_cow():
    col = ml.ensure_collection("cow")
    hide, cream, dark = 0x6f4830, 0xfff5ea, 0x452c22
    ml.tag_part([
        ml.make_icosphere("body", 0.5, (0, 0, 0.9), col, hide, scale=(0.94, 1.38, 0.86), subdiv=2),
        ml.make_icosphere("spot1", 0.24, (0.28, -0.18, 1.12), col, cream, scale=(0.9, 1.1, 0.7), subdiv=1),
        ml.make_icosphere("spot2", 0.26, (-0.26, 0.28, 1.04), col, cream, scale=(0.9, 1.0, 0.8), subdiv=1),
        ml.make_icosphere("udder", 0.145, (0, 0.3, 0.46), col, 0xffa8b8, scale=(1.0, 1.0, 0.65), subdiv=1),
    ], role="body", piv=(0, 0, 0), outline=0.045)
    ml.tag_part([
        ml.make_horn("tail", [((0, 0.64, 1.0), 0.045), ((0, 0.78, 0.72), 0.04), ((0, 0.8, 0.48), 0.075)], 5, col, dark),
    ], role="tail", piv=(0, 0.64, 1.0), outline=0.03)
    hp = (0, -0.62, 1.1)
    ml.tag_part([
        ml.make_taper_box("head", 0.54, 0.52, 0.58, 0.56, 0.54, (0, -0.76, 1.12), col, hide, bevel=0.07),
        ml.make_box("muzzle", (0.48, 0.2, 0.24), (0, -1.04, 1.0), col, 0xe8cdb8, bevel=0.05),
        ml.make_icosphere("nostrilL", 0.05, (-0.115, -1.14, 1.02), col, dark, scale=(0.85, 0.5, 1.0), subdiv=1),
        ml.make_icosphere("nostrilR", 0.05, (0.115, -1.14, 1.02), col, dark, scale=(0.85, 0.5, 1.0), subdiv=1),
        ml.make_horn("hornL", [((-0.24, -0.7, 1.36), 0.065), ((-0.38, -0.74, 1.54), 0.02)], 5, col, 0xfff2d2),
        ml.make_horn("hornR", [((0.24, -0.7, 1.36), 0.065), ((0.38, -0.74, 1.54), 0.02)], 5, col, 0xfff2d2),
    ], role="head", piv=hp, outline=0.045)
    ml.tag_part([
        ml.make_icosphere("eyeL", 0.06, (-0.18, -1.02, 1.2), col, 0x1a1424, subdiv=1),
        ml.make_icosphere("eyeR", 0.06, (0.18, -1.02, 1.2), col, 0x1a1424, subdiv=1),
    ], role="eyes", piv=(0, 0, 1.2), em=True)
    for sx, sy, role in ((-1, -1, "legL"), (1, -1, "legR"), (-1, 1, "legR"), (1, 1, "legL")):
        lp = (sx * 0.28, sy * 0.38, 0.62)
        ml.tag_part([
            ml.make_cylinder(f"leg_{sx}_{sy}", 0.125, 0.105, 0.62, 6, (sx * 0.28, sy * 0.38, 0.35), col, 0x5a3a26),
            ml.make_cylinder(f"hoof_{sx}_{sy}", 0.125, 0.125, 0.1, 6, (sx * 0.28, sy * 0.38, 0.05), col, 0x2b201c),
        ], role=role, piv=lp, outline=0.04)
    ml.apply_viewport_materials(col)
    return col


def build_sheep():
    col = ml.ensure_collection("sheep")
    wool, skin = 0xfaf8f2, 0xcbb499
    # Puffy cloud-cluster wool body!
    body = [
        ml.make_icosphere("w0", 0.48, (0, 0, 0.88), col, wool, scale=(1.0, 1.28, 0.88), subdiv=2),
        ml.make_icosphere("w1", 0.34, (-0.24, -0.22, 0.96), col, wool, subdiv=1),
        ml.make_icosphere("w2", 0.34, (0.24, -0.22, 0.96), col, wool, subdiv=1),
        ml.make_icosphere("w3", 0.34, (-0.22, 0.28, 0.94), col, wool, subdiv=1),
        ml.make_icosphere("w4", 0.34, (0.22, 0.28, 0.94), col, wool, subdiv=1),
        ml.make_icosphere("wtail", 0.24, (0, 0.62, 0.86), col, wool, subdiv=1),
    ]
    ml.tag_part(body, role="body", piv=(0, 0, 0), outline=0.04)
    hp = (0, -0.58, 1.0)
    ml.tag_part([
        ml.make_icosphere("shead", 0.27, (0, -0.72, 1.0), col, skin, scale=(0.95, 1.05, 0.92), subdiv=2),
        ml.make_box("sheep_earL", (0.19, 0.12, 0.08), (-0.27, -0.75, 1.08), col, 0x9c7562, rot=(0, -0.38, 0), bevel=0.025),
        ml.make_box("sheep_earR", (0.19, 0.12, 0.08), (0.27, -0.75, 1.08), col, 0x9c7562, rot=(0, 0.38, 0), bevel=0.025),
        ml.make_icosphere("swcap", 0.24, (0, -0.66, 1.2), col, wool, scale=(1.1, 1.0, 0.65), subdiv=1),
    ], role="head", piv=hp, outline=0.04)
    ml.tag_part([
        ml.make_icosphere("seyeL", 0.055, (-0.13, -0.96, 1.04), col, 0x1a1424, subdiv=1),
        ml.make_icosphere("seyeR", 0.055, (0.13, -0.96, 1.04), col, 0x1a1424, subdiv=1),
    ], role="eyes", piv=(0, 0, 1.04), em=True)
    for sx, sy, role in ((-1, -1, "legL"), (1, -1, "legR"), (-1, 1, "legR"), (1, 1, "legL")):
        lp = (sx * 0.24, sy * 0.34, 0.62)
        ml.tag_part([
            ml.make_cylinder(f"leg_{sx}_{sy}", 0.1, 0.085, 0.57, 6, (sx * 0.24, sy * 0.34, 0.335), col, skin),
            ml.make_cylinder(f"hoof_{sx}_{sy}", 0.11, 0.105, 0.10, 6, (sx * 0.24, sy * 0.34, 0.05), col, 0x493739),
        ], role=role, piv=lp, outline=0.04)
    ml.apply_viewport_materials(col)
    return col


def build_spider():
    col = ml.ensure_collection("spider")
    body_c, stripe, leg_c, red = 0x45344a, 0xad355a, 0x49364b, 0xff2942
    ml.tag_part([
        ml.make_icosphere("abdomen", 0.56, (0, 0.54, 0.62), col, body_c, scale=(0.98, 1.12, 0.8), subdiv=2),
        ml.make_box("stripe1", (0.58, 0.28, 0.12), (0, 0.52, 1.0), col, stripe, bevel=0.02),
        ml.make_icosphere("thorax", 0.34, (0, -0.1, 0.5), col, body_c, scale=(1.0, 0.9, 0.72), subdiv=1),
    ], role="body", piv=(0, 0, 0), outline=0.045)
    hp = (0, -0.45, 0.52)
    ml.tag_part([
        ml.make_icosphere("sphead", 0.32, (0, -0.58, 0.52), col, body_c, scale=(1.08, 0.88, 0.85), subdiv=2),
        ml.make_horn("fangL", [((-0.12, -0.8, 0.46), 0.06), ((-0.16, -0.94, 0.34), 0.02)], 5, col, 0x160f1c),
        ml.make_horn("fangR", [((0.12, -0.8, 0.46), 0.06), ((0.16, -0.94, 0.34), 0.02)], 5, col, 0x160f1c),
    ], role="head", piv=hp, outline=0.045)
    eyes = []
    for ex, ey, sz in ((-0.1, 0.58, 0.065), (0.1, 0.58, 0.065), (-0.22, 0.56, 0.048), (0.22, 0.56, 0.048), (-0.14, 0.68, 0.036), (0.14, 0.68, 0.036)):
        eyes.append(ml.make_icosphere(f"spe_{ex}_{ey}", sz, (ex, -0.785 if ey > 0.6 else -0.82, ey), col, red, subdiv=1))
    ml.tag_part(eyes, role="head", piv=hp, em=True)
    for i in range(4):
        for sx in (-1, 1):
            role = "legL" if ((i + (1 if sx > 0 else 0)) % 2 == 0) else "legR"
            yy = -0.24 + i * 0.22
            lp = (sx * (0.20 if i == 0 else 0.28), yy, 0.48)
            ml.tag_part([
                ml.make_horn(f"sl_{i}_{sx}", [
                    (lp, 0.065),
                    ((sx * (0.62 + i * 0.065), yy * 1.25, 0.63 + i * 0.09), 0.055),
                    ((sx * (0.89 + i * 0.11), yy * 1.55, 0.012), 0.03),
                ], 5, col, leg_c),
            ], role=role, piv=lp, outline=0.035)
    ml.apply_viewport_materials(col)
    return col


def build_mg_jaw():
    """Malgorath's Jaw — sculpted fanged obsidian/molten mandible item!"""
    col = ml.ensure_collection("mg_jaw")
    obs, lava, fang = 0x2a141d, 0xff5a1f, 0xfff2d2
    jaw = [
        ml.make_horn("arch", [
            ((-0.24, 0.22, 0), 0.075),
            ((-0.18, -0.06, 0), 0.09),
            ((0, -0.22, 0), 0.105),
            ((0.18, -0.06, 0), 0.09),
            ((0.24, 0.22, 0), 0.075),
        ], 6, col, obs),
    ]
    for px, py, h in ((-0.2, 0.06, 0.13), (-0.12, -0.13, 0.16), (0, -0.2, 0.21), (0.12, -0.13, 0.16), (0.2, 0.06, 0.13)):
        jaw.append(ml.make_taper_box(f"fg_{px}", 0.055, 0.055, 0.016, 0.016, h, (px, py, h * 0.5 + 0.055), col, fang, bevel=0.0))
    ml.tag_part(jaw, role="jaw", piv=jp if False else (0, 0, 0), outline=0.05) if False else ml.tag_part(jaw, role="body", piv=(0, 0, 0), outline=0.05)
    ml.tag_part([ml.make_horn("vein", [((-0.2, 0.06, -0.02), 0.024), ((0, -0.315, -0.01), 0.032), ((0.2, 0.06, -0.02), 0.024)], 5, col, lava)], role="core", piv=(0, 0, 0), em=True)
    ml.apply_viewport_materials(col)
    return col


def build_car():
    """Cartoony sporty red coupe (faces Blender +Y -> Three.js -Z!)."""
    col = ml.ensure_collection("car")
    red, white, dark, glass = 0xe83b32, 0xfff8f0, 0x262632, 0x9ce2ff
    body = [
        ml.make_taper_box("chassis", 1.18, 2.04, 1.06, 1.88, 0.44, (0, 0, 0.5), col, red, bevel=0.09, segs=2),
        ml.make_box("stripe", (0.28, 1.9, 0.06), (0, 0, 0.72), col, white, bevel=0.015),
        ml.make_taper_box("cab", 0.98, 1.06, 0.86, 0.78, 0.46, (0, -0.1, 0.94), col, glass, bevel=0.06),
        ml.make_box("roof", (0.9, 0.84, 0.09), (0, -0.1, 1.18), col, red, bevel=0.03),
        ml.make_wing_membrane("spoiler", [(-0.6, -0.84, 0.92), (0.6, -0.84, 0.92), (0.6, -1.04, 0.98), (-0.6, -1.04, 0.98)], 0.06, col, dark),
        ml.make_box("sp_strutL", (0.08, 0.12, 0.28), (-0.38, -0.88, 0.8), col, dark, bevel=0.01),
        ml.make_box("sp_strutR", (0.08, 0.12, 0.28), (0.38, -0.88, 0.8), col, dark, bevel=0.01),
        ml.make_box("bumperF", (1.2, 0.16, 0.18), (0, 1.02, 0.34), col, dark, bevel=0.04),
        ml.make_box("bumperR", (1.2, 0.16, 0.18), (0, -1.02, 0.34), col, dark, bevel=0.04),
    ]
    ml.tag_part(body, role="body", piv=(0, 0, 0), outline=0.04)
    em = []
    for sx in (-0.36, 0.36):
        em.append(ml.make_icosphere(f"hl_{sx}", 0.11, (sx, 1.0, 0.52), col, 0xfff5aa, scale=(1.0, 0.5, 0.8)))
        em.append(ml.make_icosphere(f"tl_{sx}", 0.1, (sx, -1.0, 0.52), col, 0xff2842, scale=(1.1, 0.4, 0.7)))
    ml.tag_part(em, role="em", piv=(0, 0, 0), em=True)
    for idx, (sx, sy) in enumerate(((-0.62, 0.64), (0.62, 0.64), (-0.62, -0.64), (0.62, -0.64))):
        wp = (sx, sy, 0.25)
        ml.tag_part([
            ml.make_cylinder(f"whl_{idx}", 0.26, 0.26, 0.2, 10, wp, col, 0x1a1a24, rot=(0, math.pi / 2, 0), bevel=0.02),
            ml.make_cylinder(f"hub_{idx}", 0.13, 0.13, 0.22, 8, wp, col, 0xe0e4f0, rot=(0, math.pi / 2, 0)),
        ], role=f"wheel{idx}", piv=wp, outline=0.035)
    ml.apply_viewport_materials(col)
    return col


def build_boat():
    """Hollowed wooden rowboat with bench seat, oarlocks & joined oars (faces Blender +Y -> Three.js -Z!)."""
    col = ml.ensure_collection("boat")
    wood, light, dark = 0x8f5d32, 0xb87e46, 0x5c3a1e
    objs = [
        ml.make_box("floor", (0.98, 1.88, 0.12), (0, 0, 0.08), col, wood, bevel=0.025),
        ml.make_box("wallL", (0.14, 2.02, 0.34), (-0.5, 0, 0.28), col, light, bevel=0.03),
        ml.make_box("wallR", (0.14, 2.02, 0.34), (0.5, 0, 0.28), col, light, bevel=0.03),
        ml.make_box("bow", (1.12, 0.18, 0.36), (0, 0.98, 0.28), col, light, bevel=0.04),
        ml.make_box("stern", (1.12, 0.18, 0.36), (0, -0.98, 0.28), col, light, bevel=0.04),
        ml.make_box("seat", (0.94, 0.38, 0.08), (0, -0.18, 0.3), col, dark, bevel=0.015),
    ]
    for sx in (-1, 1):
        # Oarlock pin + continuous shaft + joined blade!
        objs.append(ml.make_cylinder(f"lock_{sx}", 0.055, 0.055, 0.14, 6, (sx * 0.56, 0.08, 0.45), col, dark))
        objs.append(ml.make_cylinder(f"oar_{sx}", 0.036, 0.036, 0.98, 6, (sx * 0.88, 0.08, 0.48), col, light, rot=(0, math.pi / 2, 0)))
        objs.append(ml.make_box(f"blade_{sx}", (0.36, 0.18, 0.04), (sx * 1.38, 0.08, 0.48), col, light, bevel=0.01))
    ml.tag_part(objs, role="body", piv=(0, 0, 0), outline=0.04)
    ml.apply_viewport_materials(col)
    return col


def build_plane():
    """Streamlined crimson/cream cartoony prop plane (faces Blender +Y -> Three.js -Z!)."""
    col = ml.ensure_collection("plane")
    cream, red, glass = 0xfff6e0, 0xe03a32, 0x8fe4ff
    objs = [
        # Horizontal fuselage along Blender Y (local Z rotated -pi/2 about X -> +Y!)
        ml.make_taper_box("fuse", 0.5, 0.58, 0.88, 0.86, 3.1, (0, 0.0, 0.95), col, cream, rot=(-math.pi / 2, 0, 0), bevel=0.09, segs=2),
        ml.make_cylinder("nose", 0.42, 0.28, 0.54, 8, (0, 1.78, 0.95), col, red, rot=(-math.pi / 2, 0, 0), bevel=0.04),
        ml.make_icosphere("canopy", 0.38, (0, 0.22, 1.42), col, glass, scale=(0.88, 1.45, 0.8), subdiv=2),
        # Horizontal main wing (span along X, chord along Y, thickness along Z!)
        ml.make_box("wing", (4.9, 0.96, 0.14), (0, 0.42, 1.24), col, red, bevel=0.03),
        ml.make_box("tailW", (1.85, 0.5, 0.11), (0, -1.4, 1.1), col, red, bevel=0.025),
        ml.make_wing_membrane("fin", [(0, -1.12, 1.1), (0, -1.58, 1.1), (0, -1.52, 1.88), (0, -1.24, 1.88)], 0.1, col, cream),
    ]
    for sx in (-0.58, 0.58):
        objs.append(ml.make_box(f"strut_{sx}", (0.07, 0.07, 0.56), (sx, 0.62, 0.52), col, 0x3a3a44, bevel=0.0))
        objs.append(ml.make_cylinder(f"pw_{sx}", 0.22, 0.22, 0.18, 8, (sx, 0.62, 0.22), col, 0x1a1a22, rot=(0, math.pi / 2, 0)))
    objs.append(ml.make_cylinder("ptw", 0.16, 0.16, 0.14, 8, (0, -1.42, 0.28), col, 0x1a1a22, rot=(0, math.pi / 2, 0)))
    ml.tag_part(objs, role="body", piv=(0, 0, 0), outline=0.04)
    ml.tag_part([
        ml.make_icosphere("navL", 0.1, (-2.44, 0.42, 1.24), col, 0xff2842, subdiv=1),
        ml.make_icosphere("navR", 0.1, (2.44, 0.42, 1.24), col, 0x38ff7a, subdiv=1),
    ], role="em", piv=(0, 0, 0), em=True)
    pp = (0, 2.08, 0.95)
    ml.tag_part([
        ml.make_box("p1", (0.14, 0.08, 1.62), pp, col, 0x242632, bevel=0.015),
        ml.make_box("p2", (1.62, 0.08, 0.14), pp, col, 0x242632, bevel=0.015),
        ml.make_icosphere("hub", 0.16, (0, 2.13, 0.95), col, 0xffd74a, subdiv=1),
    ], role="prop", piv=pp, outline=0.03)
    ml.apply_viewport_materials(col)
    return col


def main():
    ml.reset_scene()
    os.makedirs(OUT_RENDERS, exist_ok=True)
    os.makedirs(os.path.dirname(OUT_BLEND), exist_ok=True)

    builders = [
        ("dking",    lambda: build_dragon("dking", True),  '-Z', 0x22101a, 0.05,  1.7),
        ("dragon",   lambda: build_dragon("dragon", False), '-Z', 0x220c10, 0.045, 1.25),
        ("infernis", build_infernis,                         '+Z', 0x1a0808, 0.055, 0.9),
        ("valkyra",  build_valkyra,                          '-Z', 0x241e3a, 0.048, 0.85),
        ("titan",    build_titan,                            '+Z', 0x1c1c24, 0.055, 1.0),
        ("boss",     build_warden,                           '+Z', 0x0e0c18, 0.055, 0.85),
        ("pig",      build_pig,                              '+Z', 0x3b1721, 0.045, 0.56),
        ("cow",      build_cow,                              '+Z', 0x241612, 0.045, 0.62),
        ("sheep",    build_sheep,                            '+Z', 0x2a2736, 0.04,  0.58),
        ("spider",   build_spider,                           '+Z', 0x120c18, 0.045, 0.85),
        ("mg_jaw",   build_mg_jaw,                           '+Z', 0x0e0609, 0.05,  0.0),
        ("car",      build_car,                              '-Z', 0x260c0c, 0.04,  0.0),
        ("boat",     build_boat,                             '-Z', 0x24140a, 0.04,  0.0),
        ("plane",    build_plane,                            '-Z', 0x261412, 0.04,  0.0),
    ]

    data = {}
    total_tris = 0
    for key, fn, face_dir, ink, ol, sr in builders:
        col = fn()
        # Ensure transforms are evaluated cleanly
        bpy.context.view_layer.update()
        entry = ml.export_model(col, face_dir=face_dir, ink=ink, outline=ol, shadow_r=sr)
        data[key] = entry
        total_tris += entry["tris"]
        print(f"  exported {key:10s}: {entry['tris']:5d} tris, {len(entry['parts']):2d} parts")
        # Render a crisp Workbench preview PNG
        az = 145 if face_dir == '+Z' else 35
        ml.render_collection_preview(col, os.path.join(OUT_RENDERS, f"{key}.png"), cam_dist=None, az_deg=az, el_deg=20, res=(384, 384))

    # Show all collections in saved .blend
    for c in bpy.data.collections:
        c.hide_render = False
    bpy.ops.wm.save_as_mainfile(filepath=OUT_BLEND)

    payload = json.dumps(data, separators=(',', ':'))
    header = (
        "/* ---- PART 58: v7_blender_data.js ---- */\n"
        "/* Generated by tools/blender/build_models.py (Blender 3.6.23). Do not edit by hand. */\n"
        f"/* 14 sculpted cartoony models, {total_tris} triangles total, Int16LE+Uint16LE base64 packed. */\n"
        "const VO_BL_DATA = "
    )
    with open(OUT_JS, 'w', encoding='utf-8') as f:
        f.write(header + payload + ";\n")
    size_kb = os.path.getsize(OUT_JS) / 1024
    print(f"WROTE {OUT_JS} ({size_kb:.1f} KB, {total_tris} tris across {len(data)} models)")


if __name__ == "__main__":
    main()
