/* ---- PART 58: v4_armor_veh.js ---- */
/* ===================================================================== */
/* PART 58 (Grand Cartoony Overhaul) — Phase 3: Player (Dan) 3P Rig,     */
/* AI Bot Rigs (BunkerBrad, xx_lilcreepah_xx, honeybee_mc), Sculpted     */
/* Cartoony Armor (all tiers incl. Dragon & Purgatory on Dan AND bots),  */
/* and upgraded multi-part Store Hats.                                   */
/* NOTE: Player & AI Bots face -Z (forward = -sin(yaw), -cos(yaw)).      */
/* ===================================================================== */

function _voBox(parent, w, h, d, col, x, y, z, opts) {
  const o = opts || {};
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
        rimCol: o.rimCol,
        rimStr: o.rimStr,
        norm: o.norm,
      });
  if (o.mats && !o.emissiveOnly && !o.noFlash) o.mats.push(m);
  const mesh = new THREE.Mesh(voUnitBox(), m);
  mesh.scale.set(w, h, d);
  mesh.position.set(x || 0, y || 0, z || 0);
  if (o.rx) mesh.rotation.x = o.rx;
  if (o.ry) mesh.rotation.y = o.ry;
  if (o.rz) mesh.rotation.z = o.rz;
  if (o.name) mesh.name = o.name;
  if (o.outline && o.outline > 0) voAddOutline(mesh, o.outline, o.ink !== undefined ? o.ink : 0x16111e);
  parent.add(mesh);
  return mesh;
}

/* Blinking 3D cartoon eyes facing -Z (used by Player & AI Bots). */
function _voCharEyes(head, lidCol, mats) {
  const lids = [];
  for (const s of [-1, 1]) {
    const g = new THREE.Group();
    g.position.set(s * 0.115, 0.04, -0.256);
    _voBox(g, 0.125, 0.13, 0.02, 0x1c1624, 0, 0, 0.002, { emissiveOnly: true });
    _voBox(g, 0.105, 0.11, 0.024, 0xffffff, 0, 0, -0.002, { emissiveOnly: true });
    _voBox(g, 0.06, 0.075, 0.028, 0x241d2e, 0, -0.008, -0.006, { emissiveOnly: true });
    _voBox(g, 0.026, 0.026, 0.012, 0xffffff, -0.018, 0.022, -0.018, { emissiveOnly: true });
    const lid = _voBox(g, 0.128, 0.132, 0.036, lidCol, 0, 0, -0.012, { mats, noFlash: true });
    lid.visible = false;
    head.add(g);
    lids.push(lid);
  }
  return lids;
}

/* ---- 1. PLAYER (DAN) CARTOONY 3P MODEL (faces -Z) ---- */
function voPlayerModel() {
  if (typeof voBlenderCharModel === 'function') {
    const bm = voBlenderCharModel('char_dan', 0xf0be92);
    if (bm && bm.G) {
      if (typeof shadowify === 'function') shadowify(bm.G);
      if (typeof scene !== 'undefined' && scene && typeof scene.add === 'function') scene.add(bm.G);
      return bm;
    }
  }
  const G = new THREE.Group();
  const sh = voGroundShadow(0.45);
  if (sh) G.add(sh);
  const skin = 0xf0be92, shirt = 0xe88a2e, shirtD = 0xc46918, pants = 0x363642, shoe = 0x262630, hair = 0x4d3020;

  // Head + chunky hair tuft + blinking cartoon eyes + subtle grin
  const head = new THREE.Group();
  head.position.y = 1.62;
  G.add(head);
  _voBox(head, 0.5, 0.5, 0.5, skin, 0, 0, 0, { outline: 0.045, ink: 0x261614 });
  _voBox(head, 0.54, 0.16, 0.54, hair, 0, 0.21, 0.01, { outline: 0.04 });
  _voBox(head, 0.53, 0.22, 0.18, hair, 0, 0.06, 0.19);
  _voBox(head, 0.16, 0.1, 0.16, hair, -0.08, 0.31, -0.08, { rz: -0.22 });
  const lids = _voCharEyes(head, skin);
  _voBox(head, 0.14, 0.035, 0.02, 0x7a4232, 0, -0.11, -0.256, { emissiveOnly: true });

  // Orange hoodie body + front pocket + hood collar + drawstrings
  const body = _voBox(G, 0.5, 0.72, 0.28, shirt, 0, 1.0, 0, { outline: 0.045, ink: 0x2b150c });
  _voBox(G, 0.34, 0.2, 0.04, shirtD, 0, 0.8, -0.145);
  _voBox(G, 0.54, 0.1, 0.34, shirtD, 0, 1.35, 0.02);
  for (const s of [-1, 1]) {
    _voBox(G, 0.035, 0.18, 0.03, 0xfff5e0, s * 0.09, 1.2, -0.15, { emissiveOnly: true });
  }

  // Arms + cuffs + skin hands
  const mkArm = (x) => {
    const piv = new THREE.Group();
    piv.position.set(x, 1.32, 0);
    _voBox(piv, 0.19, 0.48, 0.19, shirt, 0, -0.24, 0, { outline: 0.045, ink: 0x2b150c });
    _voBox(piv, 0.2, 0.08, 0.2, shirtD, 0, -0.49, 0);
    _voBox(piv, 0.17, 0.15, 0.17, skin, 0, -0.59, 0, { outline: 0.04 });
    G.add(piv);
    return piv;
  };
  const aL = mkArm(-0.35), aR = mkArm(0.35);

  // Legs + attached bouncy shoes (never glued to the floor!)
  const mkLeg = (x) => {
    const piv = new THREE.Group();
    piv.position.set(x, 0.66, 0);
    _voBox(piv, 0.21, 0.56, 0.21, pants, 0, -0.28, 0, { outline: 0.045, ink: 0x161420 });
    const shM = _voBox(piv, 0.23, 0.12, 0.29, shoe, 0, -0.6, -0.035, { outline: 0.04 });
    _voBox(piv, 0.24, 0.04, 0.3, 0xfff8f0, 0, -0.65, -0.035);
    G.add(piv);
    return { piv, shM };
  };
  const lLp = mkLeg(-0.13), lRp = mkLeg(0.13);

  shadowify(G);
  scene.add(G);
  return { G, head, aL, aR, lL: lLp.piv, lR: lRp.piv, shoes: [lLp.shM, lRp.shM], _lids: lids, _blinkT: 0, body };
}

/* ---- 2. AI BOT CARTOONY 3P MODELS (faces -Z) ---- */
function voBotModel(D) {
  if (typeof voBlenderCharModel === 'function' && D) {
    const bk = D.hat === 'helmet' ? 'bot_brad' : (D.hat === 'hood' ? 'bot_creepah' : (D.hat === 'antennae' ? 'bot_honeybee' : 'char_dan'));
    const bm = voBlenderCharModel(bk, D.skin || 0xf0be92);
    if (bm && bm.G) return bm;
  }
  const G = new THREE.Group(), mats = [];
  const sh = voGroundShadow(0.45);
  if (sh) G.add(sh);
  const head = new THREE.Group();
  head.position.y = 1.62;
  G.add(head);
  _voBox(head, 0.5, 0.5, 0.5, D.skin, 0, 0, 0, { unique: true, mats, outline: 0.045 });
  const lids = _voCharEyes(head, D.skin, mats);
  let _wings = null, _ants = null;

  if (D.hat === 'helmet') {
    // BunkerBrad: tactical olive helm + amber visor goggles + vest pockets
    _voBox(head, 0.58, 0.22, 0.58, 0x43542a, 0, 0.2, 0, { unique: true, mats, outline: 0.045 });
    _voBox(head, 0.66, 0.06, 0.66, 0x354220, 0, 0.1, 0, { mats, noFlash: true });
    _voBox(head, 0.44, 0.11, 0.07, 0xffbe2e, 0, 0.16, -0.3, { emissiveOnly: true });
    _voBox(head, 0.14, 0.05, 0.08, 0x22261e, 0, 0.16, -0.31, { emissiveOnly: true });
  } else if (D.hat === 'hood') {
    // xx_lilcreepah_xx: stitched cartoon creeper hood + glowing-rim eyes + zig-zag teeth
    _voBox(head, 0.56, 0.56, 0.32, 0x369432, 0, 0.03, 0.13, { unique: true, mats, outline: 0.045 });
    _voBox(head, 0.58, 0.14, 0.58, 0x369432, 0, 0.27, 0, { unique: true, mats, outline: 0.04 });
    for (const sx of [-0.11, 0.11]) {
      _voBox(head, 0.1, 0.1, 0.03, 0x161a16, sx, 0.29, -0.3, { emissiveOnly: true });
      _voBox(head, 0.04, 0.04, 0.04, 0xc8ff54, sx, 0.29, -0.308, { emissiveOnly: true });
    }
    for (let i = 0; i < 5; i++) {
      _voBox(head, 0.055, 0.045, 0.03, 0xf8f8ea, -0.12 + i * 0.06, (i % 2 ? 0.15 : 0.19), -0.3, { emissiveOnly: true });
    }
  } else if (D.hat === 'antennae') {
    // honeybee_mc: bouncy glowing-tip antennae + fluttering translucent bee wings!
    _ants = [];
    for (const sx of [-1, 1]) {
      const ag = new THREE.Group();
      ag.position.set(sx * 0.13, 0.26, 0);
      _voBox(ag, 0.045, 0.3, 0.045, 0x222026, 0, 0.15, 0);
      _voBox(ag, 0.11, 0.11, 0.11, 0xffdf38, 0, 0.32, 0, { emissiveOnly: true });
      head.add(ag);
      _ants.push({ g: ag, s: sx });
    }
    _wings = [];
    for (const sx of [-1, 1]) {
      const wg = new THREE.Group();
      wg.position.set(sx * 0.12, 1.18, 0.16);
      _voBox(wg, 0.48, 0.26, 0.04, 0xd8f4ff, sx * 0.24, 0.08, 0.04, { transparent: true, opacity: 0.65, depthWrite: false, toon: false });
      G.add(wg);
      _wings.push({ g: wg, s: sx });
    }
  }

  _voBox(G, 0.5, 0.72, 0.28, D.shirt, 0, 1.0, 0, { unique: true, mats, outline: 0.045 });
  if (D.hat === 'helmet') {
    _voBox(G, 0.46, 0.36, 0.32, 0x3b4826, 0, 1.08, 0, { mats, noFlash: true });
    for (const sx of [-0.14, 0.14]) _voBox(G, 0.12, 0.14, 0.06, 0x2a331b, sx, 0.9, -0.17, { mats, noFlash: true });
  } else if (D.hat === 'antennae') {
    for (const y of [0.82, 1.06, 1.28]) _voBox(G, 0.52, 0.09, 0.3, 0x26222c, 0, y, 0, { mats, noFlash: true });
  }

  const mkArm = (x) => {
    const piv = new THREE.Group();
    piv.position.set(x, 1.32, 0);
    _voBox(piv, 0.18, 0.52, 0.18, D.shirt, 0, -0.26, 0, { unique: true, mats, outline: 0.04 });
    _voBox(piv, 0.16, 0.14, 0.16, D.skin, 0, -0.59, 0, { mats, noFlash: true });
    G.add(piv);
    return piv;
  };
  const aL = mkArm(-0.34), aR = mkArm(0.34);
  const mkLeg = (x) => {
    const piv = new THREE.Group();
    piv.position.set(x, 0.66, 0);
    _voBox(piv, 0.21, 0.56, 0.21, D.pants, 0, -0.28, 0, { unique: true, mats, outline: 0.04 });
    // Shoes parented to leg pivots so they swing with the legs!
    _voBox(piv, 0.23, 0.12, 0.28, D.shoe, 0, -0.6, -0.03, { mats, noFlash: true });
    G.add(piv);
    return piv;
  };
  const lL = mkLeg(-0.13), lR = mkLeg(0.13);
  return { G, head, aL, aR, lL, lR, mats, _lids: lids, _blinkT: 0, _wings, _ants };
}

/* Animate blinking eyes, fluttering bee wings, and bouncy antennae on Dan or AI Bots. */
function voTickCharExtras(M, dt) {
  if (!M || !dt) return;
  M._blinkT = (M._blinkT || 0) + dt;
  if (M._lids) {
    const blink = (M._blinkT % 3.8) > 3.66;
    for (const l of M._lids) l.visible = blink;
  }
  if (M._wings) {
    for (const w of M._wings) w.g.rotation.y = w.s * (0.25 + Math.sin(M._blinkT * 22) * 0.42);
  }
  if (M._ants) {
    for (const a of M._ants) a.g.rotation.z = -a.s * (0.22 + Math.sin(M._blinkT * 5) * 0.12);
  }
}

/* ---- 3. SCULPTED CARTOONY ARMOR (all tiers incl. Dragon & Purgatory, Dan AND Bots!) ---- */
function _voBuildArmorSet(M) {
  if (M._arm) return M._arm;
  const mkG = () => { const g = new THREE.Group(); return g; };
  const helm = mkG();
  helm.position.y = M.helmA ? 0 : 1.62;
  const chest = mkG();
  chest.position.y = M.chestA ? 0 : 1.0;
  const legL = mkG(), legR = mkG();
  const bootL = mkG(), bootR = mkG();
  (M.helmA || M.G).add(helm);
  (M.chestA || M.G).add(chest);
  M.lL.add(legL); M.lR.add(legR);
  M.lL.add(bootL); M.lR.add(bootR);
  M._arm = [[helm], [chest], [legL, legR], [bootL, bootR]];
  return M._arm;
}

function _voClearGrp(g) {
  if (!g || !g.children) return;
  while (g.children.length > 0) g.remove(g.children[0]);
}

function voSyncArmorModel(M, armorArr) {
  if (!M || !M.G || !M.lL || !M.lR) return;
  const arr = armorArr || (typeof P !== 'undefined' && P && P.armor) || [];
  const sig = [0, 1, 2, 3].map(i => (arr[i] && arr[i].id) || 0).join(',');
  if (M._armSig === sig) return;
  M._armSig = sig;
  const slots = _voBuildArmorSet(M);

  const styleOf = (st) => {
    if (!st || !DEFS[st.id] || !DEFS[st.id].armor) return null;
    const am = DEFS[st.id].armor.m;
    const entry = (typeof ARM_M !== 'undefined' && ARM_M[am]) || { col: '#d8d8d8', n: 'Iron' };
    return { m: am, col: entry.col, name: String(entry.n || ''), id: st.id };
  };

  for (let s = 0; s < 4; s++) {
    const info = styleOf(arr[s]);
    for (const grp of slots[s]) {
      _voClearGrp(grp);
      grp.visible = !!info;
    }
    if (!info) continue;
    const c = voColNum(info.col);
    const isDia = info.name === 'Diamond';
    const isGold = info.name === 'Golden';
    const isDrag = info.name === 'Dragon';
    const isFoam = info.name === 'Foam Padding';
    const isSeq = info.name === 'Sequin Gown';
    const isStunt = /stunt/i.test(info.name) || (DEFS[info.id] && /stunt/i.test(DEFS[info.id].name || ''));
    const isWig = /wig/i.test(info.name) || (DEFS[info.id] && /wig/i.test(DEFS[info.id].name || ''));
    const trim = isDia ? 0xb4ffff : (isGold ? 0xfff3a0 : (isDrag ? 0xff4fd8 : (isSeq ? 0xffe4ff : voInkColor(c, 0.58))));
    const emTrim = isDia || isDrag || isSeq;

    const useBl = typeof voBlenderItemMesh === 'function' && typeof VO_BL_DATA !== 'undefined' && !!VO_BL_DATA.armor_helm;

    if (s === 0) {
      const h = slots[0][0];
      if (isWig) {
        const bm = useBl ? voBlenderItemMesh('armor_wig', 1.0, c) : null;
        if (bm) h.add(bm);
        else {
          _voBox(h, 0.62, 0.34, 0.62, c, 0, 0.22, 0.04, { outline: 0.04 });
          for (let i = -1; i <= 1; i++) _voBox(h, 0.2, 0.22, 0.2, c, i * 0.22, 0.42, -0.04, { rz: i * 0.3 });
        }
      } else if (isSeq) {
        const bm = useBl ? voBlenderItemMesh('armor_tiara', 1.0) : null;
        if (bm) h.add(bm);
        else {
          _voBox(h, 0.56, 0.12, 0.56, 0xffd74a, 0, 0.28, 0, { outline: 0.04 });
          _voBox(h, 0.14, 0.22, 0.08, 0xff62e0, 0, 0.42, -0.26, { emissiveOnly: true });
          for (const sx of [-0.18, 0.18]) _voBox(h, 0.1, 0.15, 0.06, 0x8ef5ff, sx, 0.38, -0.25, { emissiveOnly: true });
        }
      } else if (useBl) {
        const bm = voBlenderItemMesh(isDrag ? 'armor_helm_dragon' : 'armor_helm', 1.0, c);
        if (bm) h.add(bm);
      } else {
        // Sculpted visor helm shell (open front so face & eyes stay visible!)
        _voBox(h, 0.58, 0.22, 0.58, c, 0, 0.18, 0, { outline: 0.045 });
        _voBox(h, 0.58, 0.34, 0.14, c, 0, -0.04, 0.22);
        for (const sx of [-0.25, 0.25]) _voBox(h, 0.1, 0.3, 0.44, c, sx, -0.04, 0.02);
        _voBox(h, 0.54, 0.08, 0.12, trim, 0, 0.1, -0.26, { emissiveOnly: emTrim });
        if (isGold || isStunt) _voBox(h, 0.1, 0.22, 0.52, isStunt ? 0xff3b3b : 0xff4a3b, 0, 0.36, 0.02, { outline: 0.03 });
        if (isDrag) {
          for (const sx of [-1, 1]) {
            _voBox(h, 0.11, 0.32, 0.11, 0x3b1218, sx * 0.31, 0.36, 0.04, { rz: -sx * 0.38, outline: 0.04 });
            _voBox(h, 0.08, 0.16, 0.08, 0xff4fd8, sx * 0.38, 0.52, 0.08, { emissiveOnly: true });
          }
        }
        if (isFoam) _voBox(h, 0.62, 0.12, 0.62, 0xffe48a, 0, 0.29, 0);
      }
      shadowify(h);
    } else if (s === 1) {
      const ch = slots[1][0];
      if (useBl) {
        const bm = voBlenderItemMesh(isSeq ? 'armor_skirt' : 'armor_chest', isFoam ? 1.08 : 1.0, c);
        if (bm) ch.add(bm);
        if (isDrag) {
          for (let i = 0; i < 3; i++) _voBox(ch, 0.1, 0.14, 0.18, 0xff4fd8, 0, 0.24 - i * 0.22, 0.24, { emissiveOnly: true });
        }
      } else {
        const pad = isFoam ? 0.08 : 0;
        _voBox(ch, 0.58 + pad, 0.72, 0.34 + pad, c, 0, 0.02, 0, { outline: 0.045 });
        for (const sx of [-0.34, 0.34]) {
          _voBox(ch, 0.24, 0.2, 0.32, c, sx, 0.28, 0, { outline: 0.04 });
        }
        _voBox(ch, 0.58 + pad, 0.1, 0.37 + pad, trim, 0, -0.22, 0, { emissiveOnly: emTrim });
        _voBox(ch, 0.22, 0.22, 0.06, trim, 0, 0.12, -0.19 - pad * 0.5, { emissiveOnly: emTrim });
        if (isSeq) _voBox(ch, 0.68, 0.24, 0.44, c, 0, -0.34, 0, { outline: 0.04 });
      }
      shadowify(ch);
    } else if (s === 2) {
      for (const lg of slots[2]) {
        if (useBl) {
          const bm = voBlenderItemMesh('armor_leg', 1.0, c);
          if (bm) lg.add(bm);
        } else {
          _voBox(lg, 0.25, 0.44, 0.26, c, 0, -0.24, 0, { outline: 0.04 });
          _voBox(lg, 0.26, 0.08, 0.28, trim, 0, -0.36, 0, { emissiveOnly: emTrim });
        }
        shadowify(lg);
      }
    } else {
      for (const bt of slots[3]) {
        if (useBl) {
          const bm = voBlenderItemMesh('armor_boot', 1.0, c);
          if (bm) bt.add(bm);
        } else {
          _voBox(bt, 0.27, 0.2, 0.32, c, 0, -0.57, -0.03, { outline: 0.04 });
          _voBox(bt, 0.28, 0.06, 0.33, trim, 0, -0.49, -0.03, { emissiveOnly: emTrim });
        }
        shadowify(bt);
      }
    }
  }
}

/* ---- 4. UPGRADED MULTI-PART CARTOONY STORE HATS ---- */
function voBuildHat(kind) {
  if (typeof voBlenderHatMesh === 'function') {
    const bh = voBlenderHatMesh(kind);
    if (bh) return bh;
  }
  const G = new THREE.Group();
  G.name = 'hat';
  if (kind === 'tophat') {
    _voBox(G, 0.66, 0.06, 0.66, 0x1e1a28, 0, 0, 0, { outline: 0.04 });
    _voBox(G, 0.38, 0.46, 0.38, 0x221e2e, 0, 0.25, 0, { outline: 0.045 });
    _voBox(G, 0.4, 0.09, 0.4, 0xc42838, 0, 0.08, 0);
    _voBox(G, 0.1, 0.1, 0.04, 0xffd74a, 0, 0.08, -0.21, { emissiveOnly: true });
  } else if (kind === 'cone') {
    _voBox(G, 0.56, 0.06, 0.56, 0x2b2b34, 0, 0.02, 0, { outline: 0.04 });
    for (let i = 0; i < 4; i++) {
      const s = 0.48 - i * 0.1;
      _voBox(G, s, 0.12, s, i === 2 ? 0xffffff : 0xff7a1a, 0, 0.09 + i * 0.12, 0, { emissiveOnly: i === 2, outline: i === 2 ? 0 : 0.04 });
    }
  } else if (kind === 'crown') {
    _voBox(G, 0.56, 0.16, 0.56, 0xffd84d, 0, 0.08, 0, { outline: 0.045 });
    for (const [px, pz] of [[-0.22, -0.22], [0.22, -0.22], [-0.22, 0.22], [0.22, 0.22], [0, -0.24]]) {
      _voBox(G, 0.11, pz < -0.23 ? 0.24 : 0.18, 0.11, 0xffe866, px, 0.22, pz, { outline: 0.03 });
    }
    _voBox(G, 0.1, 0.1, 0.06, 0xff2848, 0, 0.1, -0.29, { emissiveOnly: true });
    for (const sx of [-0.18, 0.18]) _voBox(G, 0.07, 0.07, 0.05, 0x4ae8ff, sx, 0.09, -0.29, { emissiveOnly: true });
  } else if (kind === 'prop') {
    _voBox(G, 0.54, 0.18, 0.54, 0x2f76ec, 0, 0.09, 0, { outline: 0.04 });
    _voBox(G, 0.22, 0.12, 0.22, 0xffd84d, 0, 0.2, 0);
    _voBox(G, 0.06, 0.15, 0.06, 0xc8ccd8, 0, 0.28, 0);
    const spin = new THREE.Group();
    spin.name = 'hatspin';
    spin.position.y = 0.36;
    _voBox(spin, 0.62, 0.04, 0.1, 0xff3b3b, 0, 0, 0, { emissiveOnly: true });
    _voBox(spin, 0.1, 0.04, 0.62, 0xffe04a, 0, 0, 0, { emissiveOnly: true });
    G.add(spin);
  } else if (kind === 'horns') {
    for (const s of [-1, 1]) {
      let hx = s * 0.22, hy = 0.08, ang = s * 0.45;
      for (let i = 0; i < 4; i++) {
        _voBox(G, 0.11 - i * 0.015, 0.14, 0.11 - i * 0.015, i === 3 ? 0xff7b29 : 0x20151b, hx, hy, 0, { rz: ang, emissiveOnly: i === 3, outline: i === 3 ? 0 : 0.04 });
        ang += s * 0.3; hx += s * 0.075; hy += 0.11;
      }
    }
  } else if (kind === 'halo') {
    const ring = new THREE.Group();
    ring.name = 'hathalo';
    ring.position.y = 0.5;
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * Math.PI * 2;
      _voBox(ring, 0.13, 0.05, 0.06, 0xfff066, Math.sin(a) * 0.28, 0, Math.cos(a) * 0.28, { ry: a, emissiveOnly: true });
    }
    G.add(ring);
  }
  G.position.y = 0.27;
  return G;
}

Object.assign(VOEX, { voPlayerModel, voBotModel, voTickCharExtras, voSyncArmorModel, voBuildHat });
