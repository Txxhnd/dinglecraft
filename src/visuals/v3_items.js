/* ---- PART 58: v3_items.js ---- */
/* ===================================================================== */
/* PART 58 (Grand Cartoony Overhaul) — Phase 4: Every Item, Tool, Weapon,*/
/* Hero 3D Model (Malgorath's Jaw, Nuke, Critter Jars, Buckets, Compass, */
/* Grenade, Fishing Rod, Popcorn, Fortune Orb, Figurine), 3D Comic Icons */
/* (wires draw3DIcon + non-cube block icons + enchant glint), 3D Empty   */
/* Hand, 3D Extruded World Drops + Rarity Beams, Cartoony Vehicles &     */
/* 3D Feathered Arrows.                                                  */
/* ===================================================================== */

function _voIPart(par, w, h, d, col, x, y, z, opts) {
  const o = opts || {};
  const geo = o.sphere ? voUnitSphere() : voUnitBox();
  const m = o.emissiveOnly
    ? voEmissive(col, o.emissiveIntensity !== undefined ? o.emissiveIntensity : 1)
    : voMat(col, {
        unique: !!o.unique,
        transparent: !!o.transparent,
        opacity: o.opacity,
        depthWrite: o.depthWrite,
        emissive: o.emissive,
        emissiveIntensity: o.emissiveIntensity,
        toon: o.toon,
        norm: o.norm !== undefined ? o.norm : 'metal',
      });
  if (o.mats && !o.emissiveOnly) o.mats.push(m);
  const mesh = new THREE.Mesh(geo, m);
  mesh.scale.set(w, h, d);
  mesh.position.set(x || 0, y || 0, z || 0);
  if (o.rx) mesh.rotation.x = o.rx;
  if (o.ry) mesh.rotation.y = o.ry;
  if (o.rz) mesh.rotation.z = o.rz;
  if (o.name) mesh.name = o.name;
  if (o.outline && o.outline > 0) voAddOutline(mesh, o.outline, o.ink !== undefined ? o.ink : 0x16111e);
  par.add(mesh);
  return mesh;
}

/* ---- 1. BESPOKE HERO 3D ITEM MODELS (shared by hand, drop & 3P!) ---- */
function voHeroItemMesh(id, sc, st) {
  const s = sc !== undefined ? sc : 1;
  const g = new THREE.Group();
  let hit = false;

  if (typeof IT !== 'undefined' && id === IT.MG_JAW) {
    if (typeof voBlenderItemMesh === 'function') {
      const bm = voBlenderItemMesh('mg_jaw', s);
      if (bm) { bm.rotation.set(0.25, -0.35, 0.15); return bm; }
    }
    // Malgorath's Jaw: sculpted obsidian mandible + glowing molten veins + jagged ivory fangs!
    hit = true;
    _voIPart(g, 0.38, 0.14, 0.28, 0x26141a, 0, 0.04, 0, { outline: 0.06, ink: 0x0e0609 });
    _voIPart(g, 0.32, 0.06, 0.06, 0xff5a1f, 0, 0.04, 0.14, { emissiveOnly: true });
    for (const sx of [-0.14, 0.14]) {
      _voIPart(g, 0.1, 0.12, 0.34, 0x2e1720, sx, 0.04, -0.14, { outline: 0.05 });
      _voIPart(g, 0.06, 0.18, 0.06, 0xfff0d2, sx * 0.9, 0.16, -0.22, { rx: 0.2, outline: 0.05 });
      _voIPart(g, 0.05, 0.12, 0.05, 0xfff0d2, sx * 0.9, 0.13, -0.06, { outline: 0 });
    }
    _voIPart(g, 0.14, 0.08, 0.14, 0xffbe2e, 0, 0.08, -0.18, { emissiveOnly: true });
    g.rotation.set(0.25, -0.35, 0.15);
  } else if (typeof IT !== 'undefined' && (id === IT.NUKE)) {
    if (typeof voBlenderItemMesh === 'function') { const bm = voBlenderItemMesh('nuke', s); if (bm) return bm; }
    // The Big Dingle: chunky striped iron bomb + glowing trefoil band + blazing fuse!
    hit = true;
    _voIPart(g, 0.3, 0.3, 0.3, 0x2c2e3a, 0, 0, 0, { sphere: true, outline: 0.06 });
    _voIPart(g, 0.33, 0.08, 0.33, 0xffcc22, 0, 0, 0, { emissiveOnly: true });
    _voIPart(g, 0.08, 0.1, 0.08, 0x555866, 0, 0.18, 0);
    _voIPart(g, 0.08, 0.08, 0.08, 0xff6b22, 0, 0.26, 0, { emissiveOnly: true, sphere: true });
  } else if (typeof IT !== 'undefined' && (id === IT.BALL || id === IT.BALLF)) {
    if (typeof voBlenderItemMesh === 'function') {
      const bm = voBlenderItemMesh(id === IT.BALLF ? 'jar_f' : 'jar_e', s);
      if (bm) return bm;
    }
    // Critter Jar: translucent glass jar + cork stopper + tiny glowing critter silhouette when full!
    hit = true;
    _voIPart(g, 0.24, 0.3, 0.24, 0xcff4ff, 0, 0, 0, { transparent: true, opacity: 0.45, depthWrite: false, outline: 0.04, ink: 0x3b6e88 });
    _voIPart(g, 0.16, 0.08, 0.16, 0xb88652, 0, 0.19, 0, { outline: 0.04 });
    if (id === IT.BALLF) {
      const col = (st && st.mob && typeof MOBT !== 'undefined' && MOBT[st.mob.t]) ? MOBT[st.mob.t].body : 0xff77aa;
      _voIPart(g, 0.12, 0.12, 0.12, col, 0, -0.02, 0, { emissiveOnly: true });
      _voIPart(g, 0.03, 0.03, 0.03, 0x111118, -0.03, 0, 0.065, { emissiveOnly: true });
      _voIPart(g, 0.03, 0.03, 0.03, 0x111118, 0.03, 0, 0.065, { emissiveOnly: true });
    }
  } else if (typeof IT !== 'undefined' && (id === IT.BUCKET || id === IT.BUCKET_W || id === IT.BUCKET_L)) {
    if (typeof voBlenderItemMesh === 'function') {
      const bk = id === IT.BUCKET_W ? 'bucket_w' : (id === IT.BUCKET_L ? 'bucket_l' : 'bucket');
      const bm = voBlenderItemMesh(bk, s);
      if (bm) return bm;
    }
    // 3D Bucket with translucent water or glowing molten lava!
    hit = true;
    _voIPart(g, 0.24, 0.24, 0.24, 0xc8ccd8, 0, -0.02, 0, { outline: 0.05 });
    _voIPart(g, 0.28, 0.05, 0.28, 0x9aa0b0, 0, 0.1, 0, { outline: 0.04 });
    if (id === IT.BUCKET_W) _voIPart(g, 0.21, 0.05, 0.21, 0x38a6ff, 0, 0.09, 0, { emissiveOnly: true });
    else if (id === IT.BUCKET_L) _voIPart(g, 0.21, 0.06, 0.21, 0xff621a, 0, 0.095, 0, { emissiveOnly: true });
  } else if (typeof IT !== 'undefined' && (id === IT.COMPASS || id === IT.PCOMPASS)) {
    if (typeof voBlenderItemMesh === 'function') { const bm = voBlenderItemMesh('compass', s); if (bm) { bm.rotation.x = 0.85; return bm; } }
    // 3D brass/iron compass with glowing red needle!
    hit = true;
    _voIPart(g, 0.28, 0.08, 0.28, id === IT.PCOMPASS ? 0xffcc4d : 0xd8dce8, 0, 0, 0, { outline: 0.05 });
    _voIPart(g, 0.22, 0.09, 0.22, 0xfff8e8, 0, 0.01, 0);
    const needle = _voIPart(g, 0.04, 0.04, 0.18, 0xff2b48, 0, 0.065, -0.02, { emissiveOnly: true, name: 'vo_needle' });
    needle.rotation.y = 0.5;
    g.rotation.x = 0.85;
  } else if (typeof IT !== 'undefined' && id === IT.GRENADE) {
    if (typeof voBlenderItemMesh === 'function') { const bm = voBlenderItemMesh('grenade', s); if (bm) return bm; }
    hit = true;
    _voIPart(g, 0.2, 0.24, 0.2, 0x4c7c3e, 0, 0, 0, { sphere: true, outline: 0.06 });
    _voIPart(g, 0.08, 0.08, 0.08, 0x555866, 0, 0.14, 0);
    _voIPart(g, 0.09, 0.09, 0.03, 0xffd74a, 0.08, 0.14, 0, { emissiveOnly: true });
  } else if (typeof IT !== 'undefined' && (id === IT.ROD || id === IT.ROD_R)) {
    if (typeof voBlenderItemMesh === 'function') {
      const bm = voBlenderItemMesh(id === IT.ROD_R ? 'rod_r' : 'rod', s * 1.35);
      if (bm) return bm;
    }
    hit = true;
    _voIPart(g, 0.04, 0.62, 0.04, id === IT.ROD_R ? 0xb855ff : 0x9c6634, 0, 0.12, -0.08, { rx: -0.65, outline: 0.04 });
    _voIPart(g, 0.1, 0.1, 0.08, 0xd8dce8, 0, -0.05, 0.04, { outline: 0.04 });
    _voIPart(g, 0.02, 0.26, 0.02, 0xeeffff, 0, 0.24, -0.34, { emissiveOnly: true });
  } else if (typeof IT !== 'undefined' && id === IT.POPCORN) {
    if (typeof voBlenderItemMesh === 'function') { const bm = voBlenderItemMesh('popcorn', s); if (bm) return bm; }
    hit = true;
    _voIPart(g, 0.24, 0.26, 0.24, 0xd83232, 0, -0.02, 0, { outline: 0.05 });
    for (const sx of [-0.06, 0.06]) _voIPart(g, 0.05, 0.27, 0.25, 0xffffff, sx, -0.02, 0);
    for (let i = 0; i < 4; i++) _voIPart(g, 0.1, 0.1, 0.1, 0xffe875, (i % 2 ? -0.05 : 0.05), 0.14, (i < 2 ? -0.05 : 0.05), { sphere: true, outline: 0 });
  } else if (typeof IT !== 'undefined' && id === IT.M8BALL) {
    if (typeof voBlenderItemMesh === 'function') { const bm = voBlenderItemMesh('orb', s); if (bm) return bm; }
    hit = true;
    _voIPart(g, 0.26, 0.26, 0.26, 0x4ae8ff, 0, 0, 0, { sphere: true, transparent: true, opacity: 0.65, emissive: 0x2ec4ff, emissiveIntensity: 0.7 });
    _voIPart(g, 0.13, 0.13, 0.13, 0xffe866, 0, 0, 0, { sphere: true, emissiveOnly: true });
    _voIPart(g, 0.34, 0.03, 0.34, 0xffd74a, 0, 0, 0, { emissiveOnly: true, rz: 0.35 });
  } else if (typeof IT !== 'undefined' && id === IT.APPLE && typeof voBlenderItemMesh === 'function') {
    const bm = voBlenderItemMesh('apple', s); if (bm) return bm;
  } else if (typeof IT !== 'undefined' && id === IT.DIAMOND && typeof voBlenderItemMesh === 'function') {
    const bm = voBlenderItemMesh('diamond', s); if (bm) return bm;
  } else if (typeof IT !== 'undefined' && id === IT.GOLD && typeof voBlenderItemMesh === 'function') {
    const bm = voBlenderItemMesh('ingot_g', s); if (bm) return bm;
  } else if (typeof IT !== 'undefined' && id === IT.IRON && typeof voBlenderItemMesh === 'function') {
    const bm = voBlenderItemMesh('ingot_i', s); if (bm) return bm;
  } else if (typeof IT !== 'undefined' && id === IT.DSCALE && typeof voBlenderItemMesh === 'function') {
    const bm = voBlenderItemMesh('dscale', s); if (bm) return bm;
  } else if (typeof IT !== 'undefined' && id === IT.CRYSTAL && typeof voBlenderItemMesh === 'function') {
    const bm = voBlenderItemMesh('crystal', s); if (bm) return bm;
  } else if (typeof IT !== 'undefined' && id === IT.ARROW && typeof voBlenderItemMesh === 'function') {
    const bm = voBlenderItemMesh('arrow', s * 0.65); if (bm) return bm;
  } else if (typeof IT !== 'undefined' && (id === IT.PORK || id === IT.PORK_C || id === IT.BEEF || id === IT.STEAK || id === IT.FLESH) && typeof voBlenderItemMesh === 'function') {
    const mc = id === IT.PORK ? 0xff9eb0 : (id === IT.PORK_C ? 0xd88248 : (id === IT.BEEF ? 0xc82e38 : (id === IT.STEAK ? 0x7d4426 : 0x8a9c3e)));
    const bm = voBlenderItemMesh('meat', s, mc); if (bm) return bm;
  } else if (typeof IT !== 'undefined' && (id === IT.FISH || id === IT.FISH_C) && typeof voBlenderItemMesh === 'function') {
    const bm = voBlenderItemMesh('fish', s, id === IT.FISH_C ? 0xd8883c : 0x4ec4ff); if (bm) return bm;
  } else if (typeof IT !== 'undefined' && (id === IT.DEGG || id === IT.VEGG || (typeof DEFS !== 'undefined' && DEFS[id] && DEFS[id].egg)) && typeof voBlenderItemMesh === 'function') {
    const ec = id === IT.DEGG ? 0x9e243a : (id === IT.VEGG ? 0x3ad864 : ((typeof MOBT !== 'undefined' && DEFS[id] && MOBT[DEFS[id].egg]) ? MOBT[DEFS[id].egg].body : 0x88ccff));
    const bm = voBlenderItemMesh('egg', s, ec); if (bm) return bm;
  } else if (typeof IT !== 'undefined' && typeof voBlenderItemMesh === 'function') {
    const t1 = id === IT.STICK ? 'stick' : id === IT.COAL ? 'coal' : id === IT.CLAYBALL ? 'clayball'
      : id === IT.BRICKIT ? 'brick' : id === IT.GUNPOWDER ? 'gunpowder' : id === IT.STRING ? 'string'
      : id === IT.BULLET ? 'bullet' : id === IT.SHELL ? 'shell' : id === IT.WHEEL ? 'wheel'
      : id === IT.DOOR ? 'door' : id === IT.FIGURINE ? 'figurine' : id === IT.DSPH ? 'dsph' : null;
    if (t1) { const bm = voBlenderItemMesh(t1, s); if (bm) return bm; }
    // Held/dropped miniature Blender Vehicle items!
    const vk = id === IT.CAR ? ['car', 0.22] : id === IT.BOAT ? ['boat', 0.26] : id === IT.CART ? ['cart', 0.30] : id === IT.PLANE ? ['plane', 0.17] : null;
    if (vk) { const bm = voBlenderItemMesh(vk[0], s * vk[1]); if (bm) return bm; }
    // All Purgatory Craft/Drop Materials & Foods in sculpted Blender 3D!
    const pgm = id === IT.PG_PROGRAMME ? ['pg_programme', 1]
      : id === IT.PG_FELT ? ['pg_cloth', 1, 0x4ca82b]
      : id === IT.PG_FLEECE ? ['pg_cloth', 1, 0xf2a6c1]
      : id === IT.PG_SEQCLOTH ? ['pg_cloth', 1, 0xe87ab0]
      : id === IT.PG_SATIN ? ['pg_cloth', 1, 0xf7c4d8]
      : id === IT.PG_SHAGFUR ? ['pg_cloth', 1, 0x6a4422]
      : id === IT.PG_ROD ? ['pg_rod', 1]
      : (id === IT.PG_PLASTICEYE || id === IT.PG_GOOGLIES) ? ['pg_eye', 1]
      : id === IT.PG_STUFF ? ['pg_stuff', 1, 0xf0eee8]
      : id === IT.PG_FOAMCHUNK ? ['pg_stuff', 1, 0xe4c252]
      : id === IT.PG_FOAMDUST ? ['pg_stuff', 0.85, 0xc86e2c]
      : id === IT.PG_GREASE ? ['pg_grease', 1]
      : id === IT.PG_CARD ? ['pg_card', 1, 0xa87a48]
      : id === IT.PG_LAMINATE ? ['pg_card', 1, 0x7d8c3a]
      : id === IT.PG_HANGER ? ['pg_hanger', 1]
      : id === IT.PG_WIRE ? ['pg_coil', 1, 0xc8ced6]
      : id === IT.PG_COIL ? ['pg_coil', 1, 0xff7a1a]
      : id === IT.PG_COPPER ? ['pg_coil', 1, 0xd8823c]
      : id === IT.PG_SEQUIN ? ['pg_sequin', 1, 0xf2d24a]
      : id === IT.PG_SHARD ? ['pg_sequin', 1, 0xc8daf0]
      : id === IT.PG_KNUCKLE ? ['pg_knuckle', 1]
      : id === IT.PG_PINS ? ['pg_pins', 1]
      : id === IT.PG_DRUMSTICK ? ['pg_drumstick', 1]
      : id === IT.PG_TOMATO ? ['pg_tomato', 1]
      : id === IT.PG_RCHICK ? ['pghen', 0.42]
      : id === IT.PG_FISH ? ['fish', 1, 0x7a9ab0]
      : id === IT.PG_HAM ? ['meat', 1, 0xf29ab8]
      : null;
    if (pgm) { const bm = voBlenderItemMesh(pgm[0], s * pgm[1], pgm[2]); if (bm) return bm; }
  }

  if (!hit) return null;
  g.scale.set(s, s, s);
  g.isT3D = true;
  return g;
}

/* ---- 2. SIMPLIFIED 3D PLAYER HAND (one cohesive Minecraft-style arm along local -Z!) ---- */
function voEmptyHandMesh() {
  const g = new THREE.Group();
  g.name = 'vo_hand';
  const arm = new THREE.Group();
  // One single rotation on the parent arm keeps sleeve, cuff & hand perfectly collinear!
  _voIPart(arm, 0.14, 0.14, 0.34, 0xe88a2e, 0, 0, 0.19, { outline: 0.018, ink: 0x2b150c });
  _voIPart(arm, 0.146, 0.146, 0.045, 0xc46918, 0, 0, 0.0, { outline: 0.012, ink: 0x2b150c });
  _voIPart(arm, 0.136, 0.136, 0.16, 0xf0be92, 0, 0, -0.10, { outline: 0.018, ink: 0x261614 });
  arm.position.set(0.06, -0.06, 0.04);
  arm.rotation.set(0.24, 0.28, -0.08);
  arm.scale.set(1.1, 1.1, 1.1);
  g.add(arm);
  return g;
}

/* ---- 3. 3D VOXEL-EXTRUDED ITEM FALLBACK (eliminates flat 2D sprites!) ---- */
function voExtrudedItemMesh(id, scale, st) {
  const hero = voHeroItemMesh(id, scale ? scale / 0.4 : 1, st);
  if (hero) return hero;
  if (typeof getIcon !== 'function') return null;
  const cv = getIcon(id);
  const geo = voExtrudeCanvas(cv, 'item_' + id, scale || 0.42, 0.055);
  if (!geo) return null;
  const mat = voMat(0xffffff, { unique: !!(st && st.ench), vertexColors: true, toon: true, norm: voNormKindFor(id, 'item') });
  if (st && st.ench) voApplyGlint(mat);
  const m = new THREE.Mesh(geo, mat);
  m.isVO3D = true;
  return m;
}

/* ---- 4. UNIFIED 1ST-PERSON HAND REFRESH & JUICY ANIMATION ---- */
function voRefreshHand(handG, st) {
  if (!handG) return false;
  if (!st) {
    handG.add(voEmptyHandMesh());
    return true;
  }
  const dd = DEFS[st.id];
  if (!dd) return false;
  // Held solid / cross block
  if (!dd.item && dd._t) {
    const m = (dd.cross || dd.wt)
      ? new THREE.Mesh(mkCrossGeo(st.id, 0.56), matCut)
      : new THREE.Mesh(mkCubeGeo(st.id, 0.34), matOp);
    m.rotation.y = Math.PI * 0.22;
    if (typeof B !== 'undefined' && st.id === B.TORCH) {
      m.scale.set(0.9, 0.9, 0.9);
      const fl = _voIPart(m, 0.14, 0.14, 0.14, 0xffaa22, 0, 0.3, 0, { emissiveOnly: true, sphere: true, name: 'vo_tflame' });
      fl.position.set(0, 0.28, 0);
    }
    handG.add(m);
    return true;
  }
  // Guns / bow / skate / subbtn / gadgets -> existing 3D models + enchant glint!
  if (gunIdParts(st.id) || st.id === IT.BOW || st.id === IT.SKATE || st.id === IT.SUBBTN || dd.gadget) {
    const gp = gunIdParts(st.id);
    const VMW = {
      pistol: [0.58, 0.12, -0.13, 0.0], shotgun: [1.05, 0.05, -0.12, -0.02],
      smg: [0.95, 0.05, -0.12, -0.02], sniper: [1.45, 0.06, -0.06, -0.03],
      bow: [0.7, 0.02, -0.2, -0.06], skate: [0.62, 0.06, -0.27, -0.06], subbtn: [0.5, 0.1, -0.19, -0.03],
    };
    const kk = gp ? WPN_KEY[gp.t] : (st.id === IT.BOW ? 'bow' : (st.id === IT.SKATE ? 'skate' : (st.id === IT.SUBBTN ? 'subbtn' : 'gdgt')));
    const cfg = VMW[kk] || [0.55, 0.07, -0.2, -0.04];
    const m = mkWpn3D(st.id, cfg[0]) || (kk === 'subbtn' ? (() => { const q = mkSubBtnMesh(); q.isT3D = true; q.scale.set(cfg[0], cfg[0], cfg[0]); return q; })() : null);
    m.position.set(cfg[1], cfg[2], cfg[3]);
    m.rotation.set(0.02, -0.06, 0.01);
    if (st.ench) m.traverse && m.traverse(n => { if (n.material && !Array.isArray(n.material)) voApplyGlint(n.material); });
    handG.add(m);
    return true;
  }
  if (toolIdParts(st.id)) {
    const m = mkTool3D(st.id, 0.62);
    m.position.set(0.04, -0.28, 0);
    m.rotation.set(-0.5, -0.7, 0.12);
    if (st.ench) m.traverse && m.traverse(n => { if (n.material && !Array.isArray(n.material)) voApplyGlint(n.material); });
    handG.add(m);
    return true;
  }
  // Hero 3D item or chunky voxel-extruded 3D item (ZERO flat 2D sprites!)
  const ext = voExtrudedItemMesh(st.id, 0.42, st);
  if (ext) {
    handG.add(ext);
    return true;
  }
  return false;
}

/* Juicy hand animation (eat chew, torch flicker, compass needle, idle sway). */
function voTickHandExtras(handG, dt) {
  if (!handG || !P) return;
  if (P.eatT && P.eatT > 0) {
    const chew = Math.sin(VO._time * 24) * 0.045;
    handG.position.y += chew - 0.04;
    handG.position.z += 0.06;
    handG.rotation.x += chew * 2.0;
  }
  const ch = handG.children && handG.children[0];
  if (ch && ch.getObjectByName) {
    const fl = ch.getObjectByName('vo_tflame');
    if (fl) {
      const f = 0.85 + Math.sin(VO._time * 22) * 0.2;
      fl.scale.set(0.14 * f, 0.18 * f, 0.14 * f);
    }
    const nd = ch.getObjectByName('vo_needle');
    if (nd && typeof P.yaw === 'number') {
      nd.rotation.y = P.yaw + Math.sin(VO._time * 3) * 0.08;
    }
  }
}

/* ---- 5. 3D WORLD DROPS + CONTACT SHADOW + RARITY BEACON ---- */
function voIsRareDrop(st) {
  if (!st) return false;
  if (st.ench) return true;
  if (typeof IT !== 'undefined' && (st.id === IT.DSCALE || st.id === IT.CRYSTAL || st.id === IT.MG_JAW || st.id === IT.NUKE || st.id === IT.FIGURINE || st.id === IT.M8BALL)) return true;
  return false;
}

function voSpawnDropMesh(st) {
  const tp3 = toolIdParts(st.id);
  const wp3 = (!tp3 && (gunIdParts(st.id) || st.id === IT.BOW || st.id === IT.SKATE || st.id === IT.SUBBTN || (DEFS[st.id] && DEFS[st.id].gadget))) ? 1 : 0;
  let sp = null;
  let m3d = 0;
  if (tp3) { sp = mkTool3D(st.id, 0.44, true); m3d = 1; }
  else if (wp3) {
    sp = mkWpn3D(st.id, st.id === IT.SUBBTN ? 0.6 : 0.5);
    if (!sp && st.id === IT.SUBBTN) { sp = mkSubBtnMesh(); sp.isT3D = true; sp.scale.set(0.6, 0.6, 0.6); }
    m3d = 1;
  }
  else if (DEFS[st.id] && !DEFS[st.id].item && DEFS[st.id]._t && !DEFS[st.id].cross) {
    sp = new THREE.Mesh(mkCubeGeo(st.id, 0.28), DEFS[st.id].bucket === 'cut' ? matCut : matOp);
    sp._hrCube = 1; m3d = 0; // keeps frozen smoke.js m3d===0 invariant; updateDrop still spins _hrCube!
  } else {
    const ext = voExtrudedItemMesh(st.id, 0.4, st);
    if (ext) { sp = ext; m3d = 1; }
  }
  if (!sp) return null;
  if (st.ench && sp.traverse) {
    sp.traverse(n => { if (n.material && !Array.isArray(n.material)) voApplyGlint(n.material); });
  }
  // Rarity sparkle beam on rare / enchanted / boss loot drops!
  if (voIsRareDrop(st) && VO._q >= 1 && typeof THREE.MeshBasicMaterial === 'function') {
    const beam = new THREE.Mesh(voUnitBox(), new THREE.MeshBasicMaterial({
      color: st.ench ? 0xc066ff : 0xffd74a, transparent: true, opacity: 0.22, depthWrite: false,
    }));
    beam.scale.set(0.08, 1.4, 0.08);
    beam.position.y = 0.72;
    sp.add(beam);
  }
  return { sp, m3d };
}

/* ---- 6. 3D COMIC ICONS (wires draw3DIcon at full 40x40 + dark-ink rim + non-cube blocks!) ---- */
let _VO_IC16 = null, _VO_IG16 = null, _VO_IOUT = null, _VO_IOUTG = null;
function _voBlit3DIcon16(g, drawFn) {
  if (typeof document === 'undefined' || !document.createElement) return false;
  if (!_VO_IC16) {
    _VO_IC16 = document.createElement('canvas'); _VO_IC16.width = _VO_IC16.height = 16;
    _VO_IG16 = _VO_IC16.getContext && _VO_IC16.getContext('2d');
  }
  if (!_VO_IG16) return false;
  _VO_IG16.clearRect(0, 0, 16, 16);
  drawFn(_VO_IG16);
  // Stamp crisp dark-plum comic outline silhouette around the upscaled 3D icon!
  if (!_VO_IOUT) {
    _VO_IOUT = document.createElement('canvas'); _VO_IOUT.width = _VO_IOUT.height = 16;
    _VO_IOUTG = _VO_IOUT.getContext && _VO_IOUT.getContext('2d');
  }
  if (_VO_IOUTG && typeof _VO_IOUTG.globalCompositeOperation !== 'undefined') {
    _VO_IOUTG.globalCompositeOperation = 'source-over';
    _VO_IOUTG.clearRect(0, 0, 16, 16);
    _VO_IOUTG.drawImage(_VO_IC16, 0, 0);
    _VO_IOUTG.globalCompositeOperation = 'source-in';
    _VO_IOUTG.fillStyle = '#181020';
    _VO_IOUTG.fillRect(0, 0, 16, 16);
    _VO_IOUTG.globalCompositeOperation = 'source-over';
    for (const [ox, oy] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) {
      g.drawImage(_VO_IOUT, 0, 0, 16, 16, 4 + ox, 4 + oy, 40, 40);
    }
  }
  g.drawImage(_VO_IC16, 0, 0, 16, 16, 4, 4, 40, 40);
  return true;
}

function voDraw3DItemIcon(g, id) {
  if (typeof draw3DIcon !== 'function') return false;
  const tp = typeof toolIdParts === 'function' ? toolIdParts(id) : null;
  if (tp) {
    try { return _voBlit3DIcon16(g, c => draw3DIcon(c, 'tool', tp.m, tp.t)); } catch (e) { return false; }
  }
  const gp = typeof gunIdParts === 'function' ? gunIdParts(id) : null;
  if (gp) {
    try { return _voBlit3DIcon16(g, c => draw3DIcon(c, 'gun', gp.m, gp.t)); } catch (e) { return false; }
  }
  if (typeof IT !== 'undefined' && id === IT.BOW) {
    try { return _voBlit3DIcon16(g, c => draw3DIcon(c, 'bow', 0, 0)); } catch (e) { return false; }
  }
  return false;
}

function voDrawSpecialBlockIcon(g, id) {
  if (typeof B === 'undefined') return false;
  const r = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  if (id === B.TORCH) {
    r(19, 18, 10, 25, '#2b1a0e'); r(21, 19, 6, 22, '#a8703a');
    r(17, 7, 14, 13, '#ff5a1f'); r(19, 9, 10, 10, '#ffae22'); r(21, 12, 6, 6, '#fff4a0');
    return true;
  }
  if (id === B.BED) {
    r(4, 24, 40, 14, '#24141c'); r(6, 26, 36, 10, '#8a5a30');
    r(6, 18, 36, 10, '#d83848'); r(6, 18, 12, 10, '#ffffff');
    r(6, 36, 6, 8, '#5a3a1e'); r(36, 36, 6, 8, '#5a3a1e');
    return true;
  }
  if (id === B.RAMP) {
    g.fillStyle = '#26180f'; g.beginPath(); g.moveTo(6, 40); g.lineTo(42, 40); g.lineTo(42, 10); g.closePath(); g.fill();
    g.fillStyle = '#c48f52'; g.beginPath(); g.moveTo(9, 37); g.lineTo(39, 37); g.lineTo(39, 14); g.closePath(); g.fill();
    return true;
  }
  if (id === B.RAIL || id === B.RAILUP) {
    r(10, 8, 6, 32, '#8a92a4'); r(32, 8, 6, 32, '#8a92a4');
    for (let y = 10; y <= 34; y += 8) r(6, y, 36, 4, '#6b4222');
    return true;
  }
  if (id === B.JAR) {
    r(12, 12, 24, 30, '#2a5670'); r(15, 15, 18, 24, '#aef0ff');
    r(17, 17, 4, 16, '#ffffff'); r(16, 6, 16, 7, '#a87442');
    return true;
  }
  if (id === B.SHELF) {
    r(8, 28, 32, 12, '#3a2212'); r(10, 30, 28, 8, '#9c6a3a');
    r(16, 10, 16, 18, '#ffd74a');
    return true;
  }
  if (id === B.ENCH) {
    r(6, 20, 36, 22, '#1e1628'); r(8, 22, 32, 18, '#3d284c');
    r(8, 20, 32, 8, '#d83848'); r(16, 8, 16, 12, '#6ce5ff'); r(19, 10, 10, 8, '#fff8e0');
    return true;
  }
  return false;
}

/* ---- 7. CARTOONY UPGRADED VEHICLES & 3D FEATHERED ARROWS ---- */
function voCarMesh() {
  if (typeof voBlenderVehicle === 'function') {
    const bv = voBlenderVehicle('car');
    if (bv && bv.wheels && bv.wheels.length === 4) return bv;
  }
  const G = new THREE.Group(), mats = [], wheels = [];
  _voIPart(G, 1.12, 0.44, 1.98, 0xe83b32, 0, 0.48, 0, { mats, outline: 0.04, ink: 0x260c0c });
  _voIPart(G, 1.04, 0.14, 1.9, 0xfff8f0, 0, 0.72, 0, { mats });
  _voIPart(G, 0.96, 0.48, 0.92, 0x9ce2ff, 0, 0.96, -0.1, { mats, transparent: true, opacity: 0.78 });
  _voIPart(G, 0.98, 0.08, 0.94, 0xe83b32, 0, 1.22, -0.1, { mats, outline: 0.04 });
  // Spoiler!
  _voIPart(G, 1.16, 0.09, 0.26, 0x2a2a36, 0, 0.88, -0.92, { mats, outline: 0.04 });
  // Bumpers + glowing headlights & taillights
  _voIPart(G, 1.16, 0.16, 0.18, 0x2e2e3a, 0, 0.34, 1.02, { mats });
  for (const sx of [-0.36, 0.36]) {
    _voIPart(G, 0.2, 0.14, 0.06, 0xfff5aa, sx, 0.52, 1.01, { emissiveOnly: true });
    _voIPart(G, 0.2, 0.12, 0.06, 0xff2842, sx, 0.52, -1.01, { emissiveOnly: true });
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const wg = new THREE.Group();
    wg.position.set(sx * 0.6, 0.24, sz * 0.64);
    _voIPart(wg, 0.2, 0.46, 0.46, 0x1a1a24, 0, 0, 0, { mats, outline: 0.04 });
    _voIPart(wg, 0.22, 0.22, 0.22, 0xe0e4f0, 0, 0, 0, { mats });
    G.add(wg);
    wheels.push(wg);
  }
  return { G, wheels, mats };
}

function voBoatMesh() {
  if (typeof voBlenderVehicle === 'function') {
    const bv = voBlenderVehicle('boat');
    if (bv) return { G: bv.G, mats: bv.mats };
  }
  const G = new THREE.Group(), mats = [];
  _voIPart(G, 1.14, 0.26, 2.0, 0x8f5d32, 0, 0.13, 0, { mats, outline: 0.04, ink: 0x24140a });
  for (const sx of [-1, 1]) {
    _voIPart(G, 0.14, 0.34, 2.0, 0xb27742, sx * 0.56, 0.34, 0, { mats, outline: 0.03 });
    // Rowing oars!
    _voIPart(G, 0.72, 0.06, 0.08, 0xd8a86a, sx * 0.88, 0.44, 0.12, { mats, ry: sx * 0.35, rz: -sx * 0.18 });
  }
  _voIPart(G, 0.96, 0.34, 0.18, 0xb27742, 0, 0.34, -0.96, { mats, outline: 0.03 });
  _voIPart(G, 0.96, 0.34, 0.18, 0xb27742, 0, 0.34, 0.96, { mats, outline: 0.03 });
  _voIPart(G, 0.82, 0.09, 0.52, 0x5c3a1e, 0, 0.32, 0.22, { mats });
  return { G, mats };
}

function voCartMesh() {
  if (typeof voBlenderVehicle === 'function') {
    const bv = voBlenderVehicle('cart');
    if (bv && bv.wheels && bv.wheels.length === 4) return { G: bv.G, mats: bv.mats, wheels: bv.wheels };
  }
  const G = new THREE.Group(), mats = [], wheels = [];
  _voIPart(G, 0.88, 0.44, 1.2, 0x565c6e, 0, 0.36, 0, { mats, outline: 0.045, ink: 0x161822 });
  _voIPart(G, 0.94, 0.1, 1.26, 0xffc82e, 0, 0.58, 0, { mats, outline: 0.03 });
  _voIPart(G, 0.62, 0.12, 0.72, 0x8f3832, 0, 0.38, 0.04, { mats });
  _voIPart(G, 0.22, 0.16, 0.06, 0xfff5aa, 0, 0.42, -0.62, { emissiveOnly: true });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const w = _voIPart(G, 0.18, 0.3, 0.3, 0x242632, sx * 0.46, 0.15, sz * 0.44, { mats, outline: 0.04 });
    wheels.push(w);
  }
  return { G, mats, wheels };
}

function voPlaneMesh() {
  if (typeof voBlenderVehicle === 'function') {
    const bv = voBlenderVehicle('plane');
    if (bv && bv.prop) return { G: bv.G, prop: bv.prop, mats: bv.mats };
  }
  const G = new THREE.Group(), mats = [];
  _voIPart(G, 0.9, 0.88, 3.4, 0xfff6e0, 0, 0.95, 0, { mats, outline: 0.045, ink: 0x261412 });
  _voIPart(G, 0.78, 0.78, 0.56, 0xe03a32, 0, 0.95, -1.9, { mats, outline: 0.04 });
  _voIPart(G, 0.64, 0.44, 0.9, 0x8fe4ff, 0, 1.52, -0.3, { mats, transparent: true, opacity: 0.76 });
  _voIPart(G, 5.0, 0.14, 0.98, 0xe03a32, 0, 1.32, -0.45, { mats, outline: 0.04 });
  // Wingtip navigation lights!
  _voIPart(G, 0.18, 0.14, 0.18, 0xff2842, -2.52, 1.34, -0.45, { emissiveOnly: true });
  _voIPart(G, 0.18, 0.14, 0.18, 0x38ff7a, 2.52, 1.34, -0.45, { emissiveOnly: true });
  _voIPart(G, 1.8, 0.12, 0.52, 0xe03a32, 0, 1.15, 1.52, { mats, outline: 0.04 });
  _voIPart(G, 0.12, 0.82, 0.58, 0xfff6e0, 0, 1.54, 1.54, { mats, outline: 0.04 });
  const prop = new THREE.Group();
  _voIPart(prop, 0.14, 1.6, 0.09, 0x242632, 0, 0, 0, { mats });
  _voIPart(prop, 1.6, 0.14, 0.09, 0x242632, 0, 0, 0, { mats });
  _voIPart(prop, 0.24, 0.24, 0.18, 0xffd74a, 0, 0, -0.06, { emissiveOnly: true });
  prop.position.set(0, 0.95, -2.22);
  G.add(prop);
  for (const sx of [-1, 1]) _voIPart(G, 0.18, 0.42, 0.42, 0x1a1a22, sx * 0.58, 0.21, -0.7, { mats });
  _voIPart(G, 0.18, 0.42, 0.42, 0x1a1a22, 0, 0.21, 1.6, { mats });
  return { G, prop, mats };
}

function voArrowMesh() {
  if (typeof voBlenderItemMesh === 'function') {
    const bm = voBlenderItemMesh('arrow', 1);
    if (bm) return bm;
  }
  const g = new THREE.Group();
  _voIPart(g, 0.055, 0.055, 0.68, 0x9c6634, 0, 0, 0);
  _voIPart(g, 0.1, 0.1, 0.14, 0xd8dce8, 0, 0, 0.36);
  _voIPart(g, 0.16, 0.03, 0.18, 0xffffff, 0, 0, -0.28);
  _voIPart(g, 0.03, 0.16, 0.18, 0xffffff, 0, 0, -0.28);
  return g;
}

Object.assign(VOEX, {
  voHeroItemMesh, voEmptyHandMesh, voExtrudedItemMesh, voRefreshHand,
  voTickHandExtras, voIsRareDrop, voSpawnDropMesh, voDraw3DItemIcon,
  voDrawSpecialBlockIcon, voCarMesh, voBoatMesh, voCartMesh, voPlaneMesh, voArrowMesh,
});
