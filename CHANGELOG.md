# DINGLECRAFT changelog

Every release's patch notes, newest first. This file is generated from
`PATCH_LOG` in `src/ui/p28_patch_notes.js` by `npm run changelog`: change the patch notes there, never here.
A version appears once `npm run release` has recorded it in `tests/fixtures/shipped.json`.

<!-- manual -->
> **Release 1.0 (game versions 6.4 to 6.9).** The first public release, and the first one built in this repository. 6.4 was
> the preview: Puppet Purgatory's new cast, the game's own names, models and textures in several other places (old worlds
> load with the new names), a redesigned title screen and a UI Scale setting. 6.5 and 6.6 were cuts of the title panorama.
> 6.7 completes it: game rules on Create New World, a per-world rules editor, Export World in the pause menu, new sliders,
> your own name, menu music, offline play and a few rare finds. 6.8 trims the horror, and 6.9 adds replays (F8) and
> screenshots (F2). Each cut has its own entry below.
>
> **The move into this repository (v6.3, 2026-10-08).** DINGLECRAFT moved out of its old "splice" build pipeline into this
> repository: per-system source files in `src/` and `html/`, the Hyperreal art as individual WebP files in
> `assets/packed/`, and a Node-only build (`npm run build`) and test gate (`npm run gate`). The build reproduced the shipped
> `dinglecraft_v6.3.html` byte for byte (md5 `e0d781ad02350580f027d9452ba67e28`), so nothing about the game changed in
> the move. See `docs/PARITY.md` for the proof.
<!-- /manual -->

<!-- generated from PATCH_LOG: do not edit below this line (up to the next manual block) -->

## Release 1.6 — Creative Inventory & Normal Mapping

*Game version 7.6, unreleased.*

- Organized Creative Inventory: split all Overworld/Nether/Aether and Puppet Purgatory items into 9 categorized tabs (All, Blocks, Nature, Stations, Tools, Combat, Gadgets, Items, Eggs) with curated family ordering, empty-tab hiding per dimension, and automatic fallback for future items.
- Live Cross-Tab Search & Utility Strip: added instant search (press /) across all tabs by item name or category, live match counter, 4 Armor slots, Sort (R), Clear Inv, and Trash (Shift+Click to clear) right inside Creative Inventory.
- Better Creative Controls & Tooltips: Left-click grabs 1 (+1 up to stack max), Right/Middle-click grabs a full stack, Shift+Click sends a full stack to inventory, and hovering + pressing 1-9 copies a full stack straight into that hotbar slot.
- Per-Tile Block Normal Mapping: added a 1024x1024 tangent-space normal + specular gloss atlas generated via tile-wrapped 3x3 Sobel gradients per 32x32 tile, wired into matOp (greedy meshing), matCut (veg sway), and matDec (distance fade + sway) with material-aware relief, Blinn-Phong sun speculars, and 42-92 block distance LOD.
- Triplanar Normal Mapping for Mobs, Items, Armor & Vehicles: added a 4-archetype procedural seamless normal + gloss strip (skin, scale, metal, grain) injected via object-space triplanar shading in voToonify/voMat with live sun direction sync and quality-preset scaling (fancy/balanced/fast/laptop).

## Release 1.5 — Render Engine Tier 1 Optimization

*Game version 7.5, unreleased.*

- 60 Hz Laptop Frame Pacing & WebGL Context Tuning: switched Laptop preset cap from 45 FPS (3:2 pulldown judder on 60 Hz LCDs) to smooth 60 FPS, disabled the unused WebGL stencil buffer (stencil: false), and fixed SHD.rt post-processing to respect RES_SCALE immediately on enable.
- Chunk GPU Bandwidth & CPU Wins: switched chunk index buffers to Uint16Array for all chunks &lt;= 65,535 vertices (-50% index VRAM and fetch bandwidth) and disabled per-frame matrixAutoUpdate on static chunk meshes.
- Zero-Stall 8 Hz Atlas Sub-Uploads: replaced full 4 MB atlasTex.needsUpdate re-uploads in voTickAtlasAnim with targeted 16 KB renderer.copyTextureToTexture sub-region uploads (256x less upload bandwidth).
- Precomputed Vogel Soft Shadows & Throttled Shadow Map Updates: precomputed all 12 rotated Vogel disk PCF taps (eliminating 11x sqrt/sin/cos per pixel), added a fast 4-tap PCF path for Low (512px) shadows, and throttled shadowMap redraws to 30 Hz when the sun target is steady.
- Zero Layout Thrashing HUD: dirty-gated hudLayout() and throttled F3 debug text updates to 4 Hz to eliminate per-frame Forced Synchronous Layout stalls.
- Tier 2 GPU Bandwidth & Draw-Call Overhaul: packed chunk vertex normals (Int8Array) and vertex colors (Uint8Array) cutting chunk VBO bandwidth by 41% (44B -&gt; 26B/vert), instanced voBurstParticles into a single THREE.InstancedMesh (140 -&gt; 1 draw call), shared 1 material per Blender mob (-85% mob material allocations), gated idle water wake/detail shader branches + replaced pow() specular with full-rate squaring, and pre-warmed sky shaders at boot.
- Tier 3 Greedy Meshing & Empty-Sky Skip: implemented 6-face 2D slice greedy meshing for opaque terrain with zero-bleed atlas UV tiling (aTile shader on matOp, backwards-compatible with non-greedy meshes) plus per-column top-Y sky skip and tighter 4-6 ms streaming budgets, slashing world triangle count and GPU rasterizer overshading.
- Tier 4 2x2 Super-Chunk Region Batching & Shadow/Post Throttling: merged adjacent 2x2 chunks into shared region meshes (cutting chunk draw calls and scene children by ~3-4x for OpenGL/WebGL2 driver overhead), budgeted region rebuilds during streaming, enforced true 30 Hz moving / 15 Hz idle shadow-map updates, gated dead underwater post-shader trig when above water, and fixed SHD.mat uR resize scaling.

## Release 1.4 — The Grand Cartoony Overhaul

*Game version 7.4, unreleased.*

- Phase 0 Foundation (PART 58 visuals): added shared cartoony cel-wrap and Fresnel rim shader helpers, dark ink outline builder, 2D-to-3D voxel item extruder, animated comic enchantment glint helpers, and soft ground contact shadows.
- Articulated Squash-and-Stretch Rig Engine: added voRig, expressive blinking 3D eyes, emotional eyebrows, unified walk/idle/attack/hurt-recoil motion controller, and cartoony topple-and-poof death animations.
- Critical Visual Bug Fixes: fixed white-legs typo on all 5 Nether and Aether mobs (imp, hellhog, cherub, infernis, valkyra), fixed bipedal Hellhog (now quadruped), parented Dan shoes to leg pivots with player shadows, added Eternal Snail shadows, fixed ghost depth sorting, and mapped MOB_NAME.boss to Warden.
- Phase 1 Cartoony Mob Overhaul (15 entities): rebuilt Pig, Cow, Sheep, Zombie, Skeleton (with voxel ribcage & 3D bow), Boomer (with balloon-swell fuse & chest cracks), Spider (8 two-joint legs & glowing ruby eyes), Alien (glowing antennae & dialogue wave), Blockling (live block atlas texture & animated tears), Snake (forked flickering tongue & glowing slit eyes), Nuke Keg & Armed Nuke Keg (blazing fuse spark & glowing trefoil), Eternal Snail (bobbing eyestalks), Guilt Ghost (scalloped wispy tail), and Horror Twin (uncanny mirrored Dan with pinhole white eyes).
- Phase 2 Hero-Tier Bosses & Dimensions: rebuilt Dragon & THE DRAGON KING (correct -Z facing, S-curve neck, furnace fire-breath jaw, 2-joint veined wings, 6-segment tail, royal crown & Phase-2 rage crystals), INFERNIS (obsidian plate, glowing magma fissures, floating fiery pauldrons, molten greatsword), VALKYRA (feathered 3-segment wings fixing flapping-legs bug, flowing cape, Aether lance & shield, spinning halo), STONE TITAN (oversized boulder fists, moss shoulders, pulsing Titan Core shifting cyan-to-amber at 50% HP), DUNGEON WARDEN (horned helm, soul-lantern ribcage, spiked warhammer), Imp, Hellhog (true quadruped war-boar with ivory tusks & fiery mohawk), and Cherub, plus cartoony ink outlines on Purgatory headliners and emissive accents on Malgorath adds.
- Phase 3 Player, AI Bots, Sculpted Armor & Store Hats: upgraded Dan 3P (hair tuft, hoodie pocket/drawstrings, cuffs, blinking eyes, attached shoes, shadow) and all 3 AI Bots (BunkerBrad tactical visor & vest, xx_lilcreepah_xx stitched creeper hood, honeybee_mc fluttering translucent bee wings & bouncy antennae, attached shoes on all bots), rebuilt syncArmorModel with sculpted Iron, Golden, Diamond, Dragon (horned helm & dorsal fins), Foam Padding, Sequin Gown (tiara & flared skirt), Stunt Helmet, and Fright Wig silhouettes on BOTH Dan and AI Bots, and upgraded all 6 Store Hats (tophat, cone, crown, prop, horns, halo).
- Phase 4 Items, 3D Icons, Hand, Drops, Vehicles & Projectiles: wired previously unused draw3DIcon for all 20 tools, 12 guns & Bow/Crossbow plus custom icons for Bed, Ramp, Rail, Jar, Shelf & Enchanting Table; added animated comic enchantment glint on UI icons & held/dropped 3D items; added chunky 3D empty hand (Dan orange hoodie arm), eating chew & torch flame animations, bespoke 3D hero models (Malgorath Jaw, The Big Dingle, Critter Jars, Buckets, Compasses with live rotating needle, Grenade, Fishing Rods, Popcorn, Fortune Orb), 3D spinning block drops + voxel-extruded item drops + rarity sparkle beams; smooth figurine rotation; upgraded Car (spoiler, headlights/taillights), Boat (oars), Coaster Cart (yellow racing stripe & lamp), Prop Plane (wingtip nav lights & gold hub), and feathered 3D Arrows.
- Phase 5 Enriched 16x16 Cartoony Atlas & Custom 3D Blocks: added saturation/bevel cartoony atlas post-pass, zero-GC ~8 Hz animated Water, Lava, Nether & Aether Portal tiles, 60 FPS gentle water wave shader on matWat, and custom 3D chunk meshes for Display Jar (sculpted glass jar + neck), Display Shelf (stepped pedestal), Enchanting Table (shortened plinth), and standing Torch (tapered 3D post).
- Phase 6 Stylized Sky Dome, Hemisphere Lighting, ACES Post & Pooled Comic VFX: added inverted gradient sky dome with sunset glow band & per-dimension skies (Nether, Aether, Purgatory), warm/cool HemisphereLight bounce, underwater/lava immersion fog tints, ACES Filmic cartoon post-grade inside SHD (zero r128 material recompiles), zero-GC pooled 3D bouncing debris particle engine, and expanding comic shockwave rings on Stone Titan slams.
- Sculpted Blender 3.6 Models (14 assets, 10,722 tris, Int16 base64 packed): authored real beveled/sculpted cartoony 3D geometry in headless Blender 3.6 for all 6 Hero Bosses (dking, dragon, infernis, valkyra, titan, boss), 4 iconic mobs (pig, cow, sheep, spider), Malgorath Jaw, Car (with spoiler struts & round wheels), Boat (hollowed hull, oarlocks & joined oars), and Prop Plane (horizontal fuselage, nose, canopy, prop & nav lights), preserving full real-time wing flapping, jaw roars, walk cycles, Phase-2 rage pulses, hurt flashes & dark ink outlines.
- One-Click Visual Showcase World: added Visual Showcase (v7.4) button on the title screen (plus ?showcase=1 URL launch) that generates a sunlit 64x64 exhibition plaza featuring every single Blender boss, mob, critter, horror entity, AI bot, sculpted armor tier, store hat, vehicle, 3D hero item, animated water/lava/portal, and custom 3D block with floating labels and live idle/wing/rage animations.
- Blender 3.6 Batch 2 (18 more sculpted models -&gt; 32 total, 18,142 tris, 662.6 KB packed): added Zombie, Skeleton (with collarbone & forward 3D bow), Boomer, Alien, Nuke Keg & Armed Nuke Keg (curved stave barrel), Imp, quadruped Hellhog, Cherub, Eternal Snail (swirled shell & tall eyestalks), Guilt Ghost (scalloped flowing sheet), Coaster Cart (hollowed iron tub & yellow rim), Big Dingle Nuke, Critter Jar, Compass, Grenade, Popcorn tub, and Fortune Orb.
- Hero-Tier Boss Edition (ALL 10 bosses): upgraded all 6 Blender 3.6 bosses to ultra-detailed hero sculpts (20,702 tris total, 753.0 KB): DRAGON KING & DRAGON (imperial double-horned skull, cheek frills, nasal horn, layered belly scutes, furnace chest core, 3-fingered gold-trimmed bat wings, double-barbed tail), INFERNIS (basalt crown back halo + magma ring, ribbed furnace chest, spiked crossguard greatsword, clawed demon gauntlet), VALKYRA (7-plume feathered wings, winged plumed greathelm, double-ring celestial halo, crossguard Aether lance, kite shield), STONE TITAN (4 core-gripping stone claws, shoulder crystal clusters, glowing knuckle fists, slab greaves), DUNGEON WARDEN (horned crested greathelm, tassets, cape, spiked double-headed warhammer); PLUS added live glowing ground boss rings, orbiting rune crystals/embers, and Phase-2 Rage shockwave explosions (&lt;50% HP) across ALL 10 bosses including Purgatory headliners and Malgorath.

## Release 1.3 — Zero-Scroll Recipe Book & Controls Polish

*Game version 7.3, released 2026-12-20.*

- Zero-scroll Recipe Book: replaced the scrolling list with a compact 5x4 paged icon grid (20 recipes/page), Prev/Next pagination, hover ingredient preview bar with have/need counts, and Craftable/search filtering.
- Controls settings polish: reorganized Settings → Controls into Mouse & Camera (2-column sliders), Movement/Touch & Controller (live status dot), and categorized Keybindings (Movement, Inventory & World, Camera & Tools) with per-key reset buttons.
- Streamlined menus: moved Full Controls Guide into Settings → Controls and removed redundant standalone Controls buttons from the main and pause menus for cleaner 2x2 grids.

## Release 1.2 — Photo Mode Dock, Presets & Recipe Book

*Game version 7.2, released 2026-12-20.*

- Photo Mode dock: redesigned Photo Mode into a centered, zero-scroll 4-tab bottom dock (Presets, Camera, Framing, Grade) with a clickable Preview / Show UI (H) toggle and pinned capture actions.
- Photo Mode presets: added 8 DINGLECRAFT-tailored presets (Default, Build, Golden Hour, Cinematic, Action, Portrait, Midnight, Postcard), [ / ] quick-cycling, Time: On/Off lock, and 3 persistent custom slots.
- Crafting & Recipe Book: added live recipe search, Craftable-only filter, green/red ingredient counts with have/need tooltips, Clear grid button, highlighted result slot, and 2x2 inventory Recipe Book access.

## Release 1.1 — Laptop Optimization & Advanced Photo Mode

*Game version 7.1, released 2026-12-20.*

- Performance & leaks: optimized chunk generation, meshing, instanced clouds, cave scratch buffers, idle/paused/hidden render skipping, 30 fps title panorama cap, HUD ring dirty check, cloud matrix throttling, early torch-light exit, and distant mob LOD.
- Laptop preset: auto-selects a cool/quiet Laptop preset (RD 5, 75% res, MSAA Off, Fast water/clouds, Weather Off, AO Classic, 2 torch lights, 45 FPS cap, 5 ms chunk budget) on first launch for integrated/low-power GPUs.
- Advanced Photo Mode (F2 / Pause): replaced background H.264/PCM replays with a zero-overhead studio featuring a centered 4-tab bottom dock (Presets, Camera, Framing, Grade), 8 built-in DINGLECRAFT presets ([ / ] cycle), Time: On/Off lock, 3 persistent custom slots, free-cam flight, Dutch roll, FOV zoom, time-of-day preview, body toggle, aspect crop, composition grids, 2D-canvas color grading, Preview / Show UI (H) toggle, coordinate stamp, and pinned 1x/2x PNG, WebP, or clipboard export.
- UI, controls & saves: modernized main menu (removed r/DanDingle subreddit button), reorganized pause menu with live world status header and grouped 2-column actions, tabbed Settings (Graphics, Controls, Audio, Access & HUD), 14 rebindable keys, gamepad & touch improvements, accessibility modes, performance HUD, rotating save backups, checksum repair, undo delete, and drag-and-drop import.
- Offline AI & architecture: diagonal A\* pathfinding, stuck watchdog, cluster resource scanning, smarter combat/building, persistent local bot memory, offline dialogue variety, JSDoc-typed ES modules (src/esm/\*.mjs), real Three.js r128 regression suite, and compat build script.

## Release 1.1 — Offline mode

*Game version 7.0, released 2026-12-20.*

- AI players are now fully offline: their built-in autopilot needs no server, API key, account or internet connection.
- Removed the retired brain server, pairing flow, API-key setup, prompt package and related CI and QA wiring.
- The one-file game remains playable directly from disk, with local browser saves and local AI players.

## Release 1.0 — Replays

*Game version 6.9, released 2026-10-09.*

- REPLAYS: the game keeps your last 30 seconds ready. Press F8 and it saves as an MP4 video, sound, records and paintings included. Turn it on or off in Settings.
- SCREENSHOTS: F2 saves a picture (PNG).
- First launch says hello: share your best moments on r/DanDingle.
- Main menu: Controls (just the controls now), an r/DanDingle button and a separate Credits screen.
- The menu music is half as loud, and Load World no longer shows a count.

## Release 1.0 (final cut)

*Game version 6.8, released 2026-10-09.*

- Final cut of Release 1.0. Two of the things that stalk the night have moved out for good, and the whispers come ten times less often.

## Release 1.0

*Game version 6.7, released 2026-10-09.*

- RELEASE 1.0. The proper one.
- A new title screen: a sharp 360 panorama of a real world, turning slowly on the spot like it should, with its own menu music (BATEHOVEN IS HALOUS).
- Create New World now has game rules: Keep Inventory, Mob Griefing, Peaceful, Fire Tick, The Eternal Snail, Guilt Ghosts, the Fullbright toggle, AI Players, the Dingle Store, Superpowers and Cheats. Cheats decide whether the debug menu exists at all.
- A warning on Create New World: worlds live in your browser, so clearing your history deletes them. Export often.
- Export World moved to the pause menu, right under Save World.
- Settings: Field of View, Mouse Sensitivity, Sound volume and Music volume sliders.
- Fixed the oldest bug in the game: picking something up now updates your hotbar straight away (and finally makes the pickup pop).
- First launch asks for your name. Type anything. Chat, the player list and the AI players all use it (change it any time in Settings).
- Right-click a saved world in Load World to change all of its game rules before you load it.
- No internet needed: everything the game needs is baked into the file now.
- Patch notes are retired. This is the last one. Enjoy it.

## Release 1.0 (second cut)

*Game version 6.6, released 2026-10-09.*

- Second cut of Release 1.0: the sharp, always-turning title panorama.

## Release 1.0 (first cut)

*Game version 6.5, released 2026-10-08.*

- First cut of Release 1.0. The same night, 6.6 made the title panorama sharp and keeps it turning.

## Release 1.0 Preview — Under New Management

*Game version 6.4, released 2026-10-08.*

- RELEASE 1.0. UNDER NEW MANAGEMENT. The purgatory theatre has changed hands. The new owners kept the building, let the entire cast go and hired the cheapest touring company they could find. It is now called Puppet Purgatory.
- Now headlining: THE DEMOLITIONIST (bomb suit, plunger, no hobbies), THE PIG (a very large pig with a very large ego) and, closing the show, THE MANAGEMENT.
- The supporting cast works for scale and nobody will tell you where it was hired. Go and meet them. Bring tomatoes.
- Your progress transfers to the new production. Kills, trunks, souvenirs and Programme ticks from older saves all load with the new names on them. Once a world has been opened in Release 1.0, keep it on Release 1.0.
- Elsewhere: the green walking bombs are now NUKE KEGS (gunpowder barrels on legs, same fuse, same crater). Mobs are now caught in a CRITTER JAR. The fortune ball is now a FORTUNE ORB with exactly the same attitude. The Gaming Rig now runs DEEP DIRT 2D, the cinema is showing ASTEROID ALLEY, and MALGORATH has a new title: THE WORLD-EATER.
- The Dingle Exchange now lists made-up companies only. Old portfolios were converted share for share, so nobody lost a diamond.
- Dan has a new outfit (orange and charcoal), and the zombies got new old clothes.
- A few sound effects that only ever worked on one computer now use the in-engine versions for everyone.
- NEW TITLE SCREEN: the logo is big and proud, a floating island turns slowly behind it, and every button is chunky, clicky and works from the keyboard (arrow keys, Enter, Esc). Everything else got BIGGER too: the HUD, every menu, chat, the help book and these very patch notes. New in Settings: UI SCALE (Auto, 100%, 125%, 150% or 200%). Auto picks a size that suits your screen, and icons stay pixel-sharp at every size.
- Deleting a saved world now takes two clicks, and What’s New finally opens in front of the title screen instead of behind it. Toasts no longer land on top of whatever menu you have open, and F3 and the player list (hold Tab) keep out of the way of the boss bars, the chat and the compass.
- Under the hood: 3,773 checks (3,512 in the game suites, 261 in the tools), including test.js 69, smoke.js 221 (x6) and botsmoke.js 199 (x3). Every suite from the last release, an originality scan over every file, checks for every recast model, texture and old save, a privacy scan and a UI scale suite. All green.

## v6.3 — The Malgorath Update

*Released 2026-10-08.*

- v6.3 THE MALGORATH UPDATE. MALGORATH has been rebuilt from the bones up. Same address: X 1000, Z 1000. Different appetite.
- Whatever you remember about his arena, forget it. Something has taken a bite out of the world out there, and it is still chewing. Go and look over the edge. Then decide whether to poke anything.
- He is sixteen metres of hand-sculpted, wildly over-detailed demon in a world made of 16 pixel cubes, and the last world he ate is still stuck to his back.
- He is hard. Properly hard. Bring your best armour, your best sword and a lot of steak. In testing, a robot in full diamond with a Sharpness V sword beat him in eleven worlds out of twelve and died along the way in most of them. A robot in dragon armour that just stood there and swung lasted under a minute, every single time.
- He learns. So will you. When he kills you, you start again further along than you think.
- Beat him and he leaves you something to remember him by. It bites.
- Killed the old one in an old world? He remembers. He comes back anyway.
- If an old world of yours has anything built near X 1000, Z 1000, it has been cleared away. Anything that was in a chest there is waiting for you at the top of the stairs.
- Full disclosure: nobody here has heard a single note of his music or one of his sound effects. A computer measured every one of them (pitch, tempo, loudness, clicks) and swears they are horrible in the right way. Debug menu, Malgorath: sounds plays the lot. If anything sounds off, say so.
- Once a world has been opened in v6.3, keep it on v6.3. Older versions remember the old arena and do not know what he left you.
- Under the hood: test.js 69, smoke.js 221 (x6), botsmoke.js 199 (x3), every texture-pack, purgatory and creativity suite, thirteen new Malgorath suites (540 checks, including a fight harness that proves a skilled player can win and a careless one cannot) and two new og_trace sessions proving the rest of the world has not changed. All green.

## v6.2 — The Creativity Update

*Released 2026-10-07.*

- v6.2 THE CREATIVITY UPDATE. You can now make art. Actual art, signed by you, one of a kind, hanging next to the hole a Nuke Keg left in your wall.
- EASELS. Craft one (a stick frame around a block of wool), put it down and right-click it. Pick a canvas: Square 64x64, Wide 128x64 or Tall 64x128. Then paint with 24 colours, a pencil, an eraser, a fill bucket, an eyedropper and three brush sizes. Right-click erases with any tool, Ctrl+Z undoes, and every tool has a keyboard shortcut for the professionals.
- Walk away whenever you like. The easel keeps your painting exactly where you left it, through saves, deaths and the occasional nuke. Break the easel and the unfinished canvas pops out so you can carry it to another one.
- Press Done, give it a title and you get THE painting. Not a copy: there is only ever one. Hang it on any wall (2x2, 4x2 or 2x4 blocks), take it down, move house, hang it again. It is the same painting forever, with crisp pixels.
- RECORD PLAYERS. Craft one (stick, iron ingot, stick over three planks) and build a song on a step grid: up to six tracks of piano, bass, lead synth, pluck guitar, bells and a four-piece drum kit. Click a square for a note, drag right to hold it, Space to play. Tempo, bars, key, octave and volume are one click away. Every row is in C major, so you cannot play a wrong note. You can still write a bad song. That part is on you.
- Press Done and the record player presses a music disc. Also the only one in existence.
- JUKEBOXES. Eight planks around a diamond, as tradition demands. Put a disc in and it loops for everyone nearby, louder as you walk up and coming from where the jukebox actually is, while the background music politely steps outside. Right-click again to get your disc back. Break the jukebox and the disc drops. Nothing you make gets lost by accident.
- Paintings and discs survive everything: chests, deaths far from home, saves, the Nether, the Big Dingle and a trip to Puppet Purgatory (they wait in your trunk, the frog has no taste in art). Drop one on the far side of the map and it waits right where it fell. BunkerBrad, xx_lilcreepah_xx and honeybee_mc will admire your work from a respectful distance. They will not touch it. We checked.
- Full disclosure: nobody here has actually heard the music. A computer listened very carefully, swears every note is in tune and on time, decided the bells were too loud (turned down) and gave the kick drum enough punch for laptop speakers. If anything else sounds off, say so.
- One warning: once a world has been opened in v6.2, keep it on v6.2. Older versions do not know what a painting is and forget them when they save. If it happens anyway, the lost ones turn up as Lost Works instead of breaking anything.
- Under the hood: test.js 69, smoke.js 221 (x6), botsmoke.js 199 (x3), every texture-pack and purgatory suite, seven new creativity suites (415 checks, including an offline ear that measures every note) and two new og_trace sessions proving nothing changes until you craft something. All green.

## v6.1 — Puppet Purgatory

*Released 2026-10-07.*

- v6.1 PUPPET PURGATORY. Somewhere in your world a door has appeared. Three headliners, one way out. Tune the structure compass to Stage Door, or survive 10 minutes.
- There is a frog on a stool beside it. It wants an empty hand. Everything you carry waits outside in a trunk with your name on it. BunkerBrad, xx_lilcreepah_xx and honeybee_mc go in with nothing too, and they want out as badly as you do.
- Inside is a whole new dimension: new ground, new ores, new tools, new food, new crafting, new monsters. Nothing from your world works in there, and nothing from in there comes home except three souvenirs.
- You are handed a Programme. Right-click it. The printed copy is very cheerful. Trust the handwriting in the margins.
- The Demolitionist, the Pig and the Management are headlining. Beat all three and find the EXIT. It is through the audience.
- Under the hood: test.js 69, smoke.js 221 (x6), botsmoke.js 199 (x3), ten new purgatory suites (over 1,000 checks) and a pilot that plays the whole thing from the door to the EXIT in about 31 minutes without a single free item. All green.

## v5.9 — Other Players

*Released 2026-10-06.*

- You are not alone any more. Three AI players now live in your world as if it were a real server: BunkerBrad (convinced everything is out to kill him, builds bunkers, moats, sky bases and traps), xx_lilcreepah_xx (steals, griefs and blows things up, and takes it VERY personally when it happens to him) and honeybee_mc (just wants a lovely flower-filled town where everyone gets along). They each have their own goals, memories, grudges and friendships, and they decide for themselves what to do next.
- They play by EXACTLY your survival rules. They join a new world with nothing, punch trees, craft planks, sticks, a crafting table and a wooden pickaxe, mine stone for stone tools, dig for coal and iron, smelt ore in real furnaces, and build only with blocks they actually carried there. Tools and armour wear out and break, stone without a pickaxe gives nothing, they get hungry and only heal when fed, they can’t reach through walls, and when they run out of cobble halfway up a wall they have to go and get more. Every torch, door, bed, chest and stick of TNT was mined, smelted or crafted the hard way, and nobody else’s furnace or chest is a free shop (the one mercy: a filled Water Bucket never runs dry for them).
- They place every single block themselves, so their houses look exactly as good (or bad) as they manage. They fight mobs, set up homes, raid chests, light TNT and hold grudges. PvP and griefing are on for everyone, including against each other. Ask one to team up and it is genuinely their call. Declare war and they will remember.
- Press T (or Enter) to talk in server chat, / for commands: /msg &lt;player&gt; to whisper, /think &lt;player&gt; to read their mind, /bots to see who is online, /help for the rest. Hold TAB for the player list. New PLAYER COMPASS (you are handed one when they join; craft more from 4 iron around 1 gold): right-click to cycle through players, sneak + right-click to go back, and it points to them with the distance and height. honeybee_mc is also collecting nine NEW FLOWERS that now grow in different biomes.
- The AI players use a built-in survival autopilot with no online service or API key. They cannot chat, and the game shows an "AI players: offline autopilot" badge. New worlds have them switched on; for older worlds use /bots join or the AI Players rule in the Debug Menu.
- Fix: mouse look no longer randomly snaps sideways. Some browsers occasionally report one giant bogus mouse movement while the pointer is locked (especially right after closing chat); the game now ignores those spikes.

## v5.8 — Slow-Mo Studio

*Unreleased.*

- New GAME SPEED slider in the Debug Menu (1x down to 0.1x). Turn it down and the whole world runs in slow motion for capturing clean footage — and it slows and smooths your mouse look by the same amount, so when you speed the recording back up in editing it looks like normal 1x gameplay. Default is 1x, full speed.
- Also a GUILT GHOSTS toggle: switch it off and slain mobs will not come back to haunt you, and any that are already lurking are sent packing.

## v5.7 — Hold Still

*Unreleased.*

- New FREEZE ALL MOBS toggle in the Debug Menu. Flip it on and every mob — pigs, zombies, bosses, all of them — stops dead where it stands: no walking, no attacking, no falling, frozen mid-stride until you switch it back off. They can still be hit and killed while frozen; they just cannot do anything about it.

## v5.6 — One Hit Wonder

*Unreleased.*

- New INSTANT KILL toggle in the Debug Menu. Flip it on and every hit you land drops a mob on the spot — does not matter if it is a gun, a sword, a pickaxe, an arrow, the boomerang, or your bare fist. One touch, one kill. Turn it off to go back to earning it.

## v5.5 — Quieter Toggles

*Unreleased.*

- Switching game mode, toggling X-Ray, and cycling the camera view (F) no longer pop a toast message on screen. The change is obvious the moment it happens, so the notifications were just noise. Everything still works exactly the same, just without the announcement.

## v5.3 — Into the Void

*Unreleased.*

- The AETHER has no floor, so anything that falls off an island now vanishes into the void the way it should. Mobs, skateboards, cars, boats, planes, and dropped items that tumble into the abyss poof into cloud instead of piling up invisibly at the bottom of the world. You still get bounced back to the overworld when YOU fall off. The rest is lost to the clouds.

## v5.2 — Undead Vacation

*Unreleased.*

- ZOMBIES and SKELETONS no longer burn in the daylight of the AETHER. The sky islands are bright, but their light does not smite the undead — the rotting and the bony can now wander the clouds in peace. Sunburn is still very much a thing back in the overworld.

## v5.1 — Mercy Settings

*Unreleased.*

- THE ETERNAL SNAIL now has an OFF switch, tucked in the Debug Menu with the other game rules. Flip it and he vanishes on the spot and stays gone. Flip it back if you miss him. He will not judge you. He will simply return.
- JUMPSCARES are now OFF by default (chance-per-frame set to 0). If you want them back, the slider is right where it always was, in the Debug Menu. Existing worlds keep whatever you last set.

## v5.0 — THE BIG DINGLE

*Unreleased.*

- You can now craft a NUCLEAR BOMB. It is called The Big Dingle and it is a mistake by design: 4 TNT, 2 diamonds, 2 gunpowder, glowstone core. Air delivery only — craft the PROP PLANE (5 iron + glass), place it, hop in, and fly with W to throttle, A/D to bank, and your own eyes to climb: it goes where you look.
- Right-click with the bomb while flying to let go. Then a 20 second countdown, sirens included, and then: catastrophic, unimaginable damage. A crater to the VOID — yes, through bedrock — across a huge area. Everything alive within EIGHT CHUNKS dies. The mushroom cloud is visible from everywhere and lingers for a minute and a half. The crater is permanent. It survives saving, loading, and your regret.
- The only block that says no: BUNKERCRETE (3 stone + iron, makes 8) and BUNKER GLASS (bunkercrete + glass, makes 4). Seal yourself in completely — floor, walls, roof, no gaps — and the blast cannot touch you. One missing block and it can. The snail also survives. The snail always survives.

## v4.2 — Snail Mobility Assessment

*Unreleased.*

- THE ETERNAL SNAIL has completed climbing school. He now pillar-jumps upward when you are above him, placing his own blocks beneath himself, and digs straight down when you are below. Altitude first, then the closing walk. He no longer wastes time building above you - every block he places is a step toward you, never past you.

## v4.1 — Horror, Director's Cut

*Unreleased.*

- Jumpscares play their in-engine sounds on every computer, so everybody gets the same fright.

## v4.0 — THE HORROR UPDATE

*Unreleased.*

- THE ETERNAL SNAIL is here. He is slow. He is patient. His only purpose is to touch you, and his touch is instant death. He breaks walls when he must, builds bridges when he needs to, follows you across every dimension, and if you outrun him he simply... reappears. Fifty blocks away. Walking. There is no hiding. There is no killing. There is only distance, temporarily.
- JUMPSCARES: every single frame now has a configurable chance (default 1%) of a gnome greeting you at considerable volume, a sudden bass drop from nowhere, or THE MASCOT. All art and sounds are original and hand-made, which somehow makes it worse. The slider is in the Debug Menu: 0% for cowards, 100% for content creators.
- GUILT: 10% of your kills now come back as a translucent ghost of the exact mob you killed, following you for a full minute saying things designed to make you feel bad. They cannot hurt you. That was never the point of them.
- NEW HORRORS stalk the night and the deep: a tall pale thing that only moves when you are not looking, and something fast in the caves that freezes in torchlight. Neither can be killed. Sleep well.
- There are also things in this update we are not going to tell you about. You will know when you know.

## v3.5 — THE GRAB BAG UPDATE

*Unreleased.*

- LIVING BLOCKS: one in every 500 blocks does not consent to being mined. It sprouts legs, bursts into tears, and runs. You monster. (Killing it returns the block. Still a monster.)
- FISHING: craft a rod (2 sticks, 2 string), cast into water, wait for the dip, reel within the window. Fish cook in the furnace. There is also a REVERSE FISHING ROD (rod + gunpowder, or a rare catch) which reels YOU in. We are not fixing this. It is genuinely great for water travel.
- SNAKES roam the grass, hunting dropped apples - every apple makes them one segment longer. Eating an apple yourself makes YOU bigger for 25 seconds: taller, harder-hitting, higher-jumping. The snakes knew all along.
- MOB FIGURINES: every kill has a 5% chance to drop a figurine of the victim. Display them on a SHELF (planks ring) or in a JAR (glass + plank). Boss figurines exist. They rotate. Slowly. Menacingly.
- GUARD TURF: craft militarized soil (dirt + string + gunpowder) and plant it: roses shoot, dandelions heal, cacti maul, tall grass slows the horde. Any resemblance to other botanical defense programs is purely coincidental.
- DINGLE CINEMA (store, 3999 DB): place the kit and a whole cinema assembles itself. Three original films - and pressing E puts YOU inside the movie as the lead. Win for popcorn.
- FORTUNE ORB (obsidian + wool): right-click to consult. Twenty answers, all unhelpful in the correct way.

## v3.4 — Mandatory Mantling Seminar

*Unreleased.*

- CLIMBING CLAWS fixed: reaching the top of a block no longer leaves you bobbing at the lip like a confused seal. Once your chest clears the edge you now pop up and over onto the ledge. Hold W, climb, arrive.
- Hang Glider reminder, since people asked: keep it in your inventory, fall off something tall, HOLD SHIFT, steer with your face.

## v3.3 — Applied Bounce Physics

*Unreleased.*

- NEW BLOCK: the TRAMPOLINE. Craft it from 3 string over 3 planks, place it, and every fall becomes a bigger bounce (up to a serious amount of air). Sneak to land softly. Landing on one never hurts, even sneaking.
- Mobs bounce too. Indefinitely. Build a zombie bounce pit. We cannot legally stop you.
- Not to be confused with the Pocket Trampoline gadget, which is for people who bring the bounce with them.

## v3.2 — Boss Attendance Review

*Unreleased.*

- FIXED: INFERNIS and VALKYRA sometimes clocked in, noticed you were more than 64 blocks away, and clocked straight back out — permanently. Dimension bosses now spawn only when you actually arrive, are immune to distance-despawning, and RESPAWN on every visit until you genuinely kill them. Fortresses you already looted will have their boss waiting when you return.
- Boss kills are now recorded per-fortress and per-shrine in your save. Slaying stays slain.

## v3.1 — Ocular Upgrade Program

*Unreleased.*

- LASER EYES have been through the lab: the beam is now thick, white-hot with a red glow, holds steady instead of strobing, has an actual laser sound, hits for triple damage, and VAPORIZES THE FIRST BLOCK IT TOUCHES about eleven times per second. Bedrock and portals are immune. Nothing else is.
- Yes, it is slightly overpowered. That is a design decision and we stand behind it from a safe distance.

## v3.0 — THE DIMENSIONS UPDATE

*Unreleased.*

- THE NETHER: a roofed hell of netherrock, soul sand, glowstone and a lava sea. Build a 4x5 OBSIDIAN frame and light it with a TORCH. Home to nether fortresses, imps, hellhogs, and INFERNIS, THE MOLTEN DUKE.
- THE AETHER: islands in a bottomless sky. Build the frame from GLOWSTONE and pour a WATER BUCKET into it. Shrines, cherubs, and VALKYRA OF THE HIGH ISLES await. Fall off and you are returned to the overworld — from very, very high up.
- BUCKETS: craft from 3 iron. Scoop and pour water and lava. Water + lava = OBSIDIAN, which is also how you get portal frames. Overworld caves now bottom out in lava lakes (existing worlds get them too in unexplored terrain).
- TEN GADGETS hide in dimension dungeon chests and boss drops: Double-Jump Boots, Jetpack, Grappling Anchor, Hang Glider, Loot Magnet, Climbing Claws, Pocket Trampoline, Blink Pearl, Anti-Gravity Belt, and the Pig Cannon, which fires one (1) live pig. Passives work from your inventory; actives fire on right-click while held.
- Every gadget renders as a real 3D model in your hand (CC-BY 3.0 models by Poly by Google and Roman Miller, plus a CC0 cannon by Quaternius; see Help for credits).
- One world, three dimensions, one save file. Old worlds upgrade in place.

## v2.13 — The Consumer Rights Update

*Unreleased.*

- The Battle Pass can now be PAUSED. Click its button in the DINGLE STORE (it says PAUSE once owned) to stop the dirt deliveries; click again to resume. This is the most player-friendly battle pass in the industry and we are already regretting it.

## v2.12 — The Totally Legitimate Mining Update

*Unreleased.*

- NEW debug tool: X-RAY. Everything goes ghost-transparent except diamond ore, which stays solid and judgmental. Toggle it in the Debug Menu or with [ + X.
- Geology lesson: diamonds in DINGLECRAFT spawn at a FLAT rate everywhere below y=14, so any depth from y=1 to y=13 is equally good. Branch-mine around y=6 and thank us in the comments.
- X-Ray is a debug cheat: it is not saved, and your dignity does not survive the reload either.

## v2.11 — The Quality of Life Update

*Unreleased.*

- Patch notes are now a scrollable archive of every update from here on. You are reading the archive right now. Meta.
- NEW Settings toggle: Mouse Capture. Turn it OFF and the browser stops flashing its “press ESC to show your cursor” note entirely — you aim by moving the mouse over the game instead. (That banner belongs to your browser, not us; this is the one legal workaround.)
- Help & Controls can no longer be escaped from. You will read the controls and you will be grateful. The Close button remains available to quitters.
- DINGLECRAFT releases now ship as separate files per version, so last night’s build keeps working while the next one is cooking.

## v2.10 — DEEP DIRT 2D: Dirt Harder

*Unreleased.*

- DEEP DIRT 2D got its Big Content Patch: bigger worlds with TREES, a real hotbar (dirt/stone/wood/planks/brick/torch), CRAFTING (press C — planks, torches, brick, tool tiers), pick progression that actually speeds up mining, a gold sword, cave BATS, slime loot drops (hearts! ore!), fall damage, particles, cracking blocks, parallax hills, drifting clouds, starfields and torch glow. Collect 15 ore and craft the GOLDEN DINGLE to win.
- Old DEEP DIRT 2D saves still load. Your dirt is safe. Your dirt was always safe.
- Jumping in DEEP DIRT 2D no longer makes your actual body jump. The two of you are separate people now; the therapist said it was for the best.

<!-- manual:older -->
## Before v2.10

The in-game archive starts at v2.10. The earlier releases, in short:

- **v1.0 to v1.6:** the core sandbox, then weapons and guns, cars, doors, skateboards and tricks, disasters and the stock
  market (the PC block), then aliens, villages, romance dialogues and the mob-catching jars.
- **v1.7:** THE DINGLE CASINO (slots and blackjack) and profit and loss for every stock.
- **v1.8:** roller coasters, generated theme parks, and disasters you can make permanent and pick yourself.
- **v1.9:** egg-summoned mega-dungeons, mob spawners, XP, enchanting and the Warden. **v1.9.1:** beds, darker nights,
  fullbright.
- **v2.0:** flowing water, climbing out of water, the surf ollie, inventory sort, the death marker, armour, boats,
  tameable rideable dragons, buried dungeons and spawner vaults, the DINGLE STORE (DingleBucks, hats, trails and joke
  items), six superpowers, Dragon King roosts and the summonable Stone Titan.
- **v2.1:** the first MALGORATH: a fixed arena at X 1000, Z 1000, a letterboxed cutscene, a three-phase fight and the
  YOU WIN screen. (He was rebuilt from scratch in v6.3.)
- **v2.2:** the structure compass. **v2.2.1:** render distance up to 32.
- **v2.3:** spawn eggs for every mob, and the walking nukes (Nuke Kegs since Release 1.0). **v2.3.1:** the debug menu and per-world game rules.
- **v2.4 to v2.9:** not recorded here.
<!-- /manual:older -->
