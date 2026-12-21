# DINGLECRAFT

**The only part of this entire project not written by AI is the paragraph you're reading right now. If you don't understand anything, neither do I. This GitHub repository holds the source code for the entire game in case people want to add / change things themselves but I cannot provide technical support if you do not know what you're doing (because again, I don't know either lol). If you just want to play the game download the HTML either from here or from https://dandingle.store/dinglecraft**




A fan-made, Minecraft-style voxel sandbox that ships as **one offline HTML file** (~8.8 MB, stylized cartoony 3D overhaul with 175 sculpted Blender 3.6 models and enriched 16px atlas textures).
Punch trees, build a house, then find out the game also has a casino, a stock market, rideable dragons, a
microtransaction store that sells "Remove Ads" (there are no ads), walking Nuke Kegs, a nuclear bomb you drop from a
prop plane, three AI players with their own grudges, a trip to Puppet Purgatory, an easel and a record player, and a
sixteen-metre demon who has taken a bite out of the world.

It runs on [three.js](https://threejs.org) r128 and nothing else: no framework, no npm runtime dependencies. The game is
built from per-system source files plus JSDoc-typed ES modules (`src/esm/*.mjs`) into a single
`dinglecraft_v<version>.html` (synced to [`DINGLECRAFT.html`](DINGLECRAFT.html)) that you can double-click. three.js
is bundled inside that file, so it plays completely offline.

> DINGLECRAFT is an independent fan-made game. NOT AN OFFICIAL MINECRAFT PRODUCT. NOT APPROVED BY OR ASSOCIATED WITH MOJANG
> OR MICROSOFT. Other names belong to their owners. Free to play and tinker with, not to redistribute: see [LICENSE](LICENSE).

---

## Play it

**Just want to play?** Download [`DINGLECRAFT.html`](DINGLECRAFT.html) (about 8.8 MB, self-contained, includes the full v7.4 Grand Cartoony Overhaul & 175 Blender 3.6 models) and
double-click it. That is the whole game, on Windows, macOS or Linux. It works in Chrome, Edge, Firefox, and Safari with
WebGL.

No internet connection is needed: three.js r128 is bundled into the file. To build it yourself you need
[Node.js](https://nodejs.org) 20 or newer (22 is recommended; see `.nvmrc`). Nothing else.

```
npm run build:compat        # build, sync DINGLECRAFT.html, audit offline compat, typecheck, and run regression tests
```

Or run `npm run build` to write `dist/dinglecraft_v<game version>.html` only. Then either:

- **double-click [`DINGLECRAFT.html`](DINGLECRAFT.html)** (works straight from `file://`), or
- **serve it:** `npm run serve`, then open the `dist/` link it prints (`http://127.0.0.1:8643/...`).

Your worlds are saved locally in the browser with **rotating backups (up to 3 slots)**, **checksum corruption detection**,
a **Backups & Recovery** screen (`↺` next to any world), **storage capacity warnings**, **delete confirmation with Undo**,
and **Export / drag-and-drop Import (`.vxw.json`)**.

**Controls & Settings** (accessible from both the main menu and pause menu):
- **Keyboard & Mouse:** WASD move, Space jump, Shift sneak, Ctrl / double-tap W sprint, Left-click mine/attack,
  Right-click place/use, 1–9 / wheel hotbar, E inventory (hover tooltips, 1–9 hotbar swap, double-click stack collect,
  right-click drag distribute, 2×2 Recipe Book), Q drop, F camera, F2 Photo Mode, T/Enter chat, Esc pause, F3 debug overlay.
  All 14 primary actions can be rebound in **Settings → Controls**, with **Invert Y-Axis**, **Camera Smoothing**, and
  **Toggle Sneak**.
- **Crafting & Recipe Book (`E` / Crafting Table):** Zero-scroll 5×4 paged icon grid (20/page) with `Prev`/`Next`
  pagination, hover ingredient preview (`have/need` counts), live search, **`Craftable`** filter toggle, **`Clear`**
  grid button, highlighted result slot, and live counts.
- **Touch & Gamepad:** Virtual joystick with auto-sprint, dedicated **MINE** / **USE** buttons, **Touch UI: Auto / On / Off**,
  and standard **Gamepad API** controller support.
- **Graphics:** Quality presets (**Laptop / Fast / Balanced / Fancy / Custom** — `Laptop` is auto-selected on first launch
  for integrated/low-power GPUs), UI Scale (`Auto`, `75%`–`200%`), Resolution Scale (`50%`–`100%`), Render Distance
  (`2`–`32`), FOV, Brightness, FPS Cap (`Unlimited / 60 / 45 / 30`), Shadow Quality (`Off / Low / Med / High`), Ambient
  Occlusion (`Off / Classic / Strong`), Dynamic Torch Lights, Fog, Clouds, Weather Particles, Water Quality, Veg Sway,
  Shaders, FXAA, and Hardware MSAA (reload). Paused/hidden frames and idle title panorama updates are throttled/skipped to
  keep laptops cool and quiet.
- **Advanced Photo Mode (`F2` / Pause → Photo Mode):** Zero background overhead when closed. Centered, zero-scroll
  4-tab bottom dock (**Presets / Camera / Framing / Grade**) with 8 DINGLECRAFT-tailored presets (`Default`, `Build`,
  `Golden`, `Cinematic`, `Action`, `Portrait`, `Midnight`, `Postcard`), `[` / `]` quick-cycling, `Time: On/Off` lock,
  3 persistent custom slots (`Slot 1–3`), free-cam flight (`WASD`, `Space`/`Shift`, drag look, scroll FOV), Dutch roll,
  non-destructive Time of Day preview, player body toggle, aspect ratio crop (`Full`, `16:9`, `4:3`, `1:1`, `9:16`,
  `21:9`), composition grids, 2D-canvas color filters + grading sliders, clickable **`👁 Preview` / `Show UI (H)`**
  toggle, optional coordinate stamp, and pinned `1×`/`2×` **Save PNG**, **WebP**, or **Copy**.
  *(Background video replays and the `r/DanDingle` subreddit button were removed in this fork.)*
- **Visual Showcase World (`v7.4`):** Click **Visual Showcase (v7.4)** on the title screen (or open `DINGLECRAFT.html?showcase=1`)
  to explore a sunlit museum plaza featuring all **10 Hero Bosses** (including the 8,568-tri Art Critic-approved **Malgorath**),
  every mob, NPC, Purgatory stage prop, AI bot, equipped armor set, store hat, vehicle, dungeon gadget, and item.
- **Accessibility & HUD:** High-Contrast UI, Reduced Motion (auto-detects `prefers-reduced-motion`), Larger HUD Text,
  Crosshair Size, and an optional **Performance Monitor** (`Off / FPS / Detailed`).

## AI players (offline)

Three AI players can share your world: **BunkerBrad**, **xx_lilcreepah_xx** and **honeybee_mc**. They survive by your
rules and hold grudges using the built-in offline autopilot. They do not connect to online services or chat.

0. Invite them: tick **AI Players** on Create New World (it is off by default), or right-click a saved world in Load
   World and turn the rule on. In a world, `/bots join` and `/bots leave` do the same.
There is no API key, server, or setup step. In a world, `/bots join` and `/bots leave` invite or remove them.

## Build & Test

| command | what | time |
|---|---|---|
| `npm run build` | concatenate `src/` + inlined `src/esm/*.mjs` + `html/` + `assets/` into `dist/dinglecraft_v<VER>.html` | < 1 s |
| `npm run build:compat` | offline build + sync `DINGLECRAFT.html` + compat audit (`dist/compat-report.json`) + `typecheck` + `test:regression` | ~2 s |
| `npm run typecheck` | JSDoc `@ts-check` + syntax verification on `src/esm/*.mjs` and build scripts (uses `tsc` when installed) | < 1 s |
| `npm run test:regression` | native ESM unit tests, real Three.js r128 geometry/rendering checks, save hardening, UX/graphics, offline HTML audit | ~1 s |
| `node --expose-gc tools/bench.mjs` | repeatable headless CPU, meshing, streaming, mob LOD, and GPU-leak benchmark (`--save` / `--compare`) | ~3 s |
| `node scripts/gate.mjs --only smoke.js` | 6×220 full-simulation world smoke checks | ~3 min |
| `npm run test:quick` / `npm test` | repo/core/feature test suites | 45 s / 11 min |

Full build contract: [docs/BUILD.md](docs/BUILD.md). Testing guide: [docs/TESTING.md](docs/TESTING.md).

**Browser checks are always muted.** If you drive the game in a browser for testing, use headless Chrome with
`--mute-audio`, and set `soundOn=false; if(AC)AC.suspend()` on every page load. See [docs/QA.md](docs/QA.md).

## Project map

```
src/                 the game's JavaScript, joined in src/ORDER.txt order + inlined ES modules
  esm/               JSDoc-typed ES modules (errors, resources, entities, state, loop, index)
  core/ world/ entities/ ui/ features/     the original sandbox, PARTs 1-52
  ai_players/        PART 53, the offline AI players
  purgatory/         PART 55, Puppet Purgatory
  creativity/        PART 56, easels, record players, jukeboxes
  malgorath/         PART 57, the Malgorath Update (OG)
  boot/              OG-only compatibility stubs (og_only.js), node test export, and browser boot
html/                the page shell: CSS per system, DOM by region, the 26-byte tail
assets/              logo.png, title/ (menu panorama), vendor/ (three.js r128, bundled)
scripts/             build, compat_build, typecheck, serve, bump, release, gate, changelog (Node, zero deps)
tests/               core/regression.mjs, smoke/feature suites, fixtures
tools/               headless benchmark (bench.mjs), QA rigs, secrets scan
docs/                how everything works (start with ARCHITECTURE.md)
```

The horror features live in `src/features/part47.js` to `part50.js`: the Eternal Snail, the jumpscares, the guilt
ghosts and "the others" (a few rare, unsettling events). They are ordinary source files like the rest.

## Documentation

| | |
|---|---|
| [CONTRIBUTING.md](CONTRIBUTING.md) | how to make a change, add a feature, write tests, bump the version; the rules |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | how the game is put together: the PART map, systems, conventions, how each update hooks in |
| [docs/BUILD.md](docs/BUILD.md) | the build contract, order files, guards |
| [docs/TESTING.md](docs/TESTING.md) | the suites, the gate, how to write a test, the rig field manual |
| [docs/QA.md](docs/QA.md) | muted browser QA |
| [docs/ASSETS.md](docs/ASSETS.md) | the packed art, where the source art lives, how to repack |
| [docs/RELEASING.md](docs/RELEASING.md) | version bumps, patch notes, releases |
| [docs/LANDMINES.md](docs/LANDMINES.md) | things that have bitten before |
| [docs/PARITY.md](docs/PARITY.md) | the byte-for-byte proof of the move into this repo (historical), and the check you can run today |
| [docs/ROADMAP.md](docs/ROADMAP.md) | what comes next: lazy textures, ES modules, a newer three.js |
| [docs/LEGACY.md](docs/LEGACY.md) | where every old file went |
| [CLAUDE.md](CLAUDE.md) | the guide for AI coding sessions working in this repo |
| [THIRD_PARTY.md](THIRD_PARTY.md) | third-party code and models, with their licences |

## Licence

Source-available, no redistribution: you may play it, read it, tinker with it and make videos of it, but not hand it out
or sell it. The full terms are in [LICENSE](LICENSE). Third-party components keep their own licences
([THIRD_PARTY.md](THIRD_PARTY.md)). The AI players need your own Anthropic key; nothing in this repository includes one.
