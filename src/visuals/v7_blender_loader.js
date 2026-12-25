/* ---- PART 58: v7_blender_loader.js ---- */
/* ===================================================================== */
/* PART 58 (Grand Cartoony Overhaul) — Blender 3.6 Int16 base64 mesh     */
/* decoder & articulated rig builder (14 sculpted cartoony models!).    */
/* Preserves full voRig squash-and-stretch, dragonBrain wing flapping,   */
/* jaw roars, limb walk cycles, hurt flashes, Phase-2 rage pulses,       */
/* car spinning wheels, plane spinning prop, and dark cartoon outlines.  */
/* ===================================================================== */

const _VO_BL_GEO = new Map();

function _voBlB64(s) {
  if (typeof b64bytes === 'function') return b64bytes(s);
  const bin = typeof atob === 'function' ? atob(s) : Buffer.from(s, 'base64').toString('binary');
  const u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  return u8;
}

function _voBlDecodeGeo(cacheKey, part) {
  if (_VO_BL_GEO.has(cacheKey)) return _VO_BL_GEO.get(cacheKey);
  if (typeof THREE === 'undefined' || !THREE.BufferGeometry || !THREE.BufferAttribute) return null;
  const pBytes = _voBlB64(part.p);
  const iBytes = _voBlB64(part.i);
  const vBytes = _voBlB64(part.v);
  const n = part.n | 0;
  if (n <= 0 || pBytes.length < n * 6) return null;

  const pView = new DataView(pBytes.buffer, pBytes.byteOffset, pBytes.byteLength);
  const iView = new DataView(iBytes.buffer, iBytes.byteOffset, iBytes.byteLength);
  const pos = new Float32Array(n * 3);
  const col = new Float32Array(n * 3);
  const pal = part.pal || [0xffffff];

  for (let k = 0; k < n; k++) {
    pos[k * 3]     = pView.getInt16(k * 6,     true) / 1000;
    pos[k * 3 + 1] = pView.getInt16(k * 6 + 2, true) / 1000;
    pos[k * 3 + 2] = pView.getInt16(k * 6 + 4, true) / 1000;
    const hex = pal[vBytes[k]] !== undefined ? pal[vBytes[k]] : 0xffffff;
    col[k * 3]     = ((hex >> 16) & 255) / 255;
    col[k * 3 + 1] = ((hex >> 8) & 255) / 255;
    col[k * 3 + 2] = (hex & 255) / 255;
  }

  const idxLen = iBytes.length >> 1;
  const idx = new Uint16Array(idxLen);
  for (let k = 0; k < idxLen; k++) idx[k] = iView.getUint16(k * 2, true);

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  if (typeof g.computeVertexNormals === 'function') g.computeVertexNormals();
  if (typeof g.computeBoundingSphere === 'function') g.computeBoundingSphere();
  _VO_BL_GEO.set(cacheKey, g);
  return g;
}

// Keep the authored joint pivot while expanding only the ink around the part.
function _voBlOutline(mesh, thickness, ink, center) {
  const outline = voAddOutline(mesh, thickness, ink);
  if (outline && center && mesh.geometry.boundingSphere) {
    outline.position.copy(mesh.geometry.boundingSphere.center).multiplyScalar(-thickness);
  }
}

/* Reconstruct an articulated Blender mob/boss as a voRig.
   Returns { G, legs, mats } (with G.userData.voRig set!) or null if absent. */
function voBlenderMobMesh(key) {
  if (typeof VO_BL_DATA === 'undefined' || !VO_BL_DATA[key]) return null;
  const spec = VO_BL_DATA[key];
  const isFly = key === 'dragon' || key === 'dking' || key === 'valkyra';
  const isSpider = key === 'spider';
  const feet = isSpider || key === 'titan' || key === 'creep' || key === 'nuker' ? [] : null;
  const isQuad = key === 'pig' || key === 'cow' || key === 'sheep' || key === 'hellhog';
  const r = voRig({
    kind: isFly ? 'fly' : (isSpider ? 'spider' : (isQuad ? 'quad' : 'biped')),
    outline: 0,
    ink: spec.ink || 0x16111e,
    shadowRadius: spec.sr || 0.6,
    seed: key.length * 3.7,
  });
  r.headAnim = !isFly;
  const roleGroups = new Map();
  const rageMeshes = [];

  const getRoleGroup = (role, piv) => {
    const k = role + '|' + piv.join(',');
    if (roleGroups.has(k)) return roleGroups.get(k);
    const g = new THREE.Group();
    g.position.set(piv[0], piv[1], piv[2]);
    g.name = 'bl_' + role;
    r.sq.add(g);
    roleGroups.set(k, g);
    if (role === 'head') r.head = g;
    else if (role === 'jaw') r.jaw = g;
    else if (role === 'wingL') r.wings[0] = g;
    else if (role === 'wingR') r.wings[1] = g;
    else if (role === 'armL') r.aL = g;
    else if (role === 'armR') r.aR = g;
    else if (role === 'legL') r.lL = g;
    else if (role === 'legR') r.lR = g;
    else if (role === 'tail') r.tail.push(g);
    else if (role === 'halo') r.extra.push({ role: 'halo', g });
    else if (role === 'core') r.extra.push({ role: 'core', g });
    return g;
  };

  let mobMat = null;
  for (let pi = 0; pi < spec.parts.length; pi++) {
    const part = spec.parts[pi];
    const geo = _voBlDecodeGeo(key + '_' + pi, part);
    if (!geo) continue;
    let mat;
    if (part.em) {
      mat = voEmissive(0xffffff, 1.0);
      if (mat.vertexColors !== undefined && !mat.vertexColors) {
        mat.vertexColors = true;
        mat.needsUpdate = true;
      }
      r.emMats.push(mat);
    } else {
      if (!mobMat) {
        mobMat = voMat(0xffffff, { unique: true, vertexColors: true, toon: true, rimStr: 0.9, norm: voNormKindFor(key, 'mob') });
        r.mats.push(mobMat);
      }
      mat = mobMat;
    }

    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = 'blm_' + part.role + '_' + pi;
    if (part.ol > 0 && !part.em) _voBlOutline(mesh, part.ol * 0.85, spec.ink,
      part.role === 'body' && ['skel', 'mgmorsel', 'nuker', 'esnail'].includes(key));
    if (part.rage) rageMeshes.push(mesh);

    const grp = getRoleGroup(part.role, part.piv || [0, 0, 0]);
    grp.add(mesh);
    if (feet && (part.role === 'legL' || part.role === 'legR')) {
      // Only the sole's two extremes can be lowest during a normal stride.
      const pos = geo.attributes.position.array;
      let lo = Infinity, hi = -Infinity;
      for (let i = 0; i < pos.length; i += 3) {
        if (Math.abs(pos[i + 1] + grp.position.y) > 0.001) continue;
        const edge = isSpider ? pos[i] : -pos[i + 2];
        lo = Math.min(lo, edge);
        hi = Math.max(hi, edge);
      }
      if (lo <= hi) feet.push({ grp, lo, hi });
    }
  }

  // Exported pivots are absolute. Keep facial parts local to the moving head.
  for (const g of roleGroups.values()) {
    const brow = g.name === 'bl_browL' || g.name === 'bl_browR';
    if (g !== r.jaw && g.name !== 'bl_eyes' && !brow) continue;
    if (r.head) {
      r.sq.remove(g);
      g.position.sub(r.head.position);
      r.head.add(g);
    }
    if (g.name === 'bl_eyes') r.eyes.push({ g });
    if (brow) r.brows.push({ g, side: g.name === 'bl_browL' ? -1 : 1, baseY: g.position.y, baseAng: 0 });
  }
  if (key === 'skel') voBrows(r, r.head, { sx: 0.11, y: 0.15, z: 0.28, col: 0xbeb7a8 });
  if (key === 'imp') voBrows(r, r.head, { sx: 0.10, y: 0.125, z: 0.21, w: 0.14, col: 0x2a0808 });
  if (key === 'hellhog') voBrows(r, r.head, { sx: 0.16, y: 0.16, z: 0.36, col: 0x2a0c0a });
  if (key === 'infernis') voBrows(r, r.head, { sx: 0.17, y: 0.21, z: 0.34, w: 0.22, col: 0xffb526 });

  // Wire animation limb pivots matching dragonBrain / updateMob / voAnimMob!
  if (isFly) {
    if (r.wings[0]) r.legs.push(r.wings[0]);
    if (r.wings[1]) r.legs.push(r.wings[1]);
  } else {
    for (const [k, g] of roleGroups) {
      if (k.startsWith('legL|')) r.legs.push({ g, ph: 0, ax: isSpider ? 'z' : 'x', base: 0, amp: isSpider ? 0.25 : 0.58 });
      else if (k.startsWith('legR|')) r.legs.push({ g, ph: Math.PI, ax: isSpider ? 'z' : 'x', base: 0, amp: isSpider ? 0.25 : 0.58 });
    }
  }

  r.onAnim = (e, dt, rig, T) => {
    if (feet && e.onGround && !rig._recoil) {
      let floor = Infinity;
      for (const { grp, lo, hi } of feet) {
        const angle = isSpider ? grp.rotation.z : grp.rotation.x;
        const edge = angle > 0 ? lo : hi;
        floor = Math.min(floor, grp.position.y * (1 - Math.cos(angle)) + edge * Math.sin(angle));
      }
      if (Number.isFinite(floor)) rig.sq.position.y = -floor * rig.sq.scale.y;
    }
    const rage = (key === 'dking' || key === 'infernis' || key === 'valkyra' || key === 'titan' || key === 'boss')
      ? (typeof voRageFactor === 'function' ? voRageFactor(e, T) : 0)
      : 0;
    for (const ex of rig.extra) {
      if (ex.role === 'halo') {
        ex.g.rotation.y += dt * (rage ? 5 : 2.2);
      } else if (ex.role === 'core') {
        const s = 1 + Math.sin(rig._idleT * (rage ? 11 : 3.5)) * (rage ? 0.08 : 0.03);
        ex.g.scale.set(s, s, s);
      }
    }
    if (key === 'imp' || key === 'cherub') {
      const flap = key === 'imp' ? 0.35 + Math.sin(rig._idleT * 16) * 0.45
                                 : 0.28 + Math.sin(rig._idleT * 12) * 0.38;
      rig.wings[0].rotation.y = -flap;
      rig.wings[1].rotation.y = flap;
    }
    if (key === 'boss' || key === 'infernis') {
      // Melee damage starts the 1.4s cooldown. Swing through contact and settle at the authored grip.
      const elapsed = Math.max(0, 1.4 - (e.atkT || 0));
      const swing = Math.min(elapsed / 0.15, Math.max(0, (0.6 - elapsed) / 0.45));
      rig.aR.rotation.x = (key === 'boss' ? 1.08 : 0.72) * swing - (e.windup || 0);
      rig.aL.rotation.x = 0.25 * swing;
    }
    if (key === 'valkyra') {
      // dragonBrain starts a 1.2 second cooldown on contact. Thrust, then recover.
      const strike = Math.min(1, Math.max(0, ((e.atkT || 0) - 0.75) / 0.45));
      rig.aR.rotation.x = e.pass ? -0.8 : e.dive ? 0.36 : 0.36 * strike;
      rig.aL.rotation.x = 0.18 * strike;
    }
    const pulse = rage && Math.sin(rig._idleT * 12) > 0 ? 1.04 : 1;
    for (const mesh of rageMeshes) mesh.scale.setScalar(pulse);
    if (isFly && rig.jaw) {
      const firing = e.pass || e.fT > 1.6 ? 1 : 0;
      rig.jaw.rotation.x = -(0.06 + firing * 0.45 + rage * 0.16);
    }
  };
  return voAttachRig(r);
}

/* Reconstruct a static/item Blender model (supports optional role='tint' color & role='spin' child!). */
function voBlenderItemMesh(key, scale, tintHex) {
  if (typeof VO_BL_DATA === 'undefined' || !VO_BL_DATA[key]) return null;
  const spec = VO_BL_DATA[key];
  const g = new THREE.Group();
  const tint = tintHex !== undefined && tintHex !== null ? voColNum(tintHex) : 0xffffff;
  for (let pi = 0; pi < spec.parts.length; pi++) {
    const part = spec.parts[pi];
    const geo = _voBlDecodeGeo(key + '_' + pi, part);
    if (!geo) continue;
    const col = part.role === 'tint' ? tint : 0xffffff;
    const mat = part.em
      ? new THREE.MeshBasicMaterial({ color: col, vertexColors: true })
      : voMat(col, { vertexColors: true, toon: true, norm: voNormKindFor(key, 'item') });
    const mesh = new THREE.Mesh(geo, mat);
    if (part.role === 'tongue') mesh.name = 'snaketongue';
    if (part.ol > 0 && !part.em) _voBlOutline(mesh, part.ol, spec.ink,
      key === 'tool_pick' && part.role === 'tint');
    const piv = part.piv || [0, 0, 0];
    if (part.role === 'spin') {
      const sg = new THREE.Group();
      sg.name = 'hatspin';
      sg.position.set(piv[0], piv[1], piv[2]);
      sg.add(mesh);
      g.add(sg);
    } else {
      if (piv[0] || piv[1] || piv[2]) mesh.position.set(piv[0], piv[1], piv[2]);
      g.add(mesh);
    }
  }
  const s = scale !== undefined ? scale : 1;
  g.scale.set(s, s, s);
  g.isT3D = true;
  return g;
}

/* Sculpted Blender 3.6 tool (pick/axe/shovel/sword) tinted per TOOLMAT tier! */
function voBlenderToolMesh(id, s, centered) {
  if (typeof toolIdParts !== 'function' || typeof TOOL3D_KEY === 'undefined' || typeof TOOLMAT === 'undefined') return null;
  const p = toolIdParts(id);
  if (!p) return null;
  const key = 'tool_' + TOOL3D_KEY[p.t];
  const matDef = TOOLMAT[p.m];
  const inner = voBlenderItemMesh(key, s !== undefined ? s : 1, matDef ? matDef.col : 0xffffff);
  if (!inner) return null;
  const g = new THREE.Group();
  if (centered) inner.position.y = -(s !== undefined ? s : 1) * 0.5;
  g.add(inner);
  g.isT3D = true;
  return g;
}

const _VO_PG_GEAR = {
  pg_floppy: ['pg_pick', 0x4ca82b], pg_larppick: ['pg_pick', 0xd8b649], pg_hpick: ['pg_pick', 0xa8acb2], pg_disco: ['pg_pick', 0xf2d24a],
  pg_pshears: ['pg_shears', 0xe8822b], pg_clippers: ['pg_shears', 0x9aa0a6], pg_snips: ['pg_shears', 0xd81a1a], pg_rsnips: ['pg_shears', 0xf27ab0],
  pg_fscoop: ['pg_scoop', 0x4ca82b], pg_larpspade: ['pg_scoop', 0xd8b649], pg_hscoop: ['pg_scoop', 0xa8acb2], pg_gscoop: ['pg_scoop', 0xf27ab0],
  pg_chopglove: ['pg_chopglove', 0xa8322a], pg_svglove: ['pg_chopglove', 0x8a5c38],
  pg_plunger: ['pg_plunger', 0x8a5a32], pg_svplunger: ['pg_plunger', 0xc9a43a],
};

/* Sculpted Blender 3.6 weapons (pistol/shotgun/smg/sniper tinted per GUNMAT + bow + skate + 10 Dungeon Gadgets + 30 Purgatory Gear)! */
function voBlenderWpnMesh(id, s) {
  const sc = s !== undefined ? s : 1;
  if (typeof gunIdParts === 'function' && typeof WPN_KEY !== 'undefined' && typeof GUNMAT !== 'undefined') {
    const gp = gunIdParts(id);
    if (gp) {
      const m = voBlenderItemMesh('wpn_' + WPN_KEY[gp.t], sc, GUNMAT[gp.m] ? GUNMAT[gp.m].col : 0xffffff);
      if (m) return m;
    }
  }
  if (typeof IT !== 'undefined' && id === IT.BOW) return voBlenderItemMesh('wpn_bow', sc);
  if (typeof IT !== 'undefined' && id === IT.SKATE) return voBlenderItemMesh('skate', sc);
  if (typeof IT !== 'undefined' && id === IT.SUBBTN) return voBlenderItemMesh('subbtn', sc);
  if (typeof DEFS !== 'undefined' && DEFS[id] && DEFS[id].gadget) {
    const gk = DEFS[id].gadget;
    if (gk.startsWith('pg_')) {
      const mapped = _VO_PG_GEAR[gk];
      const blKey = mapped ? mapped[0] : gk;
      const tint = mapped ? mapped[1] : undefined;
      const inner = voBlenderItemMesh(blKey, 1, tint);
      if (inner) {
        const g = new THREE.Group();
        const pv = new THREE.Group();
        pv.rotation.x = -0.75;
        pv.position.y = 0.1;
        pv.piPivot = 1;
        pv.add(inner);
        g.add(pv);
        g.scale.set(sc, sc, sc);
        g.isT3D = true;
        return g;
      }
    }
    const gm = voBlenderItemMesh('gd_' + gk, sc * 1.1);
    if (gm) return gm;
  }
  return null;
}

/* Sculpted Blender 3.6 Store Hats (preserves G.name='hat', y=0.27 & hatspin!). */
function voBlenderHatMesh(kind) {
  const key = 'hat_' + kind;
  const g = voBlenderItemMesh(key, 1);
  if (!g) return null;
  g.name = 'hat';
  g.position.y = 0.27;
  return g;
}

/* Reconstruct a Blender vehicle (car, boat, plane) matching exact engine return shapes! */
function voBlenderVehicle(key) {
  if (typeof VO_BL_DATA === 'undefined' || !VO_BL_DATA[key]) return null;
  const spec = VO_BL_DATA[key];
  const G = new THREE.Group(), mats = [], wheels = [];
  let prop = null;
  for (let pi = 0; pi < spec.parts.length; pi++) {
    const part = spec.parts[pi];
    const geo = _voBlDecodeGeo(key + '_' + pi, part);
    if (!geo) continue;
    const mat = part.em
      ? new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true })
      : voMat(0xffffff, { unique: true, vertexColors: true, toon: true, norm: voNormKindFor(key, 'veh') });
    if (!part.em) mats.push(mat);
    const mesh = new THREE.Mesh(geo, mat);
    if (part.ol > 0 && !part.em) voAddOutline(mesh, part.ol, spec.ink);
    const piv = part.piv || [0, 0, 0];
    if (part.role === 'prop') {
      prop = new THREE.Group();
      prop.position.set(piv[0], piv[1], piv[2]);
      prop.add(mesh);
      G.add(prop);
    } else if (part.role && part.role.startsWith('wheel')) {
      const wg = new THREE.Group();
      wg.position.set(piv[0], piv[1], piv[2]);
      wg.add(mesh);
      G.add(wg);
      wheels.push(wg);
    } else {
      mesh.position.set(piv[0], piv[1], piv[2]);
      G.add(mesh);
    }
  }
  return { G, mats, wheels, prop };
}

/* Reconstruct a Purgatory Headliner Boss (pgbomber, pgbigpig, pgbigfrog) from Blender
   preserving EVERY named handle on legs{} expected by hnHAnim/hnPAnim/hnKAnim! */
function voBlenderPurgBoss(mt) {
  if (typeof VO_BL_DATA === 'undefined' || !VO_BL_DATA[mt]) return null;
  const spec = VO_BL_DATA[mt];
  const G = new THREE.Group();
  const body = new THREE.Group();
  G.add(body);
  const mats = [];
  const byRole = {};

  for (let pi = 0; pi < spec.parts.length; pi++) {
    const part = spec.parts[pi];
    const geo = _voBlDecodeGeo(mt + '_' + pi, part);
    if (!geo) continue;
    const mat = part.em
      ? new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true })
      : voMat(0xffffff, { unique: true, vertexColors: true, toon: true, rimStr: 0.8, norm: 'grain' });
    if (!part.em) mats.push(mat);
    const mesh = new THREE.Mesh(geo, mat);
    if (part.ol > 0 && !part.em) voAddOutline(mesh, part.ol * 0.85, spec.ink);
    const piv = part.piv || [0, 0, 0];
    let grp = byRole[part.role];
    if (!grp) {
      grp = new THREE.Group();
      grp.name = 'bl_' + part.role;
      grp.position.set(piv[0], piv[1], piv[2]);
      byRole[part.role] = grp;
    }
    grp.add(mesh);
  }

  const head = byRole.head || new THREE.Group();
  if (!byRole.head) head.position.set(0, mt === 'pgbomber' ? 0.98 : (mt === 'pgbigpig' ? 1.14 : 0.5), 0);
  body.add(head);
  if (byRole.body) body.add(byRole.body);
  if (byRole.core) {
    byRole.core.position.set(byRole.core.position.x - head.position.x, byRole.core.position.y - head.position.y, byRole.core.position.z - head.position.z);
    head.add(byRole.core);
  }
  const helmet = byRole.helmet || null;
  if (helmet) {
    helmet.position.set(helmet.position.x - head.position.x, helmet.position.y - head.position.y, helmet.position.z - head.position.z);
    head.add(helmet);
  }
  const jaw = byRole.jaw || new THREE.Group();
  jaw.position.set(jaw.position.x - head.position.x, jaw.position.y - head.position.y, jaw.position.z - head.position.z);
  head.add(jaw);

  const aL = byRole.armL || new THREE.Group();
  const aR = byRole.armR || new THREE.Group();
  body.add(aL); body.add(aR);
  const arms = [aL, aR];

  const lL = byRole.legL || new THREE.Group();
  const lR = byRole.legR || new THREE.Group();
  body.add(lL); body.add(lR);

  // Attach live googly eyes (hnEyes) so hnLook telegraphs track Dan natively!
  let eyes = null;
  if (typeof hnEyes === 'function' && typeof hnMat === 'function') {
    const w = hnMat(0xf6f3ea), k = hnMat(0x0a0a0a);
    if (mt === 'pgbomber') eyes = hnEyes(head, 0.08, 0.075, 0.22, 0.24, w, k);
    else if (mt === 'pgbigpig') eyes = hnEyes(head, 0.08, 0.085, 0.24, 0.21, w, k);
    else if (mt === 'pgbigfrog') eyes = hnEyes(head, 0.13, 0.15, 0.28, 0.11, w, k);
  }

  const legs = [];
  if (mt === 'pgbomber') {
    const plunger = byRole.plunger || new THREE.Group();
    plunger.position.set(plunger.position.x - aR.position.x, plunger.position.y - aR.position.y, plunger.position.z - aR.position.z);
    aR.add(plunger);
    const satchel = byRole.satchel || new THREE.Group();
    satchel.visible = false;
    body.add(satchel);
    Object.assign(legs, { body, head, jaw, eyes, helmet, arms, plunger, satchel, lg: [lL, lR] });
  } else if (mt === 'pgbigpig') {
    const gl = [byRole.gloveL, byRole.gloveR];
    gl[0].position.sub(aL.position);
    gl[1].position.sub(aR.position);
    aL.add(gl[0]); aR.add(gl[1]);
    const tell = new THREE.Mesh(voUnitBox(), voEmissive(0xff5a3a));
    tell.scale.set(0.16, 0.16, 0.16); tell.position.set(0, -0.54, 0); tell.visible = false;
    gl[1].add(tell);
    Object.assign(legs, { body, head, jaw, eyes, arms, gl, tell });
  } else if (mt === 'pgbigfrog') {
    const sac = byRole.sac || new THREE.Group();
    sac.position.set(sac.position.x - (head.position.x + jaw.position.x), sac.position.y - (head.position.y + jaw.position.y), sac.position.z - (head.position.z + jaw.position.z));
    jaw.add(sac);
    Object.assign(legs, { body, head, jaw, eyes, arms, legsA: [lL, lR], sac });
  }
  return { G, legs, mats };
}

/* Reconstruct Malgorath's adds (mgmorsel, mghusk, mgbloat) from Blender with mg3a animator! */
function voBlenderMalgAdd(mt) {
  const r = voBlenderMobMesh(mt);
  if (!r || !r.G) return null;
  r.G.userData.mg3a = function (dt, e) {
    if (typeof voAnimMob === 'function' && typeof MOBT !== 'undefined' && MOBT[mt]) {
      voAnimMob(e, dt, MOBT[mt]);
    }
    if (e && e.mesh) e.mesh.rotation.y = e.yaw || 0;
  };
  return r;
}

/* Reconstruct Dan (char_dan) or AI Bots (bot_brad, bot_creepah, bot_honeybee) from Blender
   preserving EVERY handle expected by syncArmTool, voSyncArmorModel, voBuildHat & voTickCharExtras! */
function voBlenderCharModel(key, skinCol) {
  if (typeof VO_BL_DATA === 'undefined' || !VO_BL_DATA[key]) return null;
  const spec = VO_BL_DATA[key];
  const G = new THREE.Group();
  const sh = voGroundShadow(spec.sr || 0.45);
  if (sh) G.add(sh);
  const mats = [];
  const byRole = {};

  for (let pi = 0; pi < spec.parts.length; pi++) {
    const part = spec.parts[pi];
    const geo = _voBlDecodeGeo(key + '_' + pi, part);
    if (!geo) continue;
    const isWing = part.role === 'wingL' || part.role === 'wingR';
    const mat = part.em
      ? new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true })
      : voMat(0xffffff, {
          unique: !isWing,
          vertexColors: true,
          toon: !isWing,
          norm: isWing ? false : 'skin',
          transparent: isWing,
          opacity: isWing ? 0.68 : undefined,
          depthWrite: isWing ? false : undefined,
        });
    if (!part.em && !isWing) mats.push(mat);
    const mesh = new THREE.Mesh(geo, mat);
    if (part.ol > 0 && !part.em && !isWing) voAddOutline(mesh, part.ol * 0.85, spec.ink);
    const piv = part.piv || [0, 0, 0];
    let grp = byRole[part.role];
    if (!grp) {
      grp = new THREE.Group();
      grp.name = 'bl_' + part.role;
      grp.position.set(piv[0], piv[1], piv[2]);
      byRole[part.role] = grp;
    }
    grp.add(mesh);
  }

  const body = byRole.body || new THREE.Group();
  G.add(body);
  const head = byRole.head || new THREE.Group();
  if (!byRole.head) head.position.set(0, 1.62, 0);
  G.add(head);
  if (byRole.core) {
    byRole.core.position.set(byRole.core.position.x - head.position.x, byRole.core.position.y - head.position.y, byRole.core.position.z - head.position.z);
    head.add(byRole.core);
  }
  const aL = byRole.armL || new THREE.Group();
  const aR = byRole.armR || new THREE.Group();
  const lL = byRole.legL || new THREE.Group();
  const lR = byRole.legR || new THREE.Group();
  G.add(aL); G.add(aR); G.add(lL); G.add(lR);

  let _wings = null;
  if (byRole.wingL && byRole.wingR) {
    G.add(byRole.wingL); G.add(byRole.wingR);
    _wings = [{ g: byRole.wingL, s: -1 }, { g: byRole.wingR, s: 1 }];
  }
  let _ants = null;
  if (byRole.antL && byRole.antR) {
    for (const [ag, s] of [[byRole.antL, -1], [byRole.antR, 1]]) {
      ag.position.set(ag.position.x - head.position.x, ag.position.y - head.position.y, ag.position.z - head.position.z);
      head.add(ag);
    }
    _ants = [{ g: byRole.antL, s: -1 }, { g: byRole.antR, s: 1 }];
  }
  const _lids = typeof _voCharEyes === 'function' ? _voCharEyes(head, skinCol || 0xf0be92, mats) : [];
  const shoes = [lL.children[0] || lL, lR.children[0] || lR];
  return { G, head, aL, aR, lL, lR, shoes, mats, _lids, _blinkT: 0, _wings, _ants, body };
}

/* Reconstruct ANY of the 22 P3 Purgatory Cast mobs & NPCs from the 18 Batch 8 Blender models,
   preserving EVERY G.userData.pr handle & legs[] swing entry expected by p3_mobs.js / p3_npcs.js! */
var _VO_PG_SEQ = 0;
function voBlenderPurgCast(mt) {
  if (mt === 'pgshand') return null;
  if (typeof VO_BL_DATA === 'undefined') return null;
  let key = mt, sc = 1, lying = false;
  if (mt === 'pghollow') { key = 'pgwhat'; lying = true; }
  else if (mt === 'pgrat2') { key = 'pgrat'; sc = 0.5; }
  else if (mt === 'pgrat4') { key = 'pgrat'; sc = 0.25; }
  else if (mt === 'pgratb') { key = 'pgrat'; }
  const spec = VO_BL_DATA[key];
  if (!spec) return null;

  const n = _VO_PG_SEQ++;
  const feltCols = (typeof PM_FELT !== 'undefined' && PM_FELT.length) ? PM_FELT : ['#4ca82b', '#d9822b', '#3f6fb5', '#7a4fa0'];
  const feltHex = feltCols[n % feltCols.length];
  const feltCol = voColNum(feltHex);

  const G = new THREE.Group();
  const root = new THREE.Group();
  if (sc !== 1) root.scale.set(sc, sc, sc);
  G.add(root);
  const mats = [], legs = [];
  const byRole = {};

  for (let pi = 0; pi < spec.parts.length; pi++) {
    const part = spec.parts[pi];
    const geo = _voBlDecodeGeo(key + '_' + pi, part);
    if (!geo) continue;
    const isTint = part.role && part.role.endsWith('_tint');
    const baseRole = isTint ? part.role.slice(0, -5) : part.role;
    const col = isTint ? feltCol : 0xffffff;
    const mat = part.em
      ? new THREE.MeshBasicMaterial({ color: col, vertexColors: true })
      : voMat(col, { unique: true, vertexColors: true, toon: true, rimStr: 0.78, norm: 'grain' });
    if (!part.em) mats.push(mat);
    const mesh = new THREE.Mesh(geo, mat);
    if (part.ol > 0 && !part.em) voAddOutline(mesh, part.ol * 0.85, spec.ink);
    const piv = part.piv || [0, 0, 0];
    let grp = byRole[baseRole];
    if (!grp) {
      grp = new THREE.Group();
      grp.name = 'bl_' + baseRole;
      grp.position.set(piv[0], piv[1], piv[2]);
      grp._wpiv = [piv[0], piv[1], piv[2]];
      byRole[baseRole] = grp;
    }
    grp.add(mesh);
  }

  const _reparent = (child, par) => {
    if (!child || !par) return;
    const cp = child._wpiv || [child.position.x, child.position.y, child.position.z];
    const pp = par._wpiv || [par.position.x, par.position.y, par.position.z];
    child.position.set(cp[0] - pp[0], cp[1] - pp[1], cp[2] - pp[2]);
    par.add(child);
  };

  const parts = { root, eyes: [], kind: mt };
  if (sc !== 1) parts.sc = sc;

  if (key === 'pgoldgoat' || key === 'pgoldergoat') {
    const seat = byRole.seat || new THREE.Group();
    root.add(seat);
    const body = byRole.body || new THREE.Group();
    _reparent(body, seat);
    const legsG = byRole.legsG || new THREE.Group();
    _reparent(legsG, body);
    const armL = byRole.armL || new THREE.Group();
    const armR = byRole.armR || new THREE.Group();
    _reparent(armL, body); _reparent(armR, body);
    const head = byRole.head || new THREE.Group();
    _reparent(head, body);
    const jaw = byRole.jaw || null;
    if (jaw) _reparent(jaw, head);
    Object.assign(parts, { seat, body, legsG, head, jaw, armL, armR });
  } else if (key === 'pghand') {
    const palm = byRole.palm || new THREE.Group();
    root.add(palm);
    const thumb = byRole.thumb || null;
    if (thumb) _reparent(thumb, palm);
    const fingers = [];
    for (let i = 0; i < 4; i++) {
      const a = byRole['f' + i + 'a'];
      const b = byRole['f' + i + 'b'];
      if (!a) continue;
      const f = new THREE.Group();
      f.position.set(a.position.x - palm.position.x, a.position.y - palm.position.y, a.position.z - palm.position.z);
      f.rotation.y = (i - 1.5) * 0.28;
      palm.add(f);
      const ax = a.position.x, ay = a.position.y, az = a.position.z;
      a.position.set(0, 0, 0);
      f.add(a);
      if (b) {
        b.position.set(b.position.x - ax, b.position.y - ay, b.position.z - az);
        a.add(b);
      }
      fingers.push({ f, a, b: b || new THREE.Group(), ph: i * 1.7 });
    }
    Object.assign(parts, { palm, fingers, thumb, hand: 1 });
  } else {
    const body = byRole.body || null;
    if (body) root.add(body);
    const host = (key === 'pgwhat' || key === 'pgposs' || key === 'pgcomic') && body ? body : root;
    const head = byRole.head || null;
    if (head) _reparent(head, byRole.neck || host);
    const jaw = byRole.jaw || null;
    if (jaw) _reparent(jaw, head || host);
    const armL = byRole.armL || null;
    const armR = byRole.armR || null;
    if (armL) _reparent(armL, host);
    if (armR) _reparent(armR, host);
    Object.assign(parts, { body: body || root, head, jaw, armL, armR });

    if (byRole.legL) { root.add(byRole.legL); legs.push({ g: byRole.legL, ph: 0, ax: 'x', base: 0, amp: 0.58 }); parts.legL = byRole.legL; }
    if (byRole.legR) { root.add(byRole.legR); legs.push({ g: byRole.legR, ph: Math.PI, ax: 'x', base: 0, amp: 0.58 }); parts.legR = byRole.legR; }
    for (let i = 0; i < 4; i++) {
      const fl = byRole['leg' + i];
      if (fl) { root.add(fl); legs.push({ g: fl, ph: i * 1.7, ax: 'x', base: 0, amp: 0.9 }); }
    }
    for (const [rn, ph] of [['legFL', 0], ['legFR', Math.PI], ['legBL', Math.PI], ['legBR', 0]]) {
      if (byRole[rn]) { root.add(byRole[rn]); legs.push({ g: byRole[rn], ph, ax: 'x', base: 0, amp: 0.6 }); }
    }
    if (byRole.lump) { _reparent(byRole.lump, host); parts.lump = byRole.lump; }
    if (byRole.neck) { root.add(byRole.neck); parts.neck = byRole.neck; }
    if (byRole.wingL && byRole.wingR) { root.add(byRole.wingL); root.add(byRole.wingR); parts.wings = [byRole.wingL, byRole.wingR]; }
    if (byRole.fish) { _reparent(byRole.fish, armR || root); parts.fish = byRole.fish; }
    if (byRole.stickL && byRole.stickR) {
      _reparent(byRole.stickL, armL || root); _reparent(byRole.stickR, armR || root);
      parts.sticks = [byRole.stickL, byRole.stickR];
    }
    if (byRole.hair) { _reparent(byRole.hair, head || root); parts.hair = byRole.hair; }
    if (byRole.tongue) {
      _reparent(byRole.tongue, head || root);
      byRole.tongue.scale.set(1, 1, 0.01);
      byRole.tongue.visible = false;
      parts.tongueG = byRole.tongue;
    }
    if (byRole.cleaver) { _reparent(byRole.cleaver, armR || root); parts.cleaver = byRole.cleaver; }
    if (byRole.ladle) { _reparent(byRole.ladle, armL || root); byRole.ladle.visible = false; parts.ladle = byRole.ladle; }
    if (key === 'pgwhat' || key === 'pgcomic') { parts.bob = 1; parts.col = feltHex; }
    if (key === 'pgposs') { parts.bob = 0; parts.col = '#7a4fa0'; }
    if (lying) {
      // Tuck the mitts across the chest before laying the puppet on its side.
      armL.position.set(-0.18, 0.42, 0.26);
      armR.position.set(0.18, 0.42, 0.26);
      root.scale.x = 0.25 / 0.30;
      root.rotation.z = Math.PI / 2;
      root.position.set(0.5, 0.25, 0);
      G.rotation.y = ((n % 3) - 1) * 0.5;
    }
  }

  if (key === 'pgwhat') {
    parts.googly = (PMR.n++ * 37 + 11) % 10 < 3;
    if (parts.googly) {
      const eyes = lying ? { s: 0.16, gap: 0.13, style: 'slit' }
                         : { s: 0.18, gap: 0.14, style: 'googly', crook: true };
      parts.eyes = pmFaceEyes(null, parts.head, { eyes, d: 0.54 }, 0.20, 0.30, n);
    }
  }
  for (const g of [byRole.pupilL, byRole.pupilR]) {
    if (!g) continue;
    _reparent(g, parts.head);
    const p = g.children[0];
    // The pupil is already sized in Blender. Only its travel depends on its radius.
    const radius = Math.max(...p.geometry.attributes.position.array);
    parts.eyes.push({ g, p, s: radius * 4, baseScale: 1 });
  }
  G.userData.pr = parts;
  G.userData.pmats = mats;
  return { G, legs, mats };
}

/* Keep the animation controls used by the stage props, Hero Hog and Stagehand. */
function voBlenderPurgProp(mt) {
  if (typeof VO_BL_DATA === 'undefined') return null;
  if (mt === 'pgpiglet' || mt === 'pgtoss') {
    const base = voBlenderPurgCast('pgpig');
    if (!base || !base.G) return null;
    const G = new THREE.Group();
    const body = base.G;
    body.scale.set(0.72, 0.72, 0.72);
    G.add(body);
    const hat = voBlenderItemMesh('hat_tophat', 0.55) || new THREE.Group();
    hat.position.set(0, 0.86, 0.52);
    hat.visible = false;
    body.add(hat);
    const rawLegs = base.legs.map(l => l.g);
    body.userData.pig = { body, legs: rawLegs, hat };
    if (mt === 'pgtoss') {
      const legs = [];
      Object.assign(legs, { body, legs: rawLegs, hat });
      return { G, legs, mats: base.mats };
    }
    return { G, legs: base.legs, mats: base.mats };
  }
  const _PROPS = { pghog: 1, pgstation: 1, pgcleat: 1, pgbigone: 1, pgspot: 1, pgbundle: 1, pgfinger: 1, pgtip: 1, pgelbow: 1, pgshand: 1 };
  if (!_PROPS[mt] || !VO_BL_DATA[mt]) return null;
  const spec = VO_BL_DATA[mt];
  const G = new THREE.Group();
  const mats = [], legs = [];
  const byRole = {};

  for (let pi = 0; pi < spec.parts.length; pi++) {
    const part = spec.parts[pi];
    const geo = _voBlDecodeGeo(mt + '_' + pi, part);
    if (!geo) continue;
    const baseRole = part.role && part.role.endsWith('_em') ? part.role.slice(0, -3) : part.role;
    const mat = part.em
      ? new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true })
      : voMat(0xffffff, { unique: true, vertexColors: true, toon: true, rimStr: 0.72, norm: 'grain' });
    if (!part.em) mats.push(mat);
    const mesh = new THREE.Mesh(geo, mat);
    if (part.ol > 0 && !part.em) voAddOutline(mesh, part.ol * 0.85, spec.ink);
    const piv = part.piv || [0, 0, 0];
    let grp = byRole[baseRole];
    if (!grp) {
      grp = new THREE.Group();
      grp.name = 'bl_' + baseRole;
      grp.position.set(piv[0], piv[1], piv[2]);
      grp._wpiv = [piv[0], piv[1], piv[2]];
      byRole[baseRole] = grp;
    }
    grp.add(mesh);
  }

  if (mt === 'pgshand') {
    const palm = byRole.palm;
    if (!palm) return null;
    G.add(palm);
    legs.palm = palm;
    legs.fingers = [];
    for (let i = 0; i < 4; i++) {
      const f = byRole['finger' + i], bd = byRole['bandage' + i];
      if (!f || !bd) return null;
      const pp = palm._wpiv || [0, 0, 0], fp = f._wpiv || [0, 0, 0], bp = bd._wpiv || [0, 0, 0];
      f.position.set(fp[0] - pp[0], fp[1] - pp[1], fp[2] - pp[2]);
      palm.add(f);
      bd.position.set(bp[0] - fp[0], bp[1] - fp[1], bp[2] - fp[2]);
      bd.visible = false;
      f.add(bd);
      legs.fingers.push({ f, bd });
    }
  } else if (mt === 'pgstation') {
    if (byRole.base) G.add(byRole.base);
    if (byRole.handle) { G.add(byRole.handle); legs.handle = byRole.handle; }
  } else if (mt === 'pgcleat') {
    const lever = byRole.lever || new THREE.Group();
    G.add(lever);
    if (byRole.arm) {
      byRole.arm.position.set(byRole.arm._wpiv[0] - lever._wpiv[0], byRole.arm._wpiv[1] - lever._wpiv[1], byRole.arm._wpiv[2] - lever._wpiv[2]);
      lever.add(byRole.arm);
      legs.arm = byRole.arm;
    }
    legs.lever = lever;
    if (byRole.cleat) { G.add(byRole.cleat); legs.cleat = byRole.cleat; }
  } else if (mt === 'pgbigone') {
    if (byRole.body) G.add(byRole.body);
    if (byRole.fuse) { G.add(byRole.fuse); legs.fuse = byRole.fuse; }
  } else if (mt === 'pgspot') {
    const yoke = byRole.yoke || new THREE.Group();
    G.add(yoke);
    legs.yoke = yoke;
    if (byRole.can) {
      byRole.can.position.set(byRole.can._wpiv[0] - yoke._wpiv[0], byRole.can._wpiv[1] - yoke._wpiv[1], byRole.can._wpiv[2] - yoke._wpiv[2]);
      yoke.add(byRole.can);
      legs.can = byRole.can;
    }
  } else {
    for (const k in byRole) G.add(byRole[k]);
  }
  return { G, legs, mats };
}

/* Reconstruct HERO MALGORATH (demon) from Blender with articulated splitting mandibles,
   pulsing molten furnace belly, swaying clawed arms w/ palm hand-eyes & bedrock-tipped tail! */
function voBlenderMalgHero() {
  if (typeof VO_BL_DATA === 'undefined' || !VO_BL_DATA.demon) return null;
  const spec = VO_BL_DATA.demon;
  const G = new THREE.Group();
  const mats = [];
  const byRole = {};

  for (let pi = 0; pi < spec.parts.length; pi++) {
    const part = spec.parts[pi];
    const geo = _voBlDecodeGeo('demon_' + pi, part);
    if (!geo) continue;
    const baseRole = part.role && part.role.endsWith('_em') ? part.role.slice(0, -3) : part.role;
    const mat = part.em
      ? new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true })
      : voMat(0xffffff, { unique: true, vertexColors: true, toon: true, rimStr: 0.95, norm: 'scale', normStr: 1.15 });
    if (!part.em) mats.push(mat);
    const mesh = new THREE.Mesh(geo, mat);
    if (part.ol > 0 && !part.em) voAddOutline(mesh, part.ol * 0.85, spec.ink);
    const piv = part.piv || [0, 0, 0];
    let grp = byRole[baseRole];
    if (!grp) {
      grp = new THREE.Group();
      grp.name = 'bl_' + baseRole;
      grp.position.set(piv[0], piv[1], piv[2]);
      grp._wpiv = [piv[0], piv[1], piv[2]];
      byRole[baseRole] = grp;
    }
    grp.add(mesh);
  }

  const _rp = (ch, par) => {
    if (!ch || !par) return;
    const cp = ch._wpiv || [0, 0, 0], pp = par._wpiv || [0, 0, 0];
    ch.position.set(cp[0] - pp[0], cp[1] - pp[1], cp[2] - pp[2]);
    par.add(ch);
  };

  if (byRole.body) G.add(byRole.body);
  if (byRole.canopy) _rp(byRole.canopy, byRole.body);
  if (byRole.scenery) _rp(byRole.scenery, byRole.body);
  if (byRole.core) G.add(byRole.core);
  if (byRole.legL) G.add(byRole.legL);
  if (byRole.legR) G.add(byRole.legR);
  if (byRole.armL) G.add(byRole.armL);
  if (byRole.armR) G.add(byRole.armR);
  if (byRole.tail) G.add(byRole.tail);
  const head = byRole.head || new THREE.Group();
  G.add(head);
  if (byRole.mandL) _rp(byRole.mandL, head);
  if (byRole.mandR) _rp(byRole.mandR, head);

  G.userData.mgProxy = 1;
  G.userData.voMalgHero = {
    t: 0,
    head,
    mandL: byRole.mandL || null,
    mandR: byRole.mandR || null,
    armL: byRole.armL || null,
    armR: byRole.armR || null,
    tail: byRole.tail || null,
    core: byRole.core || null,
  };
  return { G, legs: [], mats };
}

Object.assign(VOEX, {
  voBlenderMobMesh, voBlenderItemMesh, voBlenderToolMesh, voBlenderWpnMesh,
  voBlenderHatMesh, voBlenderVehicle, voBlenderPurgBoss, voBlenderPurgCast,
  voBlenderPurgProp, voBlenderMalgAdd, voBlenderMalgHero, voBlenderCharModel,
});
