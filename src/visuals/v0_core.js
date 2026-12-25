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
  normU: {
    uVoNormOn: { value: 1 },
    uVoNormStr: { value: 0.85 },
    uVoSunDir: { value: null },
    uVoSunCol: { value: null },
    uVoSurfNorm: { value: null },
    uVoBlockNorm: { value: null },
  },
  _surfNormCanvas: null,
  _surfNormTex: null,
  _atlasNormCanvas: null,
  _atlasNormTex: null,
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
  VO.normU.uVoNormOn.value = VO._q >= 1 ? 1.0 : 0.0;
  VO.normU.uVoNormStr.value = VO._q >= 3 ? 1.0 : (VO._q >= 2 ? 0.85 : (VO._q === 1 ? 0.55 : 0.0));
}

/* ---- Procedural 4-archetype seamless surface normal + gloss atlas (256x64) ----
   Tile 0 = skin (organic/fur/plush)
   Tile 1 = scale (dragon scales/stone/bone/chitin)
   Tile 2 = metal (brushed/hammered metal & gems)
   Tile 3 = grain (wood/fabric/felt/leather)
   RGBA = (Nx, Ny, Nz, Gloss). Deterministic, lazy-built, headless-safe. */
const VO_NORM_TILE = { skin: 0, scale: 1, metal: 2, grain: 3 };
const VO_NORM_SPEC = { skin: 0.14, scale: 0.30, metal: 0.52, grain: 0.12 };

function _voNH(x, y, s) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function _voNTile(x, y, per, seed) {
  const px = ((x % per) + per) % per, py = ((y % per) + per) % per;
  const x0 = Math.floor(px), y0 = Math.floor(py);
  const x1 = (x0 + 1) % per, y1 = (y0 + 1) % per;
  const fx = px - x0, fy = py - y0;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = _voNH(x0, y0, seed), b = _voNH(x1, y0, seed);
  const c = _voNH(x0, y1, seed), d = _voNH(x1, y1, seed);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}
function _voNVor(x, y, cells, seed) {
  const gx = (x / 64) * cells, gy = (y / 64) * cells;
  const ix = Math.floor(gx), iy = Math.floor(gy);
  let d1 = 9, d2 = 9;
  for (let oy = -1; oy <= 1; oy++) {
    for (let ox = -1; ox <= 1; ox++) {
      const cx = ((ix + ox) % cells + cells) % cells;
      const cy = ((iy + oy) % cells + cells) % cells;
      const px = ix + ox + 0.18 + _voNH(cx, cy, seed) * 0.64;
      const py = iy + oy + 0.18 + _voNH(cx, cy, seed + 37) * 0.64;
      const d = Math.hypot(gx - px, gy - py);
      if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) { d2 = d; }
    }
  }
  return { d1, edge: d2 - d1 };
}
function voEnsureNormUniforms() {
  if (!VO.normU.uVoSunDir.value) {
    VO.normU.uVoSunDir.value = (typeof THREE !== 'undefined' && THREE.Vector3)
      ? new THREE.Vector3(0.45, 0.78, 0.42).normalize() : { x: 0.45, y: 0.78, z: 0.42 };
  }
  if (!VO.normU.uVoSunCol.value) {
    VO.normU.uVoSunCol.value = (typeof THREE !== 'undefined' && THREE.Color)
      ? new THREE.Color(1, 0.98, 0.92) : { r: 1, g: 0.98, b: 0.92 };
  }
}
function voSurfNormTex() {
  voEnsureNormUniforms();
  if (VO._surfNormTex) return VO._surfNormTex;
  if (typeof document === 'undefined' || typeof THREE === 'undefined' || !THREE.CanvasTexture) return null;
  const S = 64, W = S * 4, H = S;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const ctx = cv.getContext && cv.getContext('2d');
  if (!ctx) return null;
  const img = (typeof ctx.createImageData === 'function' && ctx.createImageData(W, H))
    || (typeof ctx.getImageData === 'function' && ctx.getImageData(0, 0, W, H))
    || { width: W, height: H, data: new Uint8ClampedArray(W * H * 4) };
  if (!img || !img.data) return null;
  const out = img.data;
  const hBuf = new Float32Array(S * S);
  const gBuf = new Float32Array(S * S);

  for (let tile = 0; tile < 4; tile++) {
    const strength = tile === 1 ? 3.2 : (tile === 2 ? 2.1 : (tile === 3 ? 2.4 : 1.7));
    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        let h = 0.5, gl = 0.2;
        if (tile === 0) {
          /* Organic skin / fur / plush */
          const n1 = _voNTile((x * 8) / S, (y * 8) / S, 8, 101);
          const n2 = _voNTile((x * 16) / S, (y * 16) / S, 16, 211);
          const n3 = _voNTile((x * 32) / S, (y * 32) / S, 32, 307);
          h = n1 * 0.5 + n2 * 0.32 + n3 * 0.18;
          gl = 0.14 + h * 0.10;
        } else if (tile === 1) {
          /* Scales / stone / bone / chitin */
          const v = _voNVor(x, y, 7, 409);
          const f = _voNTile((x * 16) / S, (y * 16) / S, 16, 521);
          const bevel = Math.min(1, v.edge * 4.5);
          h = bevel * 0.78 + f * 0.22;
          gl = 0.22 + bevel * 0.30;
        } else if (tile === 2) {
          /* Brushed / hammered metal & gem */
          const brush = _voNTile((x * 4) / S, (y * 24) / S, 24, 613);
          const ham = _voNVor(x, y, 5, 719);
          const fine = _voNTile((x * 32) / S, (y * 32) / S, 32, 821);
          h = brush * 0.48 + (1 - Math.min(1, ham.d1)) * 0.36 + fine * 0.16;
          gl = 0.66 + brush * 0.24;
        } else {
          /* Wood / fabric / felt / leather */
          const fiber = _voNTile((x * 6) / S, (y * 24) / S, 24, 911);
          const weave = _voNTile((x * 24) / S, (y * 6) / S, 24, 1013);
          const fuzz = _voNTile((x * 32) / S, (y * 32) / S, 32, 1117);
          h = fiber * 0.46 + weave * 0.34 + fuzz * 0.20;
          gl = 0.10 + h * 0.08;
        }
        hBuf[y * S + x] = h;
        gBuf[y * S + x] = gl;
      }
    }
    /* Tile-wrapped 3x3 Sobel -> tangent-space normal */
    const at = (ix, iy) => hBuf[((iy + S) & (S - 1)) * S + ((ix + S) & (S - 1))];
    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        const tl = at(x - 1, y - 1), tc = at(x, y - 1), tr = at(x + 1, y - 1);
        const ml = at(x - 1, y),                        mr = at(x + 1, y);
        const bl = at(x - 1, y + 1), bc = at(x, y + 1), br = at(x + 1, y + 1);
        const dx = ((tr + 2 * mr + br) - (tl + 2 * ml + bl)) * strength;
        const dy = ((bl + 2 * bc + br) - (tl + 2 * tc + tr)) * strength;
        const nx = -dx, ny = -dy, nz = 1.0;
        const inv = 1 / Math.hypot(nx, ny, nz);
        const o = (y * W + tile * S + x) * 4;
        out[o]     = Math.max(0, Math.min(255, Math.round((nx * inv * 0.5 + 0.5) * 255)));
        out[o + 1] = Math.max(0, Math.min(255, Math.round((ny * inv * 0.5 + 0.5) * 255)));
        out[o + 2] = Math.max(0, Math.min(255, Math.round((nz * inv * 0.5 + 0.5) * 255)));
        out[o + 3] = Math.max(0, Math.min(255, Math.round(gBuf[y * S + x] * 255)));
      }
    }
  }
  ctx.putImageData(img, 0, 0);
  const tx = new THREE.CanvasTexture(cv);
  if (THREE.LinearFilter !== undefined) {
    tx.magFilter = THREE.LinearFilter;
    tx.minFilter = THREE.LinearFilter;
  }
  tx.generateMipmaps = false;
  tx.needsUpdate = true;
  VO._surfNormCanvas = cv;
  VO._surfNormTex = tx;
  VO.normU.uVoSurfNorm.value = tx;
  return tx;
}

/* Classify a mob, item, vehicle, or prop key into one of the 4 surface normal archetypes. */
function voNormKindFor(key, hint) {
  const k = String(key || '').toLowerCase();
  if (hint === 'purg' || k.startsWith('pg')) return 'grain';
  if (hint === 'malg' || k.startsWith('mg')) return 'scale';
  if (hint === 'veh') return k.includes('boat') ? 'grain' : 'metal';
  if (hint === 'armor') {
    if (k.includes('dragon')) return 'scale';
    if (k.includes('foam') || k.includes('gown') || k.includes('sneak') || k.includes('wig')) return 'grain';
    return 'metal';
  }
  if (hint === 'mob') {
    if (/dragon|dking|titan|boss|warden|spider|skel|infernis|valkyra|snail|snake|block/.test(k)) return 'scale';
    if (/alien|nuker|creep|boomer|robot|mech/.test(k)) return 'metal';
    return 'skin';
  }
  if (hint === 'item') {
    if (typeof key === 'number' && typeof DEFS !== 'undefined' && DEFS[key]) {
      const d = DEFS[key];
      const nm = (d.name || '').toLowerCase();
      if (d.pg) return d.armor || d.food ? 'grain' : (d.tool ? 'metal' : 'grain');
      if (d.food || d.egg) return 'skin';
      if (d.armor) return nm.includes('dragon') ? 'scale' : 'metal';
      if (d.gun || d.grenade || d.car || d.plane || d.cart || d.gadget || d.subbtn) return 'metal';
      if (d.tool) return nm.includes('wood') ? 'grain' : (nm.includes('stone') ? 'scale' : 'metal');
      if (d.bow || d.boat || d.rod || d.rodr || nm.includes('wood') || nm.includes('stick') || nm.includes('string') || nm.includes('door') || nm.includes('paper')) return 'grain';
      if (nm.includes('stone') || nm.includes('coal') || nm.includes('brick') || nm.includes('clay') || nm.includes('scale')) return 'scale';
      return 'metal';
    }
    if (/wood|bow|stick|boat|rod|felt|cloth|yarn|pie|bread|book|paper|hat|cap/.test(k)) return 'grain';
    if (/apple|beef|pork|steak|fish|chicken|ham|meat|food|egg|popcorn|tomato|flesh/.test(k)) return 'skin';
    if (/stone|rock|bone|scale|fossil|skull/.test(k)) return 'scale';
    return 'metal';
  }
  return 'skin';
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

/* Inject cartoony 3-band stepped shading + crisp Fresnel rim + triplanar object-space normal mapping
   into a Lambert/Standard material. Uses custom varyings so it compiles identically on MeshLambertMaterial
   & MeshStandardMaterial in both WebGL1 and WebGL2 under Three.js r128. */
function voToonify(mat, opts) {
  if (!mat || typeof mat.onBeforeCompile !== 'function') return mat;
  if (mat.userData && mat.userData._voToon) return mat;
  const o = opts || {};
  const glint = !!o.glint;
  const useNorm = o.norm !== false;
  const normKind = (typeof o.norm === 'string' && VO_NORM_TILE[o.norm] !== undefined) ? o.norm : 'skin';
  const normTile = VO_NORM_TILE[normKind];
  const normMul = o.normStr !== undefined ? o.normStr : 1.0;
  const normFreq = o.normScale !== undefined ? o.normScale : 2.4;
  const normSpec = o.normSpec !== undefined ? o.normSpec : VO_NORM_SPEC[normKind];
  const rimCol = voColNum(o.rimCol !== undefined ? o.rimCol : 0xfff6dc);
  const rimStr = o.rimStr !== undefined ? o.rimStr : 1.0;
  mat.userData = mat.userData || {};
  mat.userData._voToon = 1;
  mat.userData._voNorm = useNorm ? normKind : false;
  const key = 'vo_toon_v2' + (useNorm ? '_n' : '') + (glint ? '_g' : '') + '_' + (o.key || '');
  mat.customProgramCacheKey = () => key;
  const uRimCol = { value: typeof THREE !== 'undefined' && THREE.Color ? new THREE.Color(rimCol) : null };
  const uRimMul = { value: rimStr };
  const uNormTile = { value: normTile };
  const uNormMul = { value: normMul };
  const uNormFreq = { value: normFreq };
  const uNormSpec = { value: normSpec };
  if (useNorm) voSurfNormTex();
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uVoToonOn = VO.toonU.uVoToonOn;
    sh.uniforms.uVoRimStr = VO.toonU.uVoRimStr;
    sh.uniforms.uVoRimCol = uRimCol;
    sh.uniforms.uVoRimMul = uRimMul;
    if (glint) sh.uniforms.uVoGlintT = VO.glintU.uVoGlintT;
    if (useNorm) {
      voSurfNormTex();
      sh.uniforms.uVoNormOn = VO.normU.uVoNormOn;
      sh.uniforms.uVoNormStr = VO.normU.uVoNormStr;
      sh.uniforms.uVoSunDir = VO.normU.uVoSunDir;
      sh.uniforms.uVoSunCol = VO.normU.uVoSunCol;
      sh.uniforms.uVoSurfNorm = VO.normU.uVoSurfNorm;
      sh.uniforms.uVoNormTile = uNormTile;
      sh.uniforms.uVoNormMul = uNormMul;
      sh.uniforms.uVoNormFreq = uNormFreq;
      sh.uniforms.uVoNormSpec = uNormSpec;
    }

    const vDecl = 'varying vec3 vVoN;\nvarying vec3 vVoV;\n' +
      (useNorm ? 'varying vec3 vVoObjP;\nvarying vec3 vVoObjN;\nvarying vec3 vVoWN;\nvarying vec3 vVoWV;\n' : '');
    const vBody = '#include <project_vertex>\n  vVoN = normalize(normalMatrix * objectNormal);\n  vVoV = normalize(-mvPosition.xyz);\n' +
      (useNorm
        ? '  vVoObjP = transformed;\n  vVoObjN = normalize(objectNormal);\n  vec4 voWP = modelMatrix * vec4(transformed, 1.0);\n  vVoWN = normalize((modelMatrix * vec4(objectNormal, 0.0)).xyz);\n  vVoWV = normalize(cameraPosition - voWP.xyz);\n'
        : '');
    if (sh.vertexShader.indexOf('#include <project_vertex>') >= 0) {
      sh.vertexShader = vDecl + sh.vertexShader.replace('#include <project_vertex>', vBody);
    }

    const fDecl =
      'uniform float uVoToonOn;\nuniform float uVoRimStr;\nuniform vec3 uVoRimCol;\nuniform float uVoRimMul;\n' +
      (glint ? 'uniform float uVoGlintT;\n' : '') +
      (useNorm
        ? 'uniform float uVoNormOn;\nuniform float uVoNormStr;\nuniform vec3 uVoSunDir;\nuniform vec3 uVoSunCol;\nuniform sampler2D uVoSurfNorm;\nuniform float uVoNormTile;\nuniform float uVoNormMul;\nuniform float uVoNormFreq;\nuniform float uVoNormSpec;\n' +
          'varying vec3 vVoObjP;\nvarying vec3 vVoObjN;\nvarying vec3 vVoWN;\nvarying vec3 vVoWV;\n' +
          'vec2 voTriUv(vec2 p, float tile) { return vec2((tile + 0.015 + fract(p.x) * 0.97) * 0.25, 0.015 + fract(p.y) * 0.97); }\n'
        : '') +
      'varying vec3 vVoN;\nvarying vec3 vVoV;\n';
    const fToon =
      '#include <dithering_fragment>\n' +
      (useNorm
        ? 'vec2 voNTxy = vec2(0.0);\n' +
          'if (uVoNormOn > 0.5 && uVoNormStr > 0.01) {\n' +
          '  vec3 voTW = pow(abs(normalize(vVoObjN)), vec3(4.0));\n' +
          '  voTW /= max(voTW.x + voTW.y + voTW.z, 0.0001);\n' +
          '  vec3 voTP = vVoObjP * uVoNormFreq;\n' +
          '  vec4 voNX = texture2D(uVoSurfNorm, voTriUv(voTP.zy, uVoNormTile));\n' +
          '  vec4 voNY = texture2D(uVoSurfNorm, voTriUv(voTP.xz, uVoNormTile));\n' +
          '  vec4 voNZ = texture2D(uVoSurfNorm, voTriUv(voTP.xy, uVoNormTile));\n' +
          '  vec4 voNB = voNX * voTW.x + voNY * voTW.y + voNZ * voTW.z;\n' +
          '  voNTxy = (voNB.xy * 2.0 - 1.0) * (uVoNormStr * uVoNormMul);\n' +
          '  vec3 voWN = normalize(vVoWN);\n' +
          '  vec3 voUp = abs(voWN.y) < 0.92 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);\n' +
          '  vec3 voT = normalize(cross(voUp, voWN));\n' +
          '  vec3 voB = cross(voWN, voT);\n' +
          '  vec3 voWNP = normalize(voWN + voT * voNTxy.x + voB * voNTxy.y);\n' +
          '  vec3 voL = normalize(uVoSunDir);\n' +
          '  float voDiff = (dot(voWNP, voL) - dot(voWN, voL)) * 0.38;\n' +
          '  vec3 voH = normalize(voL + normalize(vVoWV));\n' +
          '  float voGl = voNB.a;\n' +
          '  float voSp = pow(max(dot(voWNP, voH), 0.0), mix(14.0, 38.0, voGl)) * voGl * uVoNormSpec * uVoNormStr * smoothstep(-0.15, 0.25, dot(voWN, voL));\n' +
          '  gl_FragColor.rgb = max(vec3(0.0), gl_FragColor.rgb * (1.0 + voDiff) + uVoSunCol * voSp);\n' +
          '}\n'
        : '') +
      'if (uVoToonOn > 0.5) {\n' +
      '  vec3 voN = normalize(vVoN' + (useNorm ? ' + vec3(voNTxy * 0.42, 0.0)' : '') + ');\n' +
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
   opts: { unique, emissive, emissiveIntensity, map, vertexColors, transparent, opacity, depthWrite, side, toon, glint, rimCol, rimStr, norm, normStr, normScale, normSpec } */
function voMat(col, opts) {
  const o = opts || {};
  const cn = voColNum(col);
  const canCache = !o.unique && !o.map;
  const nk = o.norm === false ? '0' : (o.norm || 'skin');
  const cacheKey = canCache
    ? cn + '|' + (o.emissive ? voColNum(o.emissive) : -1) + '|' + (o.emissiveIntensity || 0) + '|' +
      (o.vertexColors ? 1 : 0) + '|' + (o.transparent ? (o.opacity || 1) : 0) + '|' +
      (o.toon === false ? 0 : 1) + '|' + (o.glint ? 1 : 0) + '|' + (o.side || 0) + '|' +
      (o.depthWrite === false ? 0 : 1) + '|' + nk + '|' + (o.normStr || 1) + '|' + (o.normScale || 2.4)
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
  if (o.toon !== false) {
    voToonify(m, {
      glint: o.glint, rimCol: o.rimCol, rimStr: o.rimStr,
      norm: o.norm, normStr: o.normStr, normScale: o.normScale, normSpec: o.normSpec,
    });
  }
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
  out.userData.voOutT = t;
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
  voUnitBox, voUnitSphere, VO_NORM_TILE, VO_NORM_SPEC, voEnsureNormUniforms, voSurfNormTex, voNormKindFor,
});
