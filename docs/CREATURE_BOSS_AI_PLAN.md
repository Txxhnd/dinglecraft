# Dinglecraft creature and boss AI and animation remaster

Proposed implementation order. The goal is for players to recognize a creature by how it moves, predict danger from its actions and learn a reliable response. Keep health, damage, drops and progression fixed during the first pass so playtests isolate changes in behavior. Coordinate visible cues with the [model repair plan](CREATURE_BOSS_REPAIR_PLAN.md).

## 1. Record what every creature does today

- [ ] Enumerate the loaded `MOBT` and `PREG.brain` keys, then trace scripted spawns and encounter props. For each key record its owner, spawn route, target rules, movement, signature action, interruption rules and cleanup. Mark passive props separately. Treat AI players as participants in these tests.
- [ ] Run `npm run test:quick` and record existing failures. Save repeatable encounters with the same seed, equipment, positions and terrain. Include an open field, a doorway, stairs, a wall built during pursuit, water, a cliff, a crowded pen and each boss arena.
- [ ] Record time stuck, target switches, attacks through cover, hits without warning, encounter duration and 95th percentile frame time on the same device. Capture short clips from the player's view.

**Pass when** every registered type maps to a scenario or a documented reason it has no independent decisions. Use this list to catch variants missing from the art gallery.

### Audit every animation alongside its behavior

- [ ] Start with the [58 reviewed entries](../creature-boss-review.html) and reconcile them with the live roster. Include summoned variants, transformations, mounts, body parts and props. Use the previous repairs as a baseline. Reproduce suspected defects in live play before changing working rigs.
- [ ] For each actor and supported rig, record the action, trigger, expected visible motion, gameplay event, exit pose and result. Mark intentional stillness and unsupported actions explicitly. Save a before clip for each failure with a repeatable trigger.
- [ ] Cover spawn, idle, gaze, turn, start, walk, run, stop, reverse, jump, fall, land, swimming, flight, interactions, attacks, hit reactions, knockback, status effects, phase changes, death and despawn where applicable. Include transitions between actions.

## 2. Prove the shared changes with a zombie and skeleton

Start in [updateMob](../src/entities/p05d_mobs.js). Keep the existing specialized dispatch for Purgatory, Malgorath, living blocks, snakes and flight.

- [ ] Separate target eligibility from visibility. Check the actual candidate in `mobSees` and trace `mobBotTarget` callers. Preserve creative, nuclear, daylight, dimension and faction exceptions. Keep a valid target through small distance changes.
- [ ] Give the zombie a short search at the last seen position. Walk behind a wall, change direction unseen and verify it searches the old spot before disengaging. Have the skeleton hold fire until it has a clear shot.
- [ ] Try direct movement first. Check body clearance, footing and drops. If blocked, try a short detour, then a bounded local route only for reproducible failures. Invalidate blocked steps after edits. Stop retrying unreachable goals and stagger expensive checks across mobs.
- [ ] Separate warning, committed aim, impact and recovery. Recheck reach and obstruction at impact. A target dying during a swing must never transfer that hit to a bystander. Keep movement and collision smooth between decisions.

**Pass when** both mobs traverse a reachable doorway, give up at a sealed wall and respond to a reopened route. Repeat with a bot closer than the player, two crossing targets and a slow frame spanning impact. Each swing resolves at most once.

### Pilot progress

- [x] Add a 0.3-second zombie wind-up and a 0.5-second skeleton draw. Cancel if the selected target changes, leaves range or disappears behind cover. Deduct wind-up time from the following cooldown.
- [x] Keep retreating skeletons facing their target and reverse the stride. Test cover, single impact, arm recovery and backstepping in `tests/core/regression.mjs`.
- [ ] Verify target switching with live bots, inspect both rigs in motion and complete the search and routing tests above.

The baseline quick gate stopped at `r_build.js` with four failures involving the release record and Hyperreal assets. The pilot compatibility build passed 16 regression checks and the visual suite passed 392 checks.

### Fix shared animation before tuning individual creatures

1. Trace each action from the gameplay tick to the visible mesh. Check [voAnimMob](../src/visuals/v1_rig.js), the p05d and p19 callers, the Blender loader and the showcase separately. Check for skipped updates, double updates and multiple writers overwriting the same joint. Preserve specialized puppet and Malgorath poses.
2. Compare the resting pose with the moving pose on default and fallback models. Verify pivots, forward axes, mirrored limbs, authored scales and attachments. Fix missing controls in the owning builder or loader. Follow the model repair plan for regeneration.
3. Match grounded stride to distance actually traveled. Blend starts, stops and turns. Keep feet planted during blocked movement and avoid a running cycle during knockback. Check stairs, slopes, abrupt reversals and landings from the side.
4. Use the gameplay action clock for anticipation, contact, follow-through and recovery. Verify the zombie hand reaches the target on the damage frame and the skeleton releases at projectile spawn. Compare a hit, a miss and an interrupted attack. Keep damage in gameplay code.
5. Define which poses can overlap. Keep blinking and breathing subtle during aim. Prevent recoil from hiding a committed strike. Clear temporary offsets, stretched limbs, held props and warning effects on cancellation, death or reset. Preserve intentional final poses.

**Pass when** the pilot pair walks, stops, attacks and recovers cleanly in live play. Inspect visible geometry at normal speed and frame by frame. Repeat after a frame hitch and freeze/resume.

### Animation checklist for steps 3–8

Complete the matching row before closing each behavior step. Record results for every individual variant.

| Step | Motion to inspect and repair | Critical comparison |
| --- | --- | --- |
| 3 | Quadruped footfalls, head turns, ears and tails. Alien gestures, blockling contact, snake bends and tongue. Dragon wingbeats, glides, banking and rider placement. | Slow walk into panic, tight turns, apple pickup, mount and dismount. |
| 4 | Zombie reach, skeleton draw and release, spider leg sequence, explosive swelling and reset, Imp and Cherub flutter, dragon jaw and fire origin. | Strafe while aiming, cancel a fuse, miss a rush and fire while turning. |
| 5 | Warden shoulder and weapon arc, Titan rock release and slam, King jaw and tail, Infernis rush and braking, Valkyra wing and spear alignment. | Compare the announced area, visible contact and actual hit from front and side. Check phase entry and defeat. |
| 6 | Puppet eyes, strings, grabs, possession, rat split scale, animal tethers, performances, gestures and seated poses. | Interrupt a routine, return to idle and repeat. Check held items and intentionally limp or blank actors. |
| 7 | Demolitionist plunger and satchel, Pig gloves and rolling actors, Frog sac and tongue, Stagehand fingers and broom contact. | Review each warning through release in the p4 encounter handlers. Check caught and escaping bodies for snapping or clipping. |
| 8 | Malgorath gaze, fingers, jaw, knuckle planting, inhale, belly, weak points, adds and cinematic handoffs. | Compare m2 action timing with m3_d_anim.js and m3_g_adds.js. Check arena contact, camera changes and round resets. |

## 3. Refine peaceful and interactive creatures

- [ ] **Pig, cow, sheep and hellhog** — give pigs short exploratory turns, cows wider routes and sheep loose grouping. Let hellhogs choose safe local footing. Test crowd separation, fleeing from a hit and settling after the threat leaves.
- [ ] **Aliens** — follow `alienBrain` in `p13_alien_villages.js`. Make mood changes visible before pursuit. Test neutral interaction, provocation, loss of contact and return to village routines.
- [ ] **Blocklings and snakes** — preserve the individual rules in `p40_living_blocks.js` and `p42_snakes.js`. Test blocked goals and removal of the target mid-turn. Verify apple choice, growth and tail spacing. Check capture and release wherever supported.
- [ ] **Dragons** — in `p19_dragons.js`, separate autonomous turns from rider input. Check obstacle clearance, recovery after a missed pass, dismount and unloaded terrain.

**Pass when** each creature resumes its expected routine after interruption without jitter, duplicated entities or autonomous steering fighting the rider.

## 4. Give each hostile family a recognizable tactic

Apply one row at a time. Test alone, then in mixed groups.

| Family | Proposed behavior | Player test |
| --- | --- | --- |
| Zombie and skeleton | Zombie pressures the front. Skeleton steps sideways for a clear shot and stops retreating at ledges. | Use a doorway to separate them and break the shot. |
| Spider | Approach from an open side and pause after a missed rush. | Sidestep, then test daylight before and during pursuit. |
| Boomer, creep and nuker | Distinguish fuse warnings by sound and pose. Identify the exact point when escape can still cancel each fuse. | Cross each threshold in both directions. Verify one explosion and existing terrain rules in a disposable world. |
| Imp and cherub | Imp makes short raids. Cherub changes approach angle between attacks. | Block the first approach and punish the recovery. |
| Wild dragon | Line up a visible fire pass and turn away before reapproaching. | Dodge across its heading and take shelter under a roof. |

**Pass when** a tester can describe the cue and response for each family. Check that groups leave room to escape and avoid stacking in one position.

## 5. Upgrade the dungeon, overworld and dimension bosses

Test a single move before combining moves. Give each boss an opening demonstration, a harder combination using familiar cues and a reliable recovery window. Advance difficulty through timing and positioning first.

- [ ] **Dungeon Warden** (`boss`, p16) — guard the hall, commit to a heavy strike and expose a flank on a miss. Test doorway baiting and return after disengagement.
- [ ] **Stone Titan** (p23) — resolve target selection before `titanExtra`, which currently uses player coordinates before generic bot selection. Alternate a visible boulder wind-up at range with a close slam. Cross ranges during wind-up and verify the Titan keeps its announced aim.
- [ ] **Dragon King** (p19 and p23) — separate royal attack selection from ordinary flight. Chain a sweeping pass into a low recovery near the roost. Check that ground players get an attack opportunity.
- [ ] **Infernis** (p37) — telegraph a direct rush, then commit and recover at the first obstruction. Test pillar baiting and fortress boundaries.
- [ ] **Valkyra** (p37 and p19) — use the existing flight route for a hover, marked dive and climb. Test lateral dodges, platform edges and return from below the island.

**Pass when** each encounter can be won with equipment available at that stage. Test retreat, death, re-entry and victory. Confirm spawn locks, boss bars and rewards resolve once.

## 6. Refine the Purgatory cast

Work through `src/purgatory/p3_mobs.js`, `p3_npcs.js` and `p3_spawn.js` under normal and docile rules.

- [ ] **Blank, Hollow, Hands and Possessed Hollow** — make approach, claim and possession distinct. Interrupt each transition and verify a second Hand cannot claim the same body.
- [ ] **Felt Dan, Comic, Rubber Hen, Pelican and Drummer** — isolate each signature action, cue its start and give it room to finish. Test overlapping performances, target loss and offscreen cleanup.
- [ ] **Lab Rat Clone variants, Yeti and Daredevil** — spread split offspring into free space, give the Yeti a readable commitment and keep the Daredevil on its announced trajectory. Test cramped rooms and simultaneous kills.
- [ ] **Thieving Frog and Chorus Pig** — show intent before theft or group response. Check item ownership, tether limits and release on removal.
- [ ] **Cook, Professor, Lab Rat, Old Goat, Older Goat and Weatherman** — verify interaction priority, paired dialogue, interruptions and return to assigned positions. Leave scripted pauses intact.
- [ ] Trace `pgcharge`, `pgfly` and `pgtrans` through their item handlers. Check activation, collision and expiry separately from ambient spawns.

**Pass when** interruptions leave no stranded claims, restraints, duplicate items or blocked dialogue. Repeat with a bot present.

## 7. Rehearse Purgatory encounters phase by phase

- [ ] **Demolitionist** — make station choice readable before the plunge. Trace the spark to the actual plate group. Test cord changes, the Foam Bat and interruption during station travel.
- [ ] **The Pig** — announce lane changes before landings. Replay piglet catches, rolling hogs, Hero Hog blocks and Pork Bombs together. Verify a reachable escape route through each sequence.
- [ ] **The Frog** — align the pink line with the first collision. Test cover, cutting free, swallowing and release when a phase ends mid-grab.
- [ ] **The Strike** — rehearse the exit route against the broom and Stagehand. Check warning shadows, near misses, lift, carry and release for player and bot.

**Pass when** each phase works in isolation and in a full run. Force a transition during each dangerous action. Remove obsolete hazards and restore control on every exit.

## 8. Refine Malgorath as one continuous fight

Use `src/malgorath/m2_core.js`, `m2_r1.js` through `m2_r3.js` and `m2_adds.js`. The `demon` registration in p24 points to this encounter.

- [ ] **The Table** — distinguish slap from scoop before commitment. Verify the hand-eye opening, ride, tongue response and return to the arena.
- [ ] **The Plate** — align the red drool with the lunge corridor. Bait a bedrock collision and verify the punish window. Repeat after trenches change the available routes.
- [ ] **The Maw** — make inhale direction and safe cover legible. Test bracing, swallowing, belly escape and the hand sequence with broken cover.
- [ ] **Husks, bloats, morsels, eyes and body parts** — check target ownership, wave timing and vulnerability. Prevent lingering attacks during scenes. Test bot recovery and clear attachments on death or reset.

**Pass when** a continuous run and a retry in each round preserve progression, release captured actors and issue final rewards once.

## 9. Verify and roll out in small batches

- [ ] Extend the visual checks in `tests/visuals` and encounter tests with repeatable pose samples at rest, anticipation, contact and recovery. Assert visible mesh movement, attachment alignment and reset after repeated cycles. Verify canceled actions leave no delayed effect.
- [ ] Compare before and after clips at 30, 60 and 120 FPS where supported, plus a simulated slow frame. Check motion speed, foot sliding, clipping, pose pops and cue timing at gameplay distance and close up. Measure animation cost separately and again with AI and physics active.
- [ ] Add a regression for each reproduced failure before fixing it. Use `tests/core/regression.mjs`, the Purgatory suites and `tests/malgorath/m2_fight.js`. Check both sides of range and timing boundaries.
- [ ] Replay the baseline after each family. Include freeze and resume, save and reload where supported, dimension changes, chunk unload and low frame rates. Compare crowded-scene frame times against repeated baseline runs. Investigate regressions outside normal run-to-run variation.
- [ ] Have a fresh tester explain each boss warning, dodge and opening after a defeat. Fix misleading cues before tuning damage. Record results beside the roster, including unresolved cases.
- [ ] Run `npm run test:regression`, `npm run test:quick` and finally `npm test`. Smoke-test the built HTML. Keep each family independently revertible.

**Done when** every roster entry has recorded behavior and animation results for each supported rig, every boss has a verified win and reset, and no new test failures or unexplained performance regressions remain.
