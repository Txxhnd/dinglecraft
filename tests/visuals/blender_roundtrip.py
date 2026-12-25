"""Run with Blender -b -Y --python-exit-code 1 -P tests/visuals/blender_roundtrip.py."""
import json
from pathlib import Path
import sys
import warnings

import bpy

root = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(root / "tools/blender"))
import build_completion_b11 as batch
import build_finale_b10 as finale
import dc_meshlib as ml

bpy.ops.wm.open_mainfile(filepath=batch.OUT_BLEND, use_scripts=False)
source = Path(batch.OUT_JS).read_text(encoding="utf-8")
data = json.loads(source.split("const VO_BL_DATA = ", 1)[1].split(";", 1)[0])


def check_exports():
    assert set(data) == set(bpy.data.collections.keys()), "Blender collection keys changed"
    for key, expected in data.items():
        actual = ml.export_model(bpy.data.collections[key], face_dir=expected["face"],
                                 ink=expected["ink"], shadow_r=expected["sr"])
        assert actual == expected, f"{key} differs from the game export"


check_exports()
warden = bpy.data.collections["boss"].objects
hammer_axis = (warden["wh_spR"].location - warden["wh_spL"].location).normalized()
assert abs(hammer_axis.x) < 0.01, "Hammer ends must follow the shoulder swing in the YZ plane"

# Rebuild only the repaired assets in memory to avoid writing unrelated files.
hand = batch.build_pgshand()
finale.build_demon()
finale.build_snake_head()
bpy.context.view_layer.update()
check_exports()
print(f"Matched {len(data)} exports before and after rebuilding pgshand, demon and snake_head")

obj = hand.objects[0]
obj.location.x += 40
bpy.context.view_layer.update()
try:
    ml.export_model(hand)
except ValueError as exc:
    assert "vertex out of range" in str(exc)
else:
    raise AssertionError("Out-of-range coordinate was silently clamped")

obj.location.x -= 40
ml.make_icosphere("overflow", 1, (0, 0, 0), hand, 0xffffff, subdiv=7)
bpy.context.view_layer.update()
try:
    ml.export_model(hand)
except ValueError as exc:
    assert "exceeds 65535 vertices" in str(exc)
else:
    raise AssertionError("Oversized part was silently truncated")

thin = ml.ensure_collection("packing_test")
obj = ml.make_box("thin", (0.02, 0.02, 0.0002), (0, 0, 0), thin, bevel=0)
ml.tag_part([obj], role="test")
bpy.context.view_layer.update()
with warnings.catch_warnings(record=True) as caught:
    warnings.simplefilter("always")
    ml.export_model(thin)
    assert len(caught) == 1 and "packing_test/test/thin: 8 zero-area triangles" in str(caught[0].message)
