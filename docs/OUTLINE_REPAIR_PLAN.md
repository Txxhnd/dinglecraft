# Repair displaced Blender outlines

Start with the black cap above Malgorath’s oak. Use the [projection sheet](outline-projections.png) to prioritize other models. Red includes ordinary borders. Only the oak has a reported in-game screenshot so far.

## 1. Reproduce and isolate the defect

- [x] Open the boss showcase in DINGLECRAFT.html. Approach Malgorath from behind near X −3, Y 45, Z −27. Record camera direction, zoom, quality and pose. Capture the oak and cottage together.
- [x] Hide only the body’s `vo_outline` child, then restore it from the same camera. Keep lighting, auras and materials unchanged. If the cap remains, inspect overlapping geometry and materials before changing outlines.
- [ ] Save front, side and rear views at gameplay distance and close up. Record draw calls and frame time on the same device for later comparison.

**Pass when** toggling one rendering element reliably removes and restores the cap.

## 2. Prove a local repair on the oak

[voAddOutline](../src/visuals/v0_core.js) enlarges a back-facing copy about the mesh origin. [Malgorath’s builder](../tools/blender/build_finale_b10.py) groups the oak with the body at the origin. The [hero loader](../src/visuals/v7_blender_loader.js) applies 85% of the authored 0.068 thickness. At a canopy height of 5.46, scaling alone shifts its center upward by about 0.32 model units.

- [x] If the toggle confirms displacement, separate the foliage into a part with its pivot near the canopy center. Keep it attached to the body through every pose. Verify the hero loader parents the new part correctly. Check the trunk and roof separately.
- [x] Regenerate in a scratch copy following the [model repair workflow](CREATURE_BOSS_REPAIR_PLAN.md). Compare world-space vertices with outlines off. Preserve colors, dimensions, rig controls and unrelated exports.
- [ ] Compare the original and repaired shots with outlines on. Rotate around the tree and inspect the gaps between leaves, trunk, roof and horns.

**Pass when** the dark cap is gone, the foliage retains a narrow border, and the tree stays rooted during movement. Reject changes that hide the issue by disabling all outlines.

## 3. Confirm the remaining candidates

Repeat the same visibility toggle for each row. Record confirmed, normal border or unresolved, with a screenshot and active loader. Check both sides of moving parts.

| Priority | Model keys | Inspect |
| --- | --- | --- |
| First | demon, skel, spider | Cottage, dorsal spikes, rib gaps, bow and walking legs |
| First | tool_pick | Blade tips and handle during a swing |
| Next | esnail, mgmorsel, nuker | Shell, antennae and upper body edges |
| Next | plane, hat_horns | Wings, landing gear and worn horns |

- [ ] Recheck the full export set with each loader’s actual outline multiplier and exclusions. The initial screening used a uniform multiplier. Review unusually asymmetric borders and detached silhouettes in the game before adding repairs.
- [ ] Treat small, even borders as controls. Include one unaffected model from each changed loader in the comparison.

## 4. Choose the smallest fix that covers confirmed cases

- [x] For isolated merged details, repeat the local pivot fix. Keep shoulder, hip and other animation pivots intact.
- [x] If several loaders show the same problem on individual off-center parts, prototype centering only the outline copy. For local bounds center c and scale factor s, offset the copy by (1 − s) × c. Compute once at creation. Compare against the oak pilot. A single bounds center cannot independently center distant pieces of a merged body.
- [x] Adopt the shared change only if it improves confirmed examples without introducing seams, closing gaps or shifting clean borders. Preserve the low-quality off switch, emissive exclusions, material reuse and existing thickness choices.

**Pass when** every confirmed defect has an effective fix and unchanged controls still look correct.

## 5. Verify and ship the playable build

- [x] Add a regression in [the visual suite](../tests/visuals/vo_static.js) for the confirmed failure. Check the canopy’s projected upper and lower outline margins against the accepted pilot. Include a moving limb and the outlines-off setting. Verify the test fails on the original.
- [x] Run `npm run build:compat`, `node tests/visuals/vo_static.js` and `npm run test:quick`. Compare any failures with the recorded release and Hyperreal asset baseline. If exports changed, run the Blender round-trip check in the model repair workflow.
- [ ] Reopen the rebuilt HTML. Repeat the original camera views, inspect animated encounters and equipped items, and compare draw calls and frame time. Record before/after evidence and any unverified cases.

**Done when** the reported cap and all reproduced artifacts are gone, normal outlines remain visible, and there are no new test failures or unexplained performance regressions.

## Execution record, 22 December 2026

[Showcase captures](outline-repair-comparison.png) show rear, side and front views by row. Columns show the original, the original with only the body outline hidden, and the local repair. The restored original reproduced the cap. The frozen showcase used seed 7474, quality 2, zoom 1 and 2, with the camera aimed at (−0.6, 46.9, −23). Camera positions were (−3, 45, −27), (−6, 45, −23) and (0, 45, −17). The comparison uses zoom 2.

The four leaf clusters now share a pivot at Blender coordinates (−1.36, 0.48, 5.46). The first pilot exposed a second black band at the trunk base. The shoulder terrain, trunk and cottage now share a separate pivot at (0, 0.56, 4.40). Both groups follow the torso. Comparing decoded positions plus pivots in millimeters and palette colors matched all 25,704 vertices. All 174 other exports matched. Blender 3.6.23 matched all 175 collections before and after an in-memory rebuild. The saved blend is local to out/blender. The builder and game export are tracked.

Rear draw calls at zoom 1 rose from 958 to 962, one solid and one outline draw per added group. Warm renderer submission times were 13.4 and 12.2 ms respectively. These are individual software WebGL samples. The projection regression failed on the original and passed after repair. Low quality still omits ink.

[Candidate toggles](outline-candidates.png) and [repaired toggles](outline-repaired.png) show two angles, each with ink on then off. The [bounds screen](outline-bounds.csv) covers all 175 keys using runtime meshes. Margins are positive extensions of visible outline bounds beyond colored geometry in model units. Empty margins mean no visible outline. Bounds cannot detect every internal overlap.

| Loader | Finding and action |
| --- | --- |
| Malgorath hero | Confirmed canopy and trunk displacement. Rebuilt local pivots. The fight uses a separate rig. |
| Blender mob and Malgorath add | Centered the body outline on skel, esnail, nuker and mgmorsel. Preserved the moving joints. Spider leg edges and the pig control stayed unchanged. |
| Blender item | Centered only the tinted pick blade. Retained the handle and hat_horns borders. |
| Blender vehicle | Left plane unchanged. The prototype shifted the wing border. |

The comparison used isolated item meshes. A worn helmet, a first-person pick swing and both sides of every moving part still need inspection. No version was released.
