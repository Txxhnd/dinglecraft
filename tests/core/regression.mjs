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
  + '\nglobalThis.__reg={updateMob,hurtMob,emitNoise,DC_RT,DC_LOOP,stepSimulation,renderFrame,chunks,entities,cloudG:()=>cloudG,toggleXray,xrayRefresh,saveToStorage,listWorlds,getSaveMeta,listBackups,restoreBackup,deleteWorldData,undoDeleteWorld,validateSave,repairSave,storageUsage,KEYBINDS,kbApply,kbReset,look,drainLook,setResScale,getRes:()=>RES_SCALE,getRD:()=>RD,getTime:()=>timeOfDay,setTime:v=>{timeOfDay=v;},getPaused:()=>paused,getCamMode:()=>camMode,getCurFov:()=>curFov,camera:()=>camera,photoOpen:()=>photoOpen,openPhoto,closePhoto,photoCam,photoCropRect,photoApplyPreset,photoSaveSlot,photoClearSlot,PHOTO,isLowPowerGPU,noReplays:()=>(typeof recFrame==="undefined"&&typeof rpIntro==="undefined"&&typeof RP==="undefined"),uiCompute,A11Y,applyA11y,GFX,applyGfxPreset,applyGfxSettings,shadowMapRes,gfxLoadEstimate,setPerf:v=>{PERF_MODE=v;},updatePerfHud,setInvY:v=>{INVERT_Y=v;},setSmooth:v=>{CAM_SMOOTH=v;},invCollectStack,MODAL,P:()=>P,B,AGENTS,agJoinAll,agLeaveAll,agPoiRemember,agPoiFind,agLmem,agSnapshot,agRestore,offSay,setOffChat:v=>{OFF_CHAT=!!v;},navStart,navStep,tickBots,CHAT,hnPAnim,hnKAnim,hnHAnim};\n';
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
    for (const m of ch.meshes) assert.ok(m.geometry.getIndex().isBufferAttribute);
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
  assert.equal(R.GFX.fps, 45);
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
      const e = { mesh: G, legs, x: 0, y: 0, z: 0, yaw: 0, st: 'idle', stT: 1, hrS: { strum: 0 }, hf: { phase: 1 } };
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
        e.hrS.strum = 1;
        pose('strum');
        assert.ok(legs.sac.scale.x > 1.8);
        e.hrS.strum = 0;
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
