/* ---- PART 58: v5_world_atlas.js ---- */
/* ===================================================================== */
/* PART 58 (Grand Cartoony Overhaul) — Phase 5: High-Craft 32x32         */
/* Procedural Block Texture Engine (All Blocks), Animated 32x32 Liquid & */
/* Portal Tiles, 60 FPS Water Wave Shader, and Custom 3D Block Meshes.   */
/* ===================================================================== */

const _VO_ANIM = { ready: false, acc: 0, tiles: [], cv: null, ctx: null };

/* ---- Deterministic 32x32 procedural noise & color helpers (zero Math.random) ---- */
function _voHash2(x, y, s) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function _voTileNoise(x, y, period, seed) {
  const px = ((x % period) + period) % period;
  const py = ((y % period) + period) % period;
  const x0 = Math.floor(px), y0 = Math.floor(py);
  const x1 = (x0 + 1) % period, y1 = (y0 + 1) % period;
  const fx = px - x0, fy = py - y0;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = _voHash2(x0, y0, seed), b = _voHash2(x1, y0, seed);
  const c = _voHash2(x0, y1, seed), d = _voHash2(x1, y1, seed);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}
function _voFbm(x, y, basePeriod, octaves, seed) {
  let v = 0, amp = 0.5, norm = 0, per = basePeriod;
  for (let o = 0; o < octaves; o++) {
    v += amp * _voTileNoise((x * per) / 32, (y * per) / 32, per, seed + o * 97);
    norm += amp; amp *= 0.5; per *= 2;
  }
  return v / (norm || 1);
}
function _voVoronoi(x, y, cells, seed) {
  const gx = (x / 32) * cells, gy = (y / 32) * cells;
  const ix = Math.floor(gx), iy = Math.floor(gy);
  let d1 = 99, d2 = 99, cid = 0;
  for (let oy = -1; oy <= 1; oy++) {
    for (let ox = -1; ox <= 1; ox++) {
      const cx = ((ix + ox) % cells + cells) % cells;
      const cy = ((iy + oy) % cells + cells) % cells;
      const px = ix + ox + 0.16 + _voHash2(cx, cy, seed) * 0.68;
      const py = iy + oy + 0.16 + _voHash2(cx, cy, seed + 31) * 0.68;
      const dx = gx - px, dy = gy - py;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < d1) { d2 = d1; d1 = dist; cid = _voHash2(cx, cy, seed + 73); }
      else if (dist < d2) { d2 = dist; }
    }
  }
  return { d1, d2, edge: d2 - d1, id: cid };
}
function _voClamp8(v) { return v < 0 ? 0 : (v > 255 ? 255 : v | 0); }
function _voParseHex(h) {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function _voRgb(r, g, b, a) {
  return a === undefined
    ? 'rgb(' + _voClamp8(r) + ',' + _voClamp8(g) + ',' + _voClamp8(b) + ')'
    : 'rgba(' + _voClamp8(r) + ',' + _voClamp8(g) + ',' + _voClamp8(b) + ',' + a + ')';
}
function _voMix(c1, c2, t) {
  return [c1[0] + (c2[0] - c1[0]) * t, c1[1] + (c2[1] - c1[1]) * t, c1[2] + (c2[2] - c1[2]) * t];
}
function _voTint(rgb, f) {
  return [rgb[0] * (1 + f), rgb[1] * (1 + f), rgb[2] * (1 + f)];
}
function _voPx(c, x, y, col) { c.fillStyle = col; c.fillRect(x, y, 1, 1); }
function _voFillField(c, fn) {
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const col = fn(x, y);
      if (col) { c.fillStyle = col; c.fillRect(x, y, 1, 1); }
    }
  }
}
function _voBevelRect(c, x, y, w, h, hi, sh, bw) {
  const t = bw || 1;
  c.fillStyle = hi; c.fillRect(x, y, w, t); c.fillRect(x, y, t, h);
  c.fillStyle = sh; c.fillRect(x, y + h - t, w, t); c.fillRect(x + w - t, y, t, h);
}

/* ---- Reusable 32x32 Material Generators ---- */
function _voDirt32(c, seed, baseHex, darkHex, pebHex) {
  const b = _voParseHex(baseHex || '#865d3f');
  const d = _voParseHex(darkHex || '#5f3e27');
  const l = _voTint(b, 0.16);
  const p = _voParseHex(pebHex || '#9a8e82');
  _voFillField(c, (x, y) => {
    const n = _voFbm(x, y, 4, 3, seed);
    const fine = _voHash2(x, y, seed + 19) - 0.5;
    const clod = _voVoronoi(x, y, 5, seed + 41);
    let col = n < 0.45 ? _voMix(d, b, n / 0.45) : _voMix(b, l, (n - 0.45) / 0.55);
    if (clod.edge < 0.12) col = _voTint(col, -0.14);
    else if (clod.d1 < 0.25 && ((x + y) & 1)) col = _voTint(col, 0.08);
    col = _voTint(col, fine * 0.14);
    if (clod.id > 0.84 && clod.d1 < 0.24) col = _voMix(col, p, 0.65);
    return _voRgb(col[0], col[1], col[2]);
  });
}
function _voGrassTop32(c, seed, midHex, hiHex, loHex) {
  const m = _voParseHex(midHex || '#64a836');
  const hi = _voParseHex(hiHex || '#86cc48');
  const lo = _voParseHex(loHex || '#437c24');
  _voFillField(c, (x, y) => {
    const n = _voFbm(x, y, 4, 3, seed);
    const blade = _voTileNoise(x * 0.5, y * 0.25, 16, seed + 53);
    const fine = _voHash2(x, y, seed + 7) - 0.5;
    const t = Math.max(0, Math.min(1, n * 0.68 + blade * 0.32 + fine * 0.18));
    const col = t < 0.48 ? _voMix(lo, m, t / 0.48) : _voMix(m, hi, (t - 0.48) / 0.52);
    return _voRgb(col[0], col[1], col[2]);
  });
  for (let i = 0; i < 14; i++) {
    const bx = (_voHash2(i, 1, seed + 88) * 30) | 0;
    const by = (_voHash2(i, 2, seed + 88) * 30) | 0;
    c.fillStyle = _voRgb(hi[0] + 18, hi[1] + 18, hi[2] + 8);
    c.fillRect(bx, by, 1, 2);
    c.fillStyle = _voRgb(lo[0] - 10, lo[1] - 10, lo[2] - 6);
    c.fillRect((bx + 1) & 31, (by + 1) & 31, 1, 1);
  }
}
function _voGrassSide32(c, seed, topHex, hiHex, loHex, dirtBase, dirtDark) {
  _voDirt32(c, seed + 11, dirtBase || '#865d3f', dirtDark || '#5f3e27', '#9e9285');
  const m = _voParseHex(topHex || '#64a836');
  const hi = _voParseHex(hiHex || '#88ce4a');
  const lo = _voParseHex(loHex || '#3d7420');
  for (let x = 0; x < 32; x++) {
    const wave = Math.sin((x / 32) * Math.PI * 6 + seed) * 2.2 + Math.cos((x / 32) * Math.PI * 10) * 1.1;
    const d = Math.max(4, Math.min(12, Math.round(7.2 + wave + (_voHash2(x, 0, seed + 3) - 0.5) * 2.5)));
    c.fillStyle = 'rgba(26,16,8,0.34)';
    c.fillRect(x, d, 1, 2);
    for (let y = 0; y < d; y++) {
      const f = y / d;
      const fine = (_voHash2(x, y, seed + 29) - 0.5) * 0.16;
      let col = f < 0.35 ? _voMix(hi, m, f / 0.35) : _voMix(m, lo, (f - 0.35) / 0.65);
      if (y === d - 1) col = _voTint(col, -0.18);
      col = _voTint(col, fine);
      _voPx(c, x, y, _voRgb(col[0], col[1], col[2]));
    }
  }
}
function _voStone32(c, seed, baseHex, crackDark) {
  const b = _voParseHex(baseHex || '#84888e');
  const hi = _voTint(b, 0.15), lo = _voTint(b, -0.18);
  const dk = _voParseHex(crackDark || '#585c62');
  _voFillField(c, (x, y) => {
    const strata = _voTileNoise(x * 0.18, y * 0.42, 8, seed + 13);
    const n = _voFbm(x, y, 4, 3, seed);
    const fine = (_voHash2(x, y, seed + 5) - 0.5) * 0.11;
    const t = Math.max(0, Math.min(1, strata * 0.45 + n * 0.55));
    let col = t < 0.5 ? _voMix(lo, b, t * 2) : _voMix(b, hi, (t - 0.5) * 2);
    col = _voTint(col, fine);
    return _voRgb(col[0], col[1], col[2]);
  });
  for (let i = 0; i < 6; i++) {
    let cx = (_voHash2(i, 1, seed + 71) * 32) | 0;
    let cy = (_voHash2(i, 2, seed + 71) * 32) | 0;
    const len = 4 + ((_voHash2(i, 3, seed + 71) * 6) | 0);
    for (let k = 0; k < len; k++) {
      _voPx(c, cx & 31, cy & 31, _voRgb(dk[0], dk[1], dk[2]));
      _voPx(c, cx & 31, (cy + 1) & 31, _voRgb(hi[0] + 10, hi[1] + 10, hi[2] + 10));
      cx += 1;
      if (_voHash2(i, k + 10, seed + 71) > 0.68) cy += (_voHash2(k, i, seed + 71) > 0.5 ? 1 : -1);
    }
  }
}
function _voOre32(c, seed, baseHex, colHex, hiHex, loHex) {
  _voStone32(c, seed, baseHex || '#84888e', baseHex ? '#788496' : '#585c62');
  const cm = _voParseHex(colHex);
  const ch = _voParseHex(hiHex);
  const cl = _voParseHex(loHex);
  const clusters = [
    [5, 5, 4, 3], [19, 4, 5, 4], [11, 14, 5, 4], [24, 17, 4, 4], [6, 23, 5, 4], [18, 25, 4, 3]
  ];
  for (let i = 0; i < clusters.length; i++) {
    const clu = clusters[i];
    const ox = (clu[0] + (((_voHash2(i, 1, seed + 9) * 3) | 0) - 1) + 32) & 31;
    const oy = (clu[1] + (((_voHash2(i, 2, seed + 9) * 3) | 0) - 1) + 32) & 31;
    const w = clu[2], h = clu[3];
    // Dark recessed cavity rim
    c.fillStyle = 'rgba(22,24,30,0.48)';
    c.fillRect((ox - 1) & 31, (oy - 1) & 31, w + 2, h + 2);
    // Faceted crystal/ore body
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) {
        if ((dx === 0 && dy === 0) || (dx === w - 1 && dy === h - 1 && (i & 1))) continue;
        const isHi = (dx <= 1 && dy === 0) || (dx === 0 && dy === 1);
        const isLo = dx === w - 1 || dy === h - 1;
        const col = isHi ? ch : (isLo ? cl : cm);
        _voPx(c, (ox + dx) & 31, (oy + dy) & 31, _voRgb(col[0], col[1], col[2]));
      }
    }
    // Crisp specular glint
    _voPx(c, (ox + 1) & 31, oy & 31, '#ffffff');
  }
}
function _voPlanks32(c, seed, baseHex) {
  const b = _voParseHex(baseHex);
  const hi = _voTint(b, 0.16), lo = _voTint(b, -0.18), seam = _voTint(b, -0.46);
  const joints = [10, 24, 6, 19];
  for (let row = 0; row < 4; row++) {
    const y0 = row * 8, jx = joints[row];
    const rowShift = (_voHash2(row, 1, seed) - 0.5) * 0.08;
    for (let dy = 0; dy < 8; dy++) {
      const y = y0 + dy;
      for (let x = 0; x < 32; x++) {
        if (dy === 7 || x === jx) {
          _voPx(c, x, y, _voRgb(seam[0], seam[1], seam[2]));
          continue;
        }
        const grain = _voTileNoise((x + row * 7) * 0.16, (y + Math.sin(x * 0.22 + row) * 1.1) * 0.65, 16, seed + row * 17);
        const fine = (_voHash2(x, y, seed + 33) - 0.5) * 0.06;
        let col = _voMix(lo, hi, Math.max(0, Math.min(1, grain * 0.85 + 0.08)));
        col = _voTint(col, rowShift + fine);
        if (dy === 0 || x === ((jx + 1) & 31)) col = _voTint(col, 0.14);
        else if (dy === 6 || x === ((jx - 1 + 32) & 31)) col = _voTint(col, -0.12);
        _voPx(c, x, y, _voRgb(col[0], col[1], col[2]));
      }
    }
    // Subtle wood-peg nails near board joint
    _voPx(c, (jx + 2) & 31, y0 + 2, _voRgb(seam[0], seam[1], seam[2]));
    _voPx(c, (jx + 2) & 31, y0 + 5, _voRgb(seam[0], seam[1], seam[2]));
    _voPx(c, (jx - 2 + 32) & 31, y0 + 2, _voRgb(seam[0], seam[1], seam[2]));
    _voPx(c, (jx - 2 + 32) & 31, y0 + 5, _voRgb(seam[0], seam[1], seam[2]));
  }
}
function _voBark32(c, seed, baseHex, ridgeHex, grooveHex) {
  const b = _voParseHex(baseHex), hi = _voParseHex(ridgeHex), lo = _voParseHex(grooveHex);
  _voFillField(c, (x, y) => {
    const ridge = _voTileNoise(x * 0.48, y * 0.12, 16, seed);
    const fine = _voTileNoise(x * 0.75, y * 0.25, 32, seed + 23);
    const v = Math.max(0, Math.min(1, ridge * 0.72 + fine * 0.28));
    let col = v < 0.36 ? _voMix(lo, b, v / 0.36) : _voMix(b, hi, (v - 0.36) / 0.64);
    const nx = _voTileNoise(((x + 1) & 31) * 0.48, y * 0.12, 16, seed);
    col = _voTint(col, (ridge - nx) * 0.45);
    return _voRgb(col[0], col[1], col[2]);
  });
}
function _voLeaf32(c, seed, midHex, hiHex, loHex) {
  const m = _voParseHex(midHex), hi = _voParseHex(hiHex), lo = _voParseHex(loHex);
  c.clearRect(0, 0, 32, 32);
  _voFillField(c, (x, y) => {
    const v = _voVoronoi(x, y, 6, seed);
    const n = _voFbm(x, y, 8, 2, seed + 17);
    if (v.edge < 0.09 && n < 0.42) return null; // crisp organic air gaps
    const shadeVal = Math.max(0, Math.min(1, (1 - v.d1 * 1.15) * 0.6 + n * 0.4));
    let col = shadeVal < 0.45 ? _voMix(lo, m, shadeVal / 0.45) : _voMix(m, hi, (shadeVal - 0.45) / 0.55);
    if (v.d1 < 0.22 && ((x + y) & 1) === 0) col = _voTint(col, 0.14);
    if (v.edge < 0.14) col = _voTint(col, -0.2);
    return _voRgb(col[0], col[1], col[2]);
  });
}
function _voBricks32(c, seed, baseHex, mortarHex, rows, cols) {
  const b = _voParseHex(baseHex), m = _voParseHex(mortarHex);
  const rh = 32 / rows, cw = 32 / cols;
  for (let y = 0; y < 32; y++) {
    const row = Math.floor(y / rh), ly = y - row * rh;
    const off = (row & 1) ? (cw * 0.5) : 0;
    for (let x = 0; x < 32; x++) {
      const sx = (x + off) % 32;
      const colIdx = Math.floor(sx / cw), lx = sx - colIdx * cw;
      if (ly === rh - 1 || lx === cw - 1) {
        const mv = (_voHash2(x, y, seed + 5) - 0.5) * 0.12;
        const mc = _voTint(m, mv);
        _voPx(c, x, y, _voRgb(mc[0], mc[1], mc[2]));
        continue;
      }
      const bVar = (_voHash2(colIdx, row, seed + 19) - 0.5) * 0.18;
      const n = (_voFbm(x, y, 8, 2, seed + 41) - 0.5) * 0.14;
      let col = _voTint(b, bVar + n);
      if (ly === 0 || lx === 0) col = _voTint(col, 0.18);
      else if (ly === rh - 2 || lx === cw - 2) col = _voTint(col, -0.16);
      _voPx(c, x, y, _voRgb(col[0], col[1], col[2]));
    }
  }
}
function _voFlower32(c, stemHex, petalHex, hiHex, centerHex, shape) {
  c.clearRect(0, 0, 32, 32);
  const st = _voParseHex(stemHex || '#3a7c24');
  const stHi = _voTint(st, 0.22), stLo = _voTint(st, -0.22);
  // Shaded curved stem + leaves
  for (let y = 14; y < 32; y++) {
    const x = 15 + (y > 24 ? 0 : (y > 19 ? 1 : 0));
    _voPx(c, x, y, _voRgb(stHi[0], stHi[1], stHi[2]));
    _voPx(c, x + 1, y, _voRgb(stLo[0], stLo[1], stLo[2]));
  }
  c.fillStyle = _voRgb(st[0], st[1], st[2]);
  c.fillRect(10, 22, 5, 2); c.fillRect(11, 21, 3, 1);
  c.fillRect(17, 25, 5, 2); c.fillRect(18, 24, 3, 1);
  c.fillStyle = _voRgb(stHi[0], stHi[1], stHi[2]);
  c.fillRect(11, 21, 3, 1); c.fillRect(18, 24, 3, 1);
  const p = _voParseHex(petalHex), h = _voParseHex(hiHex || petalHex), ct = _voParseHex(centerHex || '#ffe966');
  const lo = _voTint(p, -0.25);
  if (shape === 'tulip') {
    c.fillStyle = _voRgb(lo[0], lo[1], lo[2]); c.fillRect(11, 8, 10, 9);
    c.fillStyle = _voRgb(p[0], p[1], p[2]); c.fillRect(12, 6, 8, 9); c.fillRect(10, 6, 3, 6); c.fillRect(19, 6, 3, 6);
    c.fillStyle = _voRgb(h[0], h[1], h[2]); c.fillRect(13, 5, 4, 6); c.fillRect(11, 6, 2, 3);
  } else if (shape === 'allium') {
    for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) {
      const r2 = dx * dx + dy * dy;
      if (r2 <= 34 && ((dx + dy) & 1) === 0) {
        const col = r2 < 10 ? h : (dy > 2 ? lo : p);
        c.fillStyle = _voRgb(col[0], col[1], col[2]);
        c.fillRect(16 + dx, 10 + dy, 2, 2);
      }
    }
  } else if (shape === 'bell') {
    c.fillStyle = _voRgb(st[0], st[1], st[2]); c.fillRect(16, 11, 5, 2);
    const bells = [[19, 13], [21, 18], [18, 22]];
    for (const [bx, by] of bells) {
      c.fillStyle = _voRgb(lo[0], lo[1], lo[2]); c.fillRect(bx, by, 5, 4);
      c.fillStyle = _voRgb(h[0], h[1], h[2]); c.fillRect(bx + 1, by, 3, 3);
    }
  } else {
    // Rosette / Daisy / Star blossom
    const offs = [[0, -5], [5, 0], [0, 5], [-5, 0], [-4, -4], [4, -4], [4, 4], [-4, 4]];
    for (let i = 0; i < offs.length; i++) {
      const [ox, oy] = offs[i];
      const col = oy < 0 ? h : (oy > 2 ? lo : p);
      c.fillStyle = _voRgb(col[0], col[1], col[2]);
      c.fillRect(14 + ox, 9 + oy, 4, 4);
    }
    c.fillStyle = _voRgb(ct[0], ct[1], ct[2]); c.fillRect(14, 9, 4, 4);
    c.fillStyle = '#ffffff'; c.fillRect(15, 10, 1, 1);
  }
}

/* ---- Bespoke 32x32 Procedural Painters for All Core, Dimension, Feature & Foliage Blocks ---- */
const VO_TILE32 = {
  /* Terrain & Soil */
  dirt: (c, s) => _voDirt32(c, s, '#865d3f', '#5d3c24', '#9e9286'),
  grass_top: (c, s) => _voGrassTop32(c, s, '#63a835', '#8ad14b', '#417822'),
  grass_side: (c, s) => _voGrassSide32(c, s, '#63a835', '#8ad14b', '#417822', '#865d3f', '#5d3c24'),
  lawn_t: (c, s) => {
    for (let x = 0; x < 32; x++) {
      const stripe = ((x >> 3) & 1) ? 0.09 : -0.06;
      for (let y = 0; y < 32; y++) {
        const n = (_voFbm(x, y, 8, 2, s) - 0.5) * 0.14;
        const col = _voTint(_voParseHex('#4f9436'), stripe + n);
        _voPx(c, x, y, _voRgb(col[0], col[1], col[2]));
      }
    }
    _voBevelRect(c, 0, 0, 32, 32, 'rgba(180,240,120,0.28)', 'rgba(20,50,15,0.45)', 2);
  },
  lawn_s: (c, s) => _voGrassSide32(c, s, '#4f9436', '#6ec04c', '#2f641e', '#865d3f', '#5d3c24'),
  snow: (c, s) => {
    const b = _voParseHex('#eef7fc'), sh = _voParseHex('#cde2f2');
    _voFillField(c, (x, y) => {
      const drift = _voFbm(x, y, 4, 3, s);
      const col = _voMix(sh, b, Math.max(0, Math.min(1, drift * 1.15)));
      return _voRgb(col[0], col[1], col[2]);
    });
    for (let i = 0; i < 16; i++) {
      _voPx(c, (_voHash2(i, 1, s + 9) * 32) | 0, (_voHash2(i, 2, s + 9) * 32) | 0, '#ffffff');
    }
  },
  snow_side: (c, s) => _voGrassSide32(c, s, '#edf6fb', '#ffffff', '#bfd8eb', '#865d3f', '#5d3c24'),
  sand: (c, s) => {
    const b = _voParseHex('#e5d29a'), hi = _voParseHex('#f6e7b8'), lo = _voParseHex('#c8b074');
    _voFillField(c, (x, y) => {
      const ripple = Math.sin((y * 0.42) + Math.sin(x * 0.2) * 1.4) * 0.5 + 0.5;
      const n = _voFbm(x, y, 8, 2, s);
      const fine = (_voHash2(x, y, s + 5) - 0.5) * 0.14;
      const t = Math.max(0, Math.min(1, ripple * 0.52 + n * 0.48 + fine));
      const col = t < 0.5 ? _voMix(lo, b, t * 2) : _voMix(b, hi, (t - 0.5) * 2);
      return _voRgb(col[0], col[1], col[2]);
    });
  },
  gravel: (c, s) => {
    _voFillField(c, (x, y) => {
      const v = _voVoronoi(x, y, 9, s);
      const pal = v.id < 0.33 ? [118, 110, 104] : (v.id < 0.66 ? [148, 142, 136] : [174, 168, 158]);
      let col = pal;
      if (v.edge < 0.13) col = _voTint(col, -0.36);
      else if (v.d1 < 0.24) col = _voTint(col, 0.18);
      else col = _voTint(col, (_voHash2(x, y, s + 11) - 0.5) * 0.14);
      return _voRgb(col[0], col[1], col[2]);
    });
  },
  clay: (c, s) => {
    const b = _voParseHex('#9ca8b8'), hi = _voParseHex('#bac6d6'), lo = _voParseHex('#7c8898');
    _voFillField(c, (x, y) => {
      const n = _voFbm(x, y, 4, 3, s);
      const col = n < 0.5 ? _voMix(lo, b, n * 2) : _voMix(b, hi, (n - 0.5) * 2);
      return _voRgb(col[0], col[1], col[2]);
    });
  },

  /* Stone, Cobble, Bedrock, Sandstone, Bricks */
  stone: (c, s) => _voStone32(c, s, '#84888e', '#595d64'),
  cobble: (c, s) => {
    _voFillField(c, (x, y) => {
      const v = _voVoronoi(x, y, 5, s);
      const v2 = _voVoronoi((x + 1) & 31, (y + 1) & 31, 5, s);
      const base = v.id < 0.33 ? [118, 120, 124] : (v.id < 0.66 ? [142, 144, 148] : [158, 156, 150]);
      if (v.edge < 0.12) return _voRgb(58, 60, 64);
      const n = (_voFbm(x, y, 8, 2, s + 19) - 0.5) * 0.16;
      const slope = (v2.d1 - v.d1) * 0.9;
      let col = _voTint(base, n + slope);
      if (v.edge < 0.22 && slope > 0) col = _voTint(col, 0.14);
      return _voRgb(col[0], col[1], col[2]);
    });
  },
  bedrock: (c, s) => {
    _voFillField(c, (x, y) => {
      const v = _voVoronoi(x, y, 6, s);
      const n = _voFbm(x, y, 8, 3, s + 7);
      if (v.edge < 0.11) return '#18181c';
      const lum = 44 + v.id * 62 + (n - 0.5) * 34 + (v.d1 < 0.2 ? 18 : 0);
      return _voRgb(lum, lum, lum + 4);
    });
  },
  sandstone_t: (c, s) => {
    _voFillField(c, (x, y) => {
      const n = _voFbm(x, y, 4, 3, s);
      const col = _voTint(_voParseHex('#dfd098'), (n - 0.5) * 0.16);
      return _voRgb(col[0], col[1], col[2]);
    });
    _voBevelRect(c, 1, 1, 30, 30, 'rgba(255,248,220,0.38)', 'rgba(130,112,68,0.45)', 2);
  },
  sandstone: (c, s) => {
    _voFillField(c, (x, y) => {
      const n = _voFbm(x, y, 6, 2, s);
      const band = (y < 6) ? 0.10 : ((y === 6 || y === 17 || y === 26) ? -0.24 : ((y === 7 || y === 18 || y === 27) ? 0.10 : 0));
      const col = _voTint(_voParseHex('#dccb92'), band + (n - 0.5) * 0.14);
      return _voRgb(col[0], col[1], col[2]);
    });
    for (let x = 2; x < 32; x += 6) {
      c.fillStyle = '#b4a068'; c.fillRect(x, 2, 3, 2);
      c.fillStyle = '#efe3b8'; c.fillRect(x, 1, 3, 1);
    }
  },
  brick: (c, s) => _voBricks32(c, s, '#a84d3c', '#cfc6b8', 4, 2),
  stonebrick: (c, s) => _voBricks32(c, s, '#8c9096', '#4e5258', 2, 2),
  sbrick: (c, s) => _voBricks32(c, s + 31, '#8a8e95', '#52565e', 4, 2),
  bunk: (c, s) => {
    _voBricks32(c, s, '#40464e', '#24282e', 2, 2);
    // Heavy armor rivets + hazard emblem
    const rv = [[3, 3], [13, 3], [19, 3], [29, 3], [3, 13], [13, 13], [19, 13], [29, 13], [3, 19], [29, 19], [3, 29], [29, 29]];
    for (const [rx, ry] of rv) {
      c.fillStyle = '#22262c'; c.fillRect(rx, ry, 2, 2);
      _voPx(c, rx, ry, '#727b86');
    }
    c.fillStyle = '#24282e'; c.fillRect(13, 21, 6, 6);
    c.fillStyle = '#ffd24a'; c.fillRect(14, 22, 4, 4);
    c.fillStyle = '#24282e'; c.fillRect(15, 23, 2, 2);
  },

  /* Ores */
  ore_coal: (c, s) => _voOre32(c, s, '#84888e', '#2c2e34', '#50545e', '#16181c'),
  ore_iron: (c, s) => _voOre32(c, s, '#84888e', '#dfb498', '#f8dcc6', '#9e7256'),
  ore_gold: (c, s) => _voOre32(c, s, '#84888e', '#f8cf38', '#fff396', '#b88212'),
  ore_dia: (c, s) => _voOre32(c, s, '#84888e', '#3ee6e4', '#b6fffd', '#169aa4'),
  ambro: (c, s) => _voOre32(c, s, '#ccd6e2', '#ffd23d', '#fff4a8', '#c68c16'),

  /* Wood, Logs, Leaves, Cactus, Wool */
  plank_o: (c, s) => _voPlanks32(c, s, '#ad834e'),
  plank_b: (c, s) => _voPlanks32(c, s, '#dacb92'),
  plank_s: (c, s) => _voPlanks32(c, s, '#765230'),
  log_top: (c, s) => {
    const bark = _voParseHex('#5b4122'), heart = _voParseHex('#c8a466'), ring = _voParseHex('#7c5a30');
    _voFillField(c, (x, y) => {
      const dx = x - 15.5, dy = y - 15.5;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const ang = Math.atan2(dy, dx);
      const wob = Math.sin(ang * 5 + s) * 0.7;
      if (dist > 13.5 + wob * 0.4) {
        const col = _voTint(bark, (_voHash2(x, y, s) - 0.5) * 0.24);
        return _voRgb(col[0], col[1], col[2]);
      }
      const rWave = Math.sin((dist + wob) * 1.95) * 0.5 + 0.5;
      const col = _voTint(_voMix(ring, heart, rWave), (_voHash2(x, y, s + 3) - 0.5) * 0.1);
      return _voRgb(col[0], col[1], col[2]);
    });
  },
  log_o: (c, s) => _voBark32(c, s, '#6d512e', '#8a693f', '#422e16'),
  log_s: (c, s) => _voBark32(c, s, '#4c3620', '#674b2e', '#2a1c0e'),
  log_b: (c, s) => {
    const b = _voParseHex('#e2dfd2'), sh = _voParseHex('#c8c4b4');
    _voFillField(c, (x, y) => {
      const n = _voFbm(x, y, 6, 2, s);
      const col = _voMix(sh, b, Math.max(0, Math.min(1, n * 1.1)));
      return _voRgb(col[0], col[1], col[2]);
    });
    for (let i = 0; i < 12; i++) {
      const lx = (_voHash2(i, 1, s + 9) * 26) | 0;
      const ly = (_voHash2(i, 2, s + 9) * 30) | 0;
      const lw = 3 + ((_voHash2(i, 3, s + 9) * 6) | 0);
      c.fillStyle = '#33312b'; c.fillRect(lx, ly, lw, 1);
      c.fillStyle = '#6c685e'; c.fillRect(lx + 1, ly + 1, Math.max(1, lw - 2), 1);
    }
  },
  leaf_o: (c, s) => _voLeaf32(c, s, '#448a28', '#68b83c', '#265616'),
  leaf_b: (c, s) => _voLeaf32(c, s, '#63a642', '#8cd05e', '#3c6e26'),
  leaf_s: (c, s) => _voLeaf32(c, s, '#2e643c', '#468c58', '#1a3e24'),
  cactus: (c, s) => {
    _voFillField(c, (x, y) => {
      const rib = Math.sin((x / 32) * Math.PI * 8) * 0.5 + 0.5;
      const n = (_voFbm(x, y, 8, 2, s) - 0.5) * 0.12;
      const col = _voTint(_voMix(_voParseHex('#355c1c'), _voParseHex('#72ad40'), rib), n);
      return _voRgb(col[0], col[1], col[2]);
    });
    for (let x = 2; x < 32; x += 8) for (let y = 3; y < 32; y += 7) {
      c.fillStyle = '#2a4716'; c.fillRect(x, y, 2, 2);
      _voPx(c, x, y, '#f4f8dc');
    }
  },
  cactus_t: (c, s) => {
    _voFillField(c, (x, y) => {
      const n = (_voFbm(x, y, 8, 2, s) - 0.5) * 0.14;
      const col = _voTint(_voParseHex('#6aa23c'), n);
      return _voRgb(col[0], col[1], col[2]);
    });
    _voBevelRect(c, 2, 2, 28, 28, '#88c452', '#355c1c', 2);
  },
  wool: (c, s) => {
    const b = _voParseHex('#ececec');
    _voFillField(c, (x, y) => {
      const weave = (((x >> 1) + (y >> 1)) & 1) ? 0.05 : -0.05;
      const thread = ((x ^ y) & 1) ? 0.025 : -0.025;
      const n = (_voFbm(x, y, 8, 2, s) - 0.5) * 0.08;
      const col = _voTint(b, weave + thread + n);
      return _voRgb(col[0], col[1], col[2]);
    });
  },

  /* Glass, Ice, Water, Lava */
  glass: (c) => {
    c.clearRect(0, 0, 32, 32);
    c.fillStyle = 'rgba(205,238,248,0.16)'; c.fillRect(2, 2, 28, 28);
    _voBevelRect(c, 0, 0, 32, 32, 'rgba(235,250,255,0.95)', 'rgba(148,196,216,0.92)', 2);
    c.fillStyle = 'rgba(255,255,255,0.82)';
    for (let i = 0; i < 8; i++) { c.fillRect(23 - i, 4 + i, 2, 1); }
    for (let i = 0; i < 5; i++) { c.fillRect(11 - i, 15 + i, 2, 1); }
  },
  bglass: (c) => {
    c.clearRect(0, 0, 32, 32);
    c.fillStyle = 'rgba(130,210,232,0.34)'; c.fillRect(2, 2, 28, 28);
    _voBevelRect(c, 0, 0, 32, 32, '#6c7e8c', '#303b44', 2);
    c.fillStyle = '#465460'; c.fillRect(0, 15, 32, 2); c.fillRect(15, 0, 2, 32);
    c.fillStyle = '#7c8e9c'; c.fillRect(2, 15, 28, 1); c.fillRect(15, 2, 1, 28);
    c.fillStyle = 'rgba(255,255,255,0.65)';
    for (let i = 0; i < 5; i++) c.fillRect(9 - i, 4 + i, 2, 1);
    for (let i = 0; i < 5; i++) c.fillRect(25 - i, 19 + i, 2, 1);
  },
  ice: (c, s) => {
    c.clearRect(0, 0, 32, 32);
    _voFillField(c, (x, y) => {
      const n = _voFbm(x, y, 4, 3, s);
      const r = 148 + n * 42, g = 198 + n * 38, b = 242 + n * 13;
      return _voRgb(r, g, b, 0.84);
    });
    c.fillStyle = 'rgba(255,255,255,0.68)';
    for (let i = 0; i < 9; i++) { c.fillRect(5 + i, 4 + i, 2, 1); c.fillRect(18 + (i >> 1), 12 + i, 2, 1); }
    _voBevelRect(c, 0, 0, 32, 32, 'rgba(230,248,255,0.55)', 'rgba(100,155,210,0.45)', 1);
  },
  water: (c, s) => {
    c.clearRect(0, 0, 32, 32);
    _voFillField(c, (x, y) => {
      const w1 = _voFbm(x, y, 4, 3, s);
      const w2 = _voVoronoi(x, y, 4, s + 29).edge;
      const caustic = w2 < 0.14 ? (0.14 - w2) * 3.5 : 0;
      const r = 34 + w1 * 28 + caustic * 70;
      const g = 104 + w1 * 48 + caustic * 80;
      const b = 212 + w1 * 34 + caustic * 40;
      return _voRgb(r, g, b, 0.80);
    });
  },
  lava: (c, s) => {
    _voFillField(c, (x, y) => {
      const v = _voVoronoi(x, y, 4, s);
      const n = _voFbm(x, y, 8, 2, s + 17);
      const heat = Math.max(0, Math.min(1, (1 - v.edge * 1.4) * 0.55 + (1 - v.d1) * 0.45 + (n - 0.5) * 0.25));
      if (v.edge < 0.08) return _voRgb(255, 240, 130);
      const col = heat > 0.65
        ? _voMix([245, 132, 24], [255, 224, 92], (heat - 0.65) / 0.35)
        : (heat > 0.32 ? _voMix([156, 42, 14], [245, 132, 24], (heat - 0.32) / 0.33)
          : _voMix([78, 22, 14], [156, 42, 14], heat / 0.32));
      return _voRgb(col[0], col[1], col[2]);
    });
  },

  /* Crafting, Furnace, Chest, TNT, Enchanting, Spawner, Bed, Doors, Rails */
  craft_t: (c, s) => {
    _voPlanks32(c, s, '#aa7f4a');
    _voBevelRect(c, 0, 0, 32, 32, '#cfa46a', '#52381c', 2);
    c.fillStyle = '#5a3d1e'; c.fillRect(4, 4, 24, 24);
    for (let gy = 0; gy < 3; gy++) for (let gx = 0; gx < 3; gx++) {
      c.fillStyle = '#c89e64'; c.fillRect(6 + gx * 7, 6 + gy * 7, 6, 6);
      _voBevelRect(c, 6 + gx * 7, 6 + gy * 7, 6, 6, '#e2bc82', '#7d5a32', 1);
    }
  },
  craft_s: (c, s) => {
    _voPlanks32(c, s, '#aa7f4a');
    _voBevelRect(c, 0, 0, 32, 32, '#cfa46a', '#52381c', 2);
    c.fillStyle = '#4a3118'; c.fillRect(4, 4, 24, 14);
    c.fillStyle = '#8b6438'; c.fillRect(6, 6, 20, 10);
    // Hanging saw & hammer silhouette
    c.fillStyle = '#c8d0d8'; c.fillRect(8, 8, 4, 7); c.fillStyle = '#e8eff6'; c.fillRect(8, 8, 1, 7);
    c.fillStyle = '#6b4220'; c.fillRect(19, 10, 2, 6); c.fillStyle = '#9aa2ac'; c.fillRect(17, 7, 6, 3);
  },
  furn_t: (c, s) => {
    _voStone32(c, s, '#7e8288', '#52565c');
    _voBevelRect(c, 1, 1, 30, 30, '#a6abb2', '#4a4e54', 2);
    c.fillStyle = '#4e5258'; c.fillRect(6, 6, 20, 20);
    c.fillStyle = '#70747a'; c.fillRect(8, 8, 16, 16);
  },
  furn_f: (c, s) => {
    _voStone32(c, s, '#7e8288', '#52565c');
    _voBevelRect(c, 0, 0, 32, 32, '#a6abb2', '#4a4e54', 2);
    // Upper stove vent
    c.fillStyle = '#3c4046'; c.fillRect(4, 4, 24, 8);
    c.fillStyle = '#9ea4ac'; c.fillRect(6, 5, 20, 6);
    c.fillStyle = '#24262a'; c.fillRect(8, 7, 16, 2);
    // Lower arched firebox with warm ember glow
    c.fillStyle = '#1a181a'; c.fillRect(7, 17, 18, 12); c.fillRect(9, 15, 14, 2);
    c.fillStyle = '#ff6a1a'; c.fillRect(10, 25, 12, 3);
    c.fillStyle = '#ffd24a'; c.fillRect(12, 26, 8, 2);
    c.fillStyle = '#3c4046';
    for (let x = 9; x <= 21; x += 4) c.fillRect(x, 17, 2, 12);
  },
  chest_t: (c, s) => {
    _voPlanks32(c, s, '#a47436');
    _voBevelRect(c, 0, 0, 32, 32, '#5c3c18', '#3e260c', 3);
    c.fillStyle = '#383a40'; c.fillRect(0, 0, 5, 5); c.fillRect(27, 0, 5, 5); c.fillRect(0, 27, 5, 5); c.fillRect(27, 27, 5, 5);
  },
  chest_f: (c, s) => {
    _voPlanks32(c, s, '#a47436');
    _voBevelRect(c, 0, 0, 32, 32, '#5c3c18', '#3e260c', 3);
    c.fillStyle = '#2e2a28'; c.fillRect(2, 11, 28, 2);
    c.fillStyle = '#4c4e54'; c.fillRect(13, 9, 6, 8);
    c.fillStyle = '#f2c84b'; c.fillRect(14, 10, 4, 6);
    c.fillStyle = '#fff0a0'; c.fillRect(14, 10, 2, 2);
    c.fillStyle = '#2a2214'; c.fillRect(15, 13, 2, 2);
  },
  tnt_s: (c, s) => {
    for (let x = 0; x < 32; x++) {
      const stick = (x & 3) === 0 ? -0.26 : ((x & 3) === 1 ? 0.14 : 0);
      for (let y = 0; y < 32; y++) {
        const n = (_voHash2(x, y, s) - 0.5) * 0.12;
        const col = _voTint(_voParseHex('#cc3628'), stick + n);
        _voPx(c, x, y, _voRgb(col[0], col[1], col[2]));
      }
    }
    c.fillStyle = '#efeadd'; c.fillRect(0, 10, 32, 12);
    c.fillStyle = '#cfc8b8'; c.fillRect(0, 10, 32, 1); c.fillRect(0, 21, 32, 1);
    c.fillStyle = '#18181a';
    // T
    c.fillRect(3, 12, 7, 2); c.fillRect(5, 12, 3, 8);
    // N
    c.fillRect(12, 12, 2, 8); c.fillRect(18, 12, 2, 8); c.fillRect(14, 14, 2, 2); c.fillRect(16, 16, 2, 2);
    // T
    c.fillRect(22, 12, 7, 2); c.fillRect(24, 12, 3, 8);
  },
  tnt_t: (c, s) => {
    _voFillField(c, (x, y) => _voRgb(198 + (_voHash2(x, y, s) - 0.5) * 24, 52, 38));
    _voBevelRect(c, 1, 1, 30, 30, '#e85e4c', '#7a1c14', 2);
    c.fillStyle = '#efeadd'; c.fillRect(10, 10, 12, 12);
    c.fillStyle = '#222'; c.fillRect(13, 13, 6, 6);
    c.fillStyle = '#ffd24a'; c.fillRect(15, 14, 2, 2);
  },
  ench_t: (c, s) => {
    _voStone32(c, s, '#261e34', '#120d1c');
    _voBevelRect(c, 0, 0, 32, 32, '#5c467e', '#140e20', 2);
    c.fillStyle = '#a42ec4'; c.fillRect(5, 5, 22, 22);
    _voBevelRect(c, 5, 5, 22, 22, '#e8b648', '#681a80', 2);
    c.fillStyle = '#46e8d8'; c.fillRect(13, 13, 6, 6);
    c.fillStyle = '#d4fff8'; c.fillRect(14, 14, 2, 2);
    c.fillStyle = '#ffe34d';
    c.fillRect(2, 2, 2, 2); c.fillRect(28, 2, 2, 2); c.fillRect(2, 28, 2, 2); c.fillRect(28, 28, 2, 2);
  },
  ench_s: (c, s) => {
    _voStone32(c, s, '#261e34', '#120d1c');
    c.fillStyle = '#9c2cb8'; c.fillRect(2, 0, 28, 12);
    c.fillStyle = '#e8b648'; c.fillRect(2, 11, 28, 2);
    c.fillStyle = '#46e8d8'; c.fillRect(6, 4, 4, 4); c.fillRect(22, 4, 4, 4); c.fillRect(14, 5, 4, 4);
    c.fillStyle = '#120d1c'; c.fillRect(0, 24, 32, 8);
  },
  spawner: (c, s) => {
    c.fillStyle = '#16191e'; c.fillRect(0, 0, 32, 32);
    c.fillStyle = '#3b424c';
    for (let i = 0; i <= 28; i += 7) { c.fillRect(i, 0, 3, 32); c.fillRect(0, i, 32, 3); }
    c.fillStyle = '#606a78';
    for (let i = 0; i <= 28; i += 7) { c.fillRect(i, 0, 1, 32); c.fillRect(0, i, 32, 1); }
    // Glowing fiery core
    c.fillStyle = 'rgba(255,110,30,0.45)'; c.fillRect(10, 10, 12, 12);
    c.fillStyle = '#ff7b28'; c.fillRect(12, 12, 8, 8);
    c.fillStyle = '#ffe268'; c.fillRect(14, 14, 4, 4);
  },
  bed_t: (c, s) => {
    _voFillField(c, (x, y) => {
      const fold = Math.sin(y * 0.45) * 0.06;
      const n = (_voHash2(x, y, s) - 0.5) * 0.08;
      const col = _voTint(_voParseHex('#be2828'), fold + n);
      return _voRgb(col[0], col[1], col[2]);
    });
    c.fillStyle = '#e64c4c'; c.fillRect(0, 2, 32, 3); c.fillRect(0, 14, 32, 2);
    c.fillStyle = '#f2f4f8'; c.fillRect(2, 20, 28, 10);
    _voBevelRect(c, 2, 20, 28, 10, '#ffffff', '#c4ccd6', 2);
  },
  bed_s: (c, s) => {
    _voPlanks32(c, s, '#744f2e');
    c.fillStyle = '#be2828'; c.fillRect(0, 0, 32, 11);
    c.fillStyle = '#8c1a1a'; c.fillRect(0, 10, 32, 2);
    c.fillStyle = '#4e331a'; c.fillRect(0, 24, 32, 8);
    c.fillStyle = '#8a603a'; c.fillRect(2, 14, 5, 18); c.fillRect(25, 14, 5, 18);
  },
  door_l: (c, s) => {
    _voPlanks32(c, s, '#9c6c3e');
    _voBevelRect(c, 0, 0, 32, 32, '#c08c58', '#4f341a', 2);
    c.fillStyle = '#5a3c1e'; c.fillRect(0, 15, 32, 2); c.fillRect(15, 0, 2, 32);
    for (const [rx, ry] of [[4, 3], [19, 3], [4, 19], [19, 19]]) {
      c.fillStyle = '#7c532e'; c.fillRect(rx, ry, 9, 10);
      _voBevelRect(c, rx, ry, 9, 10, '#b58250', '#4f341a', 1);
    }
    c.fillStyle = '#f8cc44'; c.fillRect(25, 13, 4, 5);
    c.fillStyle = '#fff2a0'; c.fillRect(25, 13, 2, 2);
  },
  door_u: (c, s) => {
    _voPlanks32(c, s, '#9c6c3e');
    _voBevelRect(c, 0, 0, 32, 32, '#c08c58', '#4f341a', 2);
    c.clearRect(5, 5, 9, 11); c.clearRect(18, 5, 9, 11);
    _voBevelRect(c, 4, 4, 11, 13, '#4f341a', '#c08c58', 1);
    _voBevelRect(c, 17, 4, 11, 13, '#4f341a', '#c08c58', 1);
    c.fillStyle = '#5a3c1e'; c.fillRect(0, 19, 32, 3); c.fillRect(15, 0, 2, 32);
  },
  rail: (c, s) => {
    c.clearRect(0, 0, 32, 32);
    for (let y = 2; y < 32; y += 8) {
      c.fillStyle = '#7c5230'; c.fillRect(1, y, 30, 4);
      c.fillStyle = '#9a6a42'; c.fillRect(1, y, 30, 1);
      c.fillStyle = '#52341c'; c.fillRect(1, y + 3, 30, 1);
    }
    for (const rx of [6, 22]) {
      c.fillStyle = '#8a929e'; c.fillRect(rx, 0, 4, 32);
      c.fillStyle = '#e8eef6'; c.fillRect(rx + 1, 0, 1, 32);
      c.fillStyle = '#525864'; c.fillRect(rx + 3, 0, 1, 32);
    }
  },
  railup: (c, s) => {
    c.clearRect(0, 0, 32, 32);
    for (let y = 1; y < 32; y += 6) {
      c.fillStyle = '#7c5230'; c.fillRect(1, y, 30, 3);
      c.fillStyle = '#9a6a42'; c.fillRect(1, y, 30, 1);
    }
    for (const rx of [6, 22]) {
      c.fillStyle = '#8a929e'; c.fillRect(rx, 0, 4, 32);
      c.fillStyle = '#e8eef6'; c.fillRect(rx + 1, 0, 1, 32);
      c.fillStyle = '#525864'; c.fillRect(rx + 3, 0, 1, 32);
    }
  },

  /* Tech, Casino, Cinema, Display, Trampoline, Titan, Alien */
  pc_t: (c, s) => {
    _voStone32(c, s, '#3e404a', '#282a32');
    _voBevelRect(c, 0, 0, 32, 32, '#5e6270', '#1e2028', 2);
    c.fillStyle = '#25272e'; c.fillRect(4, 4, 24, 24);
    for (let y = 8; y <= 22; y += 4) { c.fillStyle = '#4e5260'; c.fillRect(6, y, 20, 2); }
  },
  pc_s: (c, s) => {
    _voStone32(c, s, '#3e404a', '#282a32');
    _voBevelRect(c, 0, 0, 32, 32, '#5e6270', '#1e2028', 2);
    c.fillStyle = '#0c1218'; c.fillRect(3, 3, 26, 18);
    _voBevelRect(c, 3, 3, 26, 18, '#262a34', '#5c6270', 1);
    // Crisp glowing stock chart
    const bars = [[5, 15, 5, '#27e07d'], [9, 11, 9, '#27e07d'], [13, 13, 7, '#27e07d'], [17, 7, 13, '#27e07d'], [21, 9, 11, '#ff5d5d'], [25, 6, 14, '#27e07d']];
    for (const [bx, by, bh, col] of bars) { c.fillStyle = col; c.fillRect(bx, by, 3, bh); }
    c.fillStyle = '#5c606e'; c.fillRect(8, 24, 16, 4); c.fillRect(12, 28, 8, 2);
  },
  term_t: (c, s) => {
    _voStone32(c, s, '#383844', '#22222c');
    _voBevelRect(c, 0, 0, 32, 32, '#5c5c6e', '#1c1c24', 2);
    c.fillStyle = '#20222a'; c.fillRect(5, 5, 22, 22);
    c.fillStyle = '#3fd06a'; c.fillRect(7, 7, 18, 2);
  },
  term_f: (c, s) => {
    _voStone32(c, s, '#383844', '#22222c');
    _voBevelRect(c, 0, 0, 32, 32, '#5c5c6e', '#1c1c24', 2);
    c.fillStyle = '#0e121c'; c.fillRect(4, 4, 24, 17);
    c.fillStyle = '#3fd06a'; c.fillRect(6, 7, 14, 2); c.fillRect(6, 11, 10, 2); c.fillRect(6, 15, 18, 2);
    c.fillStyle = '#70e8ff'; c.fillRect(21, 7, 4, 4);
    c.fillStyle = '#7e8292'; c.fillRect(7, 24, 18, 4);
  },
  cas_t: (c, s) => {
    _voFillField(c, (x, y) => _voRgb(132 + (_voHash2(x, y, s) - 0.5) * 18, 44, 44));
    _voBevelRect(c, 0, 0, 32, 32, '#f0c848', '#521818', 2);
    c.fillStyle = '#a83a3a'; c.fillRect(4, 4, 24, 24);
    c.fillStyle = '#ffe34d'; c.fillRect(13, 13, 6, 6);
  },
  cas_s: (c, s) => {
    _voFillField(c, (x, y) => _voRgb(128 + (_voHash2(x, y, s) - 0.5) * 16, 40, 40));
    _voBevelRect(c, 0, 0, 32, 32, '#f0c848', '#521818', 2);
    c.fillStyle = '#181a20'; c.fillRect(4, 5, 24, 15);
    c.fillStyle = '#f8f8f6'; c.fillRect(6, 7, 6, 11); c.fillRect(13, 7, 6, 11); c.fillRect(20, 7, 6, 11);
    c.fillStyle = '#d42424'; c.fillRect(8, 11, 2, 3); c.fillRect(15, 11, 2, 3);
    c.fillStyle = '#3ce6d4'; c.fillRect(22, 11, 2, 3);
    c.fillStyle = '#ffe34d'; c.fillRect(6, 23, 20, 4);
  },
  cine_t: (c, s) => {
    _voStone32(c, s, '#262630', '#16161e');
    _voBevelRect(c, 0, 0, 32, 32, '#f0c848', '#14141a', 2);
    c.fillStyle = '#f0c848'; c.fillRect(4, 4, 24, 4); c.fillRect(4, 24, 24, 4);
  },
  cine_s: (c, s) => {
    _voStone32(c, s, '#262630', '#16161e');
    c.fillStyle = '#f0c848'; c.fillRect(2, 3, 28, 6);
    for (let x = 4; x < 28; x += 4) { c.fillStyle = '#fff8c8'; c.fillRect(x, 5, 2, 2); }
    c.fillStyle = '#9a1c1c'; c.fillRect(5, 13, 22, 16);
    c.fillStyle = '#d8b468'; c.fillRect(14, 17, 4, 12);
  },
  screen: (c, s) => {
    c.fillStyle = '#0e0e14'; c.fillRect(0, 0, 32, 32);
    c.fillStyle = '#ececf4'; c.fillRect(2, 2, 28, 22);
    c.fillStyle = '#cfd0e0'; c.fillRect(2, 21, 28, 3);
    _voBevelRect(c, 2, 2, 28, 22, '#ffffff', '#a0a2b4', 1);
  },
  shelf_t: (c, s) => {
    _voPlanks32(c, s, '#9e6e3a');
    _voBevelRect(c, 0, 0, 32, 32, '#c8985c', '#54381a', 2);
  },
  shelf_s: (c, s) => {
    _voPlanks32(c, s, '#8e5e2e');
    c.fillStyle = '#5a3a18'; c.fillRect(0, 4, 32, 4); c.fillRect(0, 24, 32, 4);
    c.fillStyle = '#d4b46c'; c.fillRect(4, 10, 24, 12);
    _voBevelRect(c, 4, 10, 24, 12, '#f0d48c', '#7c622c', 1);
  },
  jar: (c) => {
    c.clearRect(0, 0, 32, 32);
    c.fillStyle = 'rgba(186,226,242,0.52)'; c.fillRect(4, 6, 24, 24);
    _voBevelRect(c, 4, 6, 24, 24, 'rgba(240,252,255,0.85)', 'rgba(110,160,185,0.75)', 2);
    c.fillStyle = '#8c949e'; c.fillRect(8, 2, 16, 4);
    c.fillStyle = '#c8d0da'; c.fillRect(9, 2, 14, 2);
    c.fillStyle = 'rgba(255,255,255,0.68)'; c.fillRect(7, 9, 3, 17);
  },
  tramp_t: (c, s) => {
    _voFillField(c, (x, y) => {
      const m = (((x >> 1) ^ (y >> 1)) & 1) ? 0.06 : -0.04;
      const col = _voTint(_voParseHex('#2c52cc'), m);
      return _voRgb(col[0], col[1], col[2]);
    });
    _voBevelRect(c, 0, 0, 32, 32, '#5c8cff', '#182e7a', 3);
    c.fillStyle = '#ffd24a'; c.fillRect(12, 12, 8, 8);
  },
  tramp_s: (c) => {
    c.clearRect(0, 0, 32, 32);
    c.fillStyle = '#3d6de8'; c.fillRect(0, 0, 32, 8);
    c.fillStyle = '#6898ff'; c.fillRect(0, 0, 32, 2);
    c.fillStyle = '#383c48'; c.fillRect(2, 8, 4, 24); c.fillRect(26, 8, 4, 24);
    c.fillStyle = '#9aa2b0';
    for (let x = 8; x < 24; x += 4) c.fillRect(x, 8, 2, 10);
  },
  tramp_b: (c, s) => _voStone32(c, s, '#2c2e38', '#181a22'),
  t_tcore: (c, s) => {
    _voStone32(c, s, '#767a84', '#464a52');
    _voBevelRect(c, 0, 0, 32, 32, '#a4aab6', '#3a3e46', 2);
    c.fillStyle = '#e8b632'; c.fillRect(13, 2, 6, 28); c.fillRect(2, 13, 28, 6);
    c.fillStyle = '#fff08c'; c.fillRect(15, 2, 2, 28); c.fillRect(2, 15, 28, 2);
    c.fillStyle = '#20b4c8'; c.fillRect(10, 10, 12, 12);
    c.fillStyle = '#68f4ea'; c.fillRect(12, 12, 8, 8);
    c.fillStyle = '#ffffff'; c.fillRect(14, 14, 3, 3);
  },
  alienm: (c, s) => {
    _voStone32(c, s, '#3f4e62', '#26303e');
    _voBevelRect(c, 1, 1, 30, 13, '#647a96', '#242e3c', 1);
    _voBevelRect(c, 1, 18, 30, 13, '#647a96', '#242e3c', 1);
    c.fillStyle = '#242d3a'; c.fillRect(0, 14, 32, 4); c.fillRect(14, 0, 4, 32);
    c.fillStyle = '#a48af0';
    c.fillRect(4, 4, 2, 2); c.fillRect(26, 4, 2, 2); c.fillRect(4, 26, 2, 2); c.fillRect(26, 26, 2, 2);
    c.fillStyle = '#60ecd8'; c.fillRect(7, 22, 6, 2); c.fillRect(19, 8, 6, 2);
  },
  alienl: (c) => {
    c.fillStyle = '#26303e'; c.fillRect(0, 0, 32, 32);
    _voBevelRect(c, 0, 0, 32, 32, '#4a5c74', '#161c26', 2);
    c.fillStyle = '#38e896'; c.fillRect(5, 5, 22, 22);
    c.fillStyle = '#9effd2'; c.fillRect(9, 9, 14, 14);
    c.fillStyle = '#ecfff6'; c.fillRect(12, 12, 8, 8);
  },

  /* Dimensions: Nether & Aether */
  nethrock: (c, s) => {
    _voFillField(c, (x, y) => {
      const v = _voVoronoi(x, y, 6, s);
      const n = _voFbm(x, y, 8, 2, s + 13);
      if (v.edge < 0.11) return _voRgb(66, 16, 14);
      const col = _voTint(_voMix([102, 30, 26], [156, 56, 44], n), (v.id - 0.5) * 0.24);
      return _voRgb(col[0], col[1], col[2]);
    });
  },
  soulsand: (c, s) => {
    _voDirt32(c, s, '#4f3828', '#2d1d14', '#634836');
    // Subtle eerie sunken faces
    const faces = [[5, 6], [19, 10], [11, 21]];
    for (const [fx, fy] of faces) {
      c.fillStyle = '#20140e';
      c.fillRect(fx, fy, 2, 3); c.fillRect(fx + 4, fy, 2, 3);
      c.fillRect(fx + 1, fy + 4, 4, 3);
    }
  },
  glowstone: (c, s) => {
    _voFillField(c, (x, y) => {
      const v = _voVoronoi(x, y, 5, s);
      if (v.edge < 0.11) return _voRgb(136, 92, 32);
      const glow = Math.max(0, Math.min(1, 1 - v.d1 * 1.15));
      const col = _voMix([224, 168, 56], [255, 248, 186], glow);
      return _voRgb(col[0], col[1], col[2]);
    });
  },
  nbrick: (c, s) => _voBricks32(c, s, '#421618', '#22090b', 4, 2),
  obsidian: (c, s) => {
    _voFillField(c, (x, y) => {
      const v = _voVoronoi(x, y, 5, s);
      const n = _voFbm(x, y, 8, 2, s + 19);
      let col = _voMix([18, 12, 34], [58, 38, 96], Math.max(0, Math.min(1, n * 0.7 + (v.d1 < 0.22 ? 0.35 : 0))));
      if (v.edge < 0.09) col = [10, 7, 20];
      return _voRgb(col[0], col[1], col[2]);
    });
  },
  portal_n: (c, s) => {
    _voFillField(c, (x, y) => {
      const sw = Math.sin((x + y) * 0.35 + _voFbm(x, y, 4, 2, s) * 5) * 0.5 + 0.5;
      const col = _voMix([78, 20, 140], [198, 118, 255], sw);
      return _voRgb(col[0], col[1], col[2], 0.88);
    });
  },
  cloudstone: (c, s) => _voStone32(c, s, '#cfdbe8', '#9aa9bc'),
  skygrass: (c, s) => _voGrassTop32(c, s, '#6cd2ea', '#a4f2ff', '#429ec0'),
  skygrass_s: (c, s) => _voGrassSide32(c, s, '#6cd2ea', '#a4f2ff', '#429ec0', '#cfdbe8', '#9eb0c4'),
  abrick: (c, s) => _voBricks32(c, s, '#edf2f8', '#bac8d8', 4, 2),
  portal_a: (c, s) => {
    _voFillField(c, (x, y) => {
      const sw = Math.sin((x - y) * 0.35 + _voFbm(x, y, 4, 2, s) * 5) * 0.5 + 0.5;
      const col = _voMix([46, 136, 224], [198, 240, 255], sw);
      return _voRgb(col[0], col[1], col[2], 0.86);
    });
  },

  /* Foliage, Torch & Flowers */
  torch: (c) => {
    c.clearRect(0, 0, 32, 32);
    c.fillStyle = '#7c582e'; c.fillRect(14, 12, 4, 16);
    c.fillStyle = '#9e7442'; c.fillRect(14, 12, 2, 16);
    c.fillStyle = '#52381a'; c.fillRect(17, 12, 1, 16);
    c.fillStyle = '#ff9624'; c.fillRect(13, 7, 6, 6);
    c.fillStyle = '#ffe052'; c.fillRect(14, 8, 4, 4);
    c.fillStyle = '#ffffff'; c.fillRect(15, 9, 2, 2);
  },
  tallgrass: (c, s) => {
    c.clearRect(0, 0, 32, 32);
    for (let i = 0; i < 16; i++) {
      let bx = 2 + ((_voHash2(i, 1, s) * 28) | 0);
      const h = 10 + ((_voHash2(i, 2, s) * 18) | 0);
      const lean = _voHash2(i, 3, s) > 0.5 ? 1 : -1;
      for (let k = 0; k < h; k++) {
        const x = bx + ((k > h * 0.55) ? lean : 0);
        const f = k / h;
        const col = _voMix([52, 108, 30], [132, 206, 66], f);
        c.fillStyle = _voRgb(col[0], col[1], col[2]);
        c.fillRect(Math.max(0, Math.min(30, x)), 31 - k, 2, 1);
      }
    }
  },
  flower_r: (c) => _voFlower32(c, '#3a7a24', '#d83630', '#ff6e66', '#ffe458', 'rosette'),
  flower_y: (c) => _voFlower32(c, '#3a7a24', '#f2d02c', '#fff488', '#d48a18', 'rosette'),
  fl_tulr: (c) => _voFlower32(c, '#3a7a24', '#da3238', '#ff7070', '#ffe458', 'tulip'),
  fl_tulo: (c) => _voFlower32(c, '#3a7a24', '#f28228', '#ffba6e', '#ffe458', 'tulip'),
  fl_corn: (c) => _voFlower32(c, '#3a7a24', '#3a70e8', '#7eaaff', '#1c3a88', 'rosette'),
  fl_all: (c) => _voFlower32(c, '#3a7a24', '#a85ce0', '#dfb0ff', '#f0d4ff', 'allium'),
  fl_lily: (c) => _voFlower32(c, '#3a7a24', '#e8ece6', '#ffffff', '#e8ece6', 'bell'),
  fl_snow: (c) => _voFlower32(c, '#468a38', '#d4e8fc', '#ffffff', '#b4d4f4', 'bell'),
  fl_mari: (c) => _voFlower32(c, '#3a7a24', '#f2a81c', '#ffe266', '#b85c10', 'rosette'),
  fl_edel: (c) => _voFlower32(c, '#668856', '#eceae0', '#ffffff', '#f2d044', 'rosette'),
  fl_slav: (c) => _voFlower32(c, '#4a7a44', '#986ce0', '#cca8ff', '#e8d4ff', 'allium'),
};

/* Smart 32x32 procedural surface-detail & relief enhancer for all remaining blocks
   (Purgatory pg_*, Creativity cr_*, and any future custom blocks). Preserves original
   hand-crafted motifs while breaking up 2x2 upscaled pixels with subtle grain + relief. */
function _voEnhanceUpscaledTile(g, tx, ty, sz, seed, addBevel) {
  const img = g.getImageData(tx, ty, sz, sz);
  if (!img || !img.data) return;
  const src = new Uint8ClampedArray(img.data);
  const px = img.data;
  const lum = (x, y) => {
    const cx = x < 0 ? 0 : (x >= sz ? sz - 1 : x);
    const cy = y < 0 ? 0 : (y >= sz ? sz - 1 : y);
    const o = (cy * sz + cx) * 4;
    return src[o + 3] < 40 ? -1 : (src[o] * 0.299 + src[o + 1] * 0.587 + src[o + 2] * 0.114);
  };
  for (let y = 0; y < sz; y++) {
    for (let x = 0; x < sz; x++) {
      const i = (y * sz + x) * 4;
      if (src[i + 3] < 40) continue;
      let r = src[i], gr = src[i + 1], b = src[i + 2];
      // Subtle vibrancy boost
      const avg = (r + gr + b) * 0.3333;
      r = avg + (r - avg) * 1.08;
      gr = avg + (gr - avg) * 1.08;
      b = avg + (b - avg) * 1.08;
      // Sub-pixel 32x32 micro-texture to break up 2x2 upscaling
      const grain = (_voTileNoise(x * 0.5, y * 0.5, 16, seed) - 0.5) * 14 + (_voHash2(x, y, seed + 7) - 0.5) * 8;
      // Edge-aware directional relief (top-left light, bottom-right shadow)
      const cL = lum(x, y), lL = lum(x - 1, y), tL = lum(x, y - 1);
      let relief = 0;
      if (lL >= 0) relief += Math.max(-14, Math.min(14, (cL - lL) * 0.28));
      if (tL >= 0) relief += Math.max(-14, Math.min(14, (cL - tL) * 0.28));
      let delta = grain + relief;
      if (addBevel && src[i + 3] >= 200) {
        if (y === 0 || x === 0) delta += 12;
        else if (y === sz - 1 || x === sz - 1) delta -= 18;
      }
      px[i] = _voClamp8(r + delta);
      px[i + 1] = _voClamp8(gr + delta);
      px[i + 2] = _voClamp8(b + delta);
    }
  }
  g.putImageData(img, tx, ty);
}

/* Paint a single 32x32 procedural tile if registered in VO_TILE32. */
function voPaintTile32(g, name, ti) {
  const fn = VO_TILE32[name];
  if (!fn || ti === undefined) return false;
  const sz = typeof TPX === 'number' ? TPX : 32;
  const tx = (ti % ATLAS) * sz, ty = ((ti / ATLAS) | 0) * sz;
  g.save();
  g.translate(tx, ty);
  g.beginPath(); g.rect(0, 0, sz, sz); g.clip();
  if (sz !== 32) g.scale(sz / 32, sz / 32);
  fn(g, ((ti * 2654435761) ^ 0x517cc1b7) >>> 0);
  g.restore();
  return true;
}

/* Comprehensive 32x32 procedural texture pass over ALL block tiles in the atlas.
   Runs once inside buildAtlas() before creating atlasTex. Headless-Node safe. */
function voEnrichAtlas(g) {
  if (!g || typeof g.getImageData !== 'function' || typeof g.putImageData !== 'function') return false;
  if (typeof DEFS === 'undefined' || typeof Tl === 'undefined' || typeof ATLAS === 'undefined') return false;
  const sz = typeof TPX === 'number' ? TPX : 32;
  const doneTile = new Set();
  for (const idS in DEFS) {
    const id = +idS, d = DEFS[id];
    if (!d || d.item || !d.tiles) continue;
    const names = typeof d.tiles === 'string' ? [d.tiles] : [d.tiles.top, d.tiles.side, d.tiles.bot];
    for (const tn of names) {
      const ti = Tl[tn];
      if (ti === undefined || doneTile.has(ti)) continue;
      doneTile.add(ti);
      if (voPaintTile32(g, tn, ti)) continue;
      const tx = (ti % ATLAS) * sz, ty = ((ti / ATLAS) | 0) * sz;
      const seed = ((ti * 2654435761) ^ 0x9e3779b9) >>> 0;
      _voEnhanceUpscaledTile(g, tx, ty, sz, seed, !!d.opq && !d.cross);
    }
  }
  voInitAtlasAnim(g);
  return true;
}

/* Snapshot original animated liquid/portal tiles for zero-GC ~8 Hz updates (at TPX resolution). */
function voInitAtlasAnim(g) {
  _VO_ANIM.tiles.length = 0;
  _VO_ANIM.ready = false;
  if (!g || typeof g.getImageData !== 'function' || typeof B === 'undefined') return;
  const sz = typeof TPX === 'number' ? TPX : 32;
  const specs = [
    { id: B.WATER, kind: 'scroll', speed: 1 },
    { id: B.LAVA, kind: 'lava', speed: 1 },
    { id: B.PORTAL_N !== undefined ? B.PORTAL_N : B.NPORTAL, kind: 'swirl', speed: 2 },
    { id: B.PORTAL_A !== undefined ? B.PORTAL_A : B.APORTAL, kind: 'swirl', speed: 2 },
  ];
  for (const sp of specs) {
    const d = sp.id !== undefined ? DEFS[sp.id] : null;
    if (!d || !d._t) continue;
    const ti = d._t.side !== undefined ? d._t.side : d._t.top;
    if (ti === undefined) continue;
    const tx = (ti % ATLAS) * sz, ty = ((ti / ATLAS) | 0) * sz;
    const base = g.getImageData(tx, ty, sz, sz);
    if (!base || !base.data || typeof g.createImageData !== 'function') continue;
    const buf = g.createImageData(sz, sz);
    if (!buf || !buf.data) continue;
    let dtTex = null;
    if (typeof THREE !== 'undefined' && THREE.DataTexture && THREE.RGBAFormat !== undefined) {
      dtTex = new THREE.DataTexture(buf.data, sz, sz, THREE.RGBAFormat);
      dtTex.flipY = false;
    }
    _VO_ANIM.tiles.push({ tx, ty, sz, kind: sp.kind, speed: sp.speed, base: new Uint8ClampedArray(base.data), buf, dt: dtTex });
  }
  _VO_ANIM.ready = _VO_ANIM.tiles.length > 0;
  if (typeof THREE !== 'undefined' && THREE.Vector2 && !_VO_ANIM.pos) _VO_ANIM.pos = new THREE.Vector2();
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
  const atpx = typeof ATPX === 'number' ? ATPX : 1024;
  const canSub = !!(typeof renderer !== 'undefined' && renderer && typeof renderer.copyTextureToTexture === 'function' &&
    renderer.properties && typeof renderer.properties.get === 'function' &&
    renderer.properties.get(atlasTex) && renderer.properties.get(atlasTex).__webglTexture && _VO_ANIM.pos);
  let subDone = canSub;
  for (let t = 0; t < _VO_ANIM.tiles.length; t++) {
    const T = _VO_ANIM.tiles[t];
    const sz = T.sz, mask = sz - 1;
    const src = T.base, dst = T.buf.data;
    if (T.kind === 'scroll') {
      const ox = frame & mask, oy = (frame >> 1) & mask;
      for (let y = 0; y < sz; y++) {
        for (let x = 0; x < sz; x++) {
          const si = (((y + oy) & mask) * sz + ((x + ox) & mask)) * 4;
          const di = (y * sz + x) * 4;
          dst[di] = src[si]; dst[di + 1] = src[si + 1]; dst[di + 2] = src[si + 2]; dst[di + 3] = src[si + 3];
        }
      }
    } else if (T.kind === 'lava') {
      const pulse = Math.sin(VO._time * 3.15) * 18;
      const oy = Math.floor(VO._time * 3.6) & mask;
      for (let y = 0; y < sz; y++) {
        for (let x = 0; x < sz; x++) {
          const si = (((y + oy) & mask) * sz + x) * 4;
          const di = (y * sz + x) * 4;
          const r = src[si] + pulse, gr = src[si + 1] + pulse * 0.65;
          dst[di] = r < 0 ? 0 : (r > 255 ? 255 : r | 0);
          dst[di + 1] = gr < 0 ? 0 : (gr > 255 ? 255 : gr | 0);
          dst[di + 2] = src[si + 2]; dst[di + 3] = src[si + 3];
        }
      }
    } else {
      const ox = (frame * T.speed) & mask, oy = (frame * T.speed) & mask;
      const shimmer = Math.sin(VO._time * 5.2) * 20;
      for (let y = 0; y < sz; y++) {
        for (let x = 0; x < sz; x++) {
          const sx = (x + ox + ((y >> 1) & 3)) & mask;
          const sy = (y + oy) & mask;
          const si = (sy * sz + sx) * 4;
          const di = (y * sz + x) * 4;
          const r = src[si] + shimmer * 0.6, gr = src[si + 1] + shimmer * 0.4, b = src[si + 2] + shimmer;
          dst[di] = r < 0 ? 0 : (r > 255 ? 255 : r | 0);
          dst[di + 1] = gr < 0 ? 0 : (gr > 255 ? 255 : gr | 0);
          dst[di + 2] = b < 0 ? 0 : (b > 255 ? 255 : b | 0);
          dst[di + 3] = src[si + 3];
        }
      }
    }
    g.putImageData(T.buf, T.tx, T.ty);
    if (subDone && T.dt) {
      _VO_ANIM.pos.set(T.tx, atpx - T.ty - sz);
      renderer.copyTextureToTexture(_VO_ANIM.pos, T.dt, atlasTex);
    } else {
      subDone = false;
    }
  }
  if (!subDone) atlasTex.needsUpdate = true;
}

/* Analytical 4-wave surface height matching voEnhanceWaterMat vertex/fragment waves. */
function voWaterWaveH(x, z, t) {
  return (
    Math.sin(t * 2.6 + x * 1.15 + z * 0.85) * 0.024 +
    Math.cos(t * 2.0 - x * 0.72 + z * 1.32) * 0.015 +
    Math.sin(t * 3.4 + x * 1.95 - z * 1.55) * 0.008 +
    Math.cos(t * 1.5 + x * 0.45 + z * 0.58) * 0.012
  );
}

/* Single Layer Water Shading + Wave Normal Bending + Kelvin Wake + Water Excluders + Water Shafts (r128 WebGL1/WebGL2 safe). */
function _voEnsureWatU() {
  if (VO.watU) return VO.watU;
  const V3 = typeof THREE !== 'undefined' && THREE.Vector3 ? THREE.Vector3 : null;
  const V4 = typeof THREE !== 'undefined' && THREE.Vector4 ? THREE.Vector4 : null;
  const C3 = typeof THREE !== 'undefined' && THREE.Color ? THREE.Color : null;
  const mk4 = (x, y, z, w) => (V4 ? new V4(x, y, z, w) : { x, y, z, w, set(a, b, c, d) { this.x = a; this.y = b; this.z = c; this.w = d; } });
  VO.watU = {
    uVoWatT: VO.glintU.uVoGlintT,
    uVoWatOn: VO.toonU.uVoToonOn,
    uVoWatTrans: { value: (typeof GFX !== 'undefined' && !GFX.wat) ? 0.0 : 1.0 },
    uVoWatSunDir: { value: V3 ? new V3(0.45, 0.78, 0.42) : { x: 0.45, y: 0.78, z: 0.42 } },
    uVoWatSunCol: { value: C3 ? new C3(1.0, 0.96, 0.86) : { r: 1.0, g: 0.96, b: 0.86 } },
    uVoWatSkyTop: { value: C3 ? new C3(0x3a8cf5) : { r: 0.23, g: 0.55, b: 0.96 } },
    uVoWatSkyHor: { value: C3 ? new C3(0xc8ecff) : { r: 0.78, g: 0.93, b: 1.0 } },
    uVoWakePos: { value: [mk4(0, 0, 0, 0), mk4(0, 0, 0, 0), mk4(0, 0, 0, 0), mk4(0, 0, 0, 0)] },
    uVoWakeDir: { value: [mk4(0, 1, 0.5, 0), mk4(0, 1, 0.5, 0), mk4(0, 1, 0.5, 0), mk4(0, 1, 0.5, 0)] },
    uVoWakeCount: { value: 0.0 },
    uVoExclPos: { value: [mk4(0, 0, 0, 0), mk4(0, 0, 0, 0), mk4(0, 0, 0, 0), mk4(0, 0, 0, 0)] },
    uVoExclDir: { value: [mk4(0, 1, 0.5, 0.55), mk4(0, 1, 0.5, 0.55), mk4(0, 1, 0.5, 0.55), mk4(0, 1, 0.5, 0.55)] },
    uVoExclCount: { value: 0.0 },
  };
  return VO.watU;
}

function voEnhanceWaterMat(m) {
  if (!m || typeof m.onBeforeCompile !== 'function') return m;
  if (m.userData && m.userData._voWat) return m;
  m.userData = m.userData || {};
  m.userData._voWat = 1;
  const wu = _voEnsureWatU();
  m.customProgramCacheKey = () => 'vo_slw_v5';
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uVoWatT = wu.uVoWatT;
    sh.uniforms.uVoWatOn = wu.uVoWatOn;
    sh.uniforms.uVoWatTrans = wu.uVoWatTrans;
    sh.uniforms.uVoWatSunDir = wu.uVoWatSunDir;
    sh.uniforms.uVoWatSunCol = wu.uVoWatSunCol;
    sh.uniforms.uVoWatSkyTop = wu.uVoWatSkyTop;
    sh.uniforms.uVoWatSkyHor = wu.uVoWatSkyHor;
    sh.uniforms.uVoWakePos = wu.uVoWakePos;
    sh.uniforms.uVoWakeDir = wu.uVoWakeDir;
    sh.uniforms.uVoWakeCount = wu.uVoWakeCount;
    sh.uniforms.uVoExclPos = wu.uVoExclPos;
    sh.uniforms.uVoExclDir = wu.uVoExclDir;
    sh.uniforms.uVoExclCount = wu.uVoExclCount;
    sh.vertexShader =
      'attribute vec2 aWData;\n' +
      'uniform float uVoWatT;\n' +
      'uniform float uVoWatOn;\n' +
      'varying vec2 vWData;\n' +
      'varying vec3 vWPos;\n' +
      'varying vec3 vWNrm;\n' +
      sh.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n' +
        'vWData=aWData;\n' +
        'vec4 voWp=modelMatrix*vec4(transformed,1.0);\n' +
        'vWNrm=normalize(mat3(modelMatrix)*objectNormal);\n' +
        'if(uVoWatOn>0.5&&aWData.y>0.5){\n' +
        '  float lodWave=1.0-smoothstep(42.0,78.0,length(cameraPosition-voWp.xyz));\n' +
        '  float shoreDamp=smoothstep(0.0,0.85,aWData.x)*lodWave;\n' +
        '  float w1=sin(uVoWatT*2.6+voWp.x*1.15+voWp.z*0.85)*0.024;\n' +
        '  float w2=cos(uVoWatT*2.0-voWp.x*0.72+voWp.z*1.32)*0.015;\n' +
        '  float w3=sin(uVoWatT*3.4+voWp.x*1.95-voWp.z*1.55)*0.008;\n' +
        '  float w4=cos(uVoWatT*1.5+voWp.x*0.45+voWp.z*0.58)*0.012;\n' +
        '  float disp=(w1+w2+w3+w4)*shoreDamp*max(0.0,vWNrm.y);\n' +
        '  transformed.y+=disp;\n' +
        '  voWp.y+=disp;\n' +
        '}\n' +
        'vWPos=voWp.xyz;'
      );
    sh.fragmentShader =
      'uniform float uVoWatT;\n' +
      'uniform float uVoWatOn;\n' +
      'uniform float uVoWatTrans;\n' +
      'uniform vec3 uVoWatSunDir;\n' +
      'uniform vec3 uVoWatSunCol;\n' +
      'uniform vec3 uVoWatSkyTop;\n' +
      'uniform vec3 uVoWatSkyHor;\n' +
      'uniform vec4 uVoWakePos[4];\n' +
      'uniform vec4 uVoWakeDir[4];\n' +
      'uniform float uVoWakeCount;\n' +
      'uniform vec4 uVoExclPos[4];\n' +
      'uniform vec4 uVoExclDir[4];\n' +
      'uniform float uVoExclCount;\n' +
      'varying vec2 vWData;\n' +
      'varying vec3 vWPos;\n' +
      'varying vec3 vWNrm;\n' +
      sh.fragmentShader.replace(
        'gl_FragColor = vec4( outgoingLight, diffuseColor.a );',
        'if(uVoWatOn>0.5&&vWData.y>0.5){\n' +
        '  vec2 exclN=vec2(0.0);\n' +
        '  float exclFoam=0.0;\n' +
        '  if(uVoExclCount>0.5){\n' +
        '  for(int ei=0;ei<4;ei++){\n' +
        '    float hLen=uVoExclPos[ei].w;\n' +
        '    if(hLen>0.01&&abs(vWPos.y-uVoExclPos[ei].y)<uVoExclDir[ei].w){\n' +
        '      vec2 eRel=vWPos.xz-uVoExclPos[ei].xz;\n' +
        '      vec2 eFwd=uVoExclDir[ei].xy;\n' +
        '      vec2 eRgt=vec2(-eFwd.y,eFwd.x);\n' +
        '      float lZ=dot(eRel,eFwd);\n' +
        '      float lX=dot(eRel,eRgt);\n' +
        '      float hWid=uVoExclDir[ei].z*(1.0-0.22*smoothstep(hLen*0.42,hLen,abs(lZ)));\n' +
        '      float rC=min(hWid,hLen)*0.34;\n' +
        '      vec2 qE=abs(vec2(lX,lZ))-vec2(max(0.01,hWid-rC),max(0.01,hLen-rC));\n' +
        '      float eSdf=length(max(qE,vec2(0.0)))+min(max(qE.x,qE.y),0.0)-rC;\n' +
        '      if(eSdf<0.0)discard;\n' +
        '      if(eSdf<0.36){\n' +
        '        float collar=1.0-smoothstep(0.0,0.36,eSdf);\n' +
        '        float rip=sin(eSdf*26.0-uVoWatT*4.2);\n' +
        '        vec2 outDir=normalize(eRel+vec2(0.0001));\n' +
        '        exclN+=outDir*collar*(0.24+0.14*rip);\n' +
        '        exclFoam+=collar*collar*(0.52+0.32*max(0.0,rip));\n' +
        '      }\n' +
        '    }\n' +
        '  }\n' +
        '  }\n' +
        '  float shMask=getShadowMask();\n' +
        '  vec3 toCam=cameraPosition-vWPos;\n' +
        '  float camDist=length(toCam);\n' +
        '  float detailLod=1.0-smoothstep(42.0,82.0,camDist);\n' +
        '  vec3 V=toCam/max(camDist,0.0001);\n' +
        '  vec3 gN=normalize(vWNrm);\n' +
        '  float depth=max(0.0,vWData.x);\n' +
        '  float shoreDamp=smoothstep(0.0,0.85,depth);\n' +
        '  float ph1=uVoWatT*2.6+vWPos.x*1.15+vWPos.z*0.85;\n' +
        '  float ph2=uVoWatT*2.0-vWPos.x*0.72+vWPos.z*1.32;\n' +
        '  float ph3=uVoWatT*3.4+vWPos.x*1.95-vWPos.z*1.55;\n' +
        '  float ph4=uVoWatT*1.5+vWPos.x*0.45+vWPos.z*0.58;\n' +
        '  float dHdx=cos(ph1)*0.0276+sin(ph2)*0.0108+cos(ph3)*0.0156-sin(ph4)*0.0054;\n' +
        '  float dHdz=cos(ph1)*0.0204-sin(ph2)*0.0198-cos(ph3)*0.0124-sin(ph4)*0.0070;\n' +
        '  vec2 p1=vWPos.xz*1.45+vec2(uVoWatT*0.55,uVoWatT*0.34);\n' +
        '  vec2 p2=vWPos.xz*2.65+vec2(-uVoWatT*0.42,uVoWatT*0.68);\n' +
        '  float nearLod=1.0-smoothstep(14.0,38.0,camDist);\n' +
        '  vec2 p3=vWPos.xz*5.20+vec2(uVoWatT*0.92,-uVoWatT*0.76);\n' +
        '  float ripShore=mix(0.48,1.0,shoreDamp);\n' +
        '  float rnx=(cos(p1.x+sin(p1.y*0.9)*0.7)*0.082+sin(p2.x*1.1-p2.y*0.8)*0.054+cos(p3.x*0.95+p3.y*1.05)*0.032*nearLod)*ripShore;\n' +
        '  float rnz=(sin(p1.y+cos(p1.x*0.85)*0.7)*0.082+cos(p2.y*1.05+p2.x*0.75)*0.054+sin(p3.y*1.05-p3.x*0.9)*0.032*nearLod)*ripShore;\n' +
        '  vec2 wkN=vec2(0.0);\n' +
        '  float wkFoam=0.0;\n' +
        '  if(uVoWakeCount>0.5&&detailLod>0.01){\n' +
        '  for(int wi=0;wi<4;wi++){\n' +
        '    float wStr=uVoWakePos[wi].w;\n' +
        '    if(wStr>0.005){\n' +
        '      vec2 rel=vWPos.xz-uVoWakePos[wi].xy;\n' +
        '      vec2 fwd=uVoWakeDir[wi].xy;\n' +
        '      vec2 rgt=vec2(-fwd.y,fwd.x);\n' +
        '      float behind=-dot(rel,fwd);\n' +
        '      float side=dot(rel,rgt);\n' +
        '      float aSide=abs(side);\n' +
        '      float spd=max(uVoWakePos[wi].z,0.35);\n' +
        '      float wRad=uVoWakeDir[wi].z;\n' +
        '      float wPh=uVoWakeDir[wi].w;\n' +
        '      float maxLen=clamp(3.2+spd*2.2,3.4,18.0);\n' +
        '      if(behind>-wRad-1.0&&behind<maxLen){\n' +
        '        float kSpd=clamp(3.0/max(spd*0.52,0.82),0.72,1.38);\n' +
        '        float bPos=max(behind+wRad*0.55,0.12);\n' +
        '        float armX=bPos*0.3535+wRad*0.38;\n' +
        '        float armW=0.26+bPos*0.095;\n' +
        '        float distArm=abs(aSide-armX)/armW;\n' +
        '        float fadeLen=(1.0-smoothstep(maxLen*0.18,maxLen,behind))*smoothstep(-wRad*0.85,0.28,behind);\n' +
        '        float cuspEnv=exp(-distArm*distArm*1.85)*fadeLen*wStr;\n' +
        '        float divPh=(bPos*4.4-aSide*7.6)*kSpd-wPh*2.4-uVoWatT*1.6;\n' +
        '        float echPh=(bPos*6.2-aSide*11.0)*kSpd-wPh*3.1-uVoWatT*2.2;\n' +
        '        float inV=(1.0-smoothstep(armX*0.76,armX*1.12,aSide))*fadeLen*wStr;\n' +
        '        float trCurve=bPos+(aSide*aSide)/(bPos*2.4+1.1);\n' +
        '        float trPh=trCurve*3.6*kSpd-wPh*2.1-uVoWatT*1.4;\n' +
        '        float bowD=length(vec2(behind+wRad*0.62,side*0.82))-wRad*0.56;\n' +
        '        float bowEnv=exp(-bowD*bowD*7.5)*(1.0-smoothstep(-0.15,0.65,behind))*wStr;\n' +
        '        float bowPh=bowD*10.5-uVoWatT*4.8;\n' +
        '        float sternW=0.22+bPos*0.07;\n' +
        '        float sternEnv=exp(-(side*side)/(sternW*sternW*2.2))*(1.0-smoothstep(0.0,maxLen*0.68,behind))*smoothstep(-0.15,0.35,behind)*wStr;\n' +
        '        float foamTex=0.62+0.38*sin(behind*5.4+side*8.6-wPh*1.8)*cos(behind*3.7-side*7.2+uVoWatT*2.1);\n' +
        '        float gF=cos(divPh)*cuspEnv*0.44+cos(echPh)*cuspEnv*0.16+cos(trPh)*inV*0.22+cos(bowPh)*bowEnv*0.36;\n' +
        '        float gS=-sign(side)*(cos(divPh)*cuspEnv*0.62+cos(echPh)*cuspEnv*0.20)+sin(bowPh)*sign(side)*bowEnv*0.28;\n' +
        '        wkN+=(-fwd*gF+rgt*gS);\n' +
        '        wkFoam+=(cuspEnv*(0.40+0.60*max(0.0,sin(divPh)))+sternEnv*0.64+bowEnv*0.72)*foamTex;\n' +
        '      }\n' +
        '    }\n' +
        '  }\n' +
        '  }\n' +
        '  float gNdotV=max(dot(gN,V),0.0);\n' +
        '  float grazeBend=mix(0.30,1.0,smoothstep(0.02,0.46,gNdotV));\n' +
        '  vec2 rawN=(-vec2(dHdx,dHdz)*5.2*shoreDamp+vec2(rnx,rnz))*detailLod+wkN+exclN;\n' +
        '  float vXZLen=length(V.xz);\n' +
        '  vec2 vXZ=vXZLen>0.001?V.xz/vXZLen:vec2(0.0,1.0);\n' +
        '  vec2 tXZ=vec2(-vXZ.y,vXZ.x);\n' +
        '  float nAlong=dot(rawN,vXZ);\n' +
        '  float nCross=dot(rawN,tXZ)*mix(0.68,1.0,grazeBend);\n' +
        '  float nAlongBent=nAlong<0.0?nAlong*grazeBend*0.72:nAlong*mix(0.48,1.0,grazeBend);\n' +
        '  vec2 bentXZ=vXZ*nAlongBent+tXZ*nCross;\n' +
        '  vec3 N=normalize(mix(gN,normalize(vec3(bentXZ.x,1.0,bentXZ.y)),clamp(gN.y,0.0,1.0)));\n' +
        '  vec3 Rraw=reflect(-V,N);\n' +
        '  if(gN.y>0.5&&Rraw.y<0.04){\n' +
        '    float hFix=smoothstep(-0.28,0.04,Rraw.y);\n' +
        '    N=normalize(mix(gN,N,0.35+0.65*hFix));\n' +
        '  }\n' +
        '  float NdotV=clamp(dot(N,V),0.04,1.0);\n' +
        '  float optDepth=depth/mix(0.44,1.0,NdotV);\n' +
        '  vec3 absorb=exp(-optDepth*vec3(0.44,0.15,0.072));\n' +
        '  vec3 shallowCol=vec3(0.14,0.62,0.58);\n' +
        '  vec3 midCol=vec3(0.04,0.32,0.64);\n' +
        '  vec3 deepCol=vec3(0.012,0.075,0.26);\n' +
        '  float dMid=1.0-exp(-optDepth*0.42);\n' +
        '  float dDeep=1.0-exp(-max(0.0,optDepth-1.2)*0.34);\n' +
        '  vec3 depthCol=mix(mix(shallowCol,midCol,dMid),deepCol,dDeep);\n' +
        '  vec3 waterAlb=mix(depthCol,depthCol*(0.65+0.45*absorb),0.40);\n' +
        '  float texDet=clamp(dot(diffuseColor.rgb,vec3(0.299,0.587,0.114)),0.35,1.35);\n' +
        '  waterAlb*=mix(0.86,1.12,clamp((texDet-0.35)*1.1,0.0,1.0));\n' +
        '  vec3 L=normalize(uVoWatSunDir);\n' +
        '  float NdotL=clamp(dot(N,L)*0.5+0.5,0.0,1.0);\n' +
        '  vec3 directLit=uVoWatSunCol*shMask*(0.38+0.52*NdotL);\n' +
        '  vec3 indirectLit=max(vIndirectFront,vec3(0.12,0.16,0.22));\n' +
        '  vec3 totalLit=min(indirectLit+directLit,vec3(1.12));\n' +
        '  float sssView=pow(clamp(dot(V,-L+N*0.45),0.0,1.0),3.0);\n' +
        '  float sssDepth=exp(-depth*0.28);\n' +
        '  vec3 sss=vec3(0.08,0.46,0.48)*uVoWatSunCol*shMask*(sssView*0.28+0.04*sssDepth);\n' +
        '  vec3 waterBody=waterAlb*totalLit+sss;\n' +
        '  if(detailLod>0.01){\n' +
        '    vec3 Lrefr=refract(-L,vec3(0.0,1.0,0.0),0.75);\n' +
        '    vec2 rayStep=Lrefr.xz/max(0.42,-Lrefr.y);\n' +
        '    vec2 cPos=vWPos.xz+rayStep*min(depth,4.5)*0.42+N.xz*0.42;\n' +
        '    float c1=1.0-abs(sin(cPos.x*2.4+uVoWatT*0.95+sin(cPos.y*1.9-uVoWatT*0.7)*0.85));\n' +
        '    float c2=1.0-abs(cos(cPos.y*2.2-uVoWatT*0.85+cos(cPos.x*1.7+uVoWatT*0.6)*0.85));\n' +
        '    float cWave=c1*c2;\n' +
        '    float caustic=pow(clamp(cWave,0.0,1.0),2.2)*exp(-depth*0.48)*shMask*clamp(gN.y,0.0,1.0)*detailLod;\n' +
        '    waterBody+=vec3(0.36,0.78,0.84)*uVoWatSunCol*caustic*0.24;\n' +
        '    float sunElev=smoothstep(0.05,0.32,L.y);\n' +
        '    float mie=pow(clamp(dot(-V,Lrefr)*0.5+0.5,0.0,1.0),2.2);\n' +
        '    float shaftAlign=(0.34+0.66*mie)*sunElev;\n' +
        '    vec2 sAxis=normalize(vec2(L.x,L.z)+vec2(0.0001,0.0));\n' +
        '    vec2 sPerp=vec2(-sAxis.y,sAxis.x);\n' +
        '    float dCol=min(depth,6.0);\n' +
        '    float sAccum=0.0;\n' +
        '    for(int si=0;si<3;si++){\n' +
        '      float sd=dCol*(0.24+float(si)*0.30);\n' +
        '      vec2 sP=vWPos.xz+rayStep*sd+N.xz*(0.26+0.12*sd);\n' +
        '      float uPerp=dot(sP,sPerp);\n' +
        '      float uAlong=dot(sP,sAxis);\n' +
        '      float b1=0.5+0.5*sin(uPerp*1.85+sin(uAlong*0.65-uVoWatT*0.72)*1.1-uVoWatT*0.55);\n' +
        '      float b2=0.5+0.5*cos(uPerp*3.15-uAlong*0.48+uVoWatT*0.82+cWave*1.2);\n' +
        '      float beam=pow(clamp(b1*0.64+b2*0.36,0.0,1.0),2.4);\n' +
        '      sAccum+=beam*exp(-sd*0.24);\n' +
        '    }\n' +
        '    float wShaft=shaftAlign*(sAccum*0.38)*(1.0-exp(-depth*0.68))*shMask*clamp(gN.y,0.0,1.0)*detailLod;\n' +
        '    vec3 shaftCol=mix(vec3(0.42,0.86,0.88),vec3(0.14,0.56,0.78),clamp(depth*0.22,0.0,1.0));\n' +
        '    waterBody+=shaftCol*uVoWatSunCol*wShaft*0.42;\n' +
        '  }\n' +
        '  float fres=0.025+0.975*pow(1.0-NdotV,5.0);\n' +
        '  vec3 R=reflect(-V,N);\n' +
        '  if(gN.y>0.5)R=normalize(vec3(R.x,max(R.y,0.03),R.z));\n' +
        '  vec3 skyRefl=mix(uVoWatSkyHor,uVoWatSkyTop,clamp(R.y*1.35,0.0,1.0))*0.76;\n' +
        '  float sunRefl=pow(max(dot(R,L),0.0),12.0)*shMask;\n' +
        '  skyRefl+=uVoWatSunCol*sunRefl*0.28;\n' +
        '  skyRefl*=mix(0.62,1.0,shMask);\n' +
        '  vec3 col=mix(waterBody,skyRefl,clamp(fres*0.58,0.0,0.64));\n' +
        '  vec3 H=normalize(L+V);\n' +
        '  float NdotH=max(dot(N,H),0.0);\n' +
        '  float s2=NdotH*NdotH;float s4=s2*s2;float s8=s4*s4;float s16=s8*s8;float s32=s16*s16;float s64=s32*s32;\n' +
        '  float spec=s64*s32*0.46+(s64*s64*s64*s64*s64)*0.92;\n' +
        '  col+=uVoWatSunCol*shMask*spec*(0.30+0.68*fres)*mix(0.72,1.0,detailLod);\n' +
        '  float shoreFoam=0.0;\n' +
        '  if(detailLod>0.01){\n' +
        '    float foamWave=sin(vWPos.x*3.1+vWPos.z*2.7+uVoWatT*3.2)*0.09;\n' +
        '    shoreFoam=(1.0-smoothstep(0.08,0.52+foamWave,depth))*clamp(gN.y,0.0,1.0)*detailLod;\n' +
        '  }\n' +
        '  float foamMask=clamp(shoreFoam*0.52+wkFoam*0.76+exclFoam*0.72,0.0,0.94);\n' +
        '  vec3 foamCol=vec3(0.86,0.93,0.97)*min(indirectLit+uVoWatSunCol*shMask*0.55,vec3(1.08));\n' +
        '  col=mix(col,foamCol,foamMask);\n' +
        '  float depthAlpha=mix(0.32,0.92,1.0-exp(-optDepth*0.36));\n' +
        '  float slwAlpha=clamp(depthAlpha+fres*0.28+foamMask*0.32,0.32,0.96);\n' +
        '  outgoingLight=col;\n' +
        '  diffuseColor.a=mix(1.0,slwAlpha,uVoWatTrans);\n' +
        '}\n' +
        'gl_FragColor = vec4( outgoingLight, diffuseColor.a );'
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

/* Push a sheared/tilted box into cutJ (used for 3D tilted wall torches). */
function _voEmitTiltedBox(b, cx, y0, cz, hw, h, sx, sz, uTop, uSide, shTop, shSide) {
  const p = b.p, n = b.n, u = b.u, c = b.c, ix = b.ix, g = b.vg;
  const x0b = cx - hw, x1b = cx + hw, z0b = cz - hw, z1b = cz + hw;
  const x0t = x0b + sx, x1t = x1b + sx, z0t = z0b + sz, z1t = z1b + sz;
  const y1 = y0 + h;
  const quad = (ax, ay, az, bx, by, bz, dx, dy, dz, ex, ey, ez, nx, ny, nz, U, br) => {
    const s = b.vc;
    p.push(ax, ay, az, bx, by, bz, dx, dy, dz, ex, ey, ez);
    for (let i = 0; i < 4; i++) { n.push(nx, ny, nz); c.push(br, br, br); if (g) g.push(0); }
    u.push(U[0], U[1], U[2], U[1], U[2], U[3], U[0], U[3]);
    ix.push(s, s + 1, s + 2, s, s + 2, s + 3);
    b.vc = s + 4;
  };
  const sB = shSide * 0.85, sZ = shSide * 0.9;
  quad(x0t, y1, z1t, x1t, y1, z1t, x1t, y1, z0t, x0t, y1, z0t, 0, 1, 0, uTop, shTop);
  quad(x0b, y0, z0b, x1b, y0, z0b, x1b, y0, z1b, x0b, y0, z1b, 0, -1, 0, uTop, shSide * 0.65);
  quad(x0b, y0, z1b, x1b, y0, z1b, x1t, y1, z1t, x0t, y1, z1t, 0, 0, 1, uSide, sZ);
  quad(x1b, y0, z0b, x0b, y0, z0b, x0t, y1, z0t, x1t, y1, z0t, 0, 0, -1, uSide, sZ);
  quad(x1b, y0, z1b, x1b, y0, z0b, x1t, y1, z0t, x1t, y1, z1t, 1, 0, 0, uSide, sB);
  quad(x0b, y0, z0b, x0b, y0, z1b, x0t, y1, z1t, x0t, y1, z0t, -1, 0, 0, uSide, sB);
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
  if (id === B.TORCH || d.wt) {
    // Solid chunky 3D torch post (wood tile) + glowing amber flame cap (floor & tilted wall variants)!
    const woodDef = (typeof DEFS !== 'undefined') && (DEFS[B.PLANK_O] || DEFS[B.LOG_O]);
    const fireDef = (typeof DEFS !== 'undefined') && (DEFS[B.GLOWSTONE] || DEFS[B.LAVA]);
    const uWood = (woodDef && woodDef._t) ? tileUV(woodDef._t.side) : uSide;
    const uFire = (fireDef && fireDef._t) ? tileUV(fireDef._t.top) : uTop;
    if (d.wt) {
      const nx = d.wt[0], nz = d.wt[1];
      const bx = lx + 0.5 - nx * 0.44, bz = lz + 0.5 - nz * 0.44;
      const sx = nx * 0.18, sz = nz * 0.18;
      _voEmitTiltedBox(cutJ, bx, y + 0.20, bz, 0.045, 0.38, sx, sz, uWood, uWood, 0.92, 0.78);
      _voEmitTiltedBox(cutJ, bx + sx, y + 0.58, bz + sz, 0.054, 0.105, nx * 0.045, nz * 0.045, uFire, uFire, 1.0, 1.0);
    } else {
      _voEmitBox(cutJ, lx + 0.455, y, lz + 0.455, lx + 0.545, y + 0.414, lz + 0.545, uWood, uWood, 0.92, 0.78, 0);
      _voEmitBox(cutJ, lx + 0.446, y + 0.414, lz + 0.446, lx + 0.554, y + 0.522, lz + 0.554, uFire, uFire, 1.0, 1.0, 0);
    }
    return true;
  }
  return false;
}

/* ---- Per-tile 1024x1024 Tangent-Space Normal + Gloss Atlas (RGBA = Nx, Ny, Nz, Gloss) ----
   Generates a tile-wrapped 3x3 Sobel normal map for every 32x32 tile in atlasCanvas with
   material-aware relief strength and per-pixel specular gloss in the alpha channel. */
function _voTileNormProfile(name) {
  const k = String(name || '').toLowerCase();
  if (/glass|ice|mirror|screen/.test(k)) return { str: 1.15, gloss: 0.78, hiBoost: 0.18 };
  if (/ore|gold|diam|iron|alloy|lamp|glow|core|ench|comp|rig|cas|sequin|tesla|burner/.test(k)) return { str: 2.85, gloss: 0.56, hiBoost: 0.34 };
  if (/stone|cobble|brick|obsid|bed|nether|aether|bunk|plank|log|wood|craft|furn|chest|door|rail|spaw|tnt|deck|tramp|shelf|jar|easel|juke|rec/.test(k)) return { str: 2.75, gloss: 0.18, hiBoost: 0.14 };
  if (/water|lava|portal|soup|scum/.test(k)) return { str: 1.4, gloss: 0.48, hiBoost: 0.22 };
  if (/grass|dirt|sand|gravel|clay|snow|leaf|leaves|wool|felt|carpet|foam|flower|rose|dand|tulip|corn|allium|lily|marigold|edel|lav|cact|tall|moss|stuff/.test(k)) return { str: 1.95, gloss: 0.08, hiBoost: 0.08 };
  return { str: 2.2, gloss: 0.16, hiBoost: 0.12 };
}

function voBuildAtlasNormals(srcCanvas) {
  if (typeof voEnsureNormUniforms === 'function') voEnsureNormUniforms();
  if (!srcCanvas || typeof document === 'undefined' || typeof THREE === 'undefined' || !THREE.CanvasTexture) return null;
  const W = srcCanvas.width | 0, H = srcCanvas.height | 0;
  if (W <= 0 || H <= 0) return null;
  const sctx = srcCanvas.getContext && srcCanvas.getContext('2d');
  if (!sctx || typeof sctx.getImageData !== 'function') return null;
  const src = sctx.getImageData(0, 0, W, H).data;

  const ncv = document.createElement('canvas');
  ncv.width = W; ncv.height = H;
  const nctx = ncv.getContext && ncv.getContext('2d');
  if (!nctx) return null;
  const outImg = (typeof nctx.createImageData === 'function' && nctx.createImageData(W, H))
    || (typeof nctx.getImageData === 'function' && nctx.getImageData(0, 0, W, H))
    || { width: W, height: H, data: new Uint8ClampedArray(W * H * 4) };
  if (!outImg || !outImg.data) return null;
  const out = outImg.data;

  const tpx = typeof TPX === 'number' ? TPX : 32;
  const cols = Math.max(1, (W / tpx) | 0);
  const rows = Math.max(1, (H / tpx) | 0);

  /* Reverse map tile index -> tile name from Tl for material-aware relief/gloss */
  const idxToName = Object.create(null);
  if (typeof Tl !== 'undefined' && Tl) {
    for (const k in Tl) idxToName[Tl[k]] = k;
  }

  const hTile = new Float32Array(tpx * tpx);
  const aTile = new Float32Array(tpx * tpx);

  for (let ty = 0; ty < rows; ty++) {
    for (let tx = 0; tx < cols; tx++) {
      const ti = ty * cols + tx;
      const ox = tx * tpx, oy = ty * tpx;
      let hasPx = false;
      for (let y = 0; y < tpx; y++) {
        for (let x = 0; x < tpx; x++) {
          const si = ((oy + y) * W + (ox + x)) * 4;
          const a = src[si + 3] / 255;
          aTile[y * tpx + x] = a;
          if (a > 0.05) hasPx = true;
          const lum = (0.299 * src[si] + 0.587 * src[si + 1] + 0.114 * src[si + 2]) / 255;
          /* Alpha-weighted height so cutout edges get crisp micro-bevels */
          hTile[y * tpx + x] = lum * a;
        }
      }
      if (!hasPx) {
        for (let y = 0; y < tpx; y++) {
          for (let x = 0; x < tpx; x++) {
            const di = ((oy + y) * W + (ox + x)) * 4;
            out[di] = 128; out[di + 1] = 128; out[di + 2] = 255; out[di + 3] = 20;
          }
        }
        continue;
      }
      const prof = _voTileNormProfile(idxToName[ti]);
      const str = prof.str;
      const at = (ix, iy) => hTile[(((iy % tpx) + tpx) % tpx) * tpx + (((ix % tpx) + tpx) % tpx)];
      for (let y = 0; y < tpx; y++) {
        for (let x = 0; x < tpx; x++) {
          const tl = at(x - 1, y - 1), tc = at(x, y - 1), tr = at(x + 1, y - 1);
          const ml = at(x - 1, y),                        mr = at(x + 1, y);
          const bl = at(x - 1, y + 1), bc = at(x, y + 1), br = at(x + 1, y + 1);
          const dx = ((tr + 2 * mr + br) - (tl + 2 * ml + bl)) * str;
          const dy = ((bl + 2 * bc + br) - (tl + 2 * tc + tr)) * str;
          /* OpenGL / Three.js tangent-space normal (flipY=true): nx=-dx, ny=+dy, nz=1 */
          const nx = -dx, ny = dy, nz = 1.0;
          const inv = 1 / Math.hypot(nx, ny, nz);
          const h = hTile[y * tpx + x];
          const gloss = Math.min(1, prof.gloss + Math.max(0, h - 0.58) * prof.hiBoost * 2.2);
          const di = ((oy + y) * W + (ox + x)) * 4;
          out[di]     = Math.max(0, Math.min(255, Math.round((nx * inv * 0.5 + 0.5) * 255)));
          out[di + 1] = Math.max(0, Math.min(255, Math.round((ny * inv * 0.5 + 0.5) * 255)));
          out[di + 2] = Math.max(0, Math.min(255, Math.round((nz * inv * 0.5 + 0.5) * 255)));
          out[di + 3] = Math.max(0, Math.min(255, Math.round(gloss * 255)));
        }
      }
    }
  }

  nctx.putImageData(outImg, 0, 0);
  const ntex = new THREE.CanvasTexture(ncv);
  if (THREE.NearestFilter !== undefined) {
    ntex.magFilter = THREE.NearestFilter;
    ntex.minFilter = THREE.NearestFilter;
  }
  ntex.generateMipmaps = false;
  ntex.needsUpdate = true;
  VO._atlasNormCanvas = ncv;
  VO._atlasNormTex = ntex;
  VO.normU.uVoBlockNorm.value = ntex;
  return ntex;
}

/* Enhance world block materials (matOp, matCut, matDec) with per-pixel atlas normal mapping
   + Blinn-Phong sun specular gloss, while preserving greedy meshing, veg sway, and decor fade. */
function voEnhanceBlockMat(mat, mode) {
  if (!mat || typeof mat.onBeforeCompile !== 'function') return mat;
  if (typeof voEnsureNormUniforms === 'function') voEnsureNormUniforms();
  const isOp = mode === 'opaque';
  const isCut = mode === 'cutout';
  const isDec = mode === 'decor';
  mat.userData = mat.userData || {};
  mat.userData._voBlockNorm = mode || 'opaque';
  mat.customProgramCacheKey = () => 'dc_blk_norm_v1_' + (mode || 'op');
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uVoNormOn = VO.normU.uVoNormOn;
    sh.uniforms.uVoNormStr = VO.normU.uVoNormStr;
    sh.uniforms.uVoSunDir = VO.normU.uVoSunDir;
    sh.uniforms.uVoSunCol = VO.normU.uVoSunCol;
    sh.uniforms.uVoBlockNorm = VO.normU.uVoBlockNorm;
    if ((isCut || isDec) && typeof _vegU !== 'undefined') {
      sh.uniforms.uVegT = _vegU.uVegT;
      sh.uniforms.uVegOn = _vegU.uVegOn;
      if (isDec) {
        sh.uniforms.uDecStart = _vegU.uDecStart;
        sh.uniforms.uDecEnd = _vegU.uDecEnd;
      }
    }

    let vHead = 'varying vec3 vVoWN;\nvarying vec3 vVoWP;\n';
    if (isOp) vHead += 'attribute vec2 aTile;\nvarying vec2 vTile;\n';
    if (isCut) vHead += 'attribute float aVeg;\nuniform float uVegT;\nuniform float uVegOn;\n';
    if (isDec) vHead += 'attribute float aVeg;\nuniform float uVegT;\nuniform float uVegOn;\nuniform float uDecStart;\nuniform float uDecEnd;\n';

    let vs = sh.vertexShader;
    if (isCut) {
      vs = vs.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nif(uVegOn>0.5&&aVeg>0.0){vec4 wp=modelMatrix*vec4(transformed,1.0);float vLod=1.0-smoothstep(32.0,64.0,length(cameraPosition-wp.xyz));float sw=sin(uVegT*1.9+wp.x*1.3+wp.z*1.1)*0.048*aVeg*vLod;transformed.x+=sw;transformed.z+=sw*0.6;}'
      );
    } else if (isDec) {
      vs = vs.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvec4 wpDec=modelMatrix*vec4(transformed,1.0);float cDist=length(cameraPosition-wpDec.xyz);float d0=max(uDecStart,24.0);float d1=max(uDecEnd,d0+18.0);float decFade=cDist>d0?(1.0-smoothstep(d0,d1,cDist)):1.0;if(decFade<0.999){transformed.y-=(1.0-decFade)*1.05;}if(uVegOn>0.5&&aVeg>0.0){float vLod=1.0-smoothstep(32.0,64.0,cDist);float sw=sin(uVegT*1.9+wpDec.x*1.3+wpDec.z*1.1)*0.048*aVeg*vLod*decFade;transformed.x+=sw;transformed.z+=sw*0.6;}'
      );
    }
    if (isOp) {
      vs = vs.replace('#include <uv_vertex>', '#include <uv_vertex>\nvTile=aTile;');
    }
    vs = vs.replace(
      '#include <project_vertex>',
      '#include <project_vertex>\n  vec4 voBWP = modelMatrix * vec4(transformed, 1.0);\n  vVoWP = voBWP.xyz;\n  vVoWN = normalize((modelMatrix * vec4(objectNormal, 0.0)).xyz);'
    );
    sh.vertexShader = vHead + vs;

    let fHead =
      'uniform float uVoNormOn;\nuniform float uVoNormStr;\nuniform vec3 uVoSunDir;\nuniform vec3 uVoSunCol;\nuniform sampler2D uVoBlockNorm;\n' +
      'varying vec3 vVoWN;\nvarying vec3 vVoWP;\n' +
      (isOp ? 'varying vec2 vTile;\n' : '');

    let fs = sh.fragmentShader;
    if (isOp) {
      fs = fs.replace(
        '#include <map_fragment>',
        '#ifdef USE_MAP\n' +
        '\tvec2 dcUv = vTile.x > 0.5 ? vec2( floor( vTile.x - 0.5 ) * 0.03125, 1.0 - floor( vTile.y + 0.5 ) * 0.03125 ) + 0.00048828125 + fract( vUv ) * 0.0302734375 : vUv;\n' +
        '\tvec4 texelColor = texture2D( map, dcUv );\n' +
        '\ttexelColor = mapTexelToLinear( texelColor );\n' +
        '\tdiffuseColor *= texelColor;\n' +
        '#endif'
      );
    }
    const uvExpr = isOp ? 'dcUv' : 'vUv';
    const reliefMul = isDec ? '0.26' : (isCut ? '0.32' : '0.42');
    const specMul = isDec ? '0.16' : (isCut ? '0.24' : '0.38');
    const fNorm =
      '#include <dithering_fragment>\n' +
      '#ifdef USE_MAP\n' +
      'if (uVoNormOn > 0.5 && uVoNormStr > 0.01) {\n' +
      '  float voBDist = length(cameraPosition - vVoWP);\n' +
      '  float voBLod = 1.0 - smoothstep(42.0, 92.0, voBDist);\n' +
      '  if (voBLod > 0.01) {\n' +
      '    vec4 voNM = texture2D(uVoBlockNorm, ' + uvExpr + ');\n' +
      '    vec3 voTN = voNM.xyz * 2.0 - 1.0;\n' +
      '    vec3 voWN = normalize(vVoWN);\n' +
      '    vec3 voT;\n' +
      '    vec3 voB;\n' +
      '    if (abs(voWN.y) > 0.72) {\n' +
      '      voT = voWN.y > 0.0 ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0);\n' +
      '      voB = voWN.y > 0.0 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 0.0, 1.0);\n' +
      '    } else {\n' +
      '      voT = normalize(cross(vec3(0.0, 1.0, 0.0), voWN));\n' +
      '      voB = normalize(cross(voWN, voT));\n' +
      '    }\n' +
      '    float voNs = uVoNormStr * voBLod;\n' +
      '    vec3 voWNP = normalize(voWN + (voT * voTN.x + voB * voTN.y) * voNs);\n' +
      '    vec3 voL = normalize(uVoSunDir);\n' +
      '    float voDiff = (dot(voWNP, voL) - dot(voWN, voL)) * ' + reliefMul + ';\n' +
      '    vec3 voV = normalize(cameraPosition - vVoWP);\n' +
      '    vec3 voH = normalize(voL + voV);\n' +
      '    float voGl = voNM.a;\n' +
      '    float voSp = pow(max(dot(voWNP, voH), 0.0), mix(14.0, 42.0, voGl)) * voGl * ' + specMul + ' * voNs * smoothstep(-0.08, 0.28, dot(voWN, voL));\n' +
      '    gl_FragColor.rgb = clamp(gl_FragColor.rgb * (1.0 + voDiff) + uVoSunCol * voSp, 0.0, 1.45);\n' +
      '  }\n' +
      '}\n' +
      '#endif\n';
    if (fs.indexOf('#include <dithering_fragment>') >= 0) {
      fs = fs.replace('#include <dithering_fragment>', fNorm);
    }
    sh.fragmentShader = fHead + fs;
  };
  return mat;
}

function voAtlasMeta() {
  return {
    atlas: typeof ATLAS === 'number' ? ATLAS : 32,
    tpx: typeof TPX === 'number' ? TPX : 32,
    atpx: typeof ATPX === 'number' ? ATPX : 1024,
    avgcol: typeof AVGCOL !== 'undefined' ? AVGCOL : null,
    canvas: typeof atlasCanvas !== 'undefined' ? atlasCanvas : null,
    normalCanvas: VO._atlasNormCanvas || null,
    normalTex: VO._atlasNormTex || null,
  };
}

Object.assign(VOEX, {
  VO_TILE32, voPaintTile32, voAtlasMeta, voWaterWaveH, voEnrichAtlas, voInitAtlasAnim, voTickAtlasAnim, voEnhanceWaterMat, voMeshCustomBlock,
  voBuildAtlasNormals, voEnhanceBlockMat,
});
