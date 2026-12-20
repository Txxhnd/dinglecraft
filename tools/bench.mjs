#!/usr/bin/env node
// Repeatable headless CPU/memory/render-overhead benchmark for DINGLECRAFT.
// Runs in the MAIN V8 realm (no vm context proxy penalty) so timings reflect real browser V8 speed.
//
// Usage: node --expose-gc tools/bench.mjs [--save baseline.json] [--compare baseline.json]
import fs from 'node:fs';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { createRequire } from 'node:module';

const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const GAME_JS = path.join(REPO, 'build', 'game.js');
const STUBS_JS = path.join(REPO, 'tests', 'core', 'stubs.js');

const argv = process.argv.slice(2);
const opt = (k) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : null; };
const savePath = opt('--save');
const cmpPath = opt('--compare');

if (!fs.existsSync(GAME_JS)) {
  console.error('Missing build/game.js — run `node scripts/build.mjs` first.');
  process.exit(1);
}

// Track Three.js allocations and disposals on top of stubs.js
function instrumentThree(THREE) {
  const stats = {
    geoCreated: 0, geoDisposed: 0,
    matCreated: 0, matDisposed: 0,
    texCreated: 0, texDisposed: 0,
    renders: 0,
  };
  const wrapCtor = (name, createdKey, disposedKey) => {
    const Orig = THREE[name];
    if (!Orig) return;
    THREE[name] = function (...args) {
      stats[createdKey]++;
      const inst = new Orig(...args);
      if (typeof inst.dispose === 'function') {
        const origDisp = inst.dispose.bind(inst);
        let disposed = false;
        inst.dispose = () => {
          if (!disposed) { disposed = true; stats[disposedKey]++; }
          return origDisp();
        };
      }
      return inst;
    };
    Object.setPrototypeOf(THREE[name], Orig);
    THREE[name].prototype = Orig.prototype;
  };
  wrapCtor('BufferGeometry', 'geoCreated', 'geoDisposed');
  wrapCtor('BoxGeometry', 'geoCreated', 'geoDisposed');
  wrapCtor('MeshLambertMaterial', 'matCreated', 'matDisposed');
  wrapCtor('MeshBasicMaterial', 'matCreated', 'matDisposed');
  wrapCtor('SpriteMaterial', 'matCreated', 'matDisposed');
  wrapCtor('CanvasTexture', 'texCreated', 'texDisposed');
  if (THREE.WebGLRenderer) {
    const OrigR = THREE.WebGLRenderer;
    THREE.WebGLRenderer = function (...args) {
      const r = new OrigR(...args);
      const origRender = r.render.bind(r);
      r.render = (...a) => { stats.renders++; return origRender(...a); };
      return r;
    };
    Object.setPrototypeOf(THREE.WebGLRenderer, OrigR);
    THREE.WebGLRenderer.prototype = OrigR.prototype;
  }
  return stats;
}

const require = createRequire(import.meta.url);
// Suppress noisy game console logs and background timers
const realLog = console.log.bind(console);
globalThis.console = { ...console, log: () => {}, warn: () => {} };
globalThis.setInterval = () => 0;
globalThis.setTimeout = () => 0;
globalThis.requestAnimationFrame = () => 0;

require(STUBS_JS);
const gpuStats = instrumentThree(globalThis.THREE);

// Track DOM style writes on vignette/waterov
const domWrites = { vignette: 0, waterov: 0 };
const origGetEl = globalThis.document.getElementById.bind(globalThis.document);
globalThis.document.getElementById = (id) => {
  const el = origGetEl(id);
  if (el && (id === 'vignette' || id === 'waterov') && !el._benchWrapped) {
    el._benchWrapped = true;
    const rawStyle = el.style || (el.style = {});
    el.style = new Proxy(rawStyle, {
      set(t, k, v) { if (k === 'opacity') domWrites[id]++; t[k] = v; return true; },
    });
  }
  return el;
};

// Expose internal world/chunk helpers right before eval (without modifying game source)
const gameCode = fs.readFileSync(GAME_JS, 'utf8')
  + '\nglobalThis.__bench={colInfo,COLM,genChunk,createChunk,meshChunk,applyMesh,disposeChunkMeshes,chunks,entities,removeEnt,pruneEnts,spawnMob,primeTNT,frame,P:()=>P,scene,GR,cloudG:()=>cloudG,toggleXray,xrayRefresh,getXR:()=>XR};\n';
delete globalThis.__VOXTEST;
(0, eval)(gameCode);
const B = globalThis.__bench;
const V = globalThis.__vox;

function gcNow() { if (typeof global.gc === 'function') global.gc(); }
function bench(fn) {
  gcNow();
  const h0 = process.memoryUsage().heapUsed;
  const t0 = performance.now();
  const ret = fn();
  const ms = performance.now() - t0;
  const hDelta = process.memoryUsage().heapUsed - h0;
  return { ms, hDeltaKB: Math.round(hDelta / 1024), ret };
}

// 1. Boot deterministic world (seed 1337)
V.startNewWorld('bench', '1337', 's');
V.GR.snail = false; V.GR.jsc = 0; V.GR.mobSpawn = false;

// 2. Cold colInfo (128x128 = 16,384 columns)
const colRes = bench(() => {
  B.COLM.clear();
  let sum = 0;
  for (let x = -64; x < 64; x++) for (let z = -64; z < 64; z++) sum += B.colInfo(x, z).h;
  return sum;
});

// 3. Cold genChunk (10x10 = 100 chunks)
const genRes = bench(() => {
  B.COLM.clear();
  let total = 0;
  for (let cx = 20; cx < 30; cx++) for (let cz = 20; cz < 30; cz++) {
    const bl = B.genChunk(cx, cz);
    total += bl.length;
  }
  return total;
});

// 4. createChunk + meshChunk + applyMesh (8x8 = 64 chunks)
const build64 = bench(() => {
  const list = [];
  for (let cx = -4; cx < 4; cx++) for (let cz = -4; cz < 4; cz++) {
    list.push(B.createChunk(cx, cz));
  }
  let tris = 0;
  for (const ch of list) {
    const b = B.meshChunk(ch);
    tris += (b.op.ix.length + b.cut.ix.length + b.wat.ix.length) / 3;
    B.applyMesh(ch, b);
  }
  return tris;
});

// 5. Pure remesh (meshChunk x 64 already-loaded chunks)
const remesh64 = bench(() => {
  let tris = 0;
  for (let cx = -4; cx < 4; cx++) for (let cz = -4; cz < 4; cz++) {
    const ch = B.chunks.get(cx + ',' + cz);
    if (!ch) continue;
    const b = B.meshChunk(ch);
    tris += (b.op.ix.length + b.cut.ix.length + b.wat.ix.length) / 3;
  }
  return tris;
});

// 6. Warm up & measure 300 idle frames at RD=8
for (let i = 1; i <= 400; i++) B.frame(i * 16.67);
domWrites.vignette = 0; domWrites.waterov = 0;
const rendersBefore = gpuStats.renders;
const idleRes = bench(() => {
  const tBase = 10000;
  for (let i = 0; i < 300; i++) B.frame(tBase + i * 16.67);
  return { chunks: B.chunks.size, sceneChildren: B.scene.children.length, entities: B.entities.length };
});
const idleRenders = gpuStats.renders - rendersBefore;

// 7. Chunk streaming (teleport + 120 frames)
const streamRes = bench(() => {
  const P = B.P();
  P.x = 500; P.z = 500;
  const tBase = 20000;
  for (let i = 0; i < 120; i++) B.frame(tBase + i * 16.67);
  return B.chunks.size;
});

// 7b. Draw-call count in scene (clouds + chunks + xray + entities)
function countDrawCalls(root) {
  let calls = 0;
  const walk = (o) => {
    if (!o || o.visible === false) return;
    if (o.isMesh || o.isSprite || o.isPoints || o.isLine || o.geometry || o.material) calls++;
    if (o.children) for (let i = 0; i < o.children.length; i++) walk(o.children[i]);
  };
  walk(root);
  return calls;
}
const sceneDrawCalls = countDrawCalls(B.scene);
const cloudDrawCalls = B.cloudG() ? countDrawCalls(B.cloudG()) : 0;
B.toggleXray();
B.xrayRefresh();
const xrayDrawCalls = B.getXR().g ? countDrawCalls(B.getXR().g) : 0;
const xrayCount = V.getXR().n;
B.toggleXray();

// 7c. Active 50-mob tick benchmark (20 near, 30 far 36-68m)
const mobsStart = B.entities.length;
{
  const P = B.P();
  for (let i = 0; i < 50; i++) {
    const d = i < 20 ? 10 : 40 + (i % 25);
    const a = (i / 50) * Math.PI * 2;
    B.spawnMob(i % 2 === 0 ? 'zombie' : 'pig', P.x + Math.sin(a) * d, P.y + 1, P.z + Math.cos(a) * d);
  }
}
const mobs60 = bench(() => {
  const tBase = 30000;
  for (let i = 0; i < 60; i++) B.frame(tBase + i * 16.67);
  return B.entities.length;
});
for (let i = mobsStart; i < B.entities.length; i++) B.removeEnt(B.entities[i]);
B.pruneEnts();

// 8. Entity spawn/remove leak check (50 mobs + 100 TNT)
gcNow();
const mobBefore = { ...gpuStats, heapKB: Math.round(process.memoryUsage().heapUsed / 1024) };
{
  const P = B.P();
  const px = Math.floor(P.x), py = Math.floor(P.y) + 2, pz = Math.floor(P.z);
  const startLen = B.entities.length;
  for (let i = 0; i < 50; i++) B.spawnMob(i % 2 === 0 ? 'zombie' : 'pig', px + (i % 5), py, pz + ((i / 5) | 0));
  for (let i = 0; i < 100; i++) B.primeTNT(px, py, pz);
  for (let i = startLen; i < B.entities.length; i++) B.removeEnt(B.entities[i]);
  B.pruneEnts();
}
gcNow();
const mobAfter = { ...gpuStats, heapKB: Math.round(process.memoryUsage().heapUsed / 1024) };

const report = {
  version: V.GAME_VERSION,
  colInfo16k_ms: +colRes.ms.toFixed(2),
  colInfo16k_checksum: colRes.ret,
  genChunk100_ms: +genRes.ms.toFixed(2),
  genChunk100_heapKB: genRes.hDeltaKB,
  build64_ms: +build64.ms.toFixed(2),
  build64_tris: Math.round(build64.ret),
  remesh64_ms: +remesh64.ms.toFixed(2),
  remesh64_heapKB: remesh64.hDeltaKB,
  idle300_ms: +idleRes.ms.toFixed(2),
  idle300_avgMs: +(idleRes.ms / 300).toFixed(3),
  idle300_renders: idleRenders,
  idle300_domWrites: { vignette: domWrites.vignette, waterov: domWrites.waterov },
  idle300_chunks: idleRes.ret.chunks,
  idle300_sceneChildren: idleRes.ret.sceneChildren,
  stream120_ms: +streamRes.ms.toFixed(2),
  stream120_chunks: streamRes.ret,
  sceneDrawCalls,
  cloudDrawCalls,
  xrayDrawCalls,
  xrayCount,
  mobs60_ms: +mobs60.ms.toFixed(2),
  mobs60_count: mobs60.ret,
  leak_50mobs_100tnt: {
    geoNetLeaked: (mobAfter.geoCreated - mobBefore.geoCreated) - (mobAfter.geoDisposed - mobBefore.geoDisposed),
    matNetLeaked: (mobAfter.matCreated - mobBefore.matCreated) - (mobAfter.matDisposed - mobBefore.matDisposed),
    texNetLeaked: (mobAfter.texCreated - mobBefore.texCreated) - (mobAfter.texDisposed - mobBefore.texDisposed),
    geoCreated: mobAfter.geoCreated - mobBefore.geoCreated,
    geoDisposed: mobAfter.geoDisposed - mobBefore.geoDisposed,
    matCreated: mobAfter.matCreated - mobBefore.matCreated,
    matDisposed: mobAfter.matDisposed - mobBefore.matDisposed,
    texCreated: mobAfter.texCreated - mobBefore.texCreated,
    texDisposed: mobAfter.texDisposed - mobBefore.texDisposed,
    heapDeltaKB: mobAfter.heapKB - mobBefore.heapKB,
  },
};

realLog(JSON.stringify(report, null, 2));

if (savePath) {
  fs.writeFileSync(path.resolve(savePath), JSON.stringify(report, null, 2) + '\n');
  realLog('Saved baseline to ' + savePath);
}
if (cmpPath) {
  const base = JSON.parse(fs.readFileSync(path.resolve(cmpPath), 'utf8'));
  realLog('\n--- DELTA vs ' + cmpPath + ' ---');
  for (const k of ['colInfo16k_ms', 'genChunk100_ms', 'build64_ms', 'remesh64_ms', 'idle300_ms', 'stream120_ms']) {
    const d = report[k] - base[k];
    const pct = base[k] ? ((d / base[k]) * 100).toFixed(1) : '0.0';
    realLog(`  ${k.padEnd(18)} ${String(base[k]).padStart(8)} -> ${String(report[k]).padStart(8)}  (${d >= 0 ? '+' : ''}${d.toFixed(2)} ms, ${pct}%)`);
  }
  const lb = base.leak_50mobs_100tnt, la = report.leak_50mobs_100tnt;
  realLog(`  geoNetLeaked       ${lb.geoNetLeaked} -> ${la.geoNetLeaked}`);
  realLog(`  matNetLeaked       ${lb.matNetLeaked} -> ${la.matNetLeaked}`);
  realLog(`  texNetLeaked       ${lb.texNetLeaked} -> ${la.texNetLeaked}`);
  realLog(`  domWrites.vignette ${base.idle300_domWrites.vignette} -> ${report.idle300_domWrites.vignette}`);
  realLog(`  domWrites.waterov  ${base.idle300_domWrites.waterov} -> ${report.idle300_domWrites.waterov}`);
}
process.exit(0);
