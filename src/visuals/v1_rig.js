/* ---- PART 58: v1_rig.js ---- */
/* ===================================================================== */
/* PART 58 (Grand Cartoony Overhaul) — articulated squash-and-stretch    */
/* mob rig builder, expressive blinking eyes/brows/jaws, unified motion  */
/* controller, and cartoony topple-and-poof death prop system.           */
/* ===================================================================== */

/* Create a standardized cartoony articulated rig root.
   sq sits at ground y=0 so scaling (1.18, 0.84, 1.18) squashes cleanly onto the floor! */
function voRig(opts) {
  const o = opts || {};
  const G = new THREE.Group();
  const sq = new THREE.Group();
  G.add(sq);
  const rig = {
    G, sq,
    body: null, head: null, jaw: null,
    eyes: [], brows: [],
    aL: null, aR: null, lL: null, lR: null,
    wings: [], tail: [], extra: [],
    mats: [], emMats: [], legs: [],
    voRig: 1,
    kind: o.kind || 'biped',
    ink: o.ink !== undefined ? o.ink : 0x16111e,
    outline: o.outline || 0,
    baseScale: o.scale || 1,
    _sqX: 1, _sqY: 1, _sqZ: 1,
    _sqVX: 0, _sqVY: 0, _sqVZ: 0,
    _blinkT: 0, _blinkPhase: ((o.seed || 0) * 1.37) % 3.6,
    _hurtPrev: 0, _atkMax: 0,
    _idleT: (o.seed || 0) * 0.7,
    _recoil: 0,
  };
  if (o.shadowRadius) {
    const sh = voGroundShadow(o.shadowRadius);
    if (sh) G.add(sh);
  }
  return rig;
}

/* Add a scaled unit-box part to parent, optionally registering its material for flash or emissive glow. */
function voPart(rig, parent, w, h, d, col, x, y, z, opts) {
  const o = opts || {};
  const geo = o.sphere ? voUnitSphere() : voUnitBox();
  let mat;
  if (o.emissiveOnly) {
    mat = voEmissive(col, o.emissiveIntensity !== undefined ? o.emissiveIntensity : 1.0);
  } else if (o.face) {
    const ft = new THREE.CanvasTexture(o.face);
    ft.magFilter = THREE.NearestFilter;
    ft.minFilter = THREE.NearestFilter;
    const baseM = voMat(col, { unique: !o.shared, emissive: o.emissive, emissiveIntensity: o.emissiveIntensity, rimCol: o.rimCol, rimStr: o.rimStr, toon: o.toon });
    const faceM = voMat(0xffffff, { unique: !o.shared, map: ft, emissive: o.emissive, emissiveIntensity: o.emissiveIntensity, rimCol: o.rimCol, rimStr: o.rimStr, toon: o.toon });
    mat = [baseM, baseM, baseM, baseM, faceM, baseM];
    if (rig && !o.noFlash) { rig.mats.push(baseM, faceM); }
  } else {
    mat = voMat(col, {
      unique: !o.noFlash && !o.shared,
      emissive: o.emissive,
      emissiveIntensity: o.emissiveIntensity,
      transparent: o.transparent,
      opacity: o.opacity,
      depthWrite: o.depthWrite,
      side: o.side,
      rimCol: o.rimCol,
      rimStr: o.rimStr,
      toon: o.toon,
      glint: o.glint,
    });
    if (rig) {
      if (o.noFlash || o.emissiveOnly) rig.emMats.push(mat);
      else rig.mats.push(mat);
    }
  }
  const m = new THREE.Mesh(geo, mat);
  m.scale.set(w, h, d);
  m.position.set(x || 0, y || 0, z || 0);
  if (o.rx) m.rotation.x = o.rx;
  if (o.ry) m.rotation.y = o.ry;
  if (o.rz) m.rotation.z = o.rz;
  if (o.name) m.name = o.name;
  const ol = o.outline !== undefined ? o.outline : (rig ? rig.outline : 0);
  if (ol > 0) voAddOutline(m, ol, o.ink !== undefined ? o.ink : (rig ? rig.ink : 0x16111e));
  parent.add(m);
  return m;
}

/* Expressive 3D cartoon eyes with dark socket, sclera, pupil, blinking eyelid, and optional glow. */
function voEyes(rig, head, opts) {
  const o = opts || {};
  const z = o.z !== undefined ? o.z : 0.255;
  const y = o.y !== undefined ? o.y : 0.04;
  const sx = o.sx !== undefined ? o.sx : 0.12;
  const ew = o.w !== undefined ? o.w : 0.11;
  const eh = o.h !== undefined ? o.h : 0.11;
  const pw = o.pw !== undefined ? o.pw : ew * 0.56;
  const ph = o.ph !== undefined ? o.ph : eh * 0.62;
  const sclCol = o.sclera !== undefined ? o.sclera : 0xffffff;
  const pupCol = o.pupil !== undefined ? o.pupil : 0x181320;
  const glow = !!o.glow;
  const out = [];
  for (const s of [-1, 1]) {
    const g = new THREE.Group();
    g.position.set(s * sx, y, z);
    // Optional dark comic eye socket frame
    if (o.socket !== false) {
      voPart(rig, g, ew * 1.18, eh * 1.18, 0.018, o.socketCol || 0x1a1324, 0, 0, -0.004, { noFlash: true, toon: false, outline: 0 });
    }
    const scl = voPart(rig, g, ew, eh, 0.022, sclCol, 0, 0, 0.002, { emissiveOnly: glow, noFlash: true, outline: 0 });
    const pup = o.noPupil ? null : voPart(rig, g, pw, ph, 0.026, pupCol, 0, o.py || 0, 0.008, { emissiveOnly: !!o.glowPupil, noFlash: true, outline: 0 });
    // Tiny bright cartoon glint speck on the eye
    if (o.spark !== false) {
      voPart(rig, g, ew * 0.24, eh * 0.24, 0.01, 0xffffff, -ew * 0.18, eh * 0.18, 0.024, { emissiveOnly: true, noFlash: true, outline: 0 });
    }
    // Eyelid bar (scales Y from 0 to 1 on blink)
    const lid = voPart(rig, g, ew * 1.22, eh * 1.22, 0.032, o.lidCol !== undefined ? o.lidCol : 0x2b2434, 0, eh * 0.52, 0.012, { noFlash: true, outline: 0 });
    lid.scale.y = 0.001;
    lid.visible = false;
    head.add(g);
    const rec = { g, scl, pup, lid, baseH: eh * 1.22, side: s };
    rig.eyes.push(rec);
    out.push(rec);
  }
  return out;
}

/* Expressive angled cartoon eyebrow bars for angry/furrowed/surprised bosses & hostiles. */
function voBrows(rig, head, opts) {
  const o = opts || {};
  const z = o.z !== undefined ? o.z : 0.268;
  const y = o.y !== undefined ? o.y : 0.125;
  const sx = o.sx !== undefined ? o.sx : 0.12;
  const w = o.w !== undefined ? o.w : 0.16;
  const h = o.h !== undefined ? o.h : 0.048;
  const col = o.col !== undefined ? o.col : 0x1e1624;
  const angle = o.angle !== undefined ? o.angle : 0.26;
  const out = [];
  for (const s of [-1, 1]) {
    const piv = new THREE.Group();
    piv.position.set(s * sx, y, z);
    const bar = voPart(rig, piv, w, h, 0.035, col, 0, 0, 0, { outline: 0, noFlash: !!o.noFlash });
    piv.rotation.z = s * angle;
    head.add(piv);
    const rec = { g: piv, bar, side: s, baseY: y, baseAng: piv.rotation.z };
    rig.brows.push(rec);
    out.push(rec);
  }
  return out;
}

/* Trigger a volume-preserving cartoony squash/stretch impulse on a mob or rig. */
function voSquash(eOrRig, sx, sy, sz) {
  const r = eOrRig && eOrRig.voRig ? eOrRig : (eOrRig && eOrRig.mesh && eOrRig.mesh.userData && eOrRig.mesh.userData.voRig);
  if (!r) return;
  r._sqX = sx;
  r._sqY = sy;
  r._sqZ = sz !== undefined ? sz : sx;
}

/* Unified cartoony procedural animation tick (idle bounce, blinks, walk/trot/scuttle/fly,
   attack anticipation/follow-through, hurt recoil, fuse balloon-swell). */
function voAnimMob(e, dt, T, travel) {
  const r = e && e.mesh && e.mesh.userData && e.mesh.userData.voRig;
  if (!r || !r.sq) return false;
  const d = Math.min(dt || 0, 0.1);
  r._idleT += d;
  const stride = travel == null ? d * Math.hypot(e.vx || 0, e.vz || 0)
    : e.hurtT > 0.25 ? 0 : travel;
  const hv = dt > 0 ? stride / dt : 0;
  const moveAmt = Math.min(1, hv / Math.max(0.6, (T && T.spd ? T.spd * 1.4 : 2.2)));

  // Continuous distance-dependent LOD for outlines & animation detail (never throttles showcase mobs or headless synthetic rigs)
  let farAnimLod = false;
  let animLod = 1;
  if (typeof e.x === 'number' && typeof e.z === 'number' && typeof P !== 'undefined' && P) {
    const cx = (typeof camera !== 'undefined' && camera && camera.position) ? camera.position.x : P.x;
    const cz = (typeof camera !== 'undefined' && camera && camera.position) ? camera.position.z : P.z;
    const dx = e.x - cx, dz = e.z - cz;
    const dist = Math.sqrt(dx * dx + dz * dz);
    const ls = typeof lodScale === 'function' ? lodScale() : 1.0;
    const isBoss = !!(T && T.boss);
    const outNear = (isBoss ? 44 : 22) * ls, outFar = (isBoss ? 72 : 40) * ls;
    const ot = e.showcase ? 0 : Math.min(1, Math.max(0, (dist - outNear) / (outFar - outNear)));
    const outW = 1 - ot * ot * (3 - 2 * ot);
    const hideOut = outW <= 0.005;
    if (r._lodOut !== hideOut || Math.abs((r._lodOutW === undefined ? -1 : r._lodOutW) - outW) > 0.025) {
      if (!r._outlines) {
        r._outlines = [];
        if (e.mesh && typeof e.mesh.traverse === 'function') {
          e.mesh.traverse(n => {
            if (n.isMesh && (n.name === 'vo_outline' || (n.userData && n.userData.voOutline))) r._outlines.push(n);
          });
        }
      }
      for (let oi = 0; oi < r._outlines.length; oi++) {
        const o = r._outlines[oi];
        const baseT = (o.userData && o.userData.voOutT) || 0.06;
        const sc = 1 + baseT * outW;
        if (o.scale && o.scale.set) o.scale.set(sc, sc, sc);
        o.visible = !hideOut;
      }
      r._lodOut = hideOut;
      r._lodOutW = outW;
    }
    if (!e.showcase && !isBoss) {
      const at = Math.min(1, Math.max(0, (dist - 22) / 30));
      animLod = 1 - at * at * (3 - 2 * at);
      if (animLod <= 0.005 && !(e.hurtT > 0) && !(e.fuse > 0)) farAnimLod = true;
    }
  }
  if (farAnimLod) {
    // Lightweight far-distance stride only (skip spring squash, breathing & eye blinks)
    if (r.legs && r.legs.length && moveAmt > 0.05) {
      e.anim = (e.anim || 0) + stride * 2.55;
      const swingScale = Math.min(1, moveAmt);
      for (let i = 0; i < r.legs.length; i++) {
        const L = r.legs[i];
        if (!L || !L.g || !L.g.rotation) continue;
        const sw = Math.sin(e.anim + (L.ph || 0)) * (L.amp || 0.7) * swingScale;
        if (L.ax === 'z') L.g.rotation.z = (L.base || 0) + sw * 0.6;
        else L.g.rotation.x = (L.base || 0) + sw;
      }
    }
    return true;
  }

  // Hurt recoil impulse detection
  const ht = e.hurtT || 0;
  if (ht > r._hurtPrev + 0.05) {
    voSquash(r, 1.24, 0.78, 1.24);
    r._recoil = 0.28;
  }
  r._hurtPrev = ht;
  if (r._recoil > 0) r._recoil = Math.max(0, r._recoil - d * 1.6);

  // Spring-damper squash & stretch back to (1,1,1) with slight comic overshoot
  const k = 110, damp = 11;
  r._sqVX += (1 - r._sqX) * k * d; r._sqVX *= Math.max(0, 1 - damp * d); r._sqX += r._sqVX * d;
  r._sqVY += (1 - r._sqY) * k * d; r._sqVY *= Math.max(0, 1 - damp * d); r._sqY += r._sqVY * d;
  r._sqVZ += (1 - r._sqZ) * k * d; r._sqVZ *= Math.max(0, 1 - damp * d); r._sqZ += r._sqVZ * d;

  // Idle breathing + walk bounce (continuously attenuated with distance)
  const breath = Math.sin(r._idleT * 2.6 + r._blinkPhase) * 0.032 * animLod;
  const walkBob = moveAmt > 0.05 ? Math.abs(Math.sin((e.anim || 0) * 1.0)) * 0.065 * moveAmt * animLod : 0;
  let fuseSwell = 1;
  let jx = 0, jz = 0;
  if (e.fuse && e.fuse > 0) {
    const f = Math.min(1.5, e.fuse);
    fuseSwell = 1 + f * 0.22 + Math.sin(r._idleT * 32) * 0.05 * f;
    jx = Math.sin(r._idleT * 53) * 0.035 * f;
    jz = Math.cos(r._idleT * 47) * 0.035 * f;
  }

  r.sq.scale.set(
    Math.max(0.4, (r._sqX - breath * 0.45) * fuseSwell),
    Math.max(0.4, (r._sqY + breath + walkBob * 0.4) * (1 + (fuseSwell - 1) * 0.65)),
    Math.max(0.4, (r._sqZ - breath * 0.45) * fuseSwell)
  );
  r.sq.position.set(jx, walkBob * 0.45, jz);
  r.sq.rotation.x = -r._recoil * 0.85;
  if (e.mt === 'spider' || e.mt === 'infernis') {
    r.sq.rotation.x += e.rush ? .25 : -.25 * (e.windup || 0);
  }

  // Standard limb swing (legs[] pushed by rig builders; skip raw wing groups used by dragonBrain)
  const backing = e.mt === 'skel' && e.vx * Math.sin(e.yaw) + e.vz * Math.cos(e.yaw) < 0;
  e.anim = (e.anim || 0) + stride * (backing ? -3.4 : 3.4);
  for (let i = 0; i < r.legs.length; i++) {
    const L = r.legs[i];
    if (!L || !L.g || !L.g.rotation) continue;
    const sw = Math.sin(e.anim + L.ph) * L.amp * Math.min(1, hv);
    if (L.ax === 'x') L.g.rotation.x = (L.base || 0) + sw;
    else if (L.ax === 'y') L.g.rotation.y = (L.base || 0) + sw;
    else L.g.rotation.z = (L.base || 0) + sw * 0.6;
  }

  // Attack anticipation & snappy follow-through
  const atk = e.atkT || 0;
  if (atk > r._atkMax) r._atkMax = atk;
  if (atk <= 0) r._atkMax = 0;
  const ap = r._atkMax > 0.01 ? atk / r._atkMax : 0; // 1 -> 0
  if ((e.mt === 'zombie' || e.mt === 'skel') && r.aL && r.aR) {
    const draw = e.windup || 0;
    const release = e.recover || 0;
    if (e.mt === 'zombie') {
      // Preserve the authored asymmetry of the procedural shoulders.
      if (!r.armRest) r.armRest = [r.aL.rotation.x, r.aR.rotation.x];
      const swing = -0.65 * draw + 0.18 * release;
      r.aL.rotation.x = r.armRest[0] + swing;
      r.aR.rotation.x = r.armRest[1] + swing;
    } else {
      const aim = draw + release;
      r.aR.rotation.x = -1.5 * aim;
      r.aL.rotation.x = -1.1 * aim;
      r.aL.rotation.y = 0.55 * draw;
    }
  } else if (e.mt === 'titan' && r.aL && r.aR) {
    const move = e.titanMove;
    r.aR.rotation.x = move ? -2.5 * Math.min(1, move.t / .55) : 0;
    r.aL.rotation.x = move && move.slam ? r.aR.rotation.x : 0;
  } else if (r.kind === 'biped' && (r.aL || r.aR) && !r.fixedArms) {
    if (ap > 0.65) {
      // Windup squash & arm raise
      const wt = (ap - 0.65) / 0.35;
      if (r.aR) r.aR.rotation.x = -2.1 * wt;
      if (r.aL) r.aL.rotation.x = -1.6 * wt;
    } else if (ap > 0.35) {
      // Follow-through slam
      const st = (0.65 - ap) / 0.3;
      if (r.aR) r.aR.rotation.x = -2.1 + 2.6 * st;
      if (r.aL) r.aL.rotation.x = -1.6 + 2.0 * st;
    }
  } else if (r.fixedArms && ap > 0.35 && (r.aL || r.aR)) {
    const punch = Math.sin((1 - ap) * Math.PI * 2) * 0.65;
    if (r.aL) r.aL.rotation.x = -Math.PI * 0.5 - punch;
    if (r.aR) r.aR.rotation.x = -Math.PI * 0.5 - punch;
  }

  // Eye blinks (deterministic phase per mob)
  const bp = (r._idleT + r._blinkPhase) % 3.7;
  const blinking = bp > 3.56;
  for (let i = 0; i < r.eyes.length; i++) {
    const ey = r.eyes[i];
    if (!ey.lid) {
      ey.g.scale.y = blinking ? 0.08 : 1;
      continue;
    }
    ey.lid.visible = blinking;
    if (blinking) ey.lid.scale.y = ey.baseH;
  }

  // Brow emotion (furrow harder during chase / attack!)
  const angry = e.mode === 'chase' || ap > 0.25 ? 1 : 0;
  for (let i = 0; i < r.brows.length; i++) {
    const br = r.brows[i];
    br.g.position.y = br.baseY - angry * 0.024;
    br.g.rotation.z = br.baseAng + br.side * angry * 0.22;
  }

  // Subtle head idle sway + jaw talk/roar
  if (r.head && r.headAnim !== false) {
    r.head.rotation.z = Math.sin(r._idleT * 1.4 + r._blinkPhase) * 0.04 * (1 - moveAmt * 0.5);
    r.head.rotation.y = Math.sin(r._idleT * 0.85 + r._blinkPhase * 2) * (moveAmt > 0.1 ? 0.06 : 0.16);
  }
  if (r.jaw) {
    const open = (ap > 0.25 ? Math.sin(ap * Math.PI) * 0.48 : 0) + (e.mode === 'chase' ? 0.12 : 0.03) + Math.abs(Math.sin(r._idleT * 2.1)) * 0.03;
    r.jaw.rotation.x = open;
  }

  // Tail wag / whip
  for (let i = 0; i < r.tail.length; i++) {
    const tg = r.tail[i];
    tg.rotation.y = Math.sin(r._idleT * 4.5 + i * 0.7) * (0.22 + i * 0.07);
  }

  // Optional custom per-mob animation callback
  if (typeof r.onAnim === 'function') r.onAnim(e, d, r, T, { hv, moveAmt, ap, angry });
  return true;
}

/* Spawn a visual-only cartoony death prop (topples, spins, shrinks, poofs!)
   Gameplay logic (removeEnt, loot, XP) runs immediately and identically. */
function voStartDeath(e) {
  if (!e || !e.mesh || typeof scene === 'undefined' || !scene || typeof scene.add !== 'function') return false;
  if (VO._q === 0 || VO._deaths.length >= 16) return false;
  const g = e.mesh;
  try {
    const dir = (e.yaw || 0) + 1.57;
    const mats = e.mats ? e.mats.slice() : null;
    e.mesh = null;
    e.mats = null;
    VO._deaths.push({
      g,
      t: 0,
      dur: 0.42,
      sy: g.scale.y || 1,
      sx: g.scale.x || 1,
      sz: g.scale.z || 1,
      x: e.x, y: e.y, z: e.z,
      ax: Math.cos(dir), az: Math.sin(dir),
      mats,
      emMats: (g.userData && g.userData.voRig && g.userData.voRig.emMats) || null,
    });
    return true;
  } catch (err) {
    return false;
  }
}

function voTickDeaths(dt) {
  for (let i = VO._deaths.length - 1; i >= 0; i--) {
    const d = VO._deaths[i];
    d.t += dt;
    const p = Math.min(1, d.t / d.dur);
    // Ease-out topple + comic pop-shrink at end
    const ease = 1 - Math.pow(1 - p, 2);
    const shrink = p > 0.55 ? 1 - (p - 0.55) / 0.45 : 1 + Math.sin(p * 3.14) * 0.1;
    d.g.position.set(d.x, d.y + Math.sin(p * Math.PI) * 0.35, d.z);
    d.g.rotation.z = ease * 1.48;
    d.g.rotation.y += dt * 4.5 * (0.4 + p);
    d.g.scale.set(Math.max(0.01, d.sx * shrink), Math.max(0.01, d.sy * shrink), Math.max(0.01, d.sz * shrink));
    if (d.t >= d.dur) {
      if (typeof scene !== 'undefined' && scene && typeof scene.remove === 'function') scene.remove(d.g);
      if (d.mats && typeof DC_RT !== 'undefined' && DC_RT.resources) {
        try {
          DC_RT.resources.disposeMaterials(d.mats, new Set([matOp, matCut, matWat]));
        } catch (err) {}
      }
      VO._deaths.splice(i, 1);
    }
  }
}

Object.assign(VOEX, {
  voRig, voPart, voEyes, voBrows, voSquash, voAnimMob, voStartDeath, voTickDeaths,
});
