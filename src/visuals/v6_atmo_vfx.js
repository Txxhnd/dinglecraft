/* ---- PART 58: v6_atmo_vfx.js ---- */
/* ===================================================================== */
/* PART 58 (Grand Cartoony Overhaul) — Phase 6: Stylized Gradient Sky    */
/* Dome, Warm/Cool HemisphereLight, Underwater/Lava immersion tints,     */
/* and Zero-GC Pooled 3D Comic VFX Particles + Boss Shockwave Rings.     */
/* Headless Node stub safe; zero per-frame light-count/recompile changes.*/
/* ===================================================================== */

const _VO_SKY = { dome: null, mat: null, hemi: null };
const _VO_FX = { pool: [], active: [], rings: [], maxPool: 140, geo: null };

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
  voTickVFX(dt);
}

/* ---- 3. ZERO-GC POOLED 3D COMIC VOXEL PARTICLES ---- */
function _voGetParticle() {
  if (_VO_FX.pool.length > 0) return _VO_FX.pool.pop();
  if (_VO_FX.active.length >= _VO_FX.maxPool) return null;
  if (!_VO_FX.geo) _VO_FX.geo = voUnitBox();
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const m = new THREE.Mesh(_VO_FX.geo, mat);
  return { m, mat, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 0.12, life: 0, maxLife: 0.5, rx: 0, ry: 0 };
}

function voBurstParticles(x, y, z, colOrId, n, pw) {
  if (typeof scene === 'undefined' || !scene || typeof THREE === 'undefined' || typeof THREE.MeshBasicMaterial !== 'function') return false;
  if (VO._q === 0) return false;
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
    const p = _voGetParticle();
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
    if (p.mat.color && p.mat.color.setHex) p.mat.color.setHex(hex);
    p.m.position.set(x, y, z);
    p.m.scale.set(p.s, p.s, p.s);
    p.m.visible = true;
    scene.add(p.m);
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
  for (let i = _VO_FX.active.length - 1; i >= 0; i--) {
    const p = _VO_FX.active[i];
    p.life -= dt;
    if (p.life <= 0) {
      if (typeof scene !== 'undefined' && scene) scene.remove(p.m);
      p.m.visible = false;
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
    p.m.position.set(p.x, p.y, p.z);
    p.m.rotation.x += p.rx * dt;
    p.m.rotation.y += p.ry * dt;
    p.m.scale.set(sc, sc, sc);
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
  voBurstParticles, voShockwave, voTickVFX, _VO_SKY, _VO_FX,
});
