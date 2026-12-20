# Offline renderer and performance plan

[Roadmap](ROADMAP.md) · Starting point `8f6aa1d` · Proposed releases v7.3 and v7.4

Ship one HTML file that opens from disk with networking disabled. Keep v7.2 as the rollback build. Preserve world format, player settings and OG visuals. Each numbered task is a separate reviewable change. Run the quick suite on each change and the full release gate at each release.

## Phase 1 — v7.3 compatibility and recovery

1. **Test the candidate first.** Extend `tools/qa/windows_check.mjs` and the Windows workflow. Launch fresh profiles in Chrome and Edge. Before page scripts run, block only WebGL 2, then both WebGL APIs, in separate runs. Assert the matrix below. Fail on unexpected console errors or network requests. Keep the normal run and the byte comparison.
2. **Integrate the fallback.** Bump to v7.3 before changing game bytes. Move renderer selection from `scripts/compat.mjs` into `scripts/build.mjs` and `html/99_scripts.html`. Inline both licensed bundles, initialize only one on the game canvas and apply the Lambert lighting correction only to r187. Remove the HTML string rewrites once the main build passes both paths. Update vendor checks, credits and build documentation. Verify the 45,000,000-byte limit and identical Windows and local builds.
3. **Apply settings consistently.** Reuse `tpCaps`, `tpAutoQ` and `hrWWhy` in the graphics menu and pack loader. Explain unsupported controls. Test a saved Hyperreal preference on WebGL 1, then reopen on WebGL 2. Keep the original preference. Test limited texture arrays and missing float targets separately.
4. **Recover lost contexts.** Exercise `WEBGL_lose_context` during OG play, Hyperreal play and a pack change. Check existing Three.js recovery and `hrWRestore` first. In `p07h_boot_loop.js` suspend play during loss, cancel stale work and resume only after a successful render. Preserve manual pause. If restoration fails, show recovery instructions and preserve the last good save. Repeat three times and verify one animation loop, working input and unchanged inventory.
5. **Audit and release.** Check both paths for obsolete renderer properties, warnings and shader failures in terrain, water, paintings, shadows and Malgorath. Run the three real-renderer suites, OG replays, old-save round trips and the matrix. Compare screenshots against v7.2. Investigate any changed replay before accepting new fixtures.

| Browser capability | Expected result |
|---|---|
| WebGL 2 | r187, OG → each supported Hyperreal tier → OG |
| WebGL 1 only | r128, OG, Hyperreal unavailable with explanation |
| Neither | Legible alert, no crash or save changes |

For each playable path, load copies of v7.1 and v7.2 saves, play 200 frames, change a block, save, reload and verify block, position and inventory. Check a real older device before claiming hardware coverage.

## Phase 2 — v7.4 performance

### Running the v7.3 idle benchmark

Use a dedicated test profile with no personal saves. Build the current source, then start a muted Chromium browser and run the measurement from the repo root with Node 22.

```sh
npm run build
tools/qa/chrome.sh 9461
node tools/qa/texpacks/perf.mjs --port 9461
```

The launcher prints the browser PID. Stop that process after testing. The runner loads the local file, starts a creative world at seed 1337 and distance 4, and captures three runs at 1280×720. Each run uses 120 warmup frames and 600 samples. Set `--frames 3 --warmup 2` for a plumbing check only. The JSON under `out/qa/perf/` records the median of the three p95 times, per-run timing, rendering counts and hardware metadata.

A one-pixel readback synchronizes the browser and GPU. That adds overhead, so compare identical configurations. Historical gl.finish timings below include queued work and cannot be compared directly. Do not use software rendering results as hardware FPS estimates.

### Initial diagnostic completed on v7.2

Rebuilt with `node scripts/compat.mjs`. Offline headless Chromium with SwiftShader, 640×360, survival seed 1337, distance 3, spawning and day cycle off. Used `tools/qa/texpacks/tB_browser.js` with `bqa.perf({frames:60,tiers:[]})` after six setup frames. The helper warms up for 20 more frames, times OG with gl.finish, then attempts Hyperreal even with an empty tier list.

| Context | Mean ms | p95 ms | Calls | Triangles | Pack after request |
|---|---:|---:|---:|---:|---|
| WebGL 1 forced, r128 | 16.37 | 27.70 | 37 | 49,900 | OG |
| WebGL 2, r187 | 13.22 | 28.00 | 43 | 52,293 | Hyperreal |

Both worlds stayed playable with zero reported GL or page errors. One short run with different draw counts cannot establish a speed advantage. Repeat with identical camera and world snapshots on physical GPUs.

### Work order

1. **Capture a baseline.** Start now on v7.2 and repeat on the frozen v7.3 build before editing runtime code. Extend the existing browser helper to skip unsupported tiers, verify the active pack and export JSON under `out/qa/perf/`. Record commit, browser, CPU, GPU, viewport, actual buffer size, render distance and settings. Use a fixed save and input replay for idle spawn, crossing 16 chunk boundaries, a crowded fight and Purgatory swamp. Warm 120 frames, sample 600 frames, repeat three times per scene. Report median run p95, p99, mean, frames over 50 ms, calls, triangles and resource counts.
2. **Locate the largest cost.** Capture browser traces and normal animation-frame intervals separately from synchronized helper timings. Compare the same scene at half resolution. Measure generation, meshing, upload and total chunk time in `src/world/p03d_mesher.js`. Record queue depth and time until visible terrain finishes loading. The existing 8 ms check runs before each job, so measure overruns.
3. **Fix one measured bottleneck.** Bump to v7.4 before runtime edits. If chunk spikes dominate, test deferring a rebuild when the remaining budget is too small. If CPU draw submission dominates, test instancing one repeated prop. If GPU time dominates, isolate shadows and post-processing. If allocation spikes dominate, reuse one high-volume temporary buffer. Defer workers and greedy meshing until a trace justifies them. Verify transparent faces, lighting, collisions and edit visibility.
4. **Check memory stability.** Warm all tiers, run `bqa.mem(5)`, then repeat after ten world reloads and a 20-minute traversal. Compare the same settled scene and tier. Inspect retained textures, geometry, programs, render targets and heap. Trace persistent growth to its owner before changing disposal.
5. **Decide and release.** Proposed targets are p95 ≤16.7 ms on integrated graphics at 1280×720 OG and ≤33.3 ms on older hardware at 960×540 OG, both at distance 4. Keep a change if it improves the affected p95 or spike count beyond repeat-run noise without slowing terrain completion or regressing another scene by more than 5%. Report missed targets explicitly. Preserve the existing Purgatory test limits for average generation (3 ms) and meshing (6 ms, 11 ms in swamp). Repeat Phase 1 checks.

## Release checklist for both phases

Use `npm test` during development. When preparing a release, run `npm run gate -- --jobs 3 --keep-going` once on the final candidate. Review skips, failures and candidate browser results. Run `npm run release` only for a green matching build. Compare the downloadable HTML with the tested artifact, verify Windows reproduction and retain the previous file for rollback. Never overwrite a player's save during QA.
