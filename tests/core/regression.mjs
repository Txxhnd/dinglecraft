#!/usr/bin/env node
// @ts-check
// Automated regression test suite for DINGLECRAFT:
//   1. Native ES module unit tests (errors, resources, entities, state, loop)
//   2. Real Three.js r128 geometry/InstancedMesh/simulation-vs-render checks
//   3. Save system (rotating backups, checksum tamper detection, repair, quota retry, undo)
//   4. UX/controls (keybindings, invert-Y, camera smooth, res/UI scaling, a11y, perf HUD, inv)
//   5. Offline single-file HTML self-containment verification
import { checkBlenderData } from '../visuals/blender_data.mjs';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createRuntime } from '../../src/esm/index.mjs';

const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..');
const GAME_JS = path.join(REPO, 'build', 'game.js');
const THREE_JS = path.join(REPO, 'assets', 'vendor', 'three.r128.min.js');
const STUBS_JS = path.join(REPO, 'tests', 'core', 'stubs.js');
const HTML_FILE = path.join(REPO, 'DINGLECRAFT.html');

let passed = 0;
let failed = 0;

/**
 * @param {string} name
 * @param {() => void | Promise<void>} fn
 */
async function test(name, fn) {
  try {
    await fn();
    passed++;
  } catch (err) {
    failed++;
    console.error('FAIL:', name, '-', err instanceof Error ? err.message : err);
  }
}

// =========================================================================
// 1. Native ES Module Unit Tests
// =========================================================================
await test('esm: error handler logs, throttles notifications, and safeCall catches', () => {
  const notices = [];
  const rt = createRuntime({ notify: (m) => notices.push(m), });
  const e1 = rt.errors.report('save', new Error('disk full'));
  assert.equal(e1.scope, 'save');
  assert.equal(e1.message, 'disk full');
  rt.errors.report('save', new Error('disk full 2'));
  assert.equal(notices.length, 1, 'same-scope notifications should throttle');
  const fb = rt.errors.safeCall('math', () => { throw new Error('boom'); }, 42);
  assert.equal(fb, 42);
  assert.equal(rt.errors.getLog().length, 3);
});

await test('esm: resource manager deduplicates shared assets and disposes transient/materials', () => {
  const rt = createRuntime();
  let builds = 0;
  const g1 = rt.resources.getOrCreate('geo', 'box_1', () => ({ id: ++builds }));
  const g2 = rt.resources.getOrCreate('geo', 'box_1', () => ({ id: ++builds }));
  assert.equal(g1, g2);
  assert.equal(builds, 1);

  let td = 0;
  rt.resources.trackTransient({ dispose() { td++; } });
  assert.equal(rt.resources.disposeTransient(), 1);
  assert.equal(td, 1);

  const shared = { dispose() { throw new Error('must not dispose shared'); } };
  let md = 0;
  const unique = { dispose() { md++; } };
  assert.equal(rt.resources.disposeMaterials([shared, unique, unique], new Set([shared])), 1);
  assert.equal(md, 1);
  assert.equal(rt.resources.stats().disposed, 2);
});

await test('esm: entity manager registers IDs, idempotent markDead, and prunes cleanly', () => {
  const rt = createRuntime();
  /** @type {any[]} */
  const list = [];
  const a = rt.entities.register(list, { t: 'drop' });
  const b = rt.entities.register(list, { t: 'mob' });
  assert.ok(a._eid && b._eid && b._eid > a._eid);
  assert.deepEqual(rt.entities.countByType(list), { drop: 1, mob: 1 });

  let cleanups = 0;
  assert.equal(rt.entities.markDead(a, () => cleanups++), true);
  assert.equal(rt.entities.markDead(a, () => cleanups++), false, 'markDead must be idempotent');
  assert.equal(cleanups, 1);
  assert.equal(rt.entities.prune(list), 1);
  assert.equal(list.length, 1);
  assert.equal(list[0], b);
});

await test('esm: game state facade and decoupled simulation/render loop', () => {
  const rt = createRuntime();
  let p = true;
  rt.state.bind({ getPlaying: () => p, getDim: () => 'nether', getChunkCount: () => 12 });
  assert.equal(rt.state.snapshot().playing, true);
  assert.equal(rt.state.snapshot().dim, 'nether');
  assert.equal(rt.state.snapshot().chunks, 12);

  let simCount = 0;
  let renCount = 0;
  const errs = [];
  const loop = rt.createFrameLoop({
    simulate: () => { simCount++; },
    render: () => { renCount++; if (renCount === 2) throw new Error('gl hiccup'); },
    onError: (phase, err) => errs.push([phase, String(err)]),
  });
  loop.stepSim(0.016);
  assert.equal(simCount, 1);
  assert.equal(renCount, 0, 'simulation can step without rendering');
  loop.tick(16, 1);
  loop.tick(32, 1);
  assert.equal(simCount, 3);
  assert.equal(errs.length, 1);
  assert.equal(errs[0][0], 'render');
});

// =========================================================================
// 2. Real Three.js r128 + Built Game Runtime Regression Suite
// =========================================================================
const require = createRequire(import.meta.url);
const realLog = console.log.bind(console);
globalThis.console = { ...console, log: () => {}, warn: () => {} };
globalThis.setInterval = () => 0;
globalThis.setTimeout = () => 0;
globalThis.requestAnimationFrame = () => 0;
require(STUBS_JS);

// Mock localStorage / window.storage with quota injection support
const store = new Map();
let failQuotaOnce = false;
/** @type {any} */ (globalThis.window).localStorage = {
  get length() { return store.size; },
  key(i) { return [...store.keys()][i] ?? null; },
  getItem(k) { return store.has(k) ? store.get(k) : null; },
  setItem(k, v) {
    if (failQuotaOnce && k.startsWith('vx_vxw:')) {
      failQuotaOnce = false;
      const err = new Error('QuotaExceededError');
      err.name = 'QuotaExceededError';
      /** @type {any} */ (err).code = 22;
      throw err;
    }
    store.set(k, String(v));
  },
  removeItem(k) { store.delete(k); },
};
/** @type {any} */ (globalThis.window).storage = {
  async get(k) { const v = /** @type {any} */ (globalThis.window).localStorage.getItem('vx_' + k); return v == null ? null : { key: k, value: v }; },
  async set(k, v) { /** @type {any} */ (globalThis.window).localStorage.setItem('vx_' + k, v); return { key: k, value: v }; },
  async delete(k) { /** @type {any} */ (globalThis.window).localStorage.removeItem('vx_' + k); return { key: k, deleted: true }; },
  async list(pf) {
    const keys = [];
    for (const k of store.keys()) if (k.startsWith('vx_' + (pf || ''))) keys.push(k.slice(3));
    return { keys };
  },
};

// Load REAL three.r128.min.js while keeping stub WebGLRenderer
const StubRenderer = /** @type {any} */ (globalThis).THREE.WebGLRenderer;
/** @type {any} */ (globalThis).self = globalThis;
(0, eval)(fs.readFileSync(THREE_JS, 'utf8'));
/** @type {any} */ (globalThis).THREE.WebGLRenderer = StubRenderer;

const gameCode = fs.readFileSync(GAME_JS, 'utf8')
  + '\nglobalThis.__reg={voSkelMesh,voAnimMob,spawnMob,mg2AddBrain,agSpawnBody,updateMob,hurtMob,emitNoise,DC_RT,DC_LOOP,stepSimulation,renderFrame,chunks,entities,cloudG:()=>cloudG,sunL:()=>sunL,matWat:()=>matWat,matCut:()=>matCut,matDec:()=>matDec,SHD,updateUnderwaterPost,meshChunk,applyMesh,ckey,toggleXray,xrayRefresh,saveToStorage,listWorlds,getSaveMeta,listBackups,restoreBackup,deleteWorldData,undoDeleteWorld,validateSave,repairSave,storageUsage,KEYBINDS,kbApply,kbReset,look,drainLook,setResScale,getRes:()=>RES_SCALE,getRD:()=>RD,getTime:()=>timeOfDay,setTime:v=>{timeOfDay=v;},getPaused:()=>paused,getCamMode:()=>camMode,getCurFov:()=>curFov,camera:()=>camera,photoOpen:()=>photoOpen,openPhoto,closePhoto,photoCam,photoCropRect,photoApplyPreset,photoSaveSlot,photoClearSlot,PHOTO,isLowPowerGPU,noReplays:()=>(typeof recFrame==="undefined"&&typeof rpIntro==="undefined"&&typeof RP==="undefined"),uiCompute,A11Y,applyA11y,GFX,applyGfxPreset,applyGfxSettings,shadowMapRes,gfxLoadEstimate,setPerf:v=>{PERF_MODE=v;},updatePerfHud,setInvY:v=>{INVERT_Y=v;},setSmooth:v=>{CAM_SMOOTH=v;},invCollectStack,MODAL,P:()=>P,B,AGENTS,agJoinAll,agLeaveAll,agPoiRemember,agPoiFind,agLmem,agSnapshot,agRestore,offSay,setOffChat:v=>{OFF_CHAT=!!v;},navStart,navStep,tickBots,CHAT,hnPAnim,hnKAnim,hnHAnim};\n';
delete /** @type {any} */ (globalThis).__VOXTEST;
(0, eval)(gameCode);

const R = /** @type {any} */ (globalThis).__reg;
const V = /** @type {any} */ (globalThis).__vox;

V.startNewWorld('regworld', '1337', 's');
V.GR.snail = false; V.GR.jsc = 0; V.GR.mobSpawn = false;

await test('r128: chunk meshes have real BufferAttribute indices, bounding spheres, and InstancedMesh clouds', () => {
  for (let i = 0; i < 12; i++) {
    R.stepSimulation(0.016);
    R.renderFrame(0.016);
  }
  let meshes = 0;
  let tris = 0;
  for (const ch of R.chunks.values()) {
    if (!ch.meshes) continue;
    for (const m of ch.meshes) {
      meshes++;
      const idx = m.geometry.getIndex();
      assert.ok(idx && idx.isBufferAttribute, 'chunk index must be a real THREE.BufferAttribute');
      assert.ok(idx.count > 0);
      assert.ok(m.geometry.boundingSphere && Number.isFinite(m.geometry.boundingSphere.radius));
      tris += idx.count / 3;
    }
  }
  assert.ok(meshes > 0 && tris > 1000);
  const cg = R.cloudG();
  assert.ok(cg.children.length === 1 && cg.children[0].isInstancedMesh);
  assert.equal(R.DC_RT.state.snapshot().playing, true);
  assert.ok(R.DC_RT.state.snapshot().chunks > 0);
});

await test('save: rotating backups, tamper checksum, NaN/null repair, quota retry, and undo delete', async () => {
  assert.equal(await R.saveToStorage('regworld', true), true);
  R.P().x += 1; assert.equal(await R.saveToStorage('regworld', true), true);
  R.P().x += 1; assert.equal(await R.saveToStorage('regworld', true), true);
  R.P().x += 1; assert.equal(await R.saveToStorage('regworld', true), true);
  assert.deepEqual(await R.listWorlds(), ['regworld']);
  const baks = await R.listBackups('regworld');
  assert.equal(baks.length, 3);

  const raw = store.get('vx_vxw:regworld');
  const meta = await R.getSaveMeta('regworld');
  assert.equal(R.validateSave(JSON.parse(raw), raw, meta.csum).ok, true);
  const bad = raw.replace('"seed":1337', '"seed":9999');
  assert.equal(R.validateSave(JSON.parse(bad), bad, meta.csum).csumMismatch, true);

  const broken = JSON.parse(raw);
  broken.player.x = null;
  broken.player.inv = null;
  broken.ents = [{ t: 'cow', x: 1, y: 2, z: 3 }, { t: 'pig', x: null, y: 1, z: 1 }];
  const { save: fixed, fixes } = R.repairSave(broken);
  assert.ok(fixes.length >= 3);
  assert.equal(fixed.ents.length, 1);

  failQuotaOnce = true;
  R.P().x += 2;
  assert.equal(await R.saveToStorage('regworld', true), true);

  await R.deleteWorldData('regworld');
  assert.equal((await R.listWorlds()).length, 0);
  assert.equal(await R.undoDeleteWorld(), 'regworld');
  assert.deepEqual(await R.listWorlds(), ['regworld']);
});

await test('ux: keybindings, invert-Y, camera smooth, scaling, a11y, perf HUD, and stack collect', () => {
  R.kbApply({ fwd: 'ArrowUp' });
  assert.equal(R.KEYBINDS.fwd, 'ArrowUp');
  R.kbReset();
  assert.equal(R.KEYBINDS.fwd, 'KeyW');

  const p0 = R.P().pitch;
  R.setInvY(true); R.setSmooth(0); R.look(0, 100, 0.002);
  assert.ok(R.P().pitch > p0);
  R.setInvY(false); R.setSmooth(0.5);
  const y0 = R.P().yaw;
  R.look(100, 0, 0.002);
  assert.equal(R.P().yaw, y0);
  R.drainLook(0.016);
  assert.ok(R.P().yaw < y0);
  R.setSmooth(0);

  R.setResScale(0.75);
  assert.equal(R.getRes(), 0.75);
  assert.equal(R.uiCompute(0.75, 1280, 720, 1).eff, 0.75);

  R.A11Y.hc = true; R.applyA11y();
  R.setPerf(2); R.updatePerfHud(0.016);
  assert.ok(document.getElementById('perfhud').innerHTML.includes('1% low'));

  R.P().inv[0] = { id: R.B.STONE, count: 10 };
  R.MODAL.slots = [{ kind: 'n', home: 'inv', get: () => R.P().inv[0], set: (v) => { R.P().inv[0] = v; } }];
  const held = { id: R.B.STONE, count: 5 };
  R.invCollectStack(held);
  assert.equal(held.count, 15);
  R.MODAL.slots = [];
});

await test('gfx: presets, shadow map tiers, AO remesh, fog/clouds/weather/water, and load estimator', () => {
  R.applyGfxPreset('fast', true);
  assert.equal(R.GFX.preset, 'fast');
  assert.equal(R.getRes(), 0.75);
  assert.equal(R.GFX.wth, 0);
  assert.equal(R.GFX.wat, 0);
  assert.equal(R.shadowMapRes(), 0);
  assert.equal(R.gfxLoadEstimate().cls, 'light');

  R.applyGfxPreset('fancy', true);
  assert.equal(R.GFX.preset, 'fancy');
  assert.equal(R.GFX.shq, 2);
  assert.equal(R.shadowMapRes(), 1024);

  // Changing AO marks chunks dirty and re-meshes cleanly with real r128 BufferAttributes
  R.GFX.ao = 0;
  R.applyGfxSettings({ remeshAO: true });
  for (let i = 0; i < 6; i++) { R.stepSimulation(0.016); R.renderFrame(0.016); }
  for (const ch of R.chunks.values()) {
    if (!ch.meshes) continue;
    for (const m of ch.meshes) {
      assert.ok(m.geometry.getIndex().isBufferAttribute);
      assert.ok(m.geometry.getIndex().array instanceof Uint16Array, 'chunk index buffer should use Uint16Array when vc <= 65535');
      assert.equal(m.matrixAutoUpdate, false, 'static chunk mesh should disable matrixAutoUpdate');
    }
  }
  R.applyGfxPreset('balanced', true);
});

await test('ai: diagonal A*, persistent lmem round-trip, offline dialogue variety, and LOD tick', () => {
  R.agJoinAll(true);
  assert.ok(R.AGENTS.length === 3);
  const brad = R.AGENTS[0];
  R.agPoiRemember(brad, 'forest', brad.x + 12, 40, brad.z - 18);
  R.agPoiRemember(brad, 'mine', brad.x + 45, 22, brad.z + 30);
  assert.equal(R.agPoiFind(brad, 'forest', 100).x, Math.round(brad.x + 12));
  R.agLmem(brad).goal = 'gather:wood';

  // Round-trip persistent lmem through snapshot/restore
  const snap = { bots: R.agSnapshot() };
  assert.ok(snap.bots && snap.bots.list[0].lmem && snap.bots.list[0].lmem.pois.length === 2);
  R.agLeaveAll();
  R.AGENTS.length = 0;
  R.agRestore(snap);
  assert.equal(R.AGENTS[0].lmem.pois.length, 2);
  assert.equal(R.AGENTS[0].lmem.goal, 'gather:wood');

  // Offline dialogue produces non-empty, anti-repeating lines when enabled
  R.setOffChat(true);
  R.AGENTS[0].online = true;
  assert.equal(R.offSay(R.AGENTS[0], 'replyFollow'), true);
  R.AGENTS[0]._offSayT.replyFollow = -999;
  assert.equal(R.offSay(R.AGENTS[0], 'replyFollow'), true);
  assert.equal(R.AGENTS[0]._offHist.length, 2);
  assert.notEqual(R.AGENTS[0]._offHist[0], R.AGENTS[0]._offHist[1]);
  R.setOffChat(false);

  // Run tickBots across loaded chunks cleanly
  for (let i = 0; i < 6; i++) R.tickBots(0.016);
  R.agLeaveAll();
});

await test('laptop: cool/quiet preset, replays removed, and Photo Mode round-trip', () => {
  // Replays completely removed
  assert.equal(R.noReplays(), true, 'recFrame, rpIntro, and RP must be undefined');

  // Laptop preset matches coolest/quietest target
  R.applyGfxPreset('laptop', true);
  assert.equal(R.GFX.preset, 'laptop');
  assert.equal(R.getRD(), 5);
  assert.equal(R.getRes(), 0.75);
  assert.equal(R.GFX.shq, 0);
  assert.equal(R.GFX.ao, 1);
  assert.equal(R.GFX.tlit, 2);
  assert.equal(R.GFX.wth, 0);
  assert.equal(R.GFX.wat, 0);
  assert.equal(R.GFX.fps, 60);
  assert.equal(R.GFX.msaa, 0);
  assert.equal(R.gfxLoadEstimate().cls, 'light');
  R.applyGfxPreset('balanced', true);

  // Photo Mode round-trip preserves exact player state + applies roll/FOV/crop safely
  R.setTime(0.37);
  const y0 = R.P().yaw, p0 = R.P().pitch, f0 = R.getCurFov(), cf0 = R.camera().fov, cm0 = R.getCamMode(), pa0 = R.getPaused();
  R.openPhoto();
  assert.equal(R.photoOpen(), true);
  assert.equal(R.getPaused(), true);
  R.PHOTO.roll = 18;
  R.PHOTO.fov = 52;
  R.PHOTO.yaw += 0.5;
  R.PHOTO.pitch -= 0.2;
  R.setTime(0.82);
  R.photoCam();
  assert.ok(Math.abs(R.camera().rotation.z - (18 * Math.PI / 180)) < 1e-4);
  assert.equal(R.camera().fov, 52);

  const sq = R.photoCropRect(1440, 900, '1:1');
  assert.deepEqual(sq, { sx: 270, sy: 0, sw: 900, sh: 900 });
  const wide = R.photoCropRect(1440, 900, '21:9');
  assert.equal(wide.sw, 1440);
  assert.ok(wide.sh < 900 && wide.sy > 0);
  assert.equal(R.KEYBINDS.photo, 'F2');

  // Photo Mode presets + Preset Time toggle + persistent custom slot round-trip
  assert.equal(R.photoApplyPreset('cinematic', true), true);
  assert.equal(R.PHOTO.fov, 48);
  assert.equal(R.PHOTO.crop, '21:9');
  assert.equal(R.PHOTO.filter, 'cool');
  assert.equal(R.PHOTO.vig, 34);
  R.PHOTO.applyTod = true;
  assert.equal(R.photoApplyPreset('golden', true), true);
  assert.ok(Math.abs((R.getTime() % 1) - 0.48) < 1e-4);
  R.PHOTO.applyTod = false;
  R.setTime(0.22);
  assert.equal(R.photoApplyPreset('midnight', true), true);
  assert.ok(Math.abs((R.getTime() % 1) - 0.22) < 1e-4);
  R.PHOTO.applyTod = true;

  R.PHOTO.fov = 59; R.PHOTO.vig = 44; R.PHOTO.filter = 'vivid';
  assert.equal(R.photoSaveSlot(0), true);
  assert.equal(R.photoApplyPreset('default', true), true);
  assert.equal(R.PHOTO.fov, 75);
  assert.equal(R.photoApplyPreset('slot0', true), true);
  assert.equal(R.PHOTO.fov, 59);
  assert.equal(R.PHOTO.vig, 44);
  assert.equal(R.PHOTO.filter, 'vivid');
  assert.equal(R.photoClearSlot(0), true);

  R.closePhoto();
  assert.equal(R.photoOpen(), false);
  assert.equal(R.P().yaw, y0);
  assert.equal(R.P().pitch, p0);
  assert.equal(R.getCurFov(), f0);
  assert.equal(R.camera().fov, cf0);
  assert.equal(R.camera().rotation.z, 0);
  assert.equal(R.getCamMode(), cm0);
  assert.equal(R.getPaused(), pa0);
  assert.ok(Math.abs(R.getTime() - 0.37) < 1e-6);
});

await test('snake: follows apples nose-first, flicks its tongue and grows a trailing segment', () => {
  const { x, y, z } = R.P();
  V.spawnMob('snake', x, y + 12, z);
  const snake = R.entities.at(-1);
  const head = snake.mesh.getObjectByName('snakehead');
  const tongue = head.getObjectByName('snaketongue');
  assert.ok(tongue.isMesh && tongue.geometry.attributes.position.count > 0);
  V.spawnDrop(x, y + 12, z + 4, { id: V.IT.APPLE, count: 1 }, 0, 0, 0);
  const apple = R.entities.at(-1);
  for (const [dx, dz] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
    apple.x = snake.x + dx * 4;
    apple.z = snake.z + dz * 4;
    R.stepSimulation(1 / 60);
    const mouth = tongue.getWorldPosition(head.position.clone()).sub(head.position);
    assert.ok(mouth.x * dx + mouth.z * dz > 0.2, 'mouth must lead the head');
    assert.ok(snake.vx * dx + snake.vz * dz > 0);
  }
  apple.x = snake.x + 0.2;
  apple.z = snake.z;
  R.stepSimulation(1 / 60);
  assert.equal(snake.segMeshes.length, 1);
  const flick = new Set();
  for (let i = 0; i < 32; i++) {
    R.stepSimulation(1 / 60);
    flick.add(tongue.visible ? tongue.scale.z : 0);
  }
  assert.deepEqual(flick, new Set([0, 0.15, 1.25]));
  const tail = snake.segMeshes[0].position;
  assert.ok(Math.hypot(tail.x - snake.x, tail.z - snake.z) > 0.5);
});

await test('Blender outlines stay centered on displaced parts and preserve controls', () => {
  for (const key of ['skel', 'mgmorsel', 'nuker', 'esnail', 'tool_pick', 'pig']) {
    const mesh = key === 'tool_pick' ? V.voBlenderItemMesh(key, 1).children[1]
      : V.voBlenderMobMesh(key).G.getObjectByName('bl_body').children[0];
    const outline = mesh.getObjectByName('vo_outline');
    const center = mesh.geometry.boundingSphere.center;
    mesh.updateMatrixWorld(true);
    if (key === 'pig') assert.equal(outline.position.length(), 0);
    else assert.ok(outline.localToWorld(center.clone()).distanceTo(mesh.localToWorld(center.clone())) < 1e-6, key);
  }
});

await test('Blender rigs: blink, furrow, flap and recover from attacks', () => {
  for (const key of ['zombie', 'imp', 'cherub', 'valkyra', 'dking', 'dragon']) {
    const { G } = V.voBlenderMobMesh(key);
    const rig = G.userData.voRig;
    const eyes = rig.eyes[0].g;
    assert.equal(eyes.parent, rig.head);
    const e = { mesh: G, mode: 'chase', atkT: 1.2, fT: 2, hp: 1 };
    rig._idleT = 3.57 - rig._blinkPhase;
    V.voAnimMob(e, 0.01, V.MOBT[key]);
    assert.ok(eyes.scale.y < 0.1);
    const flap = rig.wings[0]?.rotation.y;
    if (key === 'zombie') {
      for (const brow of rig.brows) {
        assert.ok(brow.g.position.y < brow.baseY);
        assert.ok(brow.g.rotation.z * brow.side > 0);
      }
    }
    if (key === 'valkyra') assert.ok(rig.aR.rotation.x > 0.3);
    if (key === 'dragon' || key === 'dking') assert.ok(rig.jaw.rotation.x < -0.5);
    Object.assign(e, { mode: 'idle', atkT: 0, fT: 0, hp: V.MOBT[key].hp });
    for (let i = 0; i < 3; i++) V.voAnimMob(e, 0.06, V.MOBT[key]);
    assert.equal(eyes.scale.y, 1);
    if (key === 'zombie') assert.equal(rig.brows[0].g.position.y, rig.brows[0].baseY);
    if (key === 'valkyra') assert.equal(rig.aR.rotation.x, 0);
    if (key === 'dragon' || key === 'dking') assert.ok(rig.jaw.rotation.x > -0.1);
    if (key === 'imp' || key === 'cherub') {
      assert.notEqual(rig.wings[0].rotation.y, flap);
      assert.equal(rig.wings[0].rotation.y, -rig.wings[1].rotation.y);
    }
  }
});

await test('Purgatory: gloves carry the chop warning, sac recovers and satchel follows phase', () => {
  const mp = V.getMP(), clock = mp.clock;
  try {
    mp.clock = 0.05;
    for (const [key, animate] of [['pgbigpig', R.hnPAnim], ['pgbigfrog', R.hnKAnim], ['pgbomber', R.hnHAnim]]) {
      const { G, legs } = V.voBlenderPurgBoss(key);
      const e = { mesh: G, legs, x: 0, y: 0, z: 0, yaw: 0, st: 'idle', stT: 1, rigS: { strum: 0 }, hf: { phase: 1 } };
      const pose = (/** @type {string} */ st) => { e.st = st; animate(e, 0.016, 1, 1, 2, 1); };
      pose('idle');
      if (key === 'pgbigpig') {
        pose('tossTell');
        for (const glove of legs.gl) {
          assert.ok(glove.children[0].geometry);
          assert.equal(glove.position.y, 0.18);
        }
        pose('chopTell');
        assert.ok(legs.tell.visible && legs.tell.parent === legs.gl[1]);
        assert.equal(legs.gl[1].position.y, 0);
        pose('chop');
        assert.equal(legs.tell.visible, false);
      } else if (key === 'pgbigfrog') {
        e.rigS.strum = 1;
        pose('strum');
        assert.ok(legs.sac.scale.x > 1.8);
        e.rigS.strum = 0;
        pose('idle');
        assert.equal(legs.sac.scale.x, 1);
      } else {
        assert.ok(legs.plunger.visible && !legs.satchel.visible);
        e.hf.phase = 2;
        pose('panic');
        assert.ok(!legs.plunger.visible && legs.satchel.visible);
      }
    }
  } finally {
    mp.clock = clock;
  }
});

await test('ground stride follows distance through hitches and ignores knockback', () => {
  for (const mt of ['zombie', 'skel']) {
    for (const fps of [30, 60, 120, 5]) {
      const { G } = V.voBlenderMobMesh(mt);
      const e = { mesh: G, mt, anim: 0, vx: 2, vz: 0, yaw: Math.PI / 2, onGround: true };
      for (let i = 0; i < fps; i++) V.voAnimMob(e, 1 / fps, V.MOBT[mt], 2 / fps);
      assert.ok(Math.abs(e.anim - 6.8) < 1e-6, mt + ' stride at ' + fps);
      const phase = e.anim;
      V.voAnimMob(e, .05, V.MOBT[mt], 0);
      assert.equal(e.anim, phase);
      V.voAnimMob({ ...e, hurtT: .5 }, .05, V.MOBT[mt], .3);
      assert.equal(G.userData.voRig.legs[0].g.rotation.x, 0);
    }
  }
});

await test('procedural skeleton releases its bow arm while still chasing', () => {
  const { G } = R.voSkelMesh();
  const e = { mesh: G, mt: 'skel', mode: 'chase', windup: 1 };
  V.voAnimMob(e,.05,V.MOBT.skel);
  const arm = G.userData.voRig.aR;
  assert.equal(arm.rotation.x,-1.5);
  e.windup = 0;
  V.voAnimMob(e,.05,V.MOBT.skel);
  assert.ok(Math.abs(arm.rotation.x) < .001);
});

await test('undead telegraph before impact, cancel behind cover and recover', () => {
  const player = R.P();
  const x = Math.floor(player.x), y = Math.floor(player.y) + 12, z = Math.floor(player.z);
  Object.assign(player, { x: x + 0.25, y, z: z + 0.5, mode: 's', hurtT: 0, hp: 20 });
  for (const mt of ['zombie', 'skel']) {
    const start = player.x + (mt === 'skel' ? 8 : 1.5);
    V.spawnMob(mt, start, y, player.z);
    const mob = R.entities.at(-1);
    mob.yaw = -Math.PI / 2;
    const arm = mob.mesh.userData.voRig.aR;
    const tick = () => {
      Object.assign(mob, { x: start, y, vx: 0, vy: 0 });
      R.updateMob(mob, 0.05);
    };
    const impacts = () => mt === 'skel' ? R.entities.filter(e => e.t === 'arrow').length : 20 - player.hp;
    const before = impacts();
    tick();
    const rest = arm.rotation.x;
    for (let i = 0; i < 4; i++) tick();
    assert.ok(arm.rotation.x < rest);
    assert.equal(impacts(), before);
    V.setBlock(x + 1, y + 1, z, R.B.STONE);
    for (let i = 0; i < 12; i++) tick();
    assert.equal(impacts(), before);
    assert.equal(arm.rotation.x, rest);
    V.setBlock(x + 1, y + 1, z, 0);
    for (let i = 0; i < 20; i++) tick();
    if (mt === 'skel') {
      const phase = mob.anim;
      mob.x = player.x + 5;
      mob.yaw = -Math.PI / 2;
      R.updateMob(mob, 0.05);
      assert.ok(mob.vx > 0 && mob.anim < phase, 'backstep away from player');
      assert.equal(mob.yaw, -Math.PI / 2);
    }
    assert.equal(impacts() - before, mt === 'skel' ? 1 : 3);
    assert.equal(arm.rotation.x, rest);
  }
});

await test('undead retain a close bot, cancel on its death and reacquire the player', () => {
  const p = R.P(), y = p.y, z = p.z;
  p.hurtT = 0;
  R.agJoinAll(true);
  try {
    const a = R.AGENTS[0];
    Object.assign(a, { x: p.x + 2.5, y, z, dead: false, dim: V.getDim() });
    const bot = a.e || R.agSpawnBody(a);
    Object.assign(bot, { x: p.x + 2.5, y, z });
    V.spawnMob('zombie', p.x + 1.5, y, z);
    const mob = R.entities.at(-1);
    const tick = dt => {
      Object.assign(mob, { x: p.x + 1.5, y, z, vx: 0, vy: 0, vz: 0 });
      R.updateMob(mob, dt);
    };
    tick(.05);
    assert.ok(mob.attackTarget === bot, 'closer bot selected');
    bot.x += .6;
    tick(.2);
    assert.ok(mob.attackTarget === bot, 'small distance change keeps target');
    bot.dead = true;
    const hp = p.hp;
    tick(.4);
    assert.equal(p.hp, hp);
    assert.equal(mob.windup, 0);
    assert.ok(mob.attackTarget === p);
    tick(.4);
    assert.equal(p.hp, hp - 3);
  } finally {
    R.agLeaveAll();
  }
});

await test('undead navigate an offset doorway after a wall blocks pursuit', () => {
  const p = R.P(), x = Math.floor(p.x), y = Math.floor(p.y) + 4, z = Math.floor(p.z);
  Object.assign(p, { x: x + .5, y, z: z + .5, sneak: false });
  for (let i = -1; i <= 15; i++) for (let j = -4; j <= 4; j++)
    V.setBlock(x + i, y - 1, z + j, R.B.STONE);
  for (const mt of ['zombie', 'skel']) {
    const barrier = x + (mt === 'skel' ? 10 : 4);
    const wall = id => {
      for (let j = -4; j <= 4; j++) if (j !== 2)
        for (let k = 0; k < 3; k++) V.setBlock(barrier, y + k, z + j, id);
    };
    wall(0);
    V.spawnMob(mt, barrier + 3.5, y, p.z);
    const mob = R.entities.at(-1);
    mob.mode = 'chase';
    mob.alert = 1;
    mob.yaw = -Math.PI / 2;
    R.updateMob(mob, .05);
    wall(R.B.STONE);
    mob.losT = 0;
    for (let k = 0; k < 3; k++) V.setBlock(barrier, y + k, z + 2, R.B.STONE);
    const oldZ = p.z;
    p.z -= 2;
    for (let i = 0; i < 36; i++) R.updateMob(mob, .05);
    assert.equal(mob.lastZ, oldZ, 'unseen movement must not update memory');
    assert.ok(mob.x > barrier + 1 && !mob.route, 'sealed wall stops pursuit');
    p.z = oldZ;
    for (let k = 0; k < 3; k++) V.setBlock(barrier, y + k, z + 2, 0);
    for (let i = 0; i < 110 && mob.x >= barrier; i++) R.updateMob(mob, .05);
    assert.ok(mob.x < barrier, mt + ' stuck at ' + [mob.x-x,mob.z-z]);
    wall(0);
  }
});

await test('peaceful movement: flocking, footing and alien disengagement', () => {
  const p = R.P(), x = Math.floor(p.x) + .5, y = Math.floor(p.y) + 5, z = Math.floor(p.z) + .5;
  for (let i = 0; i < 7; i++) V.setBlock(x + i - .5, y - 1, z - .5, R.B.STONE);
  const spawn = (mt, offset) => {
    V.spawnMob(mt, x + offset, y, z);
    return Object.assign(R.entities.at(-1), { onGround: true, tT: 0 });
  };
  spawn('sheep', 6);
  const sheep = spawn('sheep', 0);
  R.updateMob(sheep, .05);
  assert.ok(sheep.vx > 0 && Math.abs(sheep.vz) < .001);
  const hog = Object.assign(spawn('hellhog', 3), { mode: 'wander', dir: 0, tT: 1 });
  R.updateMob(hog, .05);
  assert.equal(hog.vz, 0);
  const alien = Object.assign(spawn('alien', 0), { mode: 'chase', mood: 'h', calmT: 45 });
  R.updateMob(alien, .05);
  assert.equal(alien.mood, 'c');
  assert.equal(alien.mode, 'idle');
});

await test('fuses and warning poses reset when a target becomes ineligible', () => {
  const p = R.P();
  for (const mt of ['boomer','creep','nuker']) {
    V.spawnMob(mt, p.x + 2, p.y, p.z);
    const mob = R.entities.at(-1);
    mob.yaw = -Math.PI / 2;
    R.updateMob(mob, .05);
    assert.ok(mob.hissed && mob.fuse > 0);
    p.dead = true;
    try {
      R.updateMob(mob, .1);
      assert.equal(mob.fuse, 0);
      assert.equal(mob.hissed, false);
      assert.equal(mob.mesh.scale.x, 1);
    } finally {
      p.dead = false;
    }
  }
});

await test('Titan shows a windup and throws once at the announced bot position', () => {
  const p = R.P(), x = p.x + 12, y = p.y + 4, z = p.z;
  R.agJoinAll(true);
  try {
    const a = R.AGENTS[0];
    Object.assign(a, { x, y, z: z + 8, dead: false, dim: V.getDim() });
    const b = a.e || R.agSpawnBody(a);
    Object.assign(b, { x, y, z: z + 8 });
    V.spawnMob('titan', x, y, z);
    const e = R.entities.at(-1);
    const tick = dt => {
      Object.assign(e, { x, y, z, vx: 0, vy: 0, vz: 0 });
      R.updateMob(e, dt);
    };
    const rocks = () => R.entities.filter(o => o.t === 'rock');
    const count = rocks().length;
    e.rockT = 0;
    tick(.05);
    assert.equal(rocks().length, count);
    tick(.35);
    assert.ok(Math.abs(e.mesh.userData.voRig.aR.rotation.x) > .4);
    b.x += 3;
    b.z = z;
    tick(.6);
    assert.equal(rocks().length, count + 1);
    const rock = rocks().at(-1);
    assert.ok(rock.vz > 9 && Math.abs(rock.vx) < .01);
    tick(.05);
    assert.equal(rocks().length, count + 1);
  } finally {
    R.agLeaveAll();
  }
});

await test('flight warnings precede release, respect cover and cancel on mounting', () => {
  const p = R.P(), x = p.x + 10, y = p.y, z = p.z;
  for (const mt of ['dragon','dking','valkyra']) {
    V.spawnMob(mt, x, y, z);
    const e = R.entities.at(-1);
    const fire = () => R.entities.filter(o => o.t === 'fireb').length;
    const count = fire();
    const tick = () => {
      Object.assign(e, { x, y, z, vx: 0, vy: 0, vz: 0, angry: true, yaw: Math.PI / 2 });
      R.updateMob(e,.05);
    };
    e.fT = 0;
    tick();
    assert.equal(fire(), count);
    assert.ok(e.pass, mt + ' warns');
    if (mt === 'dragon') {
      p.ride = e;
      try { tick(); } finally { p.ride = null; }
      assert.ok(!e.pass);
      tick();
    }
    const wall = id => V.setBlock(Math.floor(x)-5, Math.floor(y)+1, Math.floor(z), id);
    wall(R.B.STONE);
    for (let i = 0; i < 15; i++) tick();
    assert.equal(fire(), count);
    wall(0);
    e.losT = 0;
    for (let i = 0; i < 18; i++) tick();
    assert.equal(fire() - count, mt === 'dragon' ? 1 : 3);
    if (mt === 'valkyra') assert.ok(e.dive);
    else assert.ok(e.cool > 0);
  }
});

await test('Warden commits before contact and rushes brake against new cover', () => {
  const p = R.P(), x = p.x, y = p.y, z = p.z;
  p.hp = 20;
  p.hurtT = 0;
  for (const mt of ['boss','infernis','spider']) {
    const reach = mt === 'boss' ? 2 : 5;
    V.spawnMob(mt, x + reach, y, z);
    const mob = R.entities.at(-1);
    Object.assign(mob, { mode: 'chase', alert: 1, yaw: -Math.PI/2 });
    const tick = () => {
      Object.assign(mob, { x: x + reach, y, z, vx: 0, vy: 0, vz: 0 });
      R.updateMob(mob, .05);
    };
    for (let i=0;i<5;i++) tick();
    assert.equal(p.hp, 20);
    assert.ok(mob.windup > 0, mt);
    const wall = id => {
      for (let h=0;h<4;h++) V.setBlock(Math.floor(x+reach)-1,Math.floor(y)+h,Math.floor(z),id);
    };
    wall(R.B.STONE);
    for (let i=0;i<10;i++) tick();
    assert.equal(p.hp, 20);
    assert.ok(mob.atkT>0 && !mob.rush && !mob.windup, mt + ' recovery');
    wall(0);
  }
});

await test('Malgorath add physics leaves the gait clock to its rig', () => {
  const { MGF } = V.mgCore();
  const live = MGF.live;
  MGF.live = 1;
  try {
    const p = R.P();
    V.spawnMob('mgmorsel', p.x + 4, p.y + 5, p.z);
    const e = R.entities.at(-1);
    e.vx = 2;
    R.mg2AddBrain(e,.04,V.MOBT[e.mt]);
    assert.equal(e.anim,0);
    V.MGREG.fx.step(e,.04);
    const phase = e.anim;
    assert.ok(phase>0);
    V.MGREG.fx.step(e,.04);
    assert.equal(e.anim,phase);
  } finally {
    MGF.live = live;
  }
});

await test('mob perception: vision cone, LOS cover, sneak/sprint, noise, and memory', () => {
  const player = R.P();
  const x = Math.floor(player.x) + 18, y = Math.floor(player.y) + 12, z = Math.floor(player.z);
  R.setTime(0.5); /* daytime so night darkness modifier does not skew range */
  Object.assign(player, { x: x + 0.5, y, z: z + 0.5, mode: 's', dead: false, hurtT: 0, hp: 20, sneak: true, sprint: false });
  /* 1) Behind-the-back sneak outside hearRange stays undetected */
  V.spawnMob('zombie', x + 6.5, y, z + 0.5);
  const zmb = R.entities.at(-1);
  zmb.yaw = Math.PI / 2; /* facing +X, away from player at x+0.5 */
  zmb.burns = false;
  for (let i = 0; i < 10; i++) {
    Object.assign(zmb, { x: x + 6.5, y, vx: 0, vy: 0, hp: 20 });
    R.updateMob(zmb, 0.05);
  }
  assert.notEqual(zmb.mode, 'chase', 'sneaking behind zombie outside hearRange should stay undetected');
  /* 2) Wall blocks initial aggro even when facing the player */
  zmb.yaw = -Math.PI / 2; /* now facing player */
  player.sneak = false;
  V.setBlock(x + 3, y, z, R.B.STONE);
  V.setBlock(x + 3, y + 1, z, R.B.STONE);
  V.setBlock(x + 3, y + 2, z, R.B.STONE);
  zmb.losT = 0;
  for (let i = 0; i < 8; i++) {
    Object.assign(zmb, { x: x + 6.5, y, vx: 0, vy: 0, hp: 20 });
    R.updateMob(zmb, 0.05);
  }
  assert.notEqual(zmb.mode, 'chase', 'solid wall should block initial aggro');
  /* 3) Loud noise alerts and triggers chase even behind cover */
  R.emitNoise(player.x, player.y, player.z, 18, true);
  assert.ok(zmb.alert > 0 && (zmb.mode === 'suspicious' || zmb.mode === 'chase'), 'noise should alert mob');
  /* 4) Clear LOS triggers chase, and ducking behind cover decays memory back to idle */
  V.setBlock(x + 3, y, z, 0);
  V.setBlock(x + 3, y + 1, z, 0);
  V.setBlock(x + 3, y + 2, z, 0);
  zmb.losT = 0;
  Object.assign(zmb, { x: x + 6.5, y, vx: 0, vy: 0, hp: 20 });
  R.updateMob(zmb, 0.05);
  assert.equal(zmb.mode, 'chase', 'clear LOS in front cone should trigger chase');
  V.setBlock(x + 3, y, z, R.B.STONE);
  V.setBlock(x + 3, y + 1, z, R.B.STONE);
  V.setBlock(x + 3, y + 2, z, R.B.STONE);
  for (let i = 0; i < 180; i++) {
    Object.assign(zmb, { x: x + 6.5, y, vx: 0, vy: 0, hp: 20 });
    R.updateMob(zmb, 0.05);
  }
  assert.notEqual(zmb.mode, 'chase', 'mob should eventually give up after losing LOS and memory expiring');
  /* 5) Hurt from behind immediately triggers chase */
  zmb.yaw = Math.PI / 2;
  R.hurtMob(zmb, 2, 1, 0);
  assert.equal(zmb.mode, 'chase', 'hurting mob should immediately trigger chase');
  /* cleanup test blocks */
  V.setBlock(x + 3, y, z, 0);
  V.setBlock(x + 3, y + 1, z, 0);
  V.setBlock(x + 3, y + 2, z, 0);
  zmb.dead = true;
});

await test('Blender: validate packed geometry and required rig roles', () => {
  checkBlenderData(fs.readFileSync(path.join(REPO, 'src/visuals/v7_blender_data.js'), 'utf8'));
});

await test('shadows & water: directional soft shadow Vogel disk + Single Layer Water depth shading', () => {
  const T = /** @type {any} */ (globalThis).THREE;
  // 1) Real r128 ShaderChunk patched with 12-tap Vogel disk directional soft shadow + edge fade
  assert.ok(T.ShaderChunk.shadowmap_pars_fragment.includes('voSoftShadowVogel12'), 'Vogel disk soft shadow patch must be installed');
  assert.ok(T.ShaderChunk.shadowmap_pars_fragment.includes('edgeFade'), 'frustum edge fade must be present');

  // 2) Single Layer Water shader patches real r128 Lambert vertex + fragment shaders
  const mw = R.matWat();
  assert.ok(mw && typeof mw.onBeforeCompile === 'function', 'matWat must carry Single Layer Water onBeforeCompile');
  const sh = {
    uniforms: {},
    vertexShader: T.ShaderLib.lambert.vertexShader,
    fragmentShader: T.ShaderLib.lambert.fragmentShader,
  };
  mw.onBeforeCompile(sh);
  assert.ok(sh.vertexShader.includes('attribute vec2 aWData;'), 'vertex shader must declare aWData');
  assert.ok(sh.fragmentShader.includes('optDepth') && sh.fragmentShader.includes('absorb') && sh.fragmentShader.includes('getShadowMask()'),
    'fragment shader must implement Single Layer Water optical depth, Beer-Lambert absorption, and directional soft shadows');
  assert.ok(sh.fragmentShader.includes('foamMask') && sh.fragmentShader.includes('slwAlpha'),
    'fragment shader must compute shoreline foam and depth-based opacity');

  // 3) Mesher bakes smooth per-vertex water depth (shallow shore < deep column) and isolates non-water blocks (ice/lava)
  const bl = new Uint8Array(16 * 80 * 16);
  const idx = (x, y, z) => (x * 80 + y) * 16 + z;
  // Build a basin: shore stone at x=3, shallow 1-deep water at x=4, deep 6-deep water at x=7, plus ice at (10,30,10) and lava at (12,30,10)
  for (let x = 2; x <= 9; x++) {
    for (let z = 2; z <= 9; z++) {
      bl[idx(x, 20, z)] = R.B.STONE;
      if (x <= 3) {
        for (let y = 21; y <= 30; y++) bl[idx(x, y, z)] = R.B.SAND;
      } else if (x === 4) {
        for (let y = 21; y <= 29; y++) bl[idx(x, y, z)] = R.B.SAND;
        bl[idx(x, 30, z)] = R.B.WATER;
      } else {
        for (let y = 21; y <= 24; y++) bl[idx(x, y, z)] = R.B.SAND;
        for (let y = 25; y <= 30; y++) bl[idx(x, y, z)] = R.B.WATER;
      }
    }
  }
  bl[idx(10, 30, 10)] = R.B.ICE;
  bl[idx(12, 30, 10)] = R.B.LAVA;
  const bufs = R.meshChunk({ cx: 999, cz: 999, bl, meshes: null, dirty: true });
  assert.ok(bufs.wat && bufs.wat.w && bufs.wat.vc > 0, 'water buffer must carry per-vertex aWData');
  let shallowMin = 999, deepMax = 0, nonWaterVerts = 0;
  for (let i = 0; i < bufs.wat.vc; i++) {
    const px = bufs.wat.p[i * 3], py = bufs.wat.p[i * 3 + 1], pz = bufs.wat.p[i * 3 + 2];
    const wd = bufs.wat.w[i * 2], isW = bufs.wat.w[i * 2 + 1];
    if (isW < 0.5) nonWaterVerts++;
    else if (py > 30.5 && pz >= 4 && pz <= 7) {
      if (px <= 4.05 && wd < shallowMin) shallowMin = wd;
      if (px >= 7.0 && wd > deepMax) deepMax = wd;
    }
  }
  assert.ok(nonWaterVerts >= 8, 'ice and lava vertices must have isWater=0');
  assert.ok(shallowMin < 1.0 && deepMax >= 5.5, `expected shoreline depth (${shallowMin}) < 1.0 and deep water (${deepMax}) >= 5.5`);

  // 4) Applying soft shadows sets radius >= 2.4 and NEVER marks water meshes as castShadow
  R.applyGfxPreset('balanced', true);
  R.stepSimulation(0.016);
  R.renderFrame(0.016);
  const sl = R.sunL();
  assert.ok(sl && sl.shadow && sl.shadow.radius >= 2.4, 'directional soft shadow radius must be configured');
  for (const ch of R.chunks.values()) {
    if (!ch.meshes) continue;
    for (const m of ch.meshes) {
      if (m.material === mw) {
        assert.equal(m.castShadow, false, 'water meshes must never cast shadows');
        assert.equal(m.receiveShadow, true, 'water meshes must receive directional soft shadows');
      }
    }
  }
  assert.ok(V.VO && V.VO.watU && V.VO.watU.uVoWatSunDir && V.VO.watU.uVoWatSkyTop, 'VO.watU uniforms must be synced');

  // 5) Simple underwater post-processing smoothly updates uUW/uT on SHD.mat
  V.setShaders(true);
  assert.ok(R.SHD.mat && R.SHD.mat.uniforms.uUW && R.SHD.mat.uniforms.uT, 'SHD.mat must expose uUW and uT uniforms');
  assert.ok(R.SHD.mat.fragmentShader.includes('uUW') && R.SHD.mat.fragmentShader.includes('uT'), 'SHD fragment shader must handle underwater pass');
  R.updateUnderwaterPost(0.2, true);
  assert.ok(R.SHD.uw > 0.5 && R.SHD.mat.uniforms.uUW.value > 0.5, 'submerging must ramp uUW upward');
  for (let i = 0; i < 10; i++) R.updateUnderwaterPost(0.2, false);
  assert.equal(R.SHD.uw, 0, 'surfacing must return uUW cleanly to 0');
  V.setShaders(false);
});

await test('lod: mob outline/anim LOD + water/foliage distance fade + far-chunk deco culling', () => {
  const T = /** @type {any} */ (globalThis).THREE;

  // 1) Water shader patches include lodWave (vertex) and detailLod (fragment)
  const mw = R.matWat();
  const wSh = {
    uniforms: {},
    vertexShader: T.ShaderLib.lambert.vertexShader,
    fragmentShader: T.ShaderLib.lambert.fragmentShader,
  };
  mw.onBeforeCompile(wSh);
  assert.ok(wSh.vertexShader.includes('lodWave'), 'water vertex shader must fade wave displacement with lodWave');
  assert.ok(wSh.fragmentShader.includes('detailLod'), 'water fragment shader must fade normals/caustics/foam with detailLod');

  // 2) Foliage wind sway (matCut) + continuous ground-flora sink-fade (matDec) + continuous shadow filter LOD
  const mc = R.matCut();
  assert.ok(mc && typeof mc.onBeforeCompile === 'function', 'matCut must carry foliage sway onBeforeCompile');
  const cSh = {
    uniforms: {},
    vertexShader: T.ShaderLib.lambert.vertexShader,
    fragmentShader: T.ShaderLib.lambert.fragmentShader,
  };
  mc.onBeforeCompile(cSh);
  assert.ok(cSh.vertexShader.includes('vLod'), 'matCut vertex shader must fade foliage wind sway with vLod');
  const md = R.matDec();
  assert.ok(md && typeof md.onBeforeCompile === 'function', 'matDec must carry continuous flora sink-fade onBeforeCompile');
  const dSh = {
    uniforms: {},
    vertexShader: T.ShaderLib.lambert.vertexShader,
    fragmentShader: T.ShaderLib.lambert.fragmentShader,
  };
  md.onBeforeCompile(dSh);
  assert.ok(dSh.vertexShader.includes('decFade') && dSh.uniforms.uDecStart && dSh.uniforms.uDecEnd,
    'matDec vertex shader must continuously sink-fade flora using decFade/uDecStart/uDecEnd');
  assert.ok(T.ShaderChunk.shadowmap_pars_fragment.includes('tapLod') && T.ShaderChunk.shadowmap_pars_fragment.includes('rNorm'),
    'directional soft shadow must continuously blend 12-tap -> 4-tap via rNorm/tapLod');

  // 3) Mesher splits non-light cross flora into dec bucket while keeping tree leaves in cut
  const bl = new Uint8Array(16 * 80 * 16);
  const idx = (x, y, z) => (x * 80 + y) * 16 + z;
  bl[idx(4, 29, 4)] = R.B.GRASS;
  bl[idx(4, 30, 4)] = R.B.TALLGRASS;
  bl[idx(6, 29, 6)] = R.B.GRASS;
  bl[idx(6, 30, 6)] = R.B.FLOWER_R;
  bl[idx(8, 32, 8)] = R.B.LEAF_O;
  const ch = { cx: 998, cz: 998, bl, meshes: null, dirty: true };
  const bufs = R.meshChunk(ch);
  assert.ok(bufs.dec && bufs.dec.vc > 0, 'tall grass and flowers must be meshed into dec sub-bucket');
  assert.ok(bufs.cut && bufs.cut.vc > 0, 'tree leaves must remain in cut bucket');
  R.applyMesh(ch, bufs);
  const decMesh = ch.meshes.find(m => m.userData && m.userData.isDeco);
  const opMesh = ch.meshes.find(m => m.userData && m.userData.chunkShadow);
  assert.ok(decMesh, 'applyMesh must tag dec mesh with userData.isDeco');
  assert.ok(opMesh, 'applyMesh must tag opaque/cut chunk mesh with userData.chunkShadow');
  assert.equal(decMesh.castShadow, false, 'deco meshes must never cast shadows');
  assert.equal(decMesh.visible, false, 'far chunk (998,998) deco mesh must start hidden');
  assert.equal(opMesh.castShadow, false, 'far chunk (998,998) outside shadow frustum must not cast shadows');
  // Clean up test chunk meshes from scene
  for (const m of ch.meshes) { if (m.parent) m.parent.remove(m); m.geometry.dispose(); }

  // 4) Mob outline LOD hides outlines past 38 blocks, restores up close, and skips showcase mobs
  const p = R.P();
  const cam = R.camera();
  const ox = cam && cam.position ? cam.position.x : p.x;
  const oz = cam && cam.position ? cam.position.z : p.z;
  V.spawnMob('pig', ox + 6, p.y, oz + 6);
  const pig = R.entities.at(-1);
  assert.ok(pig && pig.mesh && pig.mesh.userData && pig.mesh.userData.voRig, 'spawned mob must have a VO rig');
  const rig = pig.mesh.userData.voRig;
  V.voAnimMob(pig, 0.016, V.MOBT.pig, 0.1);
  assert.equal(rig._lodOut, false, 'nearby mob must keep outlines visible');
  assert.equal(rig._lodOutW, 1, 'nearby mob must have full outline weight 1');
  pig.x = ox + 31;
  pig.z = oz;
  V.voAnimMob(pig, 0.016, V.MOBT.pig, 0.1);
  assert.ok(rig._lodOutW > 0.1 && rig._lodOutW < 0.9 && !rig._lodOut, 'mid-distance mob must continuously taper outline weight');
  pig.x = ox + 60;
  pig.z = oz + 60;
  V.voAnimMob(pig, 0.016, V.MOBT.pig, 0.1);
  assert.equal(rig._lodOut, true, 'far mob (>40 blocks) must hide outline meshes');
  if (rig._outlines && rig._outlines.length > 0) {
    assert.equal(rig._outlines[0].visible, false, 'outline child mesh must be hidden when _lodOut is true');
  }
  pig.showcase = 1;
  V.voAnimMob(pig, 0.016, V.MOBT.pig, 0.1);
  assert.equal(rig._lodOut, false, 'showcase mobs must never hide outlines');
  pig.dead = true;
});

// =========================================================================
// 3. Offline Single-File HTML Build Integrity
// =========================================================================
await test('offline-html: DINGLECRAFT.html is self-contained with zero external script/stylesheet links', () => {
  assert.ok(fs.existsSync(HTML_FILE), 'DINGLECRAFT.html must exist');
  const html = fs.readFileSync(HTML_FILE, 'utf8');
  assert.ok(html.length > 1_000_000, 'DINGLECRAFT.html must contain bundled game');
  assert.equal(/<script[^>]+src=["']https?:/i.test(html), false, 'no external <script src>');
  assert.equal(/<link[^>]+href=["']https?:/i.test(html), false, 'no external <link href>');
  assert.ok(html.includes('const DC_MOD='), 'ESM bundle must be inlined in offline HTML');
});

globalThis.console.log = realLog;
realLog(`REGRESSION SUITE: ${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
