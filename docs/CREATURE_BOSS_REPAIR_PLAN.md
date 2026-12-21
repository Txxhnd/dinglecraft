# Dinglecraft creature and boss repair plan

See the [final comparison and motion review](../creature-boss-review.html) for all 58 entries.

Use the [illustrated audit](../creature-boss-audit.html) as the before gallery and per-model checklist. Work through the steps in order. Keep gameplay changes out of the art pass. A mismatch with an existing attack is a reason to check the model first.

## 1. Establish a baseline

The original archive and extracted copy were retained. The archive SHA-256 matched its Phase 1 record on 22 December. The original quick run stopped at the four build checks listed below.

- [x] Record the current working changes. Copy the working tree, including local edits and ignored Blender outputs, to a scratch workspace. Preserve the original blend, renders, generated data and playable build together.
- [x] Run `npm run test:quick` there and record existing failures. Capture the reported issues in the default Blender path at normal camera distance and close up. Record the active rig so an alternate high-resolution or procedural model cannot mask a failure.
- [x] Save the current 175 asset keys and the 58 reviewed keys. Record each reviewed asset’s triangle count, bounds, facing, roles and pivots. Keep identical lighting and poses for comparisons.

**Pass when** the original build is recoverable and every reported problem is marked reproduced, source-only, intentional or still unverified.

## 2. Make model regeneration safe

- [x] Inspect the owning builder before running it. Some scripts rewrite earlier batches. Batch 11 reads the existing blend and JS, then replaces its own entries. Running it alone will not regenerate earlier creatures.
- [x] In the scratch copy, reproduce one unchanged collection using its builder and `tools/blender/dc_meshlib.py`. Compare decoded geometry, palette, pivots and flags. Resolve differences from manual Blender edits before proceeding. Never hand-edit the generated base64 in `src/visuals/v7_blender_data.js`.
- [x] Add a small decoded-data check to the regression suite. Validate indices, palette references, finite coordinates and required roles. Count zero-area triangles after rounding to 0.001 units. Initially flag increases over the baseline. Require zero for repaired assets.
- [x] Regenerate only affected collections and exports after each step. Compare untouched entries and preserve the full key set. Keep model, loader and test changes together for each fix.

**Pass when** a trial export preserves all unrelated assets and the checker reproduces the audited 1,048 collapsed triangles across 13 assets.

### Phase 2 verification

The saved Blender 3.6.23 file matched all 175 game entries before and after the Stagehand rebuild in memory. The regression check reads the source export directly. Its per-model limits cover 1,048 collapsed triangles across 13 reviewed assets and 268 across 12 other assets. Remove each allowance when the corresponding asset is repaired. Update required roles only alongside intentional rig changes.

Run from the repository root with the saved blend available. The Blender test never saves the scene. It also checks that out-of-range coordinates and oversized parts fail before data is lost.

```sh
npm run test:regression
/Applications/Blender.app/Contents/MacOS/Blender -b -Y --python-exit-code 1 -P tests/visuals/blender_roundtrip.py
```

## 3. Restore the Stagehand grab first

- [x] Trace `pgshand` through `src/entities/p05d_mobs.js`, `src/visuals/v7_blender_loader.js` and `src/purgatory/p4_strike.js`. Temporarily use the existing procedural hand if the rigid model ships before its replacement is ready.
- [x] Rebuild the hand in `tools/blender/build_completion_b11.py` around the existing horizontal palm, wrist and finger positions. Match the six-unit palm width and align the palm with the 2.6-unit catch radius. Preserve the gameplay radius.
- [x] Give the palm, four fingers and individual bandages separate roles. Return the palm and four finger records with the `f` and `bd` controls the strike code reads. Route the model through the prop loader before the generic cast loader.
- [x] Extend `tests/purgatory/p4_boss.js` and `tests/purgatory/p4_smoke.js` to check visible finger geometry, grip rotation and bandage counts. Verify the Blender route is active after removing any temporary fallback.

**Pass when** the warning, slam, lift, carry and release line up with the player and a bot. Check misses just outside the catch radius and zero through four bandages.

### Phase 3 verification

The [Stagehand preview](../out/blender/renders/b11_pgshand.png) shows all four wraps. In game, the prop loader supplies nine groups. The fingers start at 0.1 radians, bend to 0.26 at impact and reach 0.9 as the hand lifts. The existing shadow timing and catch radius are unchanged.

The Strike suite passed 39 checks with one unrelated skip. A separate headless check exercised zero through four wraps, lift, carry and release with a simulated bot body. Tests along four directions for both player and bot bodies confirmed catches at 2.59 units and misses at 2.60 and 2.61. Only pgshand changed among the 175 exports. The broader boss test reported the same Demolitionist Foam Bat failure before and after the change.

## 4. Correct snake direction and tongue motion

- [x] In `build_finale_b10.py`, split the forked tongue from the static head and pivot it at the mouth.
- [x] In `src/visuals/v2a_mobs_core.js`, put the half-turn on a child of the heading group. Keep `snakehead` under the control of `src/entities/p42_snakes.js`. Bind `snaketongue` to the visible tongue geometry.
- [x] Add a regression check for all four cardinal directions. Compare the nose direction with velocity and verify the tongue changes length and visibility without moving the head. Follow the segment creation path before deciding whether to use `snake_seg`.

**Pass when** the snake travels nose-first, turns toward apples, grows correctly and visibly flicks its tongue.

### Phase 4 verification

The [snake head](../out/blender/renders/b10_snake_head.png) now has separate head and tongue geometry. Narrower fork bevels eliminated all 32 collapsed triangles without changing the 408-triangle total. All 174 other exports matched. The reviewed assets now have 1,016 collapsed triangles remaining.

The real Three.js regression spawns a snake and an apple, checks the mouth against all four travel directions, and verifies hiding, retraction, extension, eating and growth. The existing procedural segments retain their original size, coloring and trail spacing. The standalone snake_seg export remains unused.

## 5. Restore missing animation controls

- [x] **Big Pig.** Separate both gloves in `build_bosses_adds_b5.py`. Parent visible glove meshes and the warning marker to the groups animated by `p4_bigpig.js`. Check the full chop cycle.
- [x] **Purgatory cast.** Compare the eye records in `p3_rig.js` with `pmEyes`. Export movable pupils where required and populate the loader’s eye array. Preserve intentionally blank faces, Hollow poses, rat scales and the headliners’ existing live eyes. Extend `tests/purgatory/p3_smoke.js` to assert a pupil actually moves and locks before a hit.
- [x] **Core mobs.** Restore blinking and brow motion where the original rig used them. Restore Imp and Cherub wing beats using the existing procedural timing in `v2b_mobs_boss.js`. Keep dragon and Valkyra wing controls separate.
- [x] **Boss poses.** Verify Valkyra’s spear strike, dragon jaw opening, tail movement, rage transitions and recovery. Confirm the regular dragon’s intended phase behavior before changing its rage tags. Check the Bomber’s plunger and satchel, the Frog’s sac and the Big Pig’s marker during attacks.

**Pass when** animations move visible vertices, cues precede damage and every pose resets correctly. Test the default and alternate rigs separately.

### Phase 5 verification

Changed 33 exports and verified all 175 against the saved scene. Seventeen models now blink, 15 Purgatory models have moving pupils, and Big Pig has two glove controls. The Blanks reuse the puppet eye builder and the original 30% distribution. The grab warning follows the right glove. The Frog’s throat sac scales from its authored dimensions.

The Imp and Cherub flutter independently of dragon flight. Valkyra’s spear follows the existing contact cooldown. Dragon jaws, tails, pulse recovery, Bomber props and Frog inflation were checked headlessly. The regular dragon retains its original behavior without the King’s mesh pulse.

The 15 regression checks and 384 visual checks passed. Purgatory passed 166 checks on rerun after an intermittent hen proximity failure. The boss suite passed 133 checks with the pre-existing Foam Bat failure. Live encounter review remains for Phase 9.

## 6. Repair geometry at the source

- [x] Compare source and decoded triangle areas. Fix undersized bevels, repeated points and thin faces in the builders. In `dc_meshlib.py`, check each triangle after quantization and before appending indices. Report the collection and role for every collapse. Rebuild any lost visible feature before filtering residual zero-area faces.
- [x] Work down the measured list. Start with Cook 448, Felt Dan 148, display Malgorath 136, Professor 60 and Husk 48. Continue with Big Pig, Twin, Daredevil, Purgatory Pig and snake head at 32 each, then Big Frog, Morsel and Comic at 16 each.
- [x] Inspect both sides of the affected features with backface culling and outlines enabled. Check for holes, missing teeth, broken highlights and inverted faces. Keep the arena Malgorath rig separate from the figurine and showcase proxy.

**Pass when** all 58 reviewed exports have zero collapsed triangles and no intended detail is lost.

Narrower bevels on 57 pieces across 12 models repaired the remaining 1,016 collapsed triangles without deleting faces. Phase 4 had already repaired the snake head. All 58 reviewed exports now have zero collapses. The other 163 exports stayed unchanged, including 268 collapsed triangles in 12 assets outside this review.

All 57 repaired solids passed closure and winding checks after rounding. Front and rear previews with backface culling and outlines retained the teeth and other small details. Only the display version of Malgorath changed. Live encounter review remains for Phase 9.

Blender matched all 175 exports. A thin box test verified that the exporter reports eight collapsed triangles with the collection, role and object name. All 15 regression checks and 384 static visual checks passed.

## 7. Fix attachments and ground contact

- [x] Start with the skeleton neck and bow, Husk neck, Big Frog ankles, Big Pig neck, Infernis claws, Twin shoulders, Comic microphone and Weather chart. Seat each part against its parent and align its pivot.
- [x] Inspect Valkyra’s shield, Warden’s cape, spider eyes, other flagged shoulders, puppet limbs, wings, jaw details and Malgorath ornaments from the audit. Check extreme poses. Preserve deliberate floating halos, ghost features and puppet separations.
- [x] Check Titan, Spider, Creep, Nuker, Snail and puppet rods on level ground, slopes and stairs. Account for runtime placement and bobbing before changing origins. Inspect elbow, finger and tongue targets at their edges.
- [x] Trace the Blockling shoe and snake segment consumers. Record unused exports separately. Avoid removing them without checking alternate builds.

**Pass when** intended joints stay connected during movement, planted feet meet terrain, and visual targets agree with actual hits.

### Phase 7 verification

Rebuilt 29 models and left 146 exports unchanged. All 175 matched the saved Blender scene and all 58 reviewed models retained zero collapsed triangles. The repaired attachments intersect their parent assemblies at rest. Pose checks included raised weapons, open jaws, the hen’s neck and wings, the lying Hollow and the display Malgorath. Halos, ghost features and the Possessed Hollow’s separate mitts remain intentional.

Titan, Spider, Creep and Nuker kept the lowest foot within 0.001 units of the collision floor through a 36-frame stride. The snail stops bobbing on contact. The puppet rods clear the resting floor. All 72 headless placement cases passed across level blocks, gradual voxel slopes and stairs. This checks support at the entity floor. Individual legs can still overhang a ledge.

The game’s targeting rays hit the elbow, finger and tongue tip just inside their visible extents and missed beyond the hitboxes. The resized elbow and finger fit the existing collision heights. The tongue tip already fit. Collision rules stayed unchanged.

The current game builds Blockling feet in `voBlocklingMesh` and snake segments in `snakeBrain`. No gameplay calls to `blockling_foot` or `snake_seg` were found. Both exports remain available.

The workspace and scratch bundles matched. All 15 regression, 389 static visual and 166 Purgatory smoke checks passed. The boss suite passed 133 checks and reproduced the existing Foam Bat reflection failure. Live review remains for Phase 9.

## 8. Polish silhouettes after the functional fixes

- [x] Compare both dragons in silhouette, then both barrel enemies, Zombie and Boomer, the goats and the rat variants. Adjust crown, posture, fuse, warning shapes and major proportions before adding detail.
- [x] Check the Warden’s hammer, Infernis’s blade, Valkyra’s shield and spear, and Titan’s face and core at combat distance. Keep weapons clear of the torso and protect attack readability.
- [x] Review animal feet and ears, spider leg spacing, dark enemy contrast, pale wings, puppet props and small facial details against light and dark terrain. Use the individual audit notes for every remaining asset. Record intentional stylistic choices as retained.

**Pass when** every audit entry has an outcome and the player can distinguish related creatures and attack cues in normal gameplay.

### Phase 8 verification

Reviewed 58 models from the front and at an angle on light and dark backgrounds. Rebuilt 38 models, adding 348 triangles in total. All 137 other exports were unchanged. Blender matched all 175 entries and all reviewed meshes still have zero collapsed triangles.

The pose review covered 28 cases including attacks, the open frog jaw and the shared rat meshes at their runtime scales. The shared puppet jaw now opens downward. The smallest rat's whiskers remain difficult to see. Verify attack readability in live encounters during Phase 9.

All 15 regression checks, 390 visual checks, 167 Purgatory smoke checks and 72 terrain cases passed. The boss run passed 133 checks and reproduced the existing Foam Bat reflection failure. The final workspace build matched the scratch build.

### Outcomes for the 58 audit entries

| Export | Change or retained design |
| --- | --- |
| `dking` | Raised the middle crown point above the surrounding gold points. Staggered the legs under the body. |
| `dragon` | Separated the front and rear feet in front view. Kept the single tail pivot and tucked flight pose. |
| `infernis` | Raised the sword, guard and glowing core together at the grip to clear the belt and recover after each swing. |
| `valkyra` | Turned the shield face toward the player and angled the lance outward. Kept the floating halo. |
| `titan` | Enlarged the head and eyes. Muted the fist lights so the core stands out. |
| `boss` | Rotated the hammer head and glowing band 90° around the shaft so a spiked end leads the downswing. |
| `pig` | Widened the dark hooves while keeping the original gait. |
| `cow` | Added dark nostrils and reduced the udder. Kept the coat markings. |
| `sheep` | Added tilted ears and dark hooves to separate the face and feet from the wool. |
| `spider` | Staggered knee height and foot spread, moved the front leg roots inward and lightened the legs. |
| `mg_jaw` | Kept the exposed orange vein from Phase 7. This is a separate item. |
| `zombie` | Muted the shirt patch to keep attention on the face. |
| `skel` | Kept the repaired spine, bow grip and thin bones. The raised bow can overlap the head at some angles. |
| `boomer` | Widened the belly and glowing stripe to distinguish it from Zombie. |
| `alien` | Kept the collar, antennae and slim legs after the neck and shoulder repairs. |
| `creep` | Staggered the four feet and kept the short fuse and dark hoops. |
| `nuker` | Splayed the arms, lengthened the fuse and enlarged the spark. Added a dark warning mark on the yellow band. |
| `imp` | Bent the wing edges and cut a notch into each trailing edge. Kept the moving wing roots. |
| `hellhog` | Darkened the nostrils so the glowing eyes are distinct. Kept the tusks and dorsal spikes. |
| `cherub` | Shaded the feather layers in two blues against the white robe. |
| `esnail` | Offset the right stalk and eye to separate the eyes in profile. Kept the spiral shell. |
| `ghost` | Kept the floating eyes, scalloped hem and hover height as supernatural features. |
| `pgbomber` | Separated the helmet and chest colors and gave the plunger a wider red handle. |
| `pgbigpig` | Kept the exaggerated belly, boa and moving gloves. The warning marker remains on the striking glove. |
| `pgbigfrog` | Lowered the bow tie to clear more of the inflating sac. Kept the runtime eyes. |
| `mgmorsel` | Enlarged both tooth rows. Kept the rigid stone mouth and short legs. |
| `mghusk` | Lightened the ash and charcoal surfaces and enlarged the orange eyes. |
| `mgbloat` | Enlarged the central bile sac and subdued both side growths. |
| `twin` | Enlarged the pupils and preserved the head tilt. |
| `pgwhat` | Kept the shared Blank and Hollow geometry, occasional crooked eyes and tucked lying pose. Corrected jaw motion. |
| `pgposs` | Spaced the finger legs farther apart and added a felt neck. Kept the separate rod mitts. |
| `pghand` | Kept the finger spread and individual joints after checking the crouched pose. |
| `pgfeltdan` | Kept the button eyes, large fist and fine stitches. The stitches are close-up detail. |
| `pgcomic` | Kept the seated microphone and short rods. The lower jaw now moves down. |
| `pghen` | Kept the short wings and linked neck, head and beak from Phase 7. |
| `pgpelican` | Widened the upper bill, moved the pouch hinge and turned the fish out of the hand silhouette. |
| `pgdrummer` | Splayed the sticks, enlarged their tips and lightened the fur. |
| `pgrat` | Enlarged ears, nose and pen. Darkened the whiskers and separated fur from coat. The smallest clone relies on its ears at distance. |
| `pgyeti` | Broadened the shoulders, hands, brow and face panel. |
| `pgdare` | Widened the red suit stripe and enlarged the chest badge. Kept the pale helmet and suit. |
| `pgfrog` | Moved the tongue base inside the mouth and parented it to the head. Checked the extended strike. |
| `pgpig` | Enlarged and tilted the ears outward to distinguish the puppet from the ordinary pig. |
| `pgcook` | Turned the cleaver outward, moved the hinge and extended the lower jaw under the teeth. |
| `pgprof` | Thickened the round spectacle rims while preserving the beak clearance. |
| `pgoldgoat` | Raised the horns and supported the head with a neck. Kept the high-backed chair. |
| `pgoldergoat` | Added wider hooked horns, a longer beard and a neck. Kept the shared seated pose. |
| `pgweather` | Turned the pointer outward, thickened the shaft, enlarged the tip and moved the beak hinge. |
| `pghog` | Kept the rigid caped pose after seating both arms in Phase 7. |
| `demon` | Lightened the ribs and matching armor on the display proxy only. The arena rig is independent. |
| `mgeye` | Kept the large pupil and trailing strands. The strands still overlap in profile. |
| `mgpart` | Kept the forward orange accent and dark back to indicate facing. |
| `snake_head` | Kept the corrected facing and animated tongue from Phase 4. |
| `snake_seg` | Retained the unused white segment. The live snake builds colored segments procedurally. |
| `pgfinger` | Kept the resized nail and knuckle within the existing target height. |
| `blockling_foot` | Retained the unused shoe. The live Blockling builds its feet procedurally. |
| `pgtip` | Kept the tongue pad inside the existing target bounds. |
| `pgelbow` | Kept the lower cap and crease within the existing target height. |
| `pgshand` | Kept the horizontal palm, curling fingers and individual bandages from Phase 3. |

## 9. Verify and deliver

- [x] After each repair, rebuild the game and run its focused checks. For the final candidate, run the following from the scratch project root.

```sh
npm run build:compat
node tests/purgatory/p3_smoke.js
node tests/purgatory/p4_boss.js
npm test
```

- [x] Recheck all 175 keys and compare unrelated decoded entries. Regenerate the 58 four-view comparisons. Capture representative live gameplay clips for the Stagehand, snake, eye tracking, glove, wing and boss fixes. Check frame time and draw calls in the same crowded scene before and after.
- [x] Review the final diff against the baseline. Transfer only intended changes, preserve existing user edits and retain the backup until the rebuilt game passes. Update the audit with evidence and any remaining exceptions.

**Done when** all critical behaviors pass live checks, automated checks show no new failures, the export checks pass and every unresolved visual issue is explicitly documented.

### Phase 9 verification, 22 December 2026

The [offline review](../creature-boss-review.html) contains the 58 paired front, three-quarter, side and back comparisons and six short motion sequences. Chrome decoded all 116 image strips and played each selection. The unmodified workspace game opened from disk and returned four Stagehand finger controls.

The motion checks used the in-game renderer with scripted targets, animation states and a tracking camera in a seeded world. The Stagehand reached slam, lift and carry. The snake moved forward with tongue extension and retraction. Both Possessed Hollow pupils tracked in both directions. The Big Pig marker flashed during the chop warning, both wing rigs moved and the Warden and Infernis swung their weapons. These controlled checks do not cover entire unscripted encounters.

Blender matched 175 exports. All 117 entries outside the review were unchanged from the original source. Of the 58 reviewed entries, 51 changed in the data. The reviewed triangle count rose from 55,930 to 57,674 and collapsed triangles fell from 1,048 to zero. Twelve unrelated assets retain 268 collapsed triangles. The source, Blender save and game bundle in the workspace matched the scratch candidate.

The original cached build had only 152 keys. A fresh copy of the baseline source reproduced the recorded Phase 1 bundle with 175 keys. Two runs per build used 24 creatures, seed 1337, the same camera and grass platform, and Chrome 131 SwiftShader at 640 × 360. Each run discarded five warm-up frames and timed 30 frames including animation, rendering and synchronous pixel readback. AI and physics were excluded.

| Measure | Original | Repaired |
| --- | ---: | ---: |
| Median frame | 78.6 ms | 80.0 ms |
| 90th percentile | 111.9 ms | 122.5 ms |
| Draw calls | 403 | 439 |
| Triangles drawn | 45,898 | 47,226 |

The extra 36 draw calls are repeatable. The median timing difference is smaller than the variation between runs. Hardware frame rates remain unverified.

The compatibility build passed 15 regression checks. The visual suite passed 390, Purgatory smoke passed 167 and Strike passed 39 with one skip. The boss suite passed 133 and reproduced the baseline Foam Bat reflection failure. The full gate stopped at `r_build.js` after 38 passes and four baseline failures. The latest shipped release is v7.0, two Hyperreal bundle expectations fail and `assets/packed/hr/meta.json` is missing. The remaining gate suites did not run. No release was published.
