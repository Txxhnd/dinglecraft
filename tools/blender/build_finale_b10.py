"""build_finale_b10.py — Batch 10 (GRAND FINALE):
  1. HERO MALGORATH (`demon`) — 10th & Final Boss! Ultra-detailed cartoony sculpted demon:
     - Colossal hunched obsidian-crimson torso with volcanic ribcage & molten furnace belly
     - Shoulder Strata (miniature cottage roof w/ lit window + gnarled oak tree on his back!)
     - Horned demon skull with 6 blazing molten eyes, swept volcanic horns + bent minecart rail
     - Twin splitting lower mandibles lined with jagged ivory fangs + blazing swallowed-sun throat
     - Massive clawed arms with glowing palm hand-eyes
     - Digigrade cloven-hoofed legs + spiked vertebral tail tipped with a glowing Bedrock Cube!
  2. `mgeye` — Malgorath's stalking eyeball with crimson veins & trailing optic tendrils
  3. `mgpart` — Malgorath's molten demonic volcanic shard
  4. `snake_head` & `snake_seg` — Cartoony sculpted Snake head (hood, fangs, forked tongue) & body segment
  5. Sculpted Tintable Armor Suite (`armor_helm`, `armor_helm_dragon`, `armor_chest`, `armor_leg`, `armor_boot`)
     covering all 8 armor tiers (Iron, Gold, Diamond, Dragon, Foam, Sequin, Stunt, Wig)!

Total: +10 sculpted Blender 3.6 models (142 -> 152 models).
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
# 1. HERO MALGORATH (`demon`) — ROUND 2 ART-DIRECTOR SCULPT (~5.6m, facing -Y = +Z Three.js)
# ===========================================================================
def build_demon():
    col = _clean_col("demon")
    HIDE = 0x32141c       # deep volcanic crimson-obsidian hide
    HIDE_DK = 0x1b0a10    # dark obsidian shadow armor
    CRUST = 0x773937      # jagged volcanic ribcage plates
    HORN = 0x22161c       # charred bone horn & claws
    FANG = 0xf6eed8       # razor ivory fangs
    FLESH = 0x7c1424      # deep recessed inner mouth
    MAGMA = 0xff5a14      # blazing molten furnace
    GOLD = 0xffd63a       # hot molten eyes & sun core
    PUPIL = 0x14060a      # vertical slit pupil
    HOOF = 0x160e14       # broad clawed feet
    ROCK = 0x46424a       # shoulder geological strata
    ROCK_DK = 0x2e2a32    # dark strata layer
    BEDROCK = 0x2a2a32    # chiseled bedrock cube
    BED_HI = 0x42424e     # bedrock highlight facet
    RAIL = 0x9aa2ac       # steel minecart rail
    TIE = 0x5c3c22        # wooden rail crossties
    WOOD = 0x5c3c22       # strata oak trunk
    LEAF = 0x2e7e2c       # strata oak canopy
    LEAF_HI = 0x4ca836    # sunlit oak cluster
    WALL = 0x766a5e       # cottage stone wall
    ROOF = 0x8e2c22       # cottage pitched roof

    # --- 1. Heavy Power-Stance Digigrade Legs, Armored Knees & Broad 3-Clawed Feet ---
    for s, rn in ((-1, "legL"), (1, "legR")):
        lp = (s * 0.88, 0.06, 1.56)
        lg = [
            # Massive splayed thigh
            ml.make_taper_box(f"mg_th{rn}", 0.70, 0.74, 0.90, 0.88, 0.96, (s * 0.92, -0.02, 1.24), col, HIDE, rot=(0.28, -s * 0.14, 0), bevel=0.10, segs=2),
            # Jagged armored knee guard
            ml.make_taper_box(f"mg_kn{rn}", 0.44, 0.34, 0.56, 0.38, 0.44, (s * 0.96, -0.34, 0.96), col, HIDE_DK, rot=(-0.20, 0, 0), bevel=0.05),
            # Sturdy digigrade calf
            ml.make_taper_box(f"mg_sh{rn}", 0.54, 0.58, 0.68, 0.70, 0.86, (s * 0.96, 0.16, 0.58), col, HIDE_DK, rot=(-0.26, 0, 0), bevel=0.08),
            # Broad heavy foot base
            ml.make_taper_box(f"mg_ft{rn}", 0.74, 0.86, 0.58, 0.64, 0.28, (s * 0.96, -0.08, 0.14), col, HOOF, bevel=0.05),
        ]
        # 3 Bold forward foot claws + rear heel spur
        for ci, cx in enumerate((-0.24, 0.0, 0.24)):
            lg.append(ml.make_taper_box(f"mg_fc{rn}{ci}", 0.16, 0.34, 0.05, 0.10, 0.22, (s * 0.96 + cx, -0.56, 0.10), col, HORN, rot=(math.pi / 2 - 0.15, 0, 0), bevel=0.02))
        lg.append(ml.make_taper_box(f"mg_hs{rn}", 0.16, 0.26, 0.05, 0.08, 0.18, (s * 0.96, 0.40, 0.12), col, HORN, rot=(-math.pi / 2 + 0.2, 0, 0), bevel=0.02))
        ml.tag_part(lg, role=rn, piv=lp, outline=0.06)

    # --- 2. Heroic V-Tapered Hunched Torso + Recessed Furnace + Curved Wrapping Ribs + Shoulder Strata ---
    body = [
        # Armored pelvis & angled waist hip-plates
        ml.make_taper_box("mg_pelv", 1.56, 1.18, 1.40, 1.10, 0.72, (0, 0.10, 1.58), col, HIDE_DK, bevel=0.10, segs=2),
        ml.make_box("mg_hpL", (0.48, 0.88, 0.56), (-0.86, 0.02, 1.62), col, CRUST, rot=(0, 0.38, 0), bevel=0.06),
        ml.make_box("mg_hpR", (0.48, 0.88, 0.56), ( 0.86, 0.02, 1.62), col, CRUST, rot=(0, -0.38, 0), bevel=0.06),
        # V-tapered upper torso & dark recessed furnace cavity (belly recessed inside chest!)
        ml.make_taper_box("mg_waist", 1.44, 1.16, 2.24, 1.44, 1.08, (0, 0.22, 2.34), col, HIDE, rot=(0.10, 0, 0), bevel=0.14, segs=2),
        ml.make_taper_box("mg_chest", 2.20, 1.46, 2.86, 1.88, 1.26, (0, 0.16, 3.30), col, HIDE, rot=(0.20, 0, 0), bevel=0.18, segs=2),
        # Organic sloped muscular trapezius ridges seamlessly bridging shoulders -> chest -> neck (NO boxy 3-block step!)
        ml.make_taper_box("mg_trapC", 2.10, 1.26, 1.36, 0.96, 0.68, (0, 0.34, 3.98), col, HIDE, rot=(0.30, 0, 0), bevel=0.14, segs=2),
        ml.make_taper_box("mg_trapL", 1.10, 1.16, 0.72, 0.88, 0.72, (-1.08, 0.18, 3.84), col, HIDE, rot=(0.22,  0.46, 0), bevel=0.12, segs=2),
        ml.make_taper_box("mg_trapR", 1.10, 1.16, 0.72, 0.88, 0.72, ( 1.08, 0.18, 3.84), col, HIDE, rot=(0.22, -0.46, 0), bevel=0.12, segs=2),
        # Contoured craggy volcanic shoulder boulders wrapping snugly AROUND the deltoids (ZERO flat tabletop overhang or undercut!)
        ml.make_rock_boulder("mg_shBldL", (1.22, 1.18, 0.96), (-1.52, 0.10, 3.48), col, HIDE_DK, seed=11),
        ml.make_rock_boulder("mg_shBldR", (1.22, 1.18, 0.96), ( 1.52, 0.10, 3.48), col, HIDE_DK, seed=19),
        ml.make_taper_box("mg_shSpkL", 0.24, 0.26, 0.05, 0.05, 0.48, (-2.04, 0.14, 3.76), col, HORN, rot=(-0.15, -0.78, 0), bevel=0.02),
        ml.make_taper_box("mg_shSpkR", 0.24, 0.26, 0.05, 0.05, 0.48, ( 2.04, 0.14, 3.76), col, HORN, rot=(-0.15,  0.78, 0), bevel=0.02),
        # Recessed dark furnace interior backing (deep charred chest cavity!)
        ml.make_box("mg_cav", (1.54, 0.56, 1.40), (0, -0.26, 2.60), col, 0x100306, bevel=0.06),
        # Thick forward-leaning muscular neck
        ml.make_taper_box("mg_neck", 1.26, 1.14, 1.04, 0.96, 0.94, (0, -0.42, 3.76), col, HIDE, rot=(0.54, 0, 0), bevel=0.12),
    ]
    # 3 Bold, Thick Curved Rib Pairs arching over the deeply recessed molten furnace!
    for ri, (rz, rw, ry) in enumerate(((3.06, 0.62, -0.76), (2.64, 0.68, -0.80), (2.22, 0.58, -0.74))):
        for s in (-1, 1):
            body.append(ml.make_taper_box(f"mg_rbo{ri}_{s}", 0.18, 0.22, 0.15, 0.18, rw, (s * 0.78, ry + 0.20, rz), col, CRUST, rot=(0.12, s * 1.18, s * 0.42), bevel=0.03))
            body.append(ml.make_taper_box(f"mg_rbi{ri}_{s}", 0.15, 0.17, 0.06, 0.07, rw * 0.68, (s * 0.52, ry + 0.035, rz - 0.04), col, CRUST, rot=(0.08, s * 1.44, -s * 0.20), bevel=0.022))

    # --- AUTHENTIC BIBLE 5.4 UPPER-BACK STRATA (Stepped Stone/Dirt/Grass Mountain Ridge Growing Out of His Hunched Back!) ---
    DIRT = 0x6b4a2e
    GRASS = 0x3e8e34
    COBBLE = 0x58545e
    # Craggy organic volcanic rock & grassy boulder clusters embedded naturally into his upper back & shoulder blades!
    scenery = [
        # Left-back craggy summit (organic rock boulder + grassy mound cap supporting the upright oak!)
        ml.make_rock_boulder("mg_stc0", (1.10, 1.02, 0.78), (-1.14, 0.52, 3.96), col, ROCK_DK, seed=23),
        ml.make_rock_boulder("mg_stc1", (0.86, 0.82, 0.44), (-1.18, 0.54, 4.30), col, DIRT,    seed=31),
        ml.make_icosphere("mg_stc2", 0.42, (-1.18, 0.54, 4.46), col, GRASS, scale=(1.02, 0.96, 0.34), subdiv=2),
        ml.make_rock_boulder("mg_stc3", (0.72, 0.70, 0.56), (-1.56, 0.36, 3.84), col, COBBLE,  seed=37),
        # Center-back craggy ridge between shoulder blades (half-swallows the cottage roof!)
        ml.make_rock_boulder("mg_stc4", (1.26, 0.96, 0.76), ( 0.20, 0.72, 3.90), col, ROCK,    seed=41),
        ml.make_rock_boulder("mg_stc5", (0.94, 0.78, 0.38), ( 0.26, 0.74, 4.22), col, DIRT,    seed=43),
        # Right-back trapezius rocky boulder (half-swallows the cracked Casino Slot Machine!)
        ml.make_rock_boulder("mg_stc6", (1.06, 0.96, 0.72), ( 1.12, 0.46, 3.90), col, ROCK_DK, seed=47),
        ml.make_icosphere("mg_stc7", 0.38, ( 1.10, 0.48, 4.20), col, GRASS, scale=(1.02, 0.95, 0.32), subdiv=2),
    ]

    # Upright Gnarled Oak Tree rooted naturally in the grassy left-back summit (slightly outboard for crisp front-view horn gap!)
    scenery.extend([
        ml.make_icosphere("mg_ok_md", 0.28, (-1.22, 0.54, 4.54), col, DIRT, scale=(1.1, 1.0, 0.45), subdiv=1),
        ml.make_cylinder("mg_ok_t1", 0.14, 0.11, 0.48, 7, (-1.26, 0.52, 4.80), col, WOOD, rot=(0.06, -0.14, 0)),
        ml.make_cylinder("mg_ok_t2", 0.11, 0.08, 0.36, 7, (-1.34, 0.50, 5.16), col, WOOD, rot=(0.04, -0.10, 0)),
    ])
    canopy = [
        ml.make_icosphere("mg_ok_c1", 0.44, (-1.36, 0.48, 5.46), col, LEAF,    scale=(1.12, 1.05, 0.82), subdiv=2),
        ml.make_icosphere("mg_ok_c2", 0.32, (-1.70, 0.40, 5.30), col, LEAF_HI, scale=(1.05, 1.00, 0.85), subdiv=1),
        ml.make_icosphere("mg_ok_c3", 0.30, (-1.06, 0.58, 5.32), col, LEAF,    scale=(1.00, 1.00, 0.82), subdiv=1),
        ml.make_icosphere("mg_ok_c4", 0.26, (-1.38, 0.34, 5.66), col, LEAF_HI, scale=(1.00, 0.95, 0.78), subdiv=1),
    ]
    ml.tag_part(canopy, role="canopy", piv=(-1.36, 0.48, 5.46), outline=0.068)
    # Half-Swallowed Cottage Roof emerging from the rock between his shoulder blades (plank walls + pitched brick roof + chimney!)
    scenery.extend([
        ml.make_box("mg_ct_wl", (0.62, 0.56, 0.42), (0.32, 0.86, 4.34), col, WALL, rot=(0.24, -0.08, -0.12), bevel=0.03),
        ml.make_taper_box("mg_ct_rf", 0.78, 0.70, 0.12, 0.66, 0.40, (0.34, 0.90, 4.70), col, ROOF, rot=(0.24, -0.08, -0.12), bevel=0.03),
        ml.make_box("mg_ct_ch", (0.14, 0.14, 0.30), (0.52, 0.96, 4.88), col, 0x5c2c24, bevel=0.015),
    ])
    ml.tag_part(scenery, role="scenery", piv=(0, 0.56, 4.40), outline=0.068)
    # Half-Swallowed Cracked Casino Slot Machine embedded in his right trapezius (Bible 5.4 signature detail!)
    body.extend([
        ml.make_box("mg_cas_bd", (0.48, 0.44, 0.58), (1.22, 0.44, 4.34), col, 0x8c1e28, rot=(0.22, -0.34, -0.18), bevel=0.035),
        ml.make_box("mg_cas_tr", (0.52, 0.46, 0.10), (1.26, 0.46, 4.58), col, 0xd8a628, rot=(0.22, -0.34, -0.18), bevel=0.02),
    ])
    # Bold Staggered Dorsal Back Spikes (emerging below the Strata ridge down to the tail!)
    for di, (dz, dh, dy) in enumerate(((3.36, 0.68, 1.16), (2.78, 0.62, 1.12), (2.20, 0.52, 0.98))):
        body.append(ml.make_taper_box(f"mg_dsp{di}", 0.28, 0.36, 0.06, 0.08, dh, (0, dy, dz), col, HORN, rot=(-0.86 - di * 0.06, 0, 0), bevel=0.025))
    ml.tag_part(body, role="body", piv=(0, 0, 0), outline=0.068)

    # Emissive Deeply Recessed Molten Furnace Core + Cottage Lit Window + Diamond Ore Vein + Slot Screen!
    core = [
        ml.make_box("mg_belly", (1.16, 0.22, 1.12), (0, -0.44, 2.60), col, MAGMA, bevel=0.05),
        ml.make_taper_box("mg_bsh1", 0.22, 0.18, 0.06, 0.06, 0.46, (-0.18, -0.54, 2.86), col, GOLD, rot=(0.25, 0, -0.32), bevel=0.015),
        ml.make_taper_box("mg_bsh2", 0.22, 0.18, 0.06, 0.06, 0.44, ( 0.20, -0.54, 2.38), col, GOLD, rot=(-0.25, 0, 0.32), bevel=0.015),
        ml.make_taper_box("mg_bsh3", 0.18, 0.16, 0.05, 0.05, 0.38, ( 0.02, -0.56, 2.62), col, GOLD, rot=(0.35, 0.2, 0.1), bevel=0.012),
        # Warm glowing cottage window on his upper back
        ml.make_box("mg_ct_wb", (0.18, 0.06, 0.16), (0.34, 1.15, 4.42), col, 0xffe466, rot=(0.24, -0.08, -0.12), bevel=0.02),
        # Glowing slot-machine reel face on right trapezius (visible from front & right 3/4!)
        ml.make_box("mg_cas_sc", (0.30, 0.06, 0.20), (1.18, 0.22, 4.40), col, 0xfff088, rot=(0.22, -0.34, -0.18), bevel=0.02),
        # Glinting exposed Diamond Ore crystal tucked in the back cliff face!
        ml.make_icosphere("mg_dia", 0.09, (-0.24, 1.03, 3.92), col, 0x62f4ff, subdiv=1),
    ]
    ml.tag_part(core, role="core", piv=(0, -0.44, 2.60), em=True, rage=True, outline=0.0)

    # --- 3. Sculpted Demon Skull + Clean Recessed 6-Eye Orbital Mask + Arched Brow + Bold Torn Minecart Rail ---
    hp = (0, -0.70, 3.92)
    head = [
        ml.make_taper_box("mg_skull", 1.30, 1.32, 1.10, 1.14, 0.98, (0, -0.88, 4.28), col, HIDE, bevel=0.11, segs=2),
        # Recessed dark obsidian orbital face plate so ALL 6 blazing eyes pop cleanly with zero clutter!
        ml.make_box("mg_mask", (1.16, 0.22, 0.56), (0, -1.42, 4.42), col, 0x14060c, bevel=0.05),
        # Cohesive high arched demonic brow crest ABOVE all 6 eyes
        ml.make_box("mg_crst", (1.28, 0.36, 0.16), (0, -1.40, 4.76), col, HIDE_DK, rot=(0.18, 0, 0), bevel=0.045),
        # Snout / upper jaw + recessed crimson palate
        ml.make_taper_box("mg_snout", 1.12, 0.84, 0.84, 0.70, 0.40, (0, -1.52, 4.04), col, HIDE, bevel=0.06),
        ml.make_box("mg_pal", (0.88, 0.80, 0.16), (0, -1.30, 3.84), col, FLESH, bevel=0.02),
    ]
    # Upper jagged ivory fangs (6 fangs across upper jaw!)
    for i in range(6):
        fx = -0.38 + i * 0.152
        fh = 0.28 if i in (0, 5) else 0.19
        head.append(ml.make_taper_box(f"mg_uf{i}", 0.04, 0.04, 0.11, 0.10, fh, (fx, -1.82 + abs(fx) * 0.25, 3.82 - fh * 0.35), col, FANG, bevel=0.01))
    # Twin colossal curved volcanic horns tapering to razor points!
    for s in (-1, 1):
        head.append(ml.make_horn(f"mg_horn{s}", [
            ((s * 0.48, -0.74, 4.62), 0.24),
            ((s * 0.96, -0.50, 5.00), 0.18),
            ((s * 1.36, -0.64, 5.52), 0.11),
            ((s * 1.24, -1.10, 5.98), 0.025),
        ], 8, col, HORN))
    # Bold TORN MINECART RAIL wrapped around right horn (thick twin steel I-rails + 6 chunky timber crossties + flared torn ends!)
    head.append(ml.make_torus("mg_rl1", 0.22, 0.044, 12, 6, (0.90, -0.52, 4.94), col, RAIL, rot=(0.35, 0.72, 0.15)))
    head.append(ml.make_torus("mg_rl2", 0.21, 0.044, 12, 6, (1.06, -0.54, 5.14), col, RAIL, rot=(0.35, 0.72, 0.15)))
    for ti in range(6):
        ang = ti / 6.0 * math.tau
        tx = 0.98 + math.cos(ang) * 0.21
        ty = -0.53 + math.sin(ang) * 0.19
        tz = 5.04 + math.cos(ang) * 0.10
        head.append(ml.make_box(f"mg_rtie{ti}", (0.08, 0.07, 0.32), (tx, ty, tz), col, TIE, rot=(0.35, 0.72, ang), bevel=0.012))
    # Flared torn rail ends jutting off the outer horn edge so track silhouette is unmistakable!
    head.append(ml.make_box("mg_rend1", (0.34, 0.06, 0.06), (1.22, -0.62, 5.00), col, RAIL, rot=(0.1, 0.35, -0.25), bevel=0.01))
    head.append(ml.make_box("mg_rend2", (0.34, 0.06, 0.06), (1.30, -0.64, 5.18), col, RAIL, rot=(0.1, 0.35, -0.25), bevel=0.01))
    ml.tag_part(head, role="head", piv=hp, outline=0.065)

    # 6 UNOBSTRUCTED BLAZING MOLTEN EYES in a clean predatory V-arc (100% countable from front & 3/4!)
    head_em = [
        # Pair 1: Large lower inner primary golden eyes
        ml.make_icosphere("mg_eyBL", 0.155, (-0.25, -1.56, 4.26), col, GOLD,  scale=(1.12, 0.65, 0.85), subdiv=2),
        ml.make_icosphere("mg_eyBR", 0.155, ( 0.25, -1.56, 4.26), col, GOLD,  scale=(1.12, 0.65, 0.85), subdiv=2),
        # Pair 2: Medium mid-outer molten-orange eyes
        ml.make_icosphere("mg_ey1L", 0.118, (-0.48, -1.48, 4.42), col, MAGMA, scale=(1.10, 0.65, 0.85), subdiv=1),
        ml.make_icosphere("mg_ey1R", 0.118, ( 0.48, -1.48, 4.42), col, MAGMA, scale=(1.10, 0.65, 0.85), subdiv=1),
        # Pair 3: Upper brow golden eyes cleanly separated above primary pair
        ml.make_icosphere("mg_ey2L", 0.098, (-0.20, -1.54, 4.58), col, GOLD,  scale=(1.10, 0.65, 0.85), subdiv=1),
        ml.make_icosphere("mg_ey2R", 0.098, ( 0.20, -1.54, 4.58), col, GOLD,  scale=(1.10, 0.65, 0.85), subdiv=1),
        # Swallowed-sun throat core deep inside mouth
        ml.make_icosphere("mg_thrt", 0.32, (0, -1.24, 3.74), col, GOLD, scale=(1.0, 0.8, 0.8), subdiv=1),
    ]
    ml.tag_part(head_em, role="head_em", piv=hp, em=True, rage=True, outline=0.0)

    # --- 4. Sharpened Predatory Twin Splitting Lower Mandibles + Tusks ---
    for s, rn in ((-1, "mandL"), (1, "mandR")):
        mp = (s * 0.44, -0.82, 3.68)
        md = [
            ml.make_taper_box(f"mg_{rn}", 0.46, 1.12, 0.24, 0.98, 0.28, (s * 0.36, -1.36, 3.50), col, HIDE_DK, rot=(0.14, 0, s * 0.18), bevel=0.045),
            # Sharp forward mandible tusk tip
            ml.make_taper_box(f"mg_mt{rn}", 0.14, 0.14, 0.03, 0.03, 0.34, (s * 0.37, -1.84, 3.59), col, FANG, rot=(-0.55, 0, s * 0.18), bevel=0.01),
        ]
        for k in range(3):
            md.append(ml.make_taper_box(f"mg_lf{rn}{k}", 0.09, 0.09, 0.03, 0.03, 0.22, (s * (0.24 + k * 0.13), -1.78 + k * 0.16, 3.70), col, FANG, bevel=0.01))
        ml.tag_part(md, role=rn, piv=mp, outline=0.05)

    # --- 5. Seamless Interlocked Arms Raised & Angled Outward (Zero Knee/Foot Overlap!) + Curled Claws & Palm Eyes ---
    for s, rn, em_rn in ((-1, "armL", "armL_em"), (1, "armR", "armR_em")):
        ap = (s * 1.58, 0.08, 3.34)
        arm = [
            # Interlocked deltoid cap + muscular angled upper arm
            ml.make_icosphere(f"mg_dl{rn}", 0.48, (s * 1.62, 0.08, 3.24), col, HIDE, scale=(1.0, 0.95, 0.95), subdiv=2),
            ml.make_taper_box(f"mg_ua{rn}", 0.54, 0.56, 0.68, 0.68, 1.06, (s * 1.78, 0.04, 2.74), col, HIDE, rot=(0.12, s * 0.30, 0), bevel=0.09, segs=2),
            # Seamless rounded elbow joint + jagged armored elbow spur
            ml.make_icosphere(f"mg_ej{rn}", 0.40, (s * 1.94, 0.00, 2.24), col, HIDE_DK, subdiv=2),
            ml.make_taper_box(f"mg_el{rn}", 0.24, 0.24, 0.05, 0.05, 0.46, (s * 2.16, 0.26, 2.20), col, HORN, rot=(-0.85, s * 0.42, 0), bevel=0.02),
            # Forward-reaching forearm angled outward clear of legs/knees + beveled wrist cuff!
            ml.make_taper_box(f"mg_fa{rn}", 0.50, 0.52, 0.62, 0.62, 1.04, (s * 1.96, -0.44, 1.92), col, HIDE_DK, rot=(0.88, -s * 0.08, 0), bevel=0.08, segs=2),
            ml.make_box(f"mg_wc{rn}", (0.56, 0.56, 0.20), (s * 1.96, -0.82, 1.70), col, CRUST, rot=(0.88, 0, 0), bevel=0.04),
            # Cupped predatory palm raised well above knees & angled inward/forward!
            ml.make_box(f"mg_pm{rn}", (0.58, 0.38, 0.54), (s * 1.94, -1.06, 1.62), col, HIDE, rot=(0.25, 0, -s * 0.38), bevel=0.07),
            # Eyelid rim framing the palm hand-eye
            ml.make_box(f"mg_lu{rn}", (0.38, 0.12, 0.08), (s * 1.84, -1.22, 1.74), col, HIDE_DK, rot=(0.25, 0, -s * 0.38), bevel=0.02),
            ml.make_box(f"mg_ld{rn}", (0.38, 0.12, 0.08), (s * 1.84, -1.20, 1.50), col, HIDE_DK, rot=(0.25, 0, -s * 0.38), bevel=0.02),
            # High-set opposable clawed thumb solidly embedded into inner palm socket (thick top -> sharp tip!)
            ml.make_taper_box(f"mg_th1{rn}", 0.13, 0.13, 0.18, 0.18, 0.32, (s * 1.68, -1.06, 1.64), col, HIDE_DK, rot=(0.25, -s * 0.90, 0), bevel=0.025),
            ml.make_taper_box(f"mg_th2{rn}", 0.028, 0.028, 0.13, 0.13, 0.28, (s * 1.52, -1.12, 1.54), col, HORN, rot=(-0.45, -s * 0.55, 0), bevel=0.008),
        ]
        # 4 Continuous, Solidly Embedded Curled 2-Segment Predatory Claws (thick base at TOP overlapping palm -> razor tip at BOTTOM!)
        for f in range(4):
            ang = (f - 1.5) * 0.16
            fx = s * 1.94 + (f - 1.5) * 0.14
            arm.append(ml.make_taper_box(f"mg_f1{rn}{f}", 0.12, 0.12, 0.15, 0.15, 0.34, (fx, -1.08, 1.34), col, HIDE_DK, rot=(0.25, ang, 0), bevel=0.022))
            arm.append(ml.make_taper_box(f"mg_f2{rn}{f}", 0.024, 0.024, 0.12, 0.12, 0.34, (fx, -1.18, 1.09), col, HORN, rot=(-0.55, ang, 0), bevel=0.008))
        ml.tag_part(arm, role=rn, piv=ap, outline=0.06)

        # Glowing Molten Hand-Eye + dark vertical slit pupil inside the raised cupped palm!
        heye = [
            ml.make_icosphere(f"mg_he{rn}", 0.17, (s * 1.84, -1.22, 1.62), col, GOLD, scale=(1.12, 0.45, 0.85), rot=(0.25, 0, -s * 0.38), subdiv=2),
            ml.make_box(f"mg_hp{rn}", (0.052, 0.06, 0.20), (s * 1.80, -1.28, 1.62), col, PUPIL, rot=(0.25, 0, -s * 0.38), bevel=0.016),
        ]
        ml.tag_part(heye, role=em_rn, piv=ap, em=True, rage=True, outline=0.0)

    # --- 6. Blended Thick Spiked Tail + Bold Jagged Fins + Chiseled Bedrock Cube ---
    tp = (0, 0.56, 1.48)
    tail = [
        ml.make_horn("mg_tail", [
            ((0, 0.52, 1.50), 0.48),
            ((0, 1.38, 1.24), 0.34),
            ((0.30, 2.24, 1.16), 0.24),
            ((0.56, 2.98, 1.44), 0.16),
        ], 8, col, HIDE_DK),
        # Chiseled stepped Bedrock Cube fused into the tail tip!
        ml.make_box("mg_bdrk",  (0.60, 0.60, 0.60), (0.64, 3.22, 1.56), col, BEDROCK, rot=(0.3, 0.5, 0.2), bevel=0.045),
        ml.make_box("mg_bdrk2", (0.66, 0.26, 0.44), (0.64, 3.22, 1.56), col, BED_HI,  rot=(0.3, 0.5, 0.2), bevel=0.025),
        ml.make_box("mg_bdrk3", (0.34, 0.66, 0.32), (0.64, 3.22, 1.56), col, 0x1a1a22, rot=(0.3, 0.5, 0.2), bevel=0.025),
    ]
    # Bold staggered dorsal tail spikes!
    for k, (tx, ty, tz, sh) in enumerate(((0, 1.04, 1.62, 0.52), (0.14, 1.78, 1.46, 0.46), (0.38, 2.52, 1.52, 0.38))):
        tail.append(ml.make_taper_box(f"mg_tsp{k}", 0.18, 0.24, 0.04, 0.06, sh, (tx, ty, tz), col, HORN, rot=(-0.48, 0, 0), bevel=0.012))
    ml.tag_part(tail, role="tail", piv=tp, outline=0.05)
    return col


# ===========================================================================
# 2. mgeye — Malgorath's Stalking Eyeball
# ===========================================================================
def build_mgeye():
    col = _clean_col("mgeye")
    SCLERA = 0xf0e4d8
    IRIS = 0xe83818
    PUPIL = 0x100810
    VEIN = 0x9c1824

    body = [
        ml.make_icosphere("me_ball", 0.36, (0, 0, 0.42), col, SCLERA, subdiv=2),
        ml.make_icosphere("me_pup",  0.11, (0, -0.375, 0.42), col, PUPIL, scale=(1.0, 0.32, 1.0), subdiv=1),
        ml.make_horn("me_t1", [((0, 0.32, 0.42), 0.07), ((0.10, 0.62, 0.36), 0.04), ((0.18, 0.88, 0.44), 0.02)], 6, col, VEIN),
        ml.make_horn("me_t2", [((-0.10, 0.30, 0.46), 0.05), ((-0.22, 0.58, 0.52), 0.03), ((-0.28, 0.80, 0.46), 0.015)], 6, col, VEIN),
        ml.make_horn("me_t3", [((0.12, 0.28, 0.36), 0.05), ((0.22, 0.54, 0.28), 0.03), ((0.26, 0.74, 0.26), 0.015)], 6, col, VEIN),
    ]
    iris = [
        ml.make_icosphere("me_irs", 0.20, (0, -0.285, 0.42), col, IRIS, scale=(1.0, 0.42, 1.0), subdiv=2),
    ]
    ml.tag_part(body, role="body", piv=(0, 0, 0.42), outline=0.034)
    ml.tag_part(iris, role="body_em", piv=(0, 0, 0.42), em=True, outline=0.0)
    return col


# ===========================================================================
# 3. mgpart — Malgorath's Molten Demonic Shard
# ===========================================================================
def build_mgpart():
    col = _clean_col("mgpart")
    body = [
        ml.make_rock_boulder("mp_rk", (0.58, 0.54, 0.62), (0, 0, 0.34), col, 0x2a141a, seed=7),
    ]
    core = [
        ml.make_icosphere("mp_cr", 0.24, (0, -0.18, 0.36), col, 0xff6218, scale=(1.1, 0.6, 0.9), subdiv=1),
    ]
    ml.tag_part(body, role="body", piv=(0, 0, 0.34), outline=0.036)
    ml.tag_part(core, role="core", piv=(0, 0, 0.34), em=True, outline=0.0)
    return col


# ===========================================================================
# 4. snake_head & snake_seg — Cartoony Sculpted Snake (faces -Z Three.js = +Y Blender)
# ===========================================================================
def build_snake_head():
    col = _clean_col("snake_head")
    GR = 0x4ec048
    GR_DK = 0x2e8c30
    BELLY = 0xb8e878
    TONG = 0xec3258

    objs = [
        ml.make_taper_box("sn_hd", 0.42, 0.48, 0.32, 0.44, 0.28, (0, 0.02, 0.02), col, GR, bevel=0.06, segs=2),
        ml.make_box("sn_bl", (0.36, 0.40, 0.08), (0, 0.02, -0.12), col, BELLY, bevel=0.02),
        ml.make_icosphere("sn_eL", 0.072, (-0.14, 0.14, 0.13), col, 0xf8f4d8, subdiv=1),
        ml.make_icosphere("sn_eR", 0.072, ( 0.14, 0.14, 0.13), col, 0xf8f4d8, subdiv=1),
        ml.make_icosphere("sn_pL", 0.038, (-0.15, 0.19, 0.14), col, 0x16141e, subdiv=1),
        ml.make_icosphere("sn_pR", 0.038, ( 0.15, 0.19, 0.14), col, 0x16141e, subdiv=1),
        ml.make_box("sn_st", (0.14, 0.28, 0.04), (0, -0.04, 0.16), col, GR_DK, bevel=0.01),
    ]
    ml.tag_part(objs, role="static", piv=(0, 0, 0), outline=0.028)
    tongue = [
        ml.make_box("sn_tg", (0.055, 0.22, 0.026), (0, 0.34, -0.02), col, TONG, bevel=0.005),
        ml.make_box("sn_fL", (0.032, 0.10, 0.024), (-0.04, 0.46, -0.02), col, TONG, rot=(0, 0, 0.45), bevel=0.005),
        ml.make_box("sn_fR", (0.032, 0.10, 0.024), ( 0.04, 0.46, -0.02), col, TONG, rot=(0, 0, -0.45), bevel=0.005),
    ]
    ml.tag_part(tongue, role="tongue", piv=(0, 0.23, -0.02), outline=0.028)
    ml.apply_viewport_materials(col)
    return col


def build_snake_seg():
    col = _clean_col("snake_seg")
    objs = [
        ml.make_taper_box("ss_bd", 0.36, 0.44, 0.34, 0.42, 0.30, (0, 0, 0), col, 0xffffff, bevel=0.065, segs=2),
        ml.make_box("ss_bl", (0.30, 0.38, 0.07), (0, 0, -0.14), col, 0xb8e878, bevel=0.018),
    ]
    ml.tag_part(objs[:1], role="tint", piv=(0, 0, 0), outline=0.026)
    ml.tag_part(objs[1:], role="static", piv=(0, 0, 0), outline=0.0)
    return col


# ===========================================================================
# 5. SCULPTED TINTABLE ARMOR SUITE (all 8 tiers: Iron..Dragon..Purgatory!)
#    Faces -Z Three.js (+Y Blender), centered on each Dan/Bot bone pivot!
# ===========================================================================
def build_armor_helm():
    col = _clean_col("armor_helm")
    # Classic cartoony knight helmet shell with brow visor & nose guard (centered at head origin)
    objs = [
        ml.make_box("ah_top", (0.58, 0.58, 0.24), (0, 0, 0.20), col, 0xffffff, bevel=0.05),
        ml.make_box("ah_bck", (0.58, 0.22, 0.44), (0, -0.18, 0.06), col, 0xffffff, bevel=0.04),
        ml.make_box("ah_sL",  (0.10, 0.48, 0.40), (-0.26, -0.04, 0.05), col, 0xffffff, bevel=0.025),
        ml.make_box("ah_sR",  (0.10, 0.48, 0.40), ( 0.26, -0.04, 0.05), col, 0xffffff, bevel=0.025),
        ml.make_box("ah_vis", (0.56, 0.14, 0.09), (0, 0.28, 0.16), col, 0xffffff, bevel=0.02),
        ml.make_box("ah_nos", (0.09, 0.08, 0.20), (0, 0.29, 0.06), col, 0xffffff, bevel=0.018),
    ]
    ml.tag_part(objs, role="tint", piv=(0, 0, 0), outline=0.03)
    return col


def build_armor_helm_dragon():
    col = _clean_col("armor_helm_dragon")
    # Hero Dragon Helmet with twin curved horns & glowing magenta visor crest!
    base = [
        ml.make_box("ad_top", (0.58, 0.58, 0.24), (0, 0, 0.20), col, 0xffffff, bevel=0.05),
        ml.make_box("ad_bck", (0.58, 0.22, 0.44), (0, -0.18, 0.06), col, 0xffffff, bevel=0.04),
        ml.make_box("ad_sL",  (0.10, 0.48, 0.40), (-0.26, -0.04, 0.05), col, 0xffffff, bevel=0.025),
        ml.make_box("ad_sR",  (0.10, 0.48, 0.40), ( 0.26, -0.04, 0.05), col, 0xffffff, bevel=0.025),
        ml.make_box("ad_vis", (0.56, 0.14, 0.09), (0, 0.28, 0.16), col, 0xffffff, bevel=0.02),
    ]
    horns = []
    for s in (-1, 1):
        horns.append(ml.make_cylinder(f"ad_h1{s}", 0.072, 0.052, 0.24, 8, (s * 0.30, -0.02, 0.34), col, 0x26142e, rot=(0.22, s * 0.55, 0)))
        horns.append(ml.make_cylinder(f"ad_h2{s}", 0.052, 0.016, 0.24, 8, (s * 0.36,  0.04, 0.52), col, 0x26142e, rot=(-0.30, s * 0.12, 0)))
    gem = [
        ml.make_icosphere("ad_gm", 0.07, (0, 0.31, 0.18), col, 0xff4fd8, scale=(0.8, 0.5, 1.3), subdiv=1),
    ]
    ml.tag_part(base, role="tint", piv=(0, 0, 0), outline=0.03)
    ml.tag_part(horns, role="static", piv=(0, 0, 0), outline=0.024)
    ml.tag_part(gem, role="em", piv=(0, 0, 0), em=True, outline=0.0)
    return col


def build_armor_chest():
    col = _clean_col("armor_chest")
    # Sculpted cuirass + chunky pauldrons + belt buckle (centered at torso origin y=1.0)
    plate = [
        ml.make_taper_box("ac_bd", 0.56, 0.34, 0.62, 0.38, 0.68, (0, 0, 0.02), col, 0xffffff, bevel=0.045),
        ml.make_icosphere("ac_pL", 0.17, (-0.37, 0, 0.26), col, 0xffffff, scale=(1.05, 1.1, 0.85), subdiv=2),
        ml.make_icosphere("ac_pR", 0.17, ( 0.37, 0, 0.26), col, 0xffffff, scale=(1.05, 1.1, 0.85), subdiv=2),
    ]
    trim = [
        ml.make_box("ac_blt", (0.60, 0.38, 0.10), (0, 0, -0.26), col, 0x26222c, bevel=0.018),
        ml.make_box("ac_bkl", (0.14, 0.05, 0.12), (0, 0.19, -0.26), col, 0xf2c832, bevel=0.012),
    ]
    ml.tag_part(plate, role="tint", piv=(0, 0, 0), outline=0.032)
    ml.tag_part(trim, role="static", piv=(0, 0, 0), outline=0.022)
    return col


def build_armor_leg():
    col = _clean_col("armor_leg")
    # Sculpted greave + knee guard (centered at hip pivot, hangs down to -0.44)
    objs = [
        ml.make_taper_box("al_sh", 0.25, 0.26, 0.27, 0.28, 0.42, (0, 0, -0.22), col, 0xffffff, bevel=0.035),
        ml.make_box("al_kn", (0.24, 0.08, 0.14), (0, 0.13, -0.34), col, 0xffffff, bevel=0.02),
    ]
    ml.tag_part(objs, role="tint", piv=(0, 0, 0), outline=0.026)
    return col


def build_armor_boot():
    col = _clean_col("armor_boot")
    # Armored sabaton boot (centered at hip pivot, sits at foot z=-0.56)
    objs = [
        ml.make_box("ab_ft", (0.27, 0.34, 0.18), (0, 0.04, -0.56), col, 0xffffff, bevel=0.035),
        ml.make_box("ab_cf", (0.29, 0.29, 0.07), (0, 0.0, -0.46), col, 0xffffff, bevel=0.02),
    ]
    ml.tag_part(objs, role="tint", piv=(0, 0, 0), outline=0.026)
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

    batch10 = [
        ("demon",             build_demon,             '+Z', 0x100408, 0.065, 2.10),
        ("mgeye",             build_mgeye,             '+Z', 0x24080e, 0.034, 0.38),
        ("mgpart",            build_mgpart,            '+Z', 0x1c0a0e, 0.036, 0.36),
        ("snake_head",        build_snake_head,        '-Z', 0x122a14, 0.028, 0.30),
        ("snake_seg",         build_snake_seg,         '-Z', 0x122a14, 0.026, 0.26),
        ("armor_helm",        build_armor_helm,        '-Z', 0x16141e, 0.030, 0.32),
        ("armor_helm_dragon", build_armor_helm_dragon, '-Z', 0x1e0e26, 0.030, 0.34),
        ("armor_chest",       build_armor_chest,       '-Z', 0x16141e, 0.032, 0.36),
        ("armor_leg",         build_armor_leg,         '-Z', 0x16141e, 0.026, 0.22),
        ("armor_boot",        build_armor_boot,        '-Z', 0x16141e, 0.026, 0.22),
    ]

    for key, fn, face_dir, ink, ol, sr in batch10:
        col = fn()
        bpy.context.view_layer.update()
        entry = ml.export_model(col, face_dir=face_dir, ink=ink, outline=ol, shadow_r=sr)
        data[key] = entry
        print(f"  exported {key:18s}: {entry['tris']:5d} tris, {len(entry['parts']):2d} parts")
        az = 145 if face_dir == '+Z' else 35
        ml.render_collection_preview(col, os.path.join(OUT_RENDERS, f"b10_{key}.png"), cam_dist=None, az_deg=az, el_deg=18, res=(512, 512))
        if key == "demon":
            # Extra Hero Boss turnaround views (front-left, rear-3/4 showing Strata & Bedrock tail!)
            ml.render_collection_preview(col, os.path.join(OUT_RENDERS, "b10_demon_rear.png"), cam_dist=None, az_deg=-35, el_deg=22, res=(512, 512))

    for c in bpy.data.collections:
        c.hide_render = False
    bpy.ops.wm.save_as_mainfile(filepath=OUT_BLEND)

    total_tris = sum(v["tris"] for v in data.values())
    payload = json.dumps(data, separators=(',', ':'))
    header = (
        "/* ---- PART 58: v7_blender_data.js ---- */\n"
        "/* Generated by build_bosses_hero + b3..b10 (Blender 3.6.23). Do not edit by hand. */\n"
        f"/* {len(data)} sculpted cartoony models (ALL 10 HERO BOSSES + PURGATORY CAST/GEAR/PROPS + MOBS + PLAYER/BOTS + ARMOR + VEHICLES + ALL CORE ITEMS/TOOLS/WEAPONS/GADGETS/HATS), {total_tris} tris total. */\n"
        "const VO_BL_DATA = "
    )
    with open(OUT_JS, 'w', encoding='utf-8') as f:
        f.write(header + payload + ";\n")
    size_kb = os.path.getsize(OUT_JS) / 1024
    print(f"WROTE {OUT_JS} ({size_kb:.1f} KB, {total_tris} tris across {len(data)} models)")


if __name__ == "__main__":
    main()
