/* ---- PART 58: v0_core.js ---- */
/* ===================================================================== */
/* PART 58 (Grand Cartoony Overhaul) — shared visual primitives          */
/* - Cartoony stepped cel-wrap + crisp Fresnel ink/rim shader (r128 safe)*/
/* - Shared material & emissive caches (separates glow from hurt flash)  */
/* - Inverted-hull dark cartoon ink outline helper                       */
/* - 2D-to-3D chunky voxel extruder for item canvases                    */
/* - Animated comic enchantment glint (3D shader + 2D canvas overlay)    */
/* - Soft oval contact shadow decal when real shadow maps are off        */
/* Headless Node stub safe: zero THREE constructors at load time.        */
/* ===================================================================== */
const VOEX = {};
const VO = {
  on: true,
  _time: 0,
  _lastPreset: '',
  _q: 2,
  glintU: { uVoGlintT: { value: 0 } },
  toonU: {
    uVoToonOn: { value: 1 },
    uVoRimStr: { value: 0.22 },
    uVoRimCol: { value: null },
  },
  _mats: new Map(),
  _emMats: new Map(),
  _outMats: new Map(),
  _extGeo: new Map(),
  _shadowTex: null,
  _shadowMat: null,
  _unitBox: null,
  _unitSph: null,
  _deaths: [],
};

/* Quality tier derived from GFX.preset (0 laptop, 1 fast, 2 balanced, 3 fancy). */
function voQuality() {
  if (typeof GFX !== 'undefined' && GFX && GFX.preset) {
    if (GFX.preset === 'laptop') return 0;
    if (GFX.preset === 'fast') return 1;
    if (GFX.preset === 'fancy') return 3;
  }
  return 2;
}
function voSyncQuality() {
  const p = (typeof GFX !== 'undefined' && GFX && GFX.preset) || 'balanced';
  if (p === VO._lastPreset) return;
  VO._lastPreset = p;
  VO._q = voQuality();
  VO.toonU.uVoToonOn.value = VO._q >= 1 ? 1.0 : 0.0;
  VO.toonU.uVoRimStr.value = VO._q >= 3 ? 0.26 : (VO._q >= 2 ? 0.22 : (VO._q === 1 ? 0.14 : 0.0));
}

/* Shared cached unit geometries (keeps draw allocations minimal). */
function voUnitBox() {
  if (!VO._unitBox && typeof THREE !== 'undefined' && THREE.BoxGeometry) {
    VO._unitBox = new THREE.BoxGeometry(1, 1, 1);
  }
  return VO._unitBox;
}
function voUnitSphere() {
  if (!VO._unitSph && typeof THREE !== 'undefined' && THREE.SphereGeometry) {
    VO._unitSph = new THREE.SphereGeometry(0.5, 10, 8);
  }
  return VO._unitSph;
}

/* Safe hex/number color normalization for THREE.Color / materials. */
function voColNum(c) {
  if (typeof c === 'number') return c;
  if (typeof c === 'string') {
    const s = c.charAt(0) === '#' ? c.slice(1) : c;
    const n = parseInt(s, 16);
    if (!Number.isNaN(n)) return n;
  }
  return 0xffffff;
}

/* Slightly darken a hex color to produce a hue-shifted cartoon ink color. */
function voInkColor(c, factor) {
  const n = voColNum(c);
  const f = factor === undefined ? 0.22 : factor;
  const r = Math.max(0, Math.min(255, ((n >> 16) & 255) * f | 0));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) * (f * 0.85) | 0));
  const b = Math.max(0, Math.min(255, (n & 255) * (f * 1.15) | 0));
  return (r << 16) | (g << 8) | b;
}

/* Inject cartoony 3-band stepped shading + crisp Fresnel rim into a Lambert/Standard material.
   Uses custom vVoN/vVoV varyings so it compiles identically on MeshLambertMaterial & MeshStandardMaterial
   in both WebGL1 and WebGL2 under Three.js r128. */
function voToonify(mat, opts) {
  if (!mat || typeof mat.onBeforeCompile !== 'function') return mat;
  if (mat.userData && mat.userData._voToon) return mat;
  const o = opts || {};
  const glint = !!o.glint;
  const rimCol = voColNum(o.rimCol !== undefined ? o.rimCol : 0xfff6dc);
  const rimStr = o.rimStr !== undefined ? o.rimStr : 1.0;
  mat.userData = mat.userData || {};
  mat.userData._voToon = 1;
  const key = 'vo_toon_v1' + (glint ? '_g' : '') + '_' + (o.key || '');
  mat.customProgramCacheKey = () => key;
  const uRimCol = { value: typeof THREE !== 'undefined' && THREE.Color ? new THREE.Color(rimCol) : null };
  const uRimMul = { value: rimStr };
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uVoToonOn = VO.toonU.uVoToonOn;
    sh.uniforms.uVoRimStr = VO.toonU.uVoRimStr;
    sh.uniforms.uVoRimCol = uRimCol;
    sh.uniforms.uVoRimMul = uRimMul;
    if (glint) sh.uniforms.uVoGlintT = VO.glintU.uVoGlintT;

    const vDecl = 'varying vec3 vVoN;\nvarying vec3 vVoV;\n';
    const vBody = '#include <project_vertex>\n  vVoN = normalize(normalMatrix * objectNormal);\n  vVoV = normalize(-mvPosition.xyz);\n';
    if (sh.vertexShader.indexOf('#include <project_vertex>') >= 0) {
      sh.vertexShader = vDecl + sh.vertexShader.replace('#include <project_vertex>', vBody);
    }

    const fDecl =
      'uniform float uVoToonOn;\nuniform float uVoRimStr;\nuniform vec3 uVoRimCol;\nuniform float uVoRimMul;\n' +
      (glint ? 'uniform float uVoGlintT;\n' : '') +
      'varying vec3 vVoN;\nvarying vec3 vVoV;\n';
    const fToon =
      '#include <dithering_fragment>\n' +
      'if (uVoToonOn > 0.5) {\n' +
      '  vec3 voN = normalize(vVoN);\n' +
      '  vec3 voV = normalize(vVoV);\n' +
      '  float voNdotV = clamp(abs(dot(voN, voV)), 0.0, 1.0);\n' +
      '  float voRim = pow(1.0 - voNdotV, 2.8) * uVoRimStr * uVoRimMul;\n' +
      '  float voLum = max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b));\n' +
      '  float voBand = voLum < 0.22 ? 0.86 : (voLum < 0.62 ? 0.99 : 1.03);\n' +
      '  gl_FragColor.rgb = min(vec3(1.0), gl_FragColor.rgb * mix(1.0, voBand, 0.55) + uVoRimCol * voRim);\n' +
      (glint
        ? '  vec2 voGuv = vVoN.xy * 1.4 + vVoV.xy * 0.9;\n' +
          '  float voBandG = sin((voGuv.x + voGuv.y) * 9.0 - uVoGlintT * 6.5);\n' +
          '  float voG = smoothstep(0.62, 0.98, voBandG);\n' +
          '  float voG2 = smoothstep(0.75, 1.0, sin((voGuv.x - voGuv.y) * 13.0 + uVoGlintT * 4.2));\n' +
          '  gl_FragColor.rgb += (vec3(0.62, 0.28, 0.98) * voG * 0.42 + vec3(0.35, 0.92, 1.0) * voG2 * 0.3);\n'
        : '') +
      '  gl_FragColor.rgb = clamp(gl_FragColor.rgb, 0.0, 1.5);\n' +
      '}\n';
    if (sh.fragmentShader.indexOf('#include <dithering_fragment>') >= 0) {
      sh.fragmentShader = fDecl + sh.fragmentShader.replace('#include <dithering_fragment>', fToon);
    }
  };
  return mat;
}

/* Create or fetch a cartoony MeshLambertMaterial.
   opts: { unique, emissive, emissiveIntensity, map, vertexColors, transparent, opacity, depthWrite, side, toon, glint, rimCol, rimStr } */
function voMat(col, opts) {
  const o = opts || {};
  const cn = voColNum(col);
  const canCache = !o.unique && !o.map;
  const cacheKey = canCache
    ? cn + '|' + (o.emissive ? voColNum(o.emissive) : -1) + '|' + (o.emissiveIntensity || 0) + '|' +
      (o.vertexColors ? 1 : 0) + '|' + (o.transparent ? (o.opacity || 1) : 0) + '|' +
      (o.toon === false ? 0 : 1) + '|' + (o.glint ? 1 : 0) + '|' + (o.side || 0) + '|' +
      (o.depthWrite === false ? 0 : 1)
    : '';
  if (canCache && VO._mats.has(cacheKey)) return VO._mats.get(cacheKey);
  const params = { color: cn };
  if (o.map) params.map = o.map;
  if (o.vertexColors) params.vertexColors = true;
  if (o.transparent) { params.transparent = true; params.opacity = o.opacity !== undefined ? o.opacity : 1; }
  if (o.depthWrite === false) params.depthWrite = false;
  if (o.side !== undefined) params.side = o.side;
  if (o.emissive !== undefined) {
    params.emissive = o.emissive;
    params.emissiveIntensity = o.emissiveIntensity !== undefined ? o.emissiveIntensity : 0.85;
  }
  const m = new THREE.MeshLambertMaterial(params);
  if (o.toon !== false) voToonify(m, { glint: o.glint, rimCol: o.rimCol, rimStr: o.rimStr });
  if (canCache) VO._mats.set(cacheKey, m);
  return m;
}

/* Always-lit cartoony emissive material for eyes, runes, cores, lava veins, etc.
   Store in emMats[] (NOT mats[]) so hurt/burn/fuse flash never extinguishes glowing eyes! */
function voEmissive(col, intensity) {
  const cn = voColNum(col);
  const k = cn + '|' + (intensity === undefined ? 1 : intensity);
  if (VO._emMats.has(k)) return VO._emMats.get(k);
  const m = typeof THREE.MeshBasicMaterial === 'function'
    ? new THREE.MeshBasicMaterial({ color: cn })
    : new THREE.MeshLambertMaterial({ color: cn, emissive: cn });
  VO._emMats.set(k, m);
  return m;
}

/* Add a crisp inverted-hull dark cartoon ink outline around a mesh.
   Guarded for headless stubs and skipped on laptop preset. */
function voAddOutline(mesh, thickness, inkHex) {
  if (!mesh || !mesh.geometry || VO._q === 0) return null;
  if (typeof THREE === 'undefined' || THREE.BackSide === undefined || typeof THREE.MeshBasicMaterial !== 'function') return null;
  const col = voColNum(inkHex !== undefined ? inkHex : 0x16111e);
  let om = VO._outMats.get(col);
  if (!om) {
    om = new THREE.MeshBasicMaterial({ color: col, side: THREE.BackSide });
    VO._outMats.set(col, om);
  }
  const t = thickness !== undefined ? thickness : 0.06;
  const out = new THREE.Mesh(mesh.geometry, om);
  out.scale.set(1 + t, 1 + t, 1 + t);
  out.name = 'vo_outline';
  out.castShadow = false;
  out.receiveShadow = false;
  mesh.add(out);
  return out;
}

/* Apply animated comic purple-cyan enchantment glint to any material (in-place or cloned). */
function voApplyGlint(mat) {
  if (!mat || typeof mat.onBeforeCompile !== 'function') return mat;
  if (mat.userData && mat.userData._voGlint) return mat;
  mat.userData = mat.userData || {};
  mat.userData._voGlint = 1;
  mat.customProgramCacheKey = () => 'vo_glint_v1';
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uVoGlintT = VO.glintU.uVoGlintT;
    const vDecl = 'varying vec3 vVoGN;\nvarying vec3 vVoGV;\n';
    const vBody = '#include <project_vertex>\n  vVoGN = normalize(normalMatrix * objectNormal);\n  vVoGV = normalize(-mvPosition.xyz);\n';
    if (sh.vertexShader.indexOf('#include <project_vertex>') >= 0) {
      sh.vertexShader = vDecl + sh.vertexShader.replace('#include <project_vertex>', vBody);
    }
    const fDecl = 'uniform float uVoGlintT;\nvarying vec3 vVoGN;\nvarying vec3 vVoGV;\n';
    const fBody =
      '#include <dithering_fragment>\n' +
      'vec2 voGuv = vVoGN.xy * 1.3 + vVoGV.xy * 0.9;\n' +
      'float voG1 = smoothstep(0.58, 0.98, sin((voGuv.x + voGuv.y) * 9.5 - uVoGlintT * 6.5));\n' +
      'float voG2 = smoothstep(0.72, 1.0, sin((voGuv.x - voGuv.y) * 14.0 + uVoGlintT * 4.5));\n' +
      'gl_FragColor.rgb = clamp(gl_FragColor.rgb + vec3(0.64, 0.28, 1.0) * voG1 * 0.45 + vec3(0.36, 0.94, 1.0) * voG2 * 0.3, 0.0, 1.6);\n';
    if (sh.fragmentShader.indexOf('#include <dithering_fragment>') >= 0) {
      sh.fragmentShader = fDecl + sh.fragmentShader.replace('#include <dithering_fragment>', fBody);
    }
  };
  return mat;
}

/* Draw a crisp animated comic enchantment shimmer over a 2D UI slot canvas context. */
function voGlintIcon(ctx, size, t) {
  if (!ctx || typeof ctx.save !== 'function') return;
  const s = size || 48;
  const ph = ((t !== undefined ? t : VO._time) * 0.9) % 2.4;
  if (ph > 1.4) return;
  const p = ph / 1.4;
  const x = -s * 0.6 + p * s * 2.2;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = 'rgba(186, 104, 255, 0.32)';
  ctx.beginPath();
  ctx.moveTo(x, 0); ctx.lineTo(x + s * 0.28, 0);
  ctx.lineTo(x - s * 0.22, s); ctx.lineTo(x - s * 0.5, s);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(120, 240, 255, 0.28)';
  ctx.beginPath();
  ctx.moveTo(x + s * 0.3, 0); ctx.lineTo(x + s * 0.42, 0);
  ctx.lineTo(x - s * 0.08, s); ctx.lineTo(x - s * 0.2, s);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

/* Soft radial dark-plum contact shadow decal for grounding mobs/drops when shadow maps are off. */
function voGroundShadow(radius) {
  if (typeof THREE === 'undefined' || typeof THREE.PlaneGeometry !== 'function') return null;
  if (!VO._shadowTex && typeof document !== 'undefined') {
    const cv = document.createElement('canvas');
    cv.width = 32; cv.height = 32;
    const c = cv.getContext('2d');
    if (c && typeof c.createRadialGradient === 'function') {
      const g = c.createRadialGradient(16, 16, 2, 16, 16, 15);
      g.addColorStop(0, 'rgba(18, 12, 32, 0.48)');
      g.addColorStop(0.62, 'rgba(18, 12, 32, 0.24)');
      g.addColorStop(1, 'rgba(18, 12, 32, 0.0)');
      c.fillStyle = g;
      c.fillRect(0, 0, 32, 32);
    }
    const tx = new THREE.CanvasTexture(cv);
    VO._shadowTex = tx;
    VO._shadowMat = new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false });
  }
  if (!VO._shadowMat) return null;
  const r = (radius || 0.45) * 2.1;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(r, r), VO._shadowMat);
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.025;
  m.name = 'vo_shadow';
  return m;
}

/* 2D-to-3D chunky voxel extruder for 16x16 (up to 64x64) item canvases.
   Emits culled front/back/edge quads into a single vertex-colored BufferGeometry.
   Uses THREE.BufferAttribute (never Float32BufferAttribute). Safe on headless stubs. */
function voExtrudeCanvas(canvas, key, scale, depth) {
  if (!canvas || typeof THREE === 'undefined' || !THREE.BufferGeometry || !THREE.BufferAttribute) return null;
  const sc = scale !== undefined ? scale : 0.42;
  const dp = depth !== undefined ? depth : 0.085;
  const cacheKey = (key || '') + '|' + sc + '|' + dp;
  if (key && VO._extGeo.has(cacheKey)) return VO._extGeo.get(cacheKey);
  const w = canvas.width | 0, h = canvas.height | 0;
  if (w <= 0 || h <= 0 || w > 64 || h > 64) return null;
  let data = null;
  try {
    const ctx = canvas.getContext && canvas.getContext('2d');
    if (!ctx || typeof ctx.getImageData !== 'function') return null;
    data = ctx.getImageData(0, 0, w, h).data;
  } catch (e) {
    return null;
  }
  if (!data) return null;
  const op = (x, y) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return false;
    return data[(y * w + x) * 4 + 3] >= 128;
  };
  const px = sc / Math.max(w, h);
  const hz = dp * 0.5;
  const ox = -w * px * 0.5;
  const oy = -h * px * 0.5;
  const pos = [], nrm = [], col = [], idx = [];
  const pushQuad = (ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, nx, ny, nz, r, g, b) => {
    const base = pos.length / 3;
    pos.push(ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz);
    for (let i = 0; i < 4; i++) { nrm.push(nx, ny, nz); col.push(r, g, b); }
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };
  let any = false;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!op(x, y)) continue;
      any = true;
      const i = (y * w + x) * 4;
      const r = data[i] / 255, g = data[i + 1] / 255, b = data[i + 2] / 255;
      const x0 = ox + x * px, x1 = x0 + px;
      const y1 = oy + (h - y) * px, y0 = y1 - px;
      // Front (+Z) & back (-Z)
      pushQuad(x0, y0, hz, x1, y0, hz, x1, y1, hz, x0, y1, hz, 0, 0, 1, r, g, b);
      pushQuad(x1, y0, -hz, x0, y0, -hz, x0, y1, -hz, x1, y1, -hz, 0, 0, -1, r * 0.9, g * 0.9, b * 0.94);
      // Side bevel edges (only where neighbor pixel is transparent)
      if (!op(x - 1, y)) pushQuad(x0, y0, -hz, x0, y0, hz, x0, y1, hz, x0, y1, -hz, -1, 0, 0, r * 0.78, g * 0.76, b * 0.84);
      if (!op(x + 1, y)) pushQuad(x1, y0, hz, x1, y0, -hz, x1, y1, -hz, x1, y1, hz, 1, 0, 0, r * 0.76, g * 0.74, b * 0.82);
      if (!op(x, y - 1)) pushQuad(x0, y1, hz, x1, y1, hz, x1, y1, -hz, x0, y1, -hz, 0, 1, 0, Math.min(1, r * 1.1), Math.min(1, g * 1.1), Math.min(1, b * 1.08));
      if (!op(x, y + 1)) pushQuad(x0, y0, -hz, x1, y0, -hz, x1, y0, hz, x0, y0, hz, 0, -1, 0, r * 0.68, g * 0.66, b * 0.74);
    }
  }
  if (!any) return null;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nrm), 3));
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3));
  geo.setIndex(idx);
  if (typeof geo.computeBoundingSphere === 'function') geo.computeBoundingSphere();
  if (key) VO._extGeo.set(cacheKey, geo);
  return geo;
}

/* Per-frame visual clock tick (deterministic, zero Math.random / Date.now / performance.now). */
function voFrame(dt) {
  if (!dt || dt <= 0) return;
  const d = Math.min(dt, 0.1);
  VO._time += d;
  VO.glintU.uVoGlintT.value = (VO._time * 0.45) % 100.0;
  voSyncQuality();
  if (typeof voTickAtlasAnim === 'function') voTickAtlasAnim(d);
  if (typeof voTickAtmo === 'function') voTickAtmo(d);
  if (typeof voTickShowcase === 'function') voTickShowcase(d);
  if (typeof voTickBossFX === 'function') voTickBossFX(d);
  if (typeof voTickDeaths === 'function') voTickDeaths(d);
}

Object.assign(VOEX, {
  VO, voQuality, voSyncQuality, voColNum, voInkColor, voToonify, voMat, voEmissive,
  voAddOutline, voApplyGlint, voGlintIcon, voGroundShadow, voExtrudeCanvas, voFrame,
  voUnitBox, voUnitSphere,
});
