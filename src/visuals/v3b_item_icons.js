/* ---- PART 58: v3b_item_icons.js ---- */
/* ===================================================================== */
/* PART 58 (Grand Cartoony Overhaul) — Crisp 48x48 Bold-Outlined         */
/* Cartoony 2D Item Icons for ALL hero, boss, vehicle, utility, food &   */
/* material items (replaces blurry upscaled 16x16 icons in hotbar/inv!). */
/* Uses classic Canvas2D primitives safe on every browser & Node stub.   */
/* ===================================================================== */

function _viCircle(g, cx, cy, r, fill, ink, lw) {
  if (typeof g.arc !== 'function') {
    g.fillStyle = fill; g.fillRect(cx - r, cy - r, r * 2, r * 2); return;
  }
  g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.closePath();
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (ink) { g.strokeStyle = ink; g.lineWidth = lw || 3; g.stroke(); }
}

function _viPoly(g, pts, fill, ink, lw) {
  if (typeof g.beginPath !== 'function' || !pts.length) return;
  g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
  g.closePath();
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (ink) { g.strokeStyle = ink; g.lineWidth = lw || 3; g.stroke(); }
}

function _viRect(g, x, y, w, h, fill, ink, lw) {
  g.fillStyle = fill; g.fillRect(x, y, w, h);
  if (ink && typeof g.strokeRect === 'function') {
    g.strokeStyle = ink; g.lineWidth = lw || 3; g.strokeRect(x, y, w, h);
  }
}

function _viLine(g, x0, y0, x1, y1, col, lw) {
  if (typeof g.beginPath !== 'function') return;
  g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1);
  g.strokeStyle = col; g.lineWidth = lw || 3;
  if (g.lineCap !== undefined) g.lineCap = 'round';
  g.stroke();
}

function _viSparkle(g, x, y, r, col) {
  _viPoly(g, [[x, y - r], [x + r * 0.3, y - r * 0.3], [x + r, y], [x + r * 0.3, y + r * 0.3], [x, y + r], [x - r * 0.3, y + r * 0.3], [x - r, y], [x - r * 0.3, y - r * 0.3]], col || '#fffbe0');
}

function voDrawHeroItemIcon(g, id) {
  if (!g || typeof IT === 'undefined' || !id) return false;
  const ink = '#1a1122';
  const r = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };

  if (id === IT.MG_JAW) {
    _viPoly(g, [[6, 22], [14, 14], [24, 18], [34, 14], [42, 22], [38, 38], [24, 42], [10, 38]], '#2a141c', '#0f0509', 3);
    _viPoly(g, [[12, 28], [24, 34], [36, 28], [34, 36], [24, 39], [14, 36]], '#ff5a1f');
    _viPoly(g, [[12, 26], [15, 10], [19, 24]], '#fff0d2', ink, 2);
    _viPoly(g, [[29, 24], [33, 10], [36, 26]], '#fff0d2', ink, 2);
    _viPoly(g, [[21, 26], [24, 17], [27, 26]], '#ffd74a', ink, 2);
    _viSparkle(g, 35, 12, 4.5, '#ffe866');
    return true;
  }
  if (id === IT.NUKE) {
    _viLine(g, 24, 12, 32, 6, '#8a6842', 3);
    _viSparkle(g, 34, 6, 5.5, '#ffae22');
    _viCircle(g, 24, 28, 14, '#2c2e3a', '#101018', 3);
    r(11, 25, 26, 6, '#ffcc22');
    r(14, 15, 6, 6, '#585c70');
    _viCircle(g, 24, 28, 3.5, '#181822');
    _viRect(g, 18, 11, 12, 6, '#555866', '#101018', 2.5);
    return true;
  }
  if (id === IT.BALL || id === IT.BALLF) {
    _viRect(g, 16, 6, 16, 8, '#c2884c', '#3d2410', 2.5);
    _viPoly(g, [[13, 14], [35, 14], [37, 20], [37, 38], [33, 42], [15, 42], [11, 38], [11, 20]], id === IT.BALLF ? '#a8f2ff' : '#d2f7ff', '#25526c', 3);
    r(15, 19, 4, 17, '#ffffff');
    if (id === IT.BALLF) {
      _viCircle(g, 24, 30, 8, '#ff77aa', '#5e1a36', 2);
      _viCircle(g, 21, 28, 1.8, '#14111c');
      _viCircle(g, 27, 28, 1.8, '#14111c');
      _viSparkle(g, 32, 20, 4, '#fff4a0');
    }
    return true;
  }
  if (id === IT.BUCKET || id === IT.BUCKET_W || id === IT.BUCKET_L) {
    if (typeof g.arc === 'function') {
      g.beginPath(); g.arc(24, 17, 12, Math.PI, 0);
      g.strokeStyle = '#485060'; g.lineWidth = 3.5; g.stroke();
    }
    _viPoly(g, [[10, 17], [38, 17], [33, 41], [15, 41]], '#b6bed0', '#232836', 3);
    r(16, 20, 5, 18, '#e8eefc');
    r(29, 20, 4, 18, '#7d869c');
    if (id === IT.BUCKET_W) {
      _viPoly(g, [[11, 17], [37, 17], [35, 22], [13, 22]], '#2cb8ff', '#165a8a', 2);
      r(16, 17, 8, 3, '#b8f2ff');
    } else if (id === IT.BUCKET_L) {
      _viPoly(g, [[11, 17], [37, 17], [35, 23], [13, 23]], '#ff5a1f', '#8a1e0a', 2);
      r(16, 18, 9, 3, '#ffe066');
      _viCircle(g, 30, 16, 3, '#ffd74a', '#a82a0a', 1.5);
    } else {
      _viPoly(g, [[11, 17], [37, 17], [35, 21], [13, 21]], '#5a6274', '#232836', 2);
    }
    return true;
  }
  if (id === IT.COMPASS || id === IT.PCOMPASS) {
    const rim = id === IT.PCOMPASS ? '#ffc83a' : '#cfd6e4';
    _viCircle(g, 24, 25, 16, rim, ink, 3);
    _viCircle(g, 24, 25, 11.5, '#fff8e8', '#524838', 2);
    _viPoly(g, [[24, 14], [28, 25], [20, 25]], id === IT.PCOMPASS ? '#22d8ff' : '#ff2e48', ink, 1.5);
    _viPoly(g, [[24, 36], [28, 25], [20, 25]], '#62687a', ink, 1.5);
    _viCircle(g, 24, 25, 2.5, '#1a1a22');
    _viRect(g, 20, 5, 8, 5, rim, ink, 2);
    return true;
  }
  if (id === IT.GRENADE) {
    _viRect(g, 20, 8, 8, 8, '#5a6070', ink, 2.5);
    _viCircle(g, 32, 12, 4.5, null, '#ffd74a', 2.5);
    _viCircle(g, 23, 28, 13, '#4c7c3e', '#1a2e16', 3);
    _viLine(g, 11, 24, 35, 24, '#2a4822', 2);
    _viLine(g, 11, 32, 35, 32, '#2a4822', 2);
    _viLine(g, 23, 16, 23, 40, '#2a4822', 2);
    r(16, 20, 4, 7, '#7ec262');
    return true;
  }
  if (id === IT.ROD || id === IT.ROD_R) {
    const rev = id === IT.ROD_R;
    _viLine(g, 8, 40, 34, 10, rev ? '#7c3ae8' : '#9c6634', 6);
    _viLine(g, 8, 40, 34, 10, rev ? '#c28aff' : '#d8a86a', 2.5);
    _viCircle(g, 16, 33, 5.5, rev ? '#ffd74a' : '#d8dce8', ink, 2.5);
    _viLine(g, 34, 10, 37, 29, rev ? '#45e8ff' : '#e8f4ff', 2);
    _viCircle(g, 37, 32, 5, rev ? '#45e8ff' : '#ff3b32', ink, 2);
    r(33, 32, 8, 4, rev ? '#ffe066' : '#ffffff');
    return true;
  }
  if (id === IT.POPCORN) {
    for (const [px, py, rad] of [[16, 15, 6], [24, 11, 7], [32, 15, 6], [20, 18, 5.5], [28, 18, 5.5]]) {
      _viCircle(g, px, py, rad, '#ffe875', '#9c7216', 2);
    }
    _viPoly(g, [[11, 19], [37, 19], [33, 42], [15, 42]], '#d83232', '#3a0c0c', 3);
    _viPoly(g, [[19, 19], [29, 19], [27, 41], [21, 41]], '#fff8f0');
    return true;
  }
  if (id === IT.M8BALL) {
    _viCircle(g, 24, 24, 15, '#2ec4ff', '#10344e', 3);
    _viCircle(g, 21, 20, 10, '#6ceeff');
    _viCircle(g, 24, 24, 6, '#ffe866', '#8a5a0c', 2);
    _viLine(g, 8, 30, 40, 18, '#ffd74a', 3);
    _viSparkle(g, 16, 14, 4.5, '#ffffff');
    return true;
  }
  if (id === IT.DSCALE) {
    _viPoly(g, [[24, 6], [38, 18], [34, 38], [24, 43], [14, 38], [10, 18]], '#8b28c4', '#260c38', 3);
    _viPoly(g, [[24, 10], [32, 19], [28, 35], [24, 38]], '#ff4fd8');
    _viLine(g, 24, 10, 24, 38, '#3b1256', 2.5);
    _viSparkle(g, 18, 17, 4, '#ffd4ff');
    return true;
  }
  if (id === IT.CRYSTAL) {
    _viPoly(g, [[24, 5], [32, 18], [29, 41], [19, 41], [16, 18]], '#9b4dff', '#221038', 3);
    _viPoly(g, [[14, 16], [20, 24], [19, 40], [10, 38]], '#45e2ff', '#123044', 2.5);
    _viPoly(g, [[34, 18], [39, 38], [29, 40], [28, 25]], '#ff4fd8', '#38122c', 2.5);
    _viSparkle(g, 24, 15, 4.5, '#fffbe8');
    return true;
  }
  if (id === IT.FIGURINE) {
    _viRect(g, 12, 36, 24, 7, '#6b4222', '#26140a', 2.5);
    _viRect(g, 18, 20, 12, 16, '#ffd74a', '#4a3208', 2.5);
    _viCircle(g, 24, 14, 7, '#ffe875', '#4a3208', 2.5);
    _viSparkle(g, 33, 12, 4, '#ffffff');
    return true;
  }
  if (id === IT.DEGG || id === IT.VEGG) {
    const isD = id === IT.DEGG;
    _viPoly(g, [[24, 7], [34, 17], [37, 30], [32, 41], [16, 41], [11, 30], [14, 17]], isD ? '#8f2438' : '#3ad864', ink, 3);
    _viCircle(g, 19, 24, 4, isD ? '#ffae22' : '#d2ff8a');
    _viCircle(g, 29, 31, 3.5, isD ? '#ffae22' : '#d2ff8a');
    _viCircle(g, 25, 16, 2.5, isD ? '#ffe066' : '#ffffff');
    return true;
  }
  if (id === IT.DSPH) {
    _viCircle(g, 24, 24, 15, '#5a1e9c', '#1c0830', 3);
    _viCircle(g, 24, 24, 9, '#ff4fd8');
    _viCircle(g, 24, 24, 4, '#fff4a0');
    return true;
  }
  if (id === IT.DIAMOND) {
    _viPoly(g, [[14, 12], [34, 12], [42, 22], [24, 42], [6, 22]], '#42f0ff', '#0c3442', 3);
    _viPoly(g, [[16, 15], [32, 15], [30, 22], [18, 22]], '#dcfbff');
    _viPoly(g, [[18, 22], [30, 22], [24, 38]], '#1cb2d8');
    _viSparkle(g, 13, 18, 3.5, '#ffffff');
    return true;
  }
  if (id === IT.GOLD || id === IT.IRON || id === IT.BRICKIT) {
    const pal = id === IT.GOLD ? ['#fff08a', '#ffc21a', '#b8760c']
      : (id === IT.IRON ? ['#f2f6ff', '#b8c0d4', '#6b7488'] : ['#e87454', '#b84a32', '#6e2418']);
    _viPoly(g, [[12, 20], [32, 12], [41, 20], [21, 28]], pal[0], ink, 2.5);
    _viPoly(g, [[7, 29], [12, 20], [21, 28], [16, 37]], pal[1], ink, 2.5);
    _viPoly(g, [[21, 28], [41, 20], [36, 31], [16, 37]], pal[2], ink, 2.5);
    return true;
  }
  if (id === IT.COAL) {
    _viPoly(g, [[12, 18], [24, 10], [37, 17], [39, 31], [27, 40], [12, 34]], '#32343e', '#0e0f14', 3);
    _viPoly(g, [[17, 19], [24, 14], [30, 19], [23, 25]], '#585c6e');
    return true;
  }
  if (id === IT.STICK) {
    _viLine(g, 12, 38, 36, 10, '#3a2210', 9);
    _viLine(g, 12, 38, 36, 10, '#a8723e', 5);
    _viLine(g, 14, 34, 34, 12, '#d29e62', 2);
    return true;
  }
  if (id === IT.ARROW) {
    _viLine(g, 10, 38, 35, 13, '#3a2210', 7);
    _viLine(g, 10, 38, 35, 13, '#a8723e', 3.5);
    _viPoly(g, [[39, 9], [27, 12], [36, 21]], '#dce2ee', ink, 2.5);
    _viPoly(g, [[8, 40], [10, 30], [16, 36]], '#fff8f0', ink, 1.5);
    _viPoly(g, [[8, 40], [18, 38], [12, 32]], '#e8f4ff', ink, 1.5);
    return true;
  }
  if (id === IT.APPLE) {
    _viLine(g, 24, 14, 27, 6, '#5c3818', 3.5);
    _viPoly(g, [[26, 11], [36, 6], [35, 14]], '#4ad64a', '#1b4a1e', 2);
    _viCircle(g, 24, 27, 13.5, '#e82e36', '#4a0c10', 3);
    _viCircle(g, 19, 22, 4, '#ff9aa0');
    return true;
  }
  if (id === IT.PORK || id === IT.PORK_C || id === IT.BEEF || id === IT.STEAK || id === IT.FLESH) {
    const col = id === IT.PORK ? '#ff9eb0' : (id === IT.PORK_C ? '#d88248'
      : (id === IT.BEEF ? '#c82e38' : (id === IT.STEAK ? '#7d4426' : '#8a9c3e')));
    const rim = id === IT.PORK || id === IT.BEEF ? '#fff0ec' : (id === IT.FLESH ? '#523028' : '#b8824c');
    _viPoly(g, [[9, 26], [16, 14], [32, 14], [39, 24], [34, 38], [16, 38]], col, ink, 3);
    _viCircle(g, 29, 24, 4.5, rim);
    return true;
  }
  if (id === IT.FISH || id === IT.FISH_C) {
    const c = id === IT.FISH_C ? '#d8883c' : '#4ec4ff';
    _viPoly(g, [[6, 24], [15, 15], [15, 33]], c, ink, 2.5);
    _viPoly(g, [[12, 24], [24, 13], [40, 24], [24, 35]], c, ink, 3);
    _viCircle(g, 32, 22, 2.5, '#121218');
    return true;
  }
  if (id === IT.GUNPOWDER || id === IT.CLAYBALL) {
    const c = id === IT.GUNPOWDER ? '#484a56' : '#96a6c0';
    _viPoly(g, [[10, 36], [17, 18], [24, 14], [32, 20], [38, 36]], c, ink, 3);
    if (id === IT.GUNPOWDER) { r(19, 22, 3, 3, '#989cb0'); r(28, 28, 3, 3, '#22242e'); }
    else _viCircle(g, 20, 22, 3.5, '#cbd6e8');
    return true;
  }
  if (id === IT.STRING) {
    _viCircle(g, 24, 24, 13, null, ink, 7);
    _viCircle(g, 24, 24, 13, null, '#f2f4ff', 4);
    _viCircle(g, 24, 24, 7, null, '#cfd6e4', 2.5);
    _viLine(g, 32, 32, 41, 40, '#f2f4ff', 3);
    return true;
  }
  if (id === IT.BULLET) {
    _viRect(g, 19, 22, 10, 18, '#e8a82e', ink, 2.5);
    _viPoly(g, [[19, 22], [24, 8], [29, 22]], '#cfd6e4', ink, 2.5);
    return true;
  }
  if (id === IT.SHELL) {
    _viRect(g, 18, 12, 12, 20, '#d82e32', ink, 2.5);
    _viRect(g, 18, 32, 12, 8, '#f0ba2e', ink, 2.5);
    return true;
  }
  if (id === IT.CAR) {
    _viPoly(g, [[6, 26], [12, 16], [30, 16], [38, 26], [42, 28], [42, 35], [6, 35]], '#e83b32', ink, 3);
    _viRect(g, 15, 19, 13, 7, '#9ce2ff', ink, 1.5);
    _viCircle(g, 14, 36, 5.5, '#1e1e26', '#ffffff', 1.5);
    _viCircle(g, 34, 36, 5.5, '#1e1e26', '#ffffff', 1.5);
    return true;
  }
  if (id === IT.BOAT) {
    _viPoly(g, [[6, 24], [42, 24], [36, 36], [12, 36]], '#a86e3c', '#2b160a', 3);
    _viLine(g, 18, 26, 26, 14, '#e0b072', 3);
    return true;
  }
  if (id === IT.CART) {
    _viRect(g, 8, 18, 32, 15, '#565c6e', ink, 3);
    r(7, 17, 34, 4, '#ffc82e');
    _viCircle(g, 15, 36, 4.5, '#242632', '#9aa2b4', 1.5);
    _viCircle(g, 33, 36, 4.5, '#242632', '#9aa2b4', 1.5);
    return true;
  }
  if (id === IT.PLANE) {
    _viPoly(g, [[6, 26], [24, 20], [42, 22], [38, 28], [16, 30]], '#fff4d8', ink, 2.5);
    _viPoly(g, [[18, 22], [28, 10], [32, 12], [24, 24]], '#e03a32', ink, 2);
    _viPoly(g, [[6, 26], [12, 16], [16, 24]], '#e03a32', ink, 2);
    return true;
  }
  if (id === IT.SKATE) {
    _viLine(g, 7, 29, 41, 21, ink, 11);
    _viLine(g, 7, 29, 41, 21, '#ff4842', 6.5);
    _viCircle(g, 15, 34, 4.5, '#ffd74a', ink, 2);
    _viCircle(g, 33, 29, 4.5, '#ffd74a', ink, 2);
    return true;
  }
  if (id === IT.DOOR) {
    _viRect(g, 12, 6, 24, 36, '#9c6634', '#2e1a0c', 3);
    _viRect(g, 16, 10, 16, 12, '#7c4c24');
    _viRect(g, 16, 26, 16, 12, '#7c4c24');
    _viCircle(g, 30, 25, 2.8, '#ffd74a', ink, 1.5);
    return true;
  }
  if (id === IT.WHEEL) {
    _viCircle(g, 24, 24, 15, '#1e2028', '#0a0a0f', 3);
    _viCircle(g, 24, 24, 7.5, '#e0e6f4', '#3c4050', 2);
    return true;
  }
  return false;
}

Object.assign(VOEX, { voDrawHeroItemIcon });
