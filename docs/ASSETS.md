# Assets

DINGLECRAFT uses procedural 16 px textures and sculpted Blender 3D models: every block texture, mob face, and item icon is painted
procedurally in code (`src/core/p02_atlas_icons.js`, enriched by `src/visuals/v5_world_atlas.js` & `v3b_item_icons.js`), and
**175 sculpted cartoony 3D models** (Blender 3.6.23, `91,088 tris`) are packed as Int16LE+Uint16LE base64 into
`src/visuals/v7_blender_data.js` (editable source: `out/blender/dinglecraft_models.blend`, scripts: `tools/blender/`), keeping the
single-file offline build around **~8.8 MB**.

## What is in `assets/`

```
assets/
  logo.png                    the title-screen logo (inlined into html/dom/title.html by the build; metadata-stripped PNG)
  title/                      the title panorama: pano_0..5.webp (six 90-degree cube faces, VP8-only) + pano.json;
                              inlined as {{TITLE_PANO_JSON}}, converted to off-heap Blob URLs at runtime, and cleared from DOM
  vendor/                     three.r128.min.js (MIT, byte-identical to the official r128 build) + three.LICENSE;
                              inlined as {{THREE_JS}}, so the game plays completely offline (THIRD_PARTY.md)
```

## Making new art (paid)

The Hyperreal art was generated with fal.ai models and post-processed locally. The drivers are in `tools/art/`
(`texpacks/`, `purgatory/`, `malgorath/`), and every paid call goes through `tools/art/fal.mjs`:

- **Bring your own key:** `FAL_KEY` in the environment, or in the dotenv file named by `DINGLE_ENV_PATH`, or in the repo's
  `.env`. It is never printed.
- **Fail-closed budget:** the ledger folder is `FAL_LEDGER_DIR` (default `.art-ledger/`, gitignored), holding
  `costs.md` and a `BUDGET` file; `FAL_BUDGET_USD` works when there is no `BUDGET` file. With neither, the client refuses
  to run, and it refuses any call that would pass the cap. To keep using an existing ledger, point `FAL_LEDGER_DIR` at
  its folder (outside the repo).
- Never run an art driver from a test, a CI job or an automated session. Look at the review sheets (5×6 contact sheets)
  before picking anything.
- fal's content checker refuses some prompts (a charred human face was refused; the Malgorath Husk kept the charred
  zombie look instead).
- The terms of the models used (nano-banana-pro, patina, z-image) matter for publishing: read them before you publish
  anything made with them.

## Other embedded data

Some art lives in code, not in `assets/`: the 3D tool models (`TOOL3D` in `src/features/p29_tool_models.js`, from CC0
packs), the 3D weapon models (`WPN3D` in `src/features/p30_weapon_models_icons.js`, one 220 KB line), the gadget and
skateboard models (credited in the Help screen), and the Hyperreal cast's procedural models (`src/texpacks/models/`,
`src/malgorath/hr/models/`). Moving the big data literals out of the code is on the [roadmap](ROADMAP.md).
