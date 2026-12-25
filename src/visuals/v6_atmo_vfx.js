/* ---- PART 58: v6_atmo_vfx.js ---- */
/* ===================================================================== */
/* PART 58 (Grand Cartoony Overhaul) — Phase 6: Stylized Gradient Sky    */
/* Dome, Warm/Cool HemisphereLight, Underwater/Lava immersion tints,     */
/* and Zero-GC Pooled 3D Comic VFX Particles + Boss Shockwave Rings.     */
/* Headless Node stub safe; zero per-frame light-count/recompile changes.*/
/* ===================================================================== */

const _VO_SKY = { dome: null, mat: null, hemi: null };
const _VO_FX = { pool: [], active: [], rings: [], maxPool: 140, geo: null, inst: null, instMat: null, dummy: null, col: null };
const _VO_WAKES = [
  { id: null, x: 0, z: 0, dx: 0, dz: 1, spd: 0, str: 0, rad: 0.5, phase: 0 },
  { id: null, x: 0, z: 0, dx: 0, dz: 1, spd: 0, str: 0, rad: 0.5, phase: 0 },
  { id: null, x: 0, z: 0, dx: 0, dz: 1, spd: 0, str: 0, rad: 0.5, phase: 0 },
  { id: null, x: 0, z: 0, dx: 0, dz: 1, spd: 0, str: 0, rad: 0.5, phase: 0 },
];
const _VO_EXCL = [
  { id: null, x: 0, y: 0, z: 0, dx: 0, dz: 1, hw: 0.5, hl: 0, hh: 0.55, manual: false },
  { id: null, x: 0, y: 0, z: 0, dx: 0, dz: 1, hw: 0.5, hl: 0, hh: 0.55, manual: false },
  { id: null, x: 0, y: 0, z: 0, dx: 0, dz: 1, hw: 0.5, hl: 0, hh: 0.55, manual: false },
  { id: null, x: 0, y: 0, z: 0, dx: 0, dz: 1, hw: 0.5, hl: 0, hh: 0.55, manual: false },
];
const _VO_WL = { active: false, sub: 0, lineY: -0.25, waveAmp: 0, sunX: 0.5, sunY: 0.92, sunVis: 0 };

/* Register or update a manual water excluder box/hull volume (returns slot 0..3 or -1). */
function voSetWaterExcluder(id, x, y, z, fwdX, fwdZ, halfWid, halfLen, halfH) {
  let slot = -1;
  for (let i = 0; i < 4; i++) {
    if (_VO_EXCL[i].id === id) { slot = i; break; }
    if (slot < 0 && !_VO_EXCL[i].manual) slot = i;
  }
  if (slot < 0) slot = 3;
  const fl = Math.hypot(fwdX || 0, fwdZ || 0) || 1;
  const ex = _VO_EXCL[slot];
  ex.id = id; ex.x = x; ex.y = y; ex.z = z;
  ex.dx = (fwdX || 0) / fl; ex.dz = (fwdZ === undefined ? 1 : fwdZ) / fl;
  ex.hw = Math.max(0.05, halfWid || 0.5);
  ex.hl = Math.max(0.05, halfLen || 0.9);
  ex.hh = Math.max(0.1, halfH || 0.55);
  ex.manual = true;
  return slot;
}

function voClearWaterExcluder(id) {
  for (let i = 0; i < 4; i++) {
    if (id === undefined || _VO_EXCL[i].id === id) {
      _VO_EXCL[i].id = null; _VO_EXCL[i].hl = 0; _VO_EXCL[i].manual = false;
    }
  }
}

/* Test whether a 3D world point lies inside any active water excluder hull/volume. Zero GC. */
function voPointInWaterExcluder(px, py, pz) {
  for (let i = 0; i < 4; i++) {
    const ex = _VO_EXCL[i];
    if (ex.hl <= 0.01) continue;
    if (Math.abs(py - ex.y) >= ex.hh) continue;
    const rx = px - ex.x, rz = pz - ex.z;
    const lZ = rx * ex.dx + rz * ex.dz;
    const lX = rx * (-ex.dz) + rz * ex.dx;
    const aZ = Math.abs(lZ);
    const t = Math.max(0, Math.min(1, (aZ - ex.hl * 0.42) / Math.max(0.001, ex.hl * 0.58)));
    const hW = ex.hw * (1 - 0.22 * t * t * (3 - 2 * t));
    if (Math.abs(lX) < hW && aZ < ex.hl) return true;
  }
  return false;
}

/* Track up to 4 active boat hulls + manual water excluders and sync uniforms. Zero GC. */
function voTickWaterExcluders() {
  const wu = VO.watU || (typeof _voEnsureWatU === 'function' ? _voEnsureWatU() : null);
  if (!wu || !wu.uVoExclPos || !wu.uVoExclDir) return;
  for (let i = 0; i < 4; i++) {
    if (!_VO_EXCL[i].manual) { _VO_EXCL[i].id = null; _VO_EXCL[i].hl = 0; }
  }
  const addBoat = (b) => {
    if (!b || b.t !== 'boat') return;
    let slot = -1;
    for (let i = 0; i < 4; i++) {
      if (_VO_EXCL[i].id === b) { slot = i; break; }
      if (slot < 0 && !_VO_EXCL[i].manual && _VO_EXCL[i].hl <= 0.01) slot = i;
    }
    if (slot < 0) return;
    const ex = _VO_EXCL[slot];
    const yw = b.yaw || 0;
    ex.id = b; ex.x = b.x; ex.y = b.y + 0.18; ex.z = b.z;
    ex.dx = -Math.sin(yw); ex.dz = -Math.cos(yw);
    ex.hw = 0.50; ex.hl = 0.90; ex.hh = 0.55; ex.manual = false;
  };
  if (typeof P !== 'undefined' && P && P.ride && P.ride.t === 'boat') addBoat(P.ride);
  if (typeof entities !== 'undefined' && Array.isArray(entities)) {
    const cx = (typeof camera !== 'undefined' && camera) ? camera.position.x : 0;
    const cz = (typeof camera !== 'undefined' && camera) ? camera.position.z : 0;
    for (let i = 0; i < entities.length; i++) {
      const e = entities[i];
      if (!e || e.t !== 'boat') continue;
      if (typeof P !== 'undefined' && P && e === P.ride) continue;
      const dx = e.x - cx, dz = e.z - cz;
      if (dx * dx + dz * dz > 2304) continue;
      addBoat(e);
    }
  }
  const posArr = wu.uVoExclPos.value, dirArr = wu.uVoExclDir.value;
  let activeExcl = 0;
  for (let i = 0; i < 4; i++) {
    const ex = _VO_EXCL[i];
    if (ex.hl > 0.01) activeExcl++;
    if (posArr[i] && typeof posArr[i].set === 'function') posArr[i].set(ex.x, ex.y, ex.z, ex.hl);
    if (dirArr[i] && typeof dirArr[i].set === 'function') dirArr[i].set(ex.dx, ex.dz, ex.hw, ex.hh);
  }
  if (wu.uVoExclCount) wu.uVoExclCount.value = activeExcl;
}

/* Track up to 4 active movers in/on water (player, boats, swimming mobs) for Kelvin wakes. Zero GC. */
function voTickWaterWakes(dt) {
  const wu = VO.watU || (typeof _voEnsureWatU === 'function' ? _voEnsureWatU() : null);
  if (!wu || !wu.uVoWakePos || !wu.uVoWakeDir) return;
  const stepDt = Math.max(0, dt || 0);
  const decay = Math.exp(-stepDt * 1.35);
  for (let i = 0; i < 4; i++) {
    _VO_WAKES[i].str *= decay;
    if (_VO_WAKES[i].str < 0.008) { _VO_WAKES[i].str = 0; _VO_WAKES[i].id = null; _VO_WAKES[i].phase = 0; }
  }
  const upsert = (obj, x, z, vx, vz, rad, yaw) => {
    const spd = Math.hypot(vx, vz);
    if (spd < 0.22) return;
    let slot = -1, weak = 0, weakStr = 99;
    for (let i = 0; i < 4; i++) {
      if (_VO_WAKES[i].id === obj) { slot = i; break; }
      if (_VO_WAKES[i].str < weakStr) { weakStr = _VO_WAKES[i].str; weak = i; }
    }
    if (slot < 0) slot = weak;
    const w = _VO_WAKES[slot];
    const ndx = spd > 0.28 ? vx / spd : (typeof yaw === 'number' ? -Math.sin(yaw) : w.dx);
    const ndz = spd > 0.28 ? vz / spd : (typeof yaw === 'number' ? -Math.cos(yaw) : w.dz);
    if (w.id === obj && w.str > 0.05) {
      const mx = w.dx * 0.72 + ndx * 0.28, mz = w.dz * 0.72 + ndz * 0.28;
      const ml = Math.hypot(mx, mz) || 1;
      w.dx = mx / ml; w.dz = mz / ml;
      w.phase = (w.phase + spd * stepDt) % 628.3185;
    } else {
      w.dx = ndx; w.dz = ndz; w.phase = 0;
    }
    w.id = obj; w.x = x; w.z = z; w.spd = spd; w.rad = rad;
    const targetStr = Math.min(1.0, spd / 3.0);
    w.str = Math.max(w.str, w.str + (targetStr - w.str) * Math.min(1, (stepDt || 0.016) * 6.0));
  };
  const hasB = typeof B !== 'undefined' && typeof getBlock === 'function';
  if (typeof P !== 'undefined' && P) {
    const onBoat = P.ride && P.ride.t === 'boat';
    if (onBoat) {
      upsert(P.ride, P.ride.x, P.ride.z, P.ride.vx || 0, P.ride.vz || 0, 0.85, P.ride.yaw);
    } else if (P.inWater) {
      upsert(P, P.x, P.z, P.vx || 0, P.vz || 0, 0.45, P.yaw);
    }
  }
  if (hasB && typeof entities !== 'undefined' && Array.isArray(entities)) {
    const cx = (typeof camera !== 'undefined' && camera) ? camera.position.x : 0;
    const cz = (typeof camera !== 'undefined' && camera) ? camera.position.z : 0;
    for (let i = 0; i < entities.length; i++) {
      const e = entities[i];
      if (!e || (e.t !== 'boat' && e.t !== 'mob')) continue;
      if (typeof P !== 'undefined' && P && e === P.ride) continue;
      const dx = e.x - cx, dz = e.z - cz;
      if (dx * dx + dz * dz > 2304) continue;
      const bAt = getBlock(Math.floor(e.x), Math.floor(e.y + 0.25), Math.floor(e.z));
      const bBelow = getBlock(Math.floor(e.x), Math.floor(e.y - 0.25), Math.floor(e.z));
      if (bAt === B.WATER || (e.t === 'boat' && bBelow === B.WATER)) {
        upsert(e, e.x, e.z, e.vx || 0, e.vz || 0, e.t === 'boat' ? 0.85 : (e.hw || 0.4), e.yaw);
      }
    }
  }
  const posArr = wu.uVoWakePos.value, dirArr = wu.uVoWakeDir.value;
  let activeWakes = 0;
  for (let i = 0; i < 4; i++) {
    const w = _VO_WAKES[i];
    if (w.str > 0.005) activeWakes++;
    if (posArr[i] && typeof posArr[i].set === 'function') posArr[i].set(w.x, w.z, w.spd, w.str);
    if (dirArr[i] && typeof dirArr[i].set === 'function') dirArr[i].set(w.dx, w.dz, w.rad, w.phase);
  }
  if (wu.uVoWakeCount) wu.uVoWakeCount.value = activeWakes;
}

/* Compute continuous camera-to-waterline projection + screen-space sun coordinates for shafts. Zero GC. */
function voComputeWaterline(camPos) {
  _VO_WL.active = false;
  _VO_WL.sub = 0;
  _VO_WL.lineY = -0.25;
  _VO_WL.waveAmp = 0;
  _VO_WL.sunX = 0.5;
  _VO_WL.sunY = 0.92;
  _VO_WL.sunVis = 0;
  const cp0 = camPos || ((typeof camera !== 'undefined' && camera) ? camera.position : null);
  if (!cp0 || typeof getBlock !== 'function' || typeof B === 'undefined') return _VO_WL;
  const cx = cp0.x, cy = cp0.y, cz = cp0.z;
  if (voPointInWaterExcluder(cx, cy, cz)) return _VO_WL;
  const fx = Math.floor(cx), fy = Math.floor(cy), fz = Math.floor(cz);
  const inCell = getBlock(fx, fy, fz) === B.WATER;
  const belowCell = getBlock(fx, fy - 1, fz) === B.WATER;
  const t = VO._time || 0;
  const waveH = (typeof voWaterWaveH === 'function') ? voWaterWaveH(cx, cz, t) : 0;
  let watY = null;
  if (inCell) {
    let topY = fy;
    while (topY < fy + 5 && getBlock(fx, topY + 1, fz) === B.WATER) topY++;
    if (getBlock(fx, topY + 1, fz) !== B.WATER) watY = topY + 0.88 + waveH;
    else watY = cy + 4.0;
  } else if (belowCell) {
    watY = (fy - 1) + 0.88 + waveH;
  }
  if (watY === null) return _VO_WL;
  const diff = watY - cy;
  const pitch = (typeof P !== 'undefined' && P && typeof P.pitch === 'number') ? P.pitch : 0;
  const yaw = (typeof P !== 'undefined' && P && typeof P.yaw === 'number') ? P.yaw : 0;
  if (diff < -0.45) return _VO_WL;
  _VO_WL.active = true;
  if (diff >= 0.45) {
    _VO_WL.sub = 1.0;
    _VO_WL.lineY = 1.25;
    _VO_WL.waveAmp = 0.0;
  } else {
    const rawLine = 0.5 + (diff / 0.42) * 0.55 - Math.sin(pitch) * 0.36;
    _VO_WL.lineY = Math.max(-0.15, Math.min(1.15, rawLine));
    _VO_WL.sub = Math.max(0.0, Math.min(1.0, (diff + 0.45) / 0.90));
    _VO_WL.waveAmp = (typeof REDUCED_MOTION !== 'undefined' && REDUCED_MOTION) ? 0.004 : 0.018;
  }
  // Project sun direction into screen-space UV for underwater light shafts
  const dim = typeof DIM !== 'undefined' ? DIM : 'over';
  const wu = VO.watU;
  if ((dim === 'over' || dim === 'aether') && wu && wu.uVoWatSunDir && wu.uVoWatSunDir.value) {
    const sd = wu.uVoWatSunDir.value;
    const lx = sd.x || 0, ly = sd.y || 0, lz = sd.z || 0;
    const cp = Math.cos(pitch), sp = Math.sin(pitch), cyw = Math.cos(yaw), syw = Math.sin(yaw);
    const fxv = -syw * cp, fyv = sp, fzv = -cyw * cp;
    const rxv = cyw, rzv = -syw;
    const uxv = syw * sp, uyv = cp, uzv = cyw * sp;
    const sx = lx * rxv + lz * rzv;
    const sy = lx * uxv + ly * uyv + lz * uzv;
    const sz = lx * fxv + ly * fyv + lz * fzv;
    const fovRad = ((typeof camera !== 'undefined' && camera && typeof camera.fov === 'number') ? camera.fov : 75) * Math.PI / 180;
    const tanH = Math.max(0.25, Math.tan(fovRad * 0.5));
    const asp = (typeof camera !== 'undefined' && camera && typeof camera.aspect === 'number' && camera.aspect > 0.2) ? camera.aspect : 1.7778;
    const fwdT = Math.max(0, Math.min(1, (sz + 0.15) / 0.55));
    const denom = Math.max(0.35, sz);
    const projX = 0.5 + (sx / (denom * tanH * asp)) * 0.5;
    const projY = 0.5 + (sy / (denom * tanH)) * 0.5;
    const rawX = 0.5 + (projX - 0.5) * fwdT + sx * 0.18 * (1 - fwdT);
    const rawY = projY * fwdT + 1.18 * (1 - fwdT);
    _VO_WL.sunX = Math.max(-0.35, Math.min(1.35, rawX));
    _VO_WL.sunY = Math.max(0.18, Math.min(1.42, rawY));
    const dayVis = Math.max(0, Math.min(1, (ly - 0.05) / 0.32));
    const ugFade = (typeof ugT !== 'undefined' && ugT > 0.75) ? Math.max(0, 1 - (ugT - 0.75) * 4) : 1;
    const dirVis = 0.42 + 0.58 * Math.max(0, Math.min(1, (sz + 0.35) / 1.35));
    _VO_WL.sunVis = dayVis * ugFade * dirVis;
  }
  return _VO_WL;
}

/* ---- 1. STYLIZED CARTOONY GRADIENT SKY DOME ---- */
function voInitSkyDome() {
  if (_VO_SKY.dome || typeof scene === 'undefined' || !scene) return false;
  if (typeof THREE === 'undefined' || !THREE.SphereGeometry || !THREE.ShaderMaterial || THREE.BackSide === undefined || !THREE.Color) return false;
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTop: { value: new THREE.Color(0x3a8cf5) },
      uMid: { value: new THREE.Color(0x7acbff) },
      uHor: { value: new THREE.Color(0xe6f6ff) },
      uSunGlow: { value: 0.0 },
    },
    vertexShader:
      'varying vec3 vDir;\n' +
      'void main(){\n' +
      '  vDir = normalize(position);\n' +
      '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);\n' +
      '}\n',
    fragmentShader:
      'uniform vec3 uTop;\nuniform vec3 uMid;\nuniform vec3 uHor;\nuniform float uSunGlow;\n' +
      'varying vec3 vDir;\n' +
      'void main(){\n' +
      '  float h = clamp(vDir.y, -0.2, 1.0);\n' +
      '  vec3 col = mix(uHor, uMid, smoothstep(-0.04, 0.34, h));\n' +
      '  col = mix(col, uTop, smoothstep(0.28, 0.88, h));\n' +
      '  float band = (1.0 - smoothstep(0.0, 0.22, abs(h - 0.04))) * uSunGlow;\n' +
      '  col += vec3(1.0, 0.52, 0.18) * band * 0.48;\n' +
      '  gl_FragColor = vec4(col, 1.0);\n' +
      '}\n',
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(480, 16, 12), mat);
  dome.frustumCulled = false;
  dome.renderOrder = -10;
  dome.name = 'vo_skydome';
  scene.add(dome);
  _VO_SKY.dome = dome;
  _VO_SKY.mat = mat;
  return true;
}

/* ---- 2. WARM/COOL HEMISPHERE BOUNCE LIGHT ---- */
function voInitHemiLight() {
  if (_VO_SKY.hemi || typeof scene === 'undefined' || !scene) return false;
  if (typeof THREE === 'undefined' || typeof THREE.HemisphereLight !== 'function') return false;
  const h = new THREE.HemisphereLight(0xaad8ff, 0x48623a, 0.18);
  h.name = 'vo_hemi';
  scene.add(h);
  _VO_SKY.hemi = h;
  return true;
}

function voInitAtmo() {
  voInitSkyDome();
  voInitHemiLight();
}

function _voSetC(c, hex) {
  if (!c) return;
  if (typeof c.setHex === 'function') { c.setHex(hex); return; }
  if (typeof c.setRGB === 'function') {
    c.setRGB(((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255);
  }
}

/* Sync stylized gradient sky dome, hemisphere bounce, and underwater/lava immersion tint. */
function voTickAtmo(dt) {
  if (!_VO_SKY.dome && VO._q >= 0) voInitAtmo();
  if (_VO_SKY.dome && typeof camera !== 'undefined' && camera) {
    _VO_SKY.dome.position.set(camera.position.x, camera.position.y, camera.position.z);
    _VO_SKY.dome.visible = (typeof ugT === 'undefined' || ugT < 0.94);
  }
  const u = _VO_SKY.mat && _VO_SKY.mat.uniforms;
  const h = _VO_SKY.hemi;
  const dim = typeof DIM !== 'undefined' ? DIM : 'over';
  if (u) {
    if (dim === 'nether') {
      _voSetC(u.uTop.value, 0x280709);
      _voSetC(u.uMid.value, 0x521210);
      _voSetC(u.uHor.value, 0xa8381c);
      u.uSunGlow.value = 0.65;
    } else if (dim === 'aether') {
      _voSetC(u.uTop.value, 0x4a9eff);
      _voSetC(u.uMid.value, 0x9ce2ff);
      _voSetC(u.uHor.value, 0xfff4d6);
      u.uSunGlow.value = 0.28;
    } else if (dim === 'puppet') {
      _voSetC(u.uTop.value, 0x0b0814);
      _voSetC(u.uMid.value, 0x160f24);
      _voSetC(u.uHor.value, 0x2a1c38);
      u.uSunGlow.value = 0.1;
    } else {
      const tod = typeof timeOfDay !== 'undefined' ? timeOfDay : 0.25;
      const sh = Math.sin(tod * Math.PI * 2);
      const df = Math.max(0, Math.min(1, (sh + 0.18) / 0.55));
      const golden = Math.max(0, 1 - Math.abs(sh - 0.06) / 0.26);
      const bg = (typeof scene !== 'undefined' && scene && scene.background) ? scene.background : null;
      if (bg && u.uHor.value.setRGB) {
        u.uHor.value.setRGB(Math.min(1, bg.r * 1.02 + golden * 0.18), Math.min(1, bg.g * 1.01 + golden * 0.06), Math.min(1, bg.b * 1.01));
        u.uMid.value.setRGB(bg.r * 0.94, bg.g * 0.95, bg.b * 0.97);
        u.uTop.value.setRGB(bg.r * (0.40 + 0.08 * df), bg.g * (0.54 + 0.08 * df), Math.min(1, bg.b * (0.82 + 0.12 * df) + 0.04));
      }
      u.uSunGlow.value = golden * golden * 0.85;
    }
  }
  if (h && h.color && h.groundColor) {
    if (dim === 'nether') {
      _voSetC(h.color, 0xff9966); _voSetC(h.groundColor, 0x4a140c); h.intensity = 0.24;
    } else if (dim === 'aether') {
      _voSetC(h.color, 0xdcf0ff); _voSetC(h.groundColor, 0x9abbe4); h.intensity = 0.24;
    } else if (dim === 'puppet') {
      _voSetC(h.color, 0xbfa0ff); _voSetC(h.groundColor, 0x281e30); h.intensity = 0.18;
    } else {
      const tod = typeof timeOfDay !== 'undefined' ? timeOfDay : 0.25;
      const df = Math.max(0, Math.min(1, (Math.sin(tod * Math.PI * 2) + 0.18) / 0.55));
      if (h.color.setRGB) h.color.setRGB(0.45 + 0.32 * df, 0.57 + 0.30 * df, 0.82 + 0.14 * df);
      if (h.groundColor.setRGB) h.groundColor.setRGB(0.22 + 0.14 * df, 0.28 + 0.15 * df, 0.17 + 0.10 * df);
      h.intensity = 0.13 + 0.14 * df;
    }
    // Balanced 3-light rig: bright cartoony daylight without clipping white blocks!
    const fb = typeof fullbright !== 'undefined' && fullbright && typeof GR !== 'undefined' && GR && GR.fbOK;
    if (!fb) {
      if (typeof ambL !== 'undefined' && ambL && typeof ambL.intensity === 'number') {
        if (ambL._voOut === undefined || Math.abs(ambL.intensity - ambL._voOut) > 1e-4) {
          ambL._voOut = ambL.intensity * 0.80;
          ambL.intensity = ambL._voOut;
        }
      }
      if (typeof sunL !== 'undefined' && sunL && typeof sunL.intensity === 'number') {
        if (sunL._voOut === undefined || Math.abs(sunL.intensity - sunL._voOut) > 1e-4) {
          sunL._voOut = sunL.intensity * 0.88;
          sunL.intensity = sunL._voOut;
        }
      }
    }
  }
  // Sync Single Layer Water uniforms with live directional sun/moon & sky dome
  const wu = VO.watU;
  if (wu) {
    if (wu.uVoWatTrans) wu.uVoWatTrans.value = (typeof GFX !== 'undefined' && !GFX.wat) ? 0.0 : 1.0;
    if (typeof sunL !== 'undefined' && sunL && sunL.position) {
      const tp = sunL.target && sunL.target.position ? sunL.target.position : { x: 0, y: 0, z: 0 };
      const dx = sunL.position.x - tp.x, dy = Math.max(12, sunL.position.y - tp.y), dz = sunL.position.z - tp.z;
      const dl = Math.hypot(dx, dy, dz) || 1;
      const sd = wu.uVoWatSunDir.value;
      if (sd && typeof sd.set === 'function') sd.set(dx / dl, dy / dl, dz / dl);
      else if (sd) { sd.x = dx / dl; sd.y = dy / dl; sd.z = dz / dl; }
      const sc = wu.uVoWatSunCol.value;
      const si = (typeof sunL.intensity === 'number' ? sunL.intensity : 0.6) * ((typeof ugT !== 'undefined' && ugT > 0.9) ? 0.25 : 1.18);
      if (sc && sunL.color && typeof sc.setRGB === 'function') sc.setRGB(sunL.color.r * si, sunL.color.g * si, sunL.color.b * si);
      /* Sync shared normal-mapping sun direction & color with live sunL */
      if (typeof voEnsureNormUniforms === 'function') voEnsureNormUniforms();
      const nu = VO.normU;
      if (nu && nu.uVoSunDir && nu.uVoSunDir.value) {
        const nd = nu.uVoSunDir.value;
        if (typeof nd.set === 'function') nd.set(dx / dl, dy / dl, dz / dl);
        else { nd.x = dx / dl; nd.y = dy / dl; nd.z = dz / dl; }
      }
      if (nu && nu.uVoSunCol && nu.uVoSunCol.value && sunL.color) {
        const nc = nu.uVoSunCol.value;
        const ni = Math.min(1.15, (typeof sunL.intensity === 'number' ? sunL.intensity : 0.6) * ((typeof ugT !== 'undefined' && ugT > 0.9) ? 0.25 : 1.05));
        if (typeof nc.setRGB === 'function') nc.setRGB(sunL.color.r * ni, sunL.color.g * ni, sunL.color.b * ni);
      }
    }
    if (u && wu.uVoWatSkyTop && wu.uVoWatSkyHor) {
      const st = wu.uVoWatSkyTop.value, sh2 = wu.uVoWatSkyHor.value;
      if (st && u.uTop.value && typeof st.setRGB === 'function') st.setRGB(u.uTop.value.r, u.uTop.value.g, u.uTop.value.b);
      if (sh2 && u.uHor.value && typeof sh2.setRGB === 'function') sh2.setRGB(u.uHor.value.r, u.uHor.value.g, u.uHor.value.b);
    }
  }
  // Underwater / lava-submerged crisp immersion fog override
  if (typeof camera !== 'undefined' && camera && typeof getBlock === 'function' && typeof B !== 'undefined' && typeof scene !== 'undefined' && scene && scene.fog) {
    const headB = getBlock(Math.floor(camera.position.x), Math.floor(camera.position.y), Math.floor(camera.position.z));
    if (headB === B.WATER) {
      scene.fog.color.setRGB(0.08, 0.36, 0.62);
      scene.fog.near = 2; scene.fog.far = 26;
    } else if (headB === B.LAVA) {
      scene.fog.color.setRGB(0.88, 0.26, 0.04);
      scene.fog.near = 0.6; scene.fog.far = 7;
    }
  }
  voTickWaterExcluders();
  voTickWaterWakes(dt);
  voTickVFX(dt);
}

/* ---- 3. ZERO-GC POOLED 3D COMIC VOXEL PARTICLES (InstancedMesh -> 1 draw call) ---- */
function _voEnsureFxInst() {
  if (_VO_FX.inst) return _VO_FX.inst;
  if (typeof THREE === 'undefined' || !THREE.InstancedMesh || !THREE.Object3D || !THREE.Color || !THREE.MeshBasicMaterial) return null;
  if (!_VO_FX.geo) _VO_FX.geo = voUnitBox();
  _VO_FX.instMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  _VO_FX.inst = new THREE.InstancedMesh(_VO_FX.geo, _VO_FX.instMat, _VO_FX.maxPool);
  _VO_FX.inst.count = 0;
  _VO_FX.inst.visible = false;
  _VO_FX.inst.frustumCulled = false;
  _VO_FX.dummy = new THREE.Object3D();
  _VO_FX.col = new THREE.Color();
  if (typeof scene !== 'undefined' && scene) scene.add(_VO_FX.inst);
  return _VO_FX.inst;
}
function _voGetParticle(useInst) {
  if (_VO_FX.pool.length > 0) return _VO_FX.pool.pop();
  if (_VO_FX.active.length >= _VO_FX.maxPool) return null;
  if (useInst) {
    return { m: null, mat: null, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 0.12, life: 0, maxLife: 0.5, rx: 0, ry: 0, ax: 0, ay: 0, hex: 0xffffff };
  }
  if (!_VO_FX.geo) _VO_FX.geo = voUnitBox();
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const m = new THREE.Mesh(_VO_FX.geo, mat);
  return { m, mat, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 0.12, life: 0, maxLife: 0.5, rx: 0, ry: 0, ax: 0, ay: 0, hex: 0xffffff };
}

function voBurstParticles(x, y, z, colOrId, n, pw) {
  if (typeof scene === 'undefined' || !scene || typeof THREE === 'undefined' || typeof THREE.MeshBasicMaterial !== 'function') return false;
  if (VO._q === 0) return false;
  const inst = _voEnsureFxInst();
  if (inst && !inst.parent) scene.add(inst);
  let hex = 0xffffff;
  if (typeof colOrId === 'number' && typeof AVGCOL !== 'undefined' && AVGCOL[colOrId]) {
    const a = AVGCOL[colOrId];
    hex = ((a[0] & 255) << 16) | ((a[1] & 255) << 8) | (a[2] & 255);
  } else if (colOrId > 255) {
    hex = colOrId;
  }
  const pwr = pw || 0.6;
  const count = Math.min(n || 6, 20);
  for (let i = 0; i < count; i++) {
    const p = _voGetParticle(!!inst);
    if (!p) break;
    p.x = x; p.y = y; p.z = z;
    // Deterministic-friendly spread using Math.random (only on discrete gameplay bursts, never per frame)
    const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.6;
    const sp = (1.4 + Math.random() * 2.4) * pwr;
    p.vx = Math.cos(ang) * sp;
    p.vy = (2.2 + Math.random() * 3.0) * pwr;
    p.vz = Math.sin(ang) * sp;
    p.s = 0.085 + Math.random() * 0.085;
    p.maxLife = 0.36 + Math.random() * 0.34;
    p.life = p.maxLife;
    p.rx = (Math.random() - 0.5) * 10;
    p.ry = (Math.random() - 0.5) * 10;
    p.ax = 0; p.ay = 0;
    p.hex = hex;
    if (!inst && p.m) {
      if (p.mat && p.mat.color && p.mat.color.setHex) p.mat.color.setHex(hex);
      p.m.position.set(x, y, z);
      p.m.scale.set(p.s, p.s, p.s);
      p.m.visible = true;
      scene.add(p.m);
    }
    _VO_FX.active.push(p);
  }
  return true;
}

/* Comic expanding shockwave ring for boss slams & explosions! */
function voShockwave(x, y, z, radius, colHex) {
  if (typeof scene === 'undefined' || !scene || typeof THREE === 'undefined' || !THREE.RingGeometry || typeof THREE.MeshBasicMaterial !== 'function') return false;
  if (_VO_FX.rings.length >= 12) return false;
  const g = new THREE.RingGeometry(0.68, 1.0, 20);
  if (typeof g.rotateX === 'function') g.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    color: voColNum(colHex !== undefined ? colHex : 0xffd74a),
    transparent: true, opacity: 0.85, depthWrite: false,
    side: THREE.DoubleSide !== undefined ? THREE.DoubleSide : undefined,
  });
  const m = new THREE.Mesh(g, mat);
  m.position.set(x, y + 0.08, z);
  m.scale.set(0.3, 1, 0.3);
  scene.add(m);
  _VO_FX.rings.push({ m, mat, g, t: 0, dur: 0.48, maxR: radius || 5 });
  return true;
}

function voTickVFX(dt) {
  const inst = _VO_FX.inst;
  const dum = _VO_FX.dummy, col = _VO_FX.col;
  let instN = 0;
  for (let i = _VO_FX.active.length - 1; i >= 0; i--) {
    const p = _VO_FX.active[i];
    p.life -= dt;
    if (p.life <= 0) {
      if (p.m) {
        if (typeof scene !== 'undefined' && scene) scene.remove(p.m);
        p.m.visible = false;
      }
      _VO_FX.pool.push(p);
      _VO_FX.active.splice(i, 1);
      continue;
    }
    p.vy -= 16 * dt;
    p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    if (typeof solidAt === 'function' && solidAt(Math.floor(p.x), Math.floor(p.y), Math.floor(p.z))) {
      p.vy = Math.abs(p.vy) * 0.45; // bouncy comic debris!
      p.vx *= 0.72; p.vz *= 0.72;
      p.y = Math.floor(p.y) + 1.02;
    }
    const sc = p.s * Math.min(1, (p.life / p.maxLife) * 2.2);
    p.ax += p.rx * dt; p.ay += p.ry * dt;
    if (inst && dum && !p.m) {
      dum.position.set(p.x, p.y, p.z);
      dum.rotation.set(p.ax, p.ay, 0);
      dum.scale.set(sc, sc, sc);
      dum.updateMatrix();
      inst.setMatrixAt(instN, dum.matrix);
      if (typeof inst.setColorAt === 'function' && col) {
        col.setHex(p.hex);
        inst.setColorAt(instN, col);
      }
      instN++;
    } else if (p.m) {
      p.m.position.set(p.x, p.y, p.z);
      p.m.rotation.x = p.ax;
      p.m.rotation.y = p.ay;
      p.m.scale.set(sc, sc, sc);
    }
  }
  if (inst) {
    inst.count = instN;
    inst.visible = instN > 0;
    if (instN > 0) {
      if (inst.instanceMatrix) inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    }
  }
  for (let i = _VO_FX.rings.length - 1; i >= 0; i--) {
    const r = _VO_FX.rings[i];
    r.t += dt;
    const f = Math.min(1, r.t / r.dur);
    const s = 0.3 + (1 - Math.pow(1 - f, 2.2)) * r.maxR;
    r.m.scale.set(s, 1, s);
    r.mat.opacity = 0.85 * (1 - f);
    if (r.t >= r.dur) {
      if (typeof scene !== 'undefined' && scene) scene.remove(r.m);
      if (typeof r.g.dispose === 'function') r.g.dispose();
      if (typeof r.mat.dispose === 'function') r.mat.dispose();
      _VO_FX.rings.splice(i, 1);
    }
  }
}

Object.assign(VOEX, {
  voInitSkyDome, voInitHemiLight, voInitAtmo, voTickAtmo,
  voTickWaterWakes, voTickWaterExcluders, voSetWaterExcluder, voClearWaterExcluder, voPointInWaterExcluder,
  voComputeWaterline, _VO_WAKES, _VO_EXCL, _VO_WL,
  voBurstParticles, voShockwave, voTickVFX, _VO_SKY, _VO_FX,
});
