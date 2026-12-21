/* ---- PART 58: v5_world_atlas.js ---- */
/* ===================================================================== */
/* PART 58 (Grand Cartoony Overhaul) — Phase 5: Enriched 16x16 Cartoony  */
/* Atlas Post-Pass, Animated Water/Lava/Portal Tiles, 60 FPS Water Wave  */
/* Shader, and Custom 3D Block Meshes (Jar, Shelf, Ench Table, Torch).   */
/* ===================================================================== */

const _VO_ANIM = { ready: false, acc: 0, tiles: [], cv: null, ctx: null };

/* Mild cartoony vibrancy & crisp bevel post-pass over the baked 16x16 atlas.
   Runs once inside buildAtlas() before creating atlasTex. Headless-Node safe. */
function voEnrichAtlas(g) {
  if (!g || typeof g.getImageData !== 'function' || typeof g.putImageData !== 'function') return false;
  if (typeof DEFS === 'undefined' || typeof Tl === 'undefined' || typeof ATLAS === 'undefined') return false;
  const bevelIds = new Set();
  const boostIds = new Set();
  if (typeof B !== 'undefined') {
    for (const k of ['STONE', 'COBBLE', 'STONEBRICK', 'SBRICK', 'PLANK_O', 'PLANK_B', 'PLANK_S', 'BRICK', 'BUNK', 'CRAFT', 'CHEST', 'FURNACE', 'CASINO', 'COMP', 'RIG', 'TCORE', 'COAL_ORE', 'IRON_ORE', 'GOLD_ORE', 'DIAMOND_ORE', 'SKYHONEY_ORE', 'NETHBRICK', 'AETHBRICK', 'OBSIDIAN', 'ALIEN_ALLOY']) {
      if (B[k] !== undefined) bevelIds.add(B[k]);
    }
    for (const k of ['GRASS', 'DIRT', 'SAND', 'SNOW', 'LEAF_O', 'LEAF_B', 'LEAF_S', 'WATER', 'LAVA', 'GLOWSTONE', 'NETHROCK', 'CLOUDSTONE', 'SKYGRASS', 'WOOL']) {
      if (B[k] !== undefined) boostIds.add(B[k]);
    }
  }
  const doneTile = new Set();
  for (const idS in DEFS) {
    const id = +idS, d = DEFS[id];
    if (!d || d.item || !d.tiles || d.pg || d.cross) continue;
    const isBev = bevelIds.has(id);
    const isBoost = boostIds.has(id);
    if (!isBev && !isBoost) continue;
    const names = typeof d.tiles === 'string' ? [d.tiles] : [d.tiles.top, d.tiles.side, d.tiles.bot];
    for (const tn of names) {
      const ti = Tl[tn];
      if (ti === undefined || doneTile.has(ti)) continue;
      doneTile.add(ti);
      const tx = (ti % ATLAS) * 16, ty = ((ti / ATLAS) | 0) * 16;
      const img = g.getImageData(tx, ty, 16, 16);
      if (!img || !img.data) continue;
      const px = img.data;
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          const i = (y * 16 + x) * 4;
          if (px[i + 3] < 200) continue;
          let r = px[i], gr = px[i + 1], b = px[i + 2];
          // Cartoony saturation boost (+12%)
          const avg = (r + gr + b) * 0.3333;
          const sat = isBoost ? 1.14 : 1.09;
          r = avg + (r - avg) * sat;
          gr = avg + (gr - avg) * sat;
          b = avg + (b - avg) * sat;
          // Crisp cartoony bevel on solid architectural/ore blocks
          if (isBev) {
            if (y === 0 || x === 0) { r += 14; gr += 14; b += 12; }
            else if (y === 15 || x === 15) { r -= 22; gr -= 24; b -= 16; }
          }
          px[i] = r < 0 ? 0 : (r > 255 ? 255 : r | 0);
          px[i + 1] = gr < 0 ? 0 : (gr > 255 ? 255 : gr | 0);
          px[i + 2] = b < 0 ? 0 : (b > 255 ? 255 : b | 0);
        }
      }
      g.putImageData(img, tx, ty);
    }
  }
  voInitAtlasAnim(g);
  return true;
}

/* Snapshot original animated liquid/portal tiles for zero-GC ~8 Hz updates. */
function voInitAtlasAnim(g) {
  _VO_ANIM.tiles.length = 0;
  _VO_ANIM.ready = false;
  if (!g || typeof g.getImageData !== 'function' || typeof B === 'undefined') return;
  const specs = [
    { id: B.WATER, kind: 'scroll', speed: 1 },
    { id: B.LAVA, kind: 'lava', speed: 1 },
    { id: B.NPORTAL, kind: 'swirl', speed: 2 },
    { id: B.APORTAL, kind: 'swirl', speed: 2 },
  ];
  for (const sp of specs) {
    const d = sp.id !== undefined ? DEFS[sp.id] : null;
    if (!d || !d._t) continue;
    const ti = d._t.side !== undefined ? d._t.side : d._t.top;
    if (ti === undefined) continue;
    const tx = (ti % ATLAS) * 16, ty = ((ti / ATLAS) | 0) * 16;
    const base = g.getImageData(tx, ty, 16, 16);
    if (!base || !base.data || typeof g.createImageData !== 'function') continue;
    const buf = g.createImageData(16, 16);
    if (!buf || !buf.data) continue;
    _VO_ANIM.tiles.push({ tx, ty, kind: sp.kind, speed: sp.speed, base: new Uint8ClampedArray(base.data), buf });
  }
  _VO_ANIM.ready = _VO_ANIM.tiles.length > 0;
}

/* Throttled ~8 Hz liquid & portal atlas animation (zero GC allocations per tick). */
function voTickAtlasAnim(dt) {
  if (!_VO_ANIM.ready || VO._q === 0) return;
  if (typeof atlasCanvas === 'undefined' || !atlasCanvas || typeof atlasTex === 'undefined' || !atlasTex) return;
  _VO_ANIM.acc += dt;
  if (_VO_ANIM.acc < 0.125) return;
  const step = Math.floor(_VO_ANIM.acc / 0.125);
  _VO_ANIM.acc -= step * 0.125;
  const g = atlasCanvas.getContext && atlasCanvas.getContext('2d');
  if (!g || typeof g.putImageData !== 'function') return;
  const frame = Math.floor(VO._time * 8);
  for (let t = 0; t < _VO_ANIM.tiles.length; t++) {
    const T = _VO_ANIM.tiles[t];
    const src = T.base, dst = T.buf.data;
    if (T.kind === 'scroll') {
      const ox = frame & 15, oy = (frame >> 1) & 15;
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          const si = (((y + oy) & 15) * 16 + ((x + ox) & 15)) * 4;
          const di = (y * 16 + x) * 4;
          dst[di] = src[si]; dst[di + 1] = src[si + 1]; dst[di + 2] = src[si + 2]; dst[di + 3] = src[si + 3];
        }
      }
    } else if (T.kind === 'lava') {
      const pulse = Math.sin(VO._time * 3.5) * 18;
      const oy = (frame >> 1) & 15;
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          const si = (((y + oy) & 15) * 16 + x) * 4;
          const di = (y * 16 + x) * 4;
          const r = src[si] + pulse, gr = src[si + 1] + pulse * 0.65;
          dst[di] = r < 0 ? 0 : (r > 255 ? 255 : r | 0);
          dst[di + 1] = gr < 0 ? 0 : (gr > 255 ? 255 : gr | 0);
          dst[di + 2] = src[si + 2]; dst[di + 3] = src[si + 3];
        }
      }
    } else {
      const ox = (frame * T.speed) & 15, oy = (frame * T.speed) & 15;
      const shimmer = Math.sin(VO._time * 5.2) * 20;
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          const sx = (x + ox + ((y >> 1) & 3)) & 15;
          const sy = (y + oy) & 15;
          const si = (sy * 16 + sx) * 4;
          const di = (y * 16 + x) * 4;
          const r = src[si] + shimmer * 0.6, gr = src[si + 1] + shimmer * 0.4, b = src[si + 2] + shimmer;
          dst[di] = r < 0 ? 0 : (r > 255 ? 255 : r | 0);
          dst[di + 1] = gr < 0 ? 0 : (gr > 255 ? 255 : gr | 0);
          dst[di + 2] = b < 0 ? 0 : (b > 255 ? 255 : b | 0);
          dst[di + 3] = src[si + 3];
        }
      }
    }
    g.putImageData(T.buf, T.tx, T.ty);
  }
  atlasTex.needsUpdate = true;
}

/* Silky 60 FPS gentle water wave displacement on matWat (r128-safe onBeforeCompile). */
function voEnhanceWaterMat(m) {
  if (!m || typeof m.onBeforeCompile !== 'function') return m;
  if (m.userData && m.userData._voWat) return m;
  m.userData = m.userData || {};
  m.userData._voWat = 1;
  m.customProgramCacheKey = () => 'vo_wat_v1';
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uVoWatT = VO.glintU.uVoGlintT;
    sh.uniforms.uVoWatOn = VO.toonU.uVoToonOn;
    sh.vertexShader = 'uniform float uVoWatT;\nuniform float uVoWatOn;\n' + sh.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nif(uVoWatOn>0.5){vec4 vwp=modelMatrix*vec4(transformed,1.0);transformed.y+=sin(uVoWatT*3.2+vwp.x*1.1+vwp.z*0.9)*0.032;}'
    );
  };
  return m;
}

/* Push a small axis-aligned box into a cutJ chunk geometry bucket using atlas UVs. */
function _voEmitBox(b, x0, y0, z0, x1, y1, z1, uTop, uSide, shTop, shSide, vg) {
  const p = b.p, n = b.n, u = b.u, c = b.c, ix = b.ix, g = b.vg;
  const quad = (ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, nx, ny, nz, U, br) => {
    const s = b.vc;
    p.push(ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz);
    for (let i = 0; i < 4; i++) { n.push(nx, ny, nz); c.push(br, br, br); if (g) g.push(vg || 0); }
    u.push(U[0], U[1], U[2], U[1], U[2], U[3], U[0], U[3]);
    ix.push(s, s + 1, s + 2, s, s + 2, s + 3);
    b.vc = s + 4;
  };
  const sB = shSide * 0.85, sZ = shSide * 0.9;
  quad(x0, y1, z1, x1, y1, z1, x1, y1, z0, x0, y1, z0, 0, 1, 0, uTop, shTop);          // +Y
  quad(x0, y0, z0, x1, y0, z0, x1, y0, z1, x0, y0, z1, 0, -1, 0, uTop, shSide * 0.65);  // -Y
  quad(x0, y0, z1, x1, y0, z1, x1, y1, z1, x0, y1, z1, 0, 0, 1, uSide, sZ);             // +Z
  quad(x1, y0, z0, x0, y0, z0, x0, y1, z0, x1, y1, z0, 0, 0, -1, uSide, sZ);            // -Z
  quad(x1, y0, z1, x1, y0, z0, x1, y1, z0, x1, y1, z1, 1, 0, 0, uSide, sB);             // +X
  quad(x0, y0, z0, x0, y0, z1, x0, y1, z1, x0, y1, z0, -1, 0, 0, uSide, sB);            // -X
}

/* Custom 3D voxel block shapes for non-cube core blocks inside meshChunk(). */
function voMeshCustomBlock(cutJ, lx, y, lz, id, d) {
  if (!d || !d._t || typeof B === 'undefined' || typeof tileUV !== 'function') return false;
  const uTop = tileUV(d._t.top), uSide = tileUV(d._t.side);
  if (id === B.JAR) {
    // Open sculpted glass jar with narrow neck/cork rim instead of a solid cube!
    _voEmitBox(cutJ, lx + 0.18, y, lz + 0.18, lx + 0.82, y + 0.68, lz + 0.82, uTop, uSide, 1.0, 0.9, 0);
    _voEmitBox(cutJ, lx + 0.28, y + 0.68, lz + 0.28, lx + 0.72, y + 0.82, lz + 0.72, uTop, uSide, 1.0, 0.88, 0);
    return true;
  }
  if (id === B.SHELF) {
    // Stepped wooden display pedestal/shelf (wide base + stem + display plate)
    _voEmitBox(cutJ, lx + 0.12, y, lz + 0.12, lx + 0.88, y + 0.18, lz + 0.88, uTop, uSide, 0.96, 0.82, 0);
    _voEmitBox(cutJ, lx + 0.3, y + 0.18, lz + 0.3, lx + 0.7, y + 0.82, lz + 0.7, uTop, uSide, 0.94, 0.78, 0);
    _voEmitBox(cutJ, lx + 0.1, y + 0.82, lz + 0.1, lx + 0.9, y + 1.0, lz + 0.9, uTop, uSide, 1.0, 0.86, 0);
    return true;
  }
  if (id === B.ENCH) {
    // Shortened enchanting table (0.75 tall with wide plinth)
    _voEmitBox(cutJ, lx + 0.04, y, lz + 0.04, lx + 0.96, y + 0.62, lz + 0.96, uTop, uSide, 0.98, 0.86, 0);
    _voEmitBox(cutJ, lx, y + 0.62, lz, lx + 1.0, y + 0.76, lz + 1.0, uTop, uSide, 1.0, 0.92, 0);
    return true;
  }
  if (id === B.TORCH) {
    // Solid chunky 3D torch post (wood tile) + glowing amber flame cap (glowstone/lava tile)!
    const woodDef = (typeof DEFS !== 'undefined') && (DEFS[B.PLANK_O] || DEFS[B.LOG_O]);
    const fireDef = (typeof DEFS !== 'undefined') && (DEFS[B.GLOWSTONE] || DEFS[B.LAVA]);
    const uWood = (woodDef && woodDef._t) ? tileUV(woodDef._t.side) : uSide;
    const uFire = (fireDef && fireDef._t) ? tileUV(fireDef._t.top) : uTop;
    _voEmitBox(cutJ, lx + 0.45, y, lz + 0.45, lx + 0.55, y + 0.46, lz + 0.55, uWood, uWood, 0.92, 0.78, 0);
    _voEmitBox(cutJ, lx + 0.44, y + 0.46, lz + 0.44, lx + 0.56, y + 0.58, lz + 0.56, uFire, uFire, 1.0, 1.0, 0);
    return true;
  }
  return false;
}

Object.assign(VOEX, {
  voEnrichAtlas, voInitAtlasAnim, voTickAtlasAnim, voEnhanceWaterMat, voMeshCustomBlock,
});
