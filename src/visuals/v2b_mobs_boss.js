/* ---- PART 58: v2b_mobs_boss.js ---- */
/* ===================================================================== */
/* PART 58 (Grand Cartoony Overhaul) — Phase 2: Extra Hero-Tier Bosses   */
/* (dking, dragon, infernis, valkyra, titan, boss) + Nether/Aether mobs  */
/* (imp, hellhog, cherub). All bosses include bold ink outlines, glowing */
/* weak-points/eyes, expressive jaws/brows, and Phase-2 Rage (<50% HP).  */
/* NOTE: fly:1 mobs (dragon, dking, valkyra) face -Z and put wing pivots */
/* in legs[0] and legs[1] to match dragonBrain().                        */
/* ===================================================================== */

function voRageFactor(e, T) {
  if (!e || !T || !T.hp) return 0;
  const frac = (e.hp !== undefined ? e.hp : T.hp) / T.hp;
  return frac < 0.5 ? 1 : 0;
}

/* ---- 1 & 2. DRAGON & THE DRAGON KING (HERO BOSS, faces -Z) ---- */
function voDragonMesh(isKing) {
  const k = isKing ? 1.15 : 1.0;
  const ink = isKing ? 0x22101a : 0x220c10;
  const r = voRig({
    kind: 'fly',
    outline: isKing ? 0.055 : 0.048,
    ink,
    shadowRadius: isKing ? 1.7 : 1.25,
    seed: isKing ? 20.1 : 19.3,
  });
  r.headAnim = false; // managed cleanly by custom -Z neck animation
  const scaleC = isKing ? 0xd9a21b : 0xa62c2c;
  const darkC = isKing ? 0x8f5b0d : 0x6b1818;
  const bellyC = isKing ? 0xffe48a : 0xe89b5a;
  const wingMem = isKing ? 0x6b2c70 : 0x5c1a24;
  const spikeC = isKing ? 0xc05aff : 0xff7b29;

  // Armored chest & belly plates
  r.body = voPart(r, r.sq, 0.96 * k, 0.72 * k, 1.65 * k, scaleC, 0, 1.1 * k, 0);
  voPart(r, r.sq, 0.72 * k, 0.16 * k, 1.5 * k, bellyC, 0, 0.72 * k, 0.02, { outline: 0 });
  // Glowing dorsal crystal spikes along back
  const dorsal = [];
  for (let i = 0; i < 4; i++) {
    const sp = voPart(r, r.sq, 0.16 * k, (0.28 + (i === 1 ? 0.14 : 0)) * k, 0.24 * k, spikeC, 0, 1.56 * k, (-0.55 + i * 0.36) * k, {
      emissiveOnly: true, noFlash: true, outline: 0.04,
    });
    dorsal.push(sp);
  }

  // Articulated 3-segment S-curve neck facing -Z
  const neck1 = new THREE.Group();
  neck1.position.set(0, 1.28 * k, -0.78 * k);
  voPart(r, neck1, 0.44 * k, 0.42 * k, 0.46 * k, scaleC, 0, 0.12 * k, -0.18 * k);
  const neck2 = new THREE.Group();
  neck2.position.set(0, 0.26 * k, -0.34 * k);
  voPart(r, neck2, 0.4 * k, 0.38 * k, 0.46 * k, scaleC, 0, 0.14 * k, -0.2 * k);
  voPart(r, neck2, 0.12 * k, 0.22 * k, 0.16 * k, spikeC, 0, 0.38 * k, -0.16 * k, { emissiveOnly: true, noFlash: true, outline: 0 });
  neck1.add(neck2);
  r.sq.add(neck1);

  // Sculpted horned dragon head facing -Z
  const hp = new THREE.Group();
  hp.position.set(0, 0.22 * k, -0.44 * k);
  neck2.add(hp);
  r.head = hp;
  voPart(r, hp, 0.64 * k, 0.48 * k, 0.72 * k, scaleC, 0, 0.06 * k, -0.18 * k);
  // Fierce snout + nostrils
  voPart(r, hp, 0.46 * k, 0.28 * k, 0.52 * k, scaleC, 0, 0.02 * k, -0.66 * k);
  for (const s of [-1, 1]) {
    voPart(r, hp, 0.08 * k, 0.08 * k, 0.06 * k, 0xffaa22, s * 0.14 * k, 0.12 * k, -0.88 * k, { emissiveOnly: true, noFlash: true, outline: 0 });
    // Curved swept-back horns
    voPart(r, hp, 0.12 * k, 0.12 * k, 0.48 * k, isKing ? 0xffe48a : 0xf2e4c8, s * 0.26 * k, 0.34 * k, 0.12 * k, { rx: 0.45, outline: 0.05 });
    voPart(r, hp, 0.09 * k, 0.09 * k, 0.32 * k, isKing ? 0xffb703 : 0xd8c298, s * 0.3 * k, 0.5 * k, 0.38 * k, { rx: 0.7, outline: 0 });
  }
  // Royal golden crown on Dragon King!
  if (isKing) {
    const cg = new THREE.Group();
    cg.position.set(0, 0.36 * k, -0.16 * k);
    voPart(r, cg, 0.58 * k, 0.16 * k, 0.56 * k, 0xffd700, 0, 0, 0, { outline: 0.05 });
    for (let i = -1; i <= 1; i++) {
      voPart(r, cg, 0.12 * k, (i === 0 ? 0.32 : 0.22) * k, 0.1 * k, 0xffe866, i * 0.2 * k, 0.2 * k, -0.22 * k, { outline: 0 });
      voPart(r, cg, 0.08 * k, 0.08 * k, 0.05 * k, i === 0 ? 0xff2266 : 0xb855ff, i * 0.2 * k, 0.1 * k, -0.28 * k, { emissiveOnly: true, noFlash: true, outline: 0 });
    }
    hp.add(cg);
  }
  // Glowing molten eyes on front-sides (-Z facing)
  const eyeFace = new THREE.Group();
  eyeFace.rotation.y = Math.PI;
  hp.add(eyeFace);
  voEyes(r, eyeFace, { z: 0.34 * k, y: 0.14 * k, sx: 0.21 * k, w: 0.15 * k, h: 0.11 * k, sclera: isKing ? 0xffe84d : 0xff7722, pupil: 0x1a0808, glow: true, lidCol: darkC });
  voBrows(r, eyeFace, { z: 0.37 * k, y: 0.22 * k, sx: 0.21 * k, w: 0.22 * k, col: ink, angle: 0.35 });

  // Hinged fire-breathing jaw with glowing furnace inner throat!
  const jw = new THREE.Group();
  jw.position.set(0, -0.14 * k, -0.24 * k);
  voPart(r, jw, 0.42 * k, 0.14 * k, 0.62 * k, darkC, 0, -0.04 * k, -0.28 * k, { outline: 0.04 });
  const throat = voPart(r, jw, 0.28 * k, 0.07 * k, 0.42 * k, 0xff5a1f, 0, 0.04 * k, -0.22 * k, { emissiveOnly: true, noFlash: true, outline: 0 });
  for (const s of [-1, 1]) {
    voPart(r, jw, 0.06 * k, 0.11 * k, 0.06 * k, 0xfff8ea, s * 0.16 * k, 0.06 * k, -0.46 * k, { noFlash: true, outline: 0 });
  }
  hp.add(jw);
  r.jaw = jw;

  // 2-joint veined sweeping wings (stored directly in legs[0] & legs[1] for dragonBrain!)
  for (const s of [-1, 1]) {
    const wing = new THREE.Group();
    wing.position.set(s * 0.42 * k, 1.38 * k, -0.05 * k);
    // Inner wing spar + membrane
    voPart(r, wing, 1.35 * k, 0.13 * k, 0.18 * k, darkC, s * 0.68 * k, 0, -0.22 * k, { outline: 0.05 });
    voPart(r, wing, 1.3 * k, 0.06 * k, 1.05 * k, wingMem, s * 0.68 * k, -0.02, 0.26 * k, { outline: 0.03 });
    // Wing claw joint
    voPart(r, wing, 0.14 * k, 0.22 * k, 0.14 * k, 0xf2e4c8, s * 1.32 * k, 0.08 * k, -0.28 * k, { outline: 0 });
    // Outer wing fan
    const outer = new THREE.Group();
    outer.position.set(s * 1.32 * k, 0, 0);
    outer.rotation.z = s * 0.12;
    voPart(r, outer, 1.15 * k, 0.1 * k, 0.14 * k, darkC, s * 0.56 * k, 0, -0.18 * k, { outline: 0.04 });
    voPart(r, outer, 1.08 * k, 0.05 * k, 0.86 * k, wingMem, s * 0.54 * k, -0.02, 0.22 * k, { outline: 0 });
    wing.add(outer);
    r.sq.add(wing);
    r.wings.push(wing);
    r.legs.push(wing);
  }

  // 6-segment whipping tail with spade tip
  let tPar = r.sq;
  for (let i = 0; i < 6; i++) {
    const seg = new THREE.Group();
    seg.position.set(0, i === 0 ? 1.02 * k : 0, i === 0 ? 0.82 * k : 0.44 * k);
    const sz = (0.48 - i * 0.055) * k;
    voPart(r, seg, sz, sz * 0.82, 0.48 * k, i % 2 === 0 ? scaleC : darkC, 0, 0, 0.22 * k, { outline: 0.04 });
    if (i === 5) {
      voPart(r, seg, 0.46 * k, 0.09 * k, 0.5 * k, spikeC, 0, 0.02, 0.54 * k, { emissiveOnly: true, noFlash: true, outline: 0.04 });
    }
    tPar.add(seg);
    r.tail.push(seg);
    tPar = seg;
  }

  // Tucked clawed legs
  for (const [sx, sz] of [[-1, -0.45], [1, -0.45], [-1, 0.48], [1, 0.48]]) {
    const lg = new THREE.Group();
    lg.position.set(sx * 0.38 * k, 0.78 * k, sz * k);
    voPart(r, lg, 0.22 * k, 0.46 * k, 0.24 * k, darkC, 0, -0.2 * k, 0.08 * k, { rx: 0.4 });
    voPart(r, lg, 0.24 * k, 0.12 * k, 0.3 * k, 0xf2e4c8, 0, -0.42 * k, -0.02 * k, { outline: 0 });
    r.sq.add(lg);
  }

  r.onAnim = (e, dt, rig, T) => {
    const rage = isKing ? voRageFactor(e, T) : 0;
    const flap = e.flap || rig._idleT * 6;
    neck1.rotation.x = Math.sin(flap * 0.5) * 0.08 + (rage ? 0.12 : 0);
    neck2.rotation.x = -Math.sin(flap * 0.5) * 0.06;
    // Roar jaw opens wide right before/after fireball or when raging
    const firing = (e.fT !== undefined && e.fT > 1.6) ? 1 : 0;
    jw.rotation.x = -(0.08 + firing * 0.52 + rage * 0.18 + Math.abs(Math.sin(rig._idleT * 4)) * 0.06);
    if (throat.material && throat.material.color && throat.material.color.setHex) {
      throat.material.color.setHex((firing || rage) ? 0xffd038 : 0xff5a1f);
    }
    if (rage) {
      const p = 0.5 + 0.5 * Math.sin(rig._idleT * 10);
      for (const sp of dorsal) {
        if (sp.material && sp.material.color && sp.material.color.setHex) {
          sp.material.color.setHex(p > 0.5 ? 0xff3366 : 0xffd700);
        }
      }
    }
  };
  return voAttachRig(r);
}

/* ---- 3. INFERNIS, THE MOLTEN DUKE (HERO BOSS, faces +Z) ---- */
function voInfernisMesh() {
  const r = voRig({ kind: 'biped', outline: 0.06, ink: 0x1a0808, shadowRadius: 0.9, seed: 30.1 });
  const obs = 0x2c1b22, lavaC = 0xff621a, gold = 0xffbe2e, brightLava = 0xffe066;
  const fissures = [];
  for (const s of [-1, 1]) {
    const lg = new THREE.Group();
    lg.position.set(s * 0.22, 0.92, 0);
    voPart(r, lg, 0.34, 0.92, 0.36, obs, 0, -0.46, 0);
    fissures.push(voPart(r, lg, 0.1, 0.56, 0.04, lavaC, 0, -0.46, 0.19, { emissiveOnly: true, noFlash: true, outline: 0 }));
    voPart(r, lg, 0.38, 0.18, 0.42, 0x1e1116, 0, -0.85, 0.04, { outline: 0 });
    r.sq.add(lg);
    r.legs.push({ g: lg, ph: s > 0 ? 0 : Math.PI, ax: 'x', base: 0, amp: 0.52 });
  }
  // Towering obsidian torso + blazing lava chest fissures
  r.body = voPart(r, r.sq, 0.96, 1.02, 0.56, obs, 0, 1.42, 0);
  fissures.push(voPart(r, r.sq, 0.24, 0.58, 0.05, brightLava, 0, 1.46, 0.29, { emissiveOnly: true, noFlash: true, outline: 0 }));
  fissures.push(voPart(r, r.sq, 0.68, 0.12, 0.05, lavaC, 0, 1.62, 0.29, { emissiveOnly: true, noFlash: true, outline: 0 }));
  fissures.push(voPart(r, r.sq, 0.54, 0.1, 0.05, lavaC, 0, 1.24, 0.29, { emissiveOnly: true, noFlash: true, outline: 0 }));
  // Belt buckle
  voPart(r, r.sq, 1.02, 0.16, 0.62, gold, 0, 0.96, 0, { outline: 0.04 });
  // Floating fiery shoulder pauldrons
  const paulds = [];
  for (const s of [-1, 1]) {
    const pg = new THREE.Group();
    pg.position.set(s * 0.72, 1.96, 0);
    voPart(r, pg, 0.42, 0.36, 0.48, obs, 0, 0, 0, { outline: 0.055 });
    voPart(r, pg, 0.16, 0.34, 0.16, lavaC, s * 0.14, 0.28, 0, { emissiveOnly: true, noFlash: true, outline: 0 });
    r.sq.add(pg);
    paulds.push({ g: pg, s });
  }
  // Arms + colossal molten greatsword on right arm
  for (const s of [-1, 1]) {
    const ar = new THREE.Group();
    ar.position.set(s * 0.66, 1.78, 0);
    voPart(r, ar, 0.3, 0.92, 0.32, obs, 0, -0.38, 0);
    fissures.push(voPart(r, ar, 0.08, 0.54, 0.04, lavaC, 0, -0.38, 0.17, { emissiveOnly: true, noFlash: true, outline: 0 }));
    if (s > 0) {
      const sw = new THREE.Group();
      sw.position.set(0, -0.82, 0.26);
      sw.rotation.x = 0.6;
      voPart(r, sw, 0.1, 0.32, 0.1, gold, 0, -0.05, 0, { outline: 0 });
      voPart(r, sw, 0.42, 0.1, 0.16, gold, 0, 0.12, 0, { outline: 0.04 });
      voPart(r, sw, 0.24, 1.45, 0.08, lavaC, 0, 0.88, 0, { emissiveOnly: true, noFlash: true, outline: 0.05 });
      voPart(r, sw, 0.1, 1.28, 0.1, brightLava, 0, 0.88, 0, { emissiveOnly: true, noFlash: true, outline: 0 });
      ar.add(sw);
    }
    r.sq.add(ar);
    if (s < 0) r.aL = ar; else r.aR = ar;
  }
  // Horned crown head + roaring jaw
  const hp = new THREE.Group();
  hp.position.set(0, 2.26, 0.04);
  r.sq.add(hp);
  r.head = hp;
  voPart(r, hp, 0.66, 0.62, 0.6, obs, 0, 0.04, 0);
  for (const s of [-1, 1]) {
    voPart(r, hp, 0.14, 0.48, 0.14, gold, s * 0.34, 0.36, -0.02, { rz: -s * 0.38, outline: 0.05 });
    voPart(r, hp, 0.1, 0.3, 0.1, brightLava, s * 0.46, 0.62, 0.04, { emissiveOnly: true, noFlash: true, outline: 0 });
  }
  voEyes(r, hp, { z: 0.305, y: 0.1, sx: 0.16, w: 0.15, h: 0.1, sclera: brightLava, pupil: 0x260505, glow: true, lidCol: obs });
  voBrows(r, hp, { z: 0.325, y: 0.2, sx: 0.16, w: 0.22, col: gold, angle: 0.38 });
  const jw = new THREE.Group();
  jw.position.set(0, -0.14, 0.18);
  voPart(r, jw, 0.44, 0.16, 0.28, obs, 0, -0.05, 0.06, { outline: 0.04 });
  voPart(r, jw, 0.3, 0.08, 0.06, brightLava, 0, 0.02, 0.18, { emissiveOnly: true, noFlash: true, outline: 0 });
  hp.add(jw);
  r.jaw = jw;
  r.onAnim = (e, dt, rig, T) => {
    const rage = voRageFactor(e, T);
    for (const p of paulds) {
      p.g.position.y = 1.96 + Math.sin(rig._idleT * (rage ? 7 : 3) + p.s) * 0.08;
      p.g.rotation.z = p.s * (0.14 + Math.sin(rig._idleT * 4) * 0.06);
    }
    const pulse = rage ? (0.5 + 0.5 * Math.sin(rig._idleT * 14)) : 0;
    for (const f of fissures) {
      if (f.material && f.material.color && f.material.color.setHex) {
        f.material.color.setHex(pulse > 0.5 ? 0xfff099 : lavaC);
      }
    }
  };
  return voAttachRig(r);
}

/* ---- 4. VALKYRA OF THE HIGH ISLES (HERO BOSS, faces -Z, wings in legs[0..1]!) ---- */
function voValkyraMesh() {
  const r = voRig({ kind: 'fly', outline: 0.05, ink: 0x241e3a, shadowRadius: 0.85, seed: 31.2 });
  r.headAnim = false;
  const armor = 0xf4f4ff, gold = 0xffca3a, sky = 0x56d8ff, skin = 0xffe4c8, capeC = 0x3b6ee8;
  // Armored torso + golden breastplate
  r.body = voPart(r, r.sq, 0.62, 0.82, 0.38, armor, 0, 1.18, 0);
  voPart(r, r.sq, 0.54, 0.28, 0.42, gold, 0, 1.44, 0, { outline: 0.04 });
  voPart(r, r.sq, 0.16, 0.22, 0.06, sky, 0, 1.44, -0.22, { emissiveOnly: true, noFlash: true, outline: 0 });
  // Flowing animated cape (trails toward +Z since facing -Z)
  const cape = new THREE.Group();
  cape.position.set(0, 1.56, 0.2);
  voPart(r, cape, 0.62, 0.96, 0.06, capeC, 0, -0.46, 0.06, { outline: 0.04 });
  voPart(r, cape, 0.64, 0.12, 0.07, gold, 0, -0.92, 0.06, { outline: 0 });
  r.sq.add(cape);
  // Legs tucked gracefully
  for (const s of [-1, 1]) {
    voPart(r, r.sq, 0.22, 0.72, 0.24, armor, s * 0.15, 0.44, 0.06, { rx: 0.25 });
    voPart(r, r.sq, 0.24, 0.22, 0.26, gold, s * 0.15, 0.14, 0.14, { outline: 0 });
  }
  // Arms: Aether Lance (right) & Radiant Crest Shield (left)
  for (const s of [-1, 1]) {
    const ar = new THREE.Group();
    ar.position.set(s * 0.42, 1.48, 0);
    voPart(r, ar, 0.2, 0.68, 0.22, armor, 0, -0.28, 0);
    if (s > 0) {
      voPart(r, ar, 0.08, 0.08, 1.75, gold, 0, -0.58, -0.48, { outline: 0.04 });
      voPart(r, ar, 0.16, 0.18, 0.48, sky, 0, -0.58, -1.48, { emissiveOnly: true, noFlash: true, outline: 0.05 });
    } else {
      voPart(r, ar, 0.08, 0.68, 0.56, gold, -0.14, -0.44, -0.18, { outline: 0.04 });
      voPart(r, ar, 0.09, 0.42, 0.3, sky, -0.17, -0.44, -0.18, { emissiveOnly: true, noFlash: true, outline: 0 });
    }
    r.sq.add(ar);
    if (s < 0) r.aL = ar; else r.aR = ar;
  }
  // Winged golden valkyrie helm + glowing celestial eyes (facing -Z)
  const hp = new THREE.Group();
  hp.position.set(0, 1.9, 0);
  r.sq.add(hp);
  r.head = hp;
  voPart(r, hp, 0.52, 0.52, 0.52, skin, 0, 0, 0);
  voPart(r, hp, 0.58, 0.22, 0.58, gold, 0, 0.2, 0, { outline: 0.05 });
  for (const s of [-1, 1]) {
    voPart(r, hp, 0.08, 0.26, 0.26, 0xffffff, s * 0.32, 0.28, 0.08, { rx: 0.35, outline: 0.04 });
  }
  const halo = voPart(r, hp, 0.52, 0.06, 0.52, gold, 0, 0.48, 0, { emissiveOnly: true, noFlash: true, outline: 0 });
  const face = new THREE.Group();
  face.rotation.y = Math.PI;
  hp.add(face);
  voEyes(r, face, { z: 0.265, y: 0.02, sx: 0.13, w: 0.12, h: 0.12, sclera: sky, pupil: 0xffffff, glow: true, spark: false, lidCol: skin });
  // HUGE 3-segment feathered radiant wings (stored in legs[0..1] for dragonBrain!)
  for (const s of [-1, 1]) {
    const wing = new THREE.Group();
    wing.position.set(s * 0.28, 1.48, 0.16);
    for (let i = 0; i < 4; i++) {
      const len = 1.45 - i * 0.22;
      voPart(r, wing, len, 0.18 - i * 0.02, 0.09, i % 2 === 0 ? 0xffffff : 0xeef5ff, s * (len * 0.5 + 0.06), 0.18 - i * 0.22, 0.04 * i, { rz: s * (0.28 - i * 0.18), outline: 0.04 });
    }
    voPart(r, wing, 0.85, 0.14, 0.12, gold, s * 0.42, 0.34, -0.02, { rz: s * 0.3, outline: 0.04 });
    r.sq.add(wing);
    r.wings.push(wing);
    r.legs.push(wing);
  }
  r.onAnim = (e, dt, rig, T) => {
    const rage = voRageFactor(e, T);
    cape.rotation.x = 0.22 + Math.sin(rig._idleT * 6) * 0.14;
    halo.rotation.y += dt * (rage ? 5 : 2);
    halo.position.y = 0.48 + Math.sin(rig._idleT * 3) * 0.04;
    if (rage && halo.material && halo.material.color && halo.material.color.setHex) {
      halo.material.color.setHex(Math.sin(rig._idleT * 12) > 0 ? 0xfff8b0 : sky);
    }
  };
  return voAttachRig(r);
}

/* ---- 5. STONE TITAN (HERO BOSS, faces +Z) ---- */
function voTitanMesh() {
  const r = voRig({ kind: 'biped', outline: 0.055, ink: 0x1c1c24, shadowRadius: 1.0, seed: 32.5 });
  const rock = 0x8a8e98, rockD = 0x666b75, moss = 0x5ca84c, coreCyan = 0x46e2cf, coreWarn = 0xffae33;
  for (const s of [-1, 1]) {
    const lg = new THREE.Group();
    lg.position.set(s * 0.26, 0.86, 0);
    voPart(r, lg, 0.38, 0.86, 0.42, rockD, 0, -0.43, 0);
    voPart(r, lg, 0.42, 0.22, 0.48, rock, 0, -0.75, 0.04, { outline: 0 });
    r.sq.add(lg);
    r.legs.push({ g: lg, ph: s > 0 ? 0 : Math.PI, ax: 'x', base: 0, amp: 0.46 });
  }
  // Colossal boulder torso + moss shoulders + pulsing recessed Titan Core
  r.body = voPart(r, r.sq, 1.16, 1.04, 0.68, rock, 0, 1.4, 0);
  voPart(r, r.sq, 0.56, 0.14, 0.54, moss, -0.34, 1.96, -0.02, { outline: 0.04 });
  voPart(r, r.sq, 0.42, 0.12, 0.44, moss, 0.36, 1.94, 0.04, { outline: 0.04 });
  voPart(r, r.sq, 0.46, 0.46, 0.14, 0x3b3e47, 0, 1.46, 0.32, { outline: 0.04 });
  const core = voPart(r, r.sq, 0.28, 0.28, 0.1, coreCyan, 0, 1.46, 0.38, { emissiveOnly: true, noFlash: true, outline: 0 });
  const runeL = voPart(r, r.sq, 0.1, 0.42, 0.06, coreCyan, -0.42, 1.42, 0.35, { emissiveOnly: true, noFlash: true, outline: 0 });
  const runeR = voPart(r, r.sq, 0.1, 0.42, 0.06, coreCyan, 0.42, 1.42, 0.35, { emissiveOnly: true, noFlash: true, outline: 0 });
  // Oversized asymmetric boulder fists!
  for (const s of [-1, 1]) {
    const ar = new THREE.Group();
    ar.position.set(s * 0.78, 1.72, 0);
    voPart(r, ar, 0.34, 0.72, 0.36, rockD, 0, -0.28, 0);
    voPart(r, ar, 0.48, 0.48, 0.52, rock, 0, -0.78, 0.04, { outline: 0.055 });
    voPart(r, ar, 0.18, 0.12, 0.18, coreCyan, 0, -0.78, 0.31, { emissiveOnly: true, noFlash: true, outline: 0 });
    r.sq.add(ar);
    if (s < 0) r.aL = ar; else r.aR = ar;
  }
  const hp = new THREE.Group();
  hp.position.set(0, 2.2, 0.06);
  r.sq.add(hp);
  r.head = hp;
  voPart(r, hp, 0.62, 0.58, 0.58, rock, 0, 0, 0);
  voPart(r, hp, 0.54, 0.14, 0.48, moss, 0, 0.32, -0.02, { outline: 0 });
  voEyes(r, hp, { z: 0.295, y: 0.04, sx: 0.15, w: 0.14, h: 0.1, sclera: coreCyan, pupil: 0xffffff, glow: true, spark: false, lidCol: rockD });
  voBrows(r, hp, { z: 0.315, y: 0.14, sx: 0.15, w: 0.24, h: 0.08, col: rockD, angle: 0.28 });
  r.onAnim = (e, dt, rig, T) => {
    const rage = voRageFactor(e, T);
    const ps = 0.28 + Math.sin(rig._idleT * (rage ? 10 : 3.5)) * 0.04;
    core.scale.set(ps, ps, 0.1);
    const cc = rage ? coreWarn : coreCyan;
    for (const c of [core, runeL, runeR]) {
      if (c.material && c.material.color && c.material.color.setHex) c.material.color.setHex(cc);
    }
  };
  return voAttachRig(r);
}

/* ---- 6. DUNGEON WARDEN (boss, HERO BOSS, faces +Z) ---- */
function voWardenMesh() {
  const r = voRig({ kind: 'biped', outline: 0.058, ink: 0x0e0c18, shadowRadius: 0.85, seed: 33.7 });
  const iron = 0x3b3e52, ironD = 0x242636, soul = 0x45f0ff, soulRage = 0xc05aff;
  for (const s of [-1, 1]) {
    const lg = new THREE.Group();
    lg.position.set(s * 0.2, 0.86, 0);
    voPart(r, lg, 0.32, 0.86, 0.34, ironD, 0, -0.43, 0);
    voPart(r, lg, 0.36, 0.18, 0.4, iron, 0, -0.78, 0.03, { outline: 0 });
    r.sq.add(lg);
    r.legs.push({ g: lg, ph: s > 0 ? 0 : Math.PI, ax: 'x', base: 0, amp: 0.52 });
  }
  // Fortress torso + glowing spectral soul-lantern ribcage!
  r.body = voPart(r, r.sq, 0.88, 0.94, 0.52, iron, 0, 1.34, 0);
  const lantern = voPart(r, r.sq, 0.44, 0.46, 0.16, soul, 0, 1.36, 0.22, { emissiveOnly: true, noFlash: true, outline: 0 });
  for (let i = -1; i <= 1; i++) {
    voPart(r, r.sq, 0.07, 0.52, 0.08, ironD, i * 0.14, 1.36, 0.31, { outline: 0 });
  }
  // Ribbed pauldrons & arms + oversized spiked warhammer
  for (const s of [-1, 1]) {
    const ar = new THREE.Group();
    ar.position.set(s * 0.6, 1.66, 0);
    voPart(r, ar, 0.38, 0.3, 0.42, iron, 0, 0.04, 0, { outline: 0.05 });
    voPart(r, ar, 0.26, 0.8, 0.28, ironD, 0, -0.36, 0);
    if (s > 0) {
      const hm = new THREE.Group();
      hm.position.set(0, -0.72, 0.22);
      hm.rotation.x = 0.55;
      voPart(r, hm, 0.1, 1.45, 0.1, 0x5c3c24, 0, 0.55, 0, { outline: 0.04 });
      voPart(r, hm, 0.54, 0.36, 0.42, iron, 0, 1.24, 0, { outline: 0.055 });
      voPart(r, hm, 0.58, 0.12, 0.12, soul, 0, 1.24, 0.22, { emissiveOnly: true, noFlash: true, outline: 0 });
      ar.add(hm);
    }
    r.sq.add(ar);
    if (s < 0) r.aL = ar; else r.aR = ar;
  }
  // Horned knight slit helm
  const hp = new THREE.Group();
  hp.position.set(0, 2.08, 0);
  r.sq.add(hp);
  r.head = hp;
  voPart(r, hp, 0.58, 0.58, 0.58, iron, 0, 0.04, 0);
  for (const s of [-1, 1]) {
    voPart(r, hp, 0.12, 0.42, 0.12, 0x1a1c28, s * 0.34, 0.28, 0, { rz: -s * 0.42, outline: 0.04 });
  }
  voPart(r, hp, 0.46, 0.14, 0.08, 0x0b0b12, 0, 0.06, 0.29, { noFlash: true, outline: 0 });
  const eyeL = voPart(r, hp, 0.11, 0.07, 0.04, soul, -0.12, 0.06, 0.335, { emissiveOnly: true, noFlash: true, outline: 0 });
  const eyeR = voPart(r, hp, 0.11, 0.07, 0.04, soul, 0.12, 0.06, 0.335, { emissiveOnly: true, noFlash: true, outline: 0 });
  r.onAnim = (e, dt, rig, T) => {
    const rage = voRageFactor(e, T);
    const col = rage ? (Math.sin(rig._idleT * 12) > 0 ? soulRage : soul) : soul;
    for (const m of [lantern, eyeL, eyeR]) {
      if (m.material && m.material.color && m.material.color.setHex) m.material.color.setHex(col);
    }
  };
  return voAttachRig(r);
}

/* ---- 7. IMP (Nether) ---- */
function voImpMesh() {
  const r = voRig({ kind: 'biped', outline: 0.05, ink: 0x2a0808, shadowRadius: 0.38, seed: 34.1 });
  const red = 0xc22b2b, dark = 0x6b1414, amber = 0xffbe2e;
  for (const s of [-1, 1]) {
    const lg = new THREE.Group();
    lg.position.set(s * 0.1, 0.42, 0);
    voPart(r, lg, 0.14, 0.42, 0.16, dark, 0, -0.21, 0);
    r.sq.add(lg);
    r.legs.push({ g: lg, ph: s > 0 ? 0 : Math.PI, ax: 'x', base: 0, amp: 0.72 });
  }
  r.body = voPart(r, r.sq, 0.38, 0.46, 0.26, red, 0, 0.64, 0);
  for (const s of [-1, 1]) {
    const ar = new THREE.Group();
    ar.position.set(s * 0.26, 0.82, 0);
    voPart(r, ar, 0.13, 0.4, 0.14, red, 0, -0.18, 0);
    r.sq.add(ar);
    if (s < 0) r.aL = ar; else r.aR = ar;
  }
  // Flapping bat wings
  const wings = [];
  for (const s of [-1, 1]) {
    const wg = new THREE.Group();
    wg.position.set(s * 0.16, 0.74, -0.14);
    voPart(r, wg, 0.42, 0.28, 0.05, dark, s * 0.22, 0.08, -0.04, { outline: 0.04 });
    r.sq.add(wg);
    wings.push({ g: wg, s });
  }
  // Arrow-tipped wagging tail
  const tg = new THREE.Group();
  tg.position.set(0, 0.48, -0.16);
  voPart(r, tg, 0.06, 0.06, 0.38, dark, 0, -0.04, -0.18, { outline: 0 });
  voPart(r, tg, 0.14, 0.06, 0.14, amber, 0, -0.04, -0.38, { emissiveOnly: true, noFlash: true, outline: 0 });
  r.sq.add(tg);
  r.tail.push(tg);
  const hp = new THREE.Group();
  hp.position.set(0, 1.06, 0);
  r.sq.add(hp);
  r.head = hp;
  voPart(r, hp, 0.44, 0.4, 0.4, red, 0, 0, 0);
  for (const s of [-1, 1]) {
    voPart(r, hp, 0.08, 0.22, 0.08, 0x2a0808, s * 0.16, 0.26, 0.04, { rz: -s * 0.35, outline: 0 });
  }
  voEyes(r, hp, { z: 0.205, y: 0.03, sx: 0.11, w: 0.11, h: 0.11, sclera: amber, pupil: 0x260808, glow: true, lidCol: dark });
  voBrows(r, hp, { z: 0.22, y: 0.11, sx: 0.11, w: 0.14, col: 0x2a0808, angle: 0.35 });
  r.onAnim = (e, dt, rig) => {
    for (const w of wings) w.g.rotation.y = w.s * (0.35 + Math.sin(rig._idleT * 16) * 0.45);
  };
  return voAttachRig(r);
}

/* ---- 8. HELLHOG (Nether — TRUE QUADRUPED WAR-BOAR!) ---- */
function voHellhogMesh() {
  const r = voRig({ kind: 'quad', outline: 0.048, ink: 0x2a0c0a, shadowRadius: 0.58, seed: 35.4 });
  const hide = 0xc2493a, dark = 0x82281e, mane = 0xff7b1c;
  r.body = voPart(r, r.sq, 0.78, 0.58, 1.12, hide, 0, 0.58, 0);
  // Fiery bristled spine mohawk
  for (let i = 0; i < 4; i++) {
    voPart(r, r.sq, 0.14, 0.18 + (i % 2) * 0.08, 0.2, mane, 0, 0.92, -0.36 + i * 0.24, { emissiveOnly: true, noFlash: true, outline: 0 });
  }
  const hp = new THREE.Group();
  hp.position.set(0, 0.68, 0.64);
  r.sq.add(hp);
  r.head = hp;
  voPart(r, hp, 0.62, 0.52, 0.54, hide, 0, 0.02, 0.14);
  voPart(r, hp, 0.42, 0.24, 0.18, dark, 0, -0.06, 0.44);
  // Glowing magma nostrils & huge curved ivory tusks!
  for (const s of [-1, 1]) {
    voPart(r, hp, 0.07, 0.08, 0.04, 0xffaa22, s * 0.1, -0.06, 0.535, { emissiveOnly: true, noFlash: true, outline: 0 });
    voPart(r, hp, 0.09, 0.24, 0.09, 0xfff4d6, s * 0.26, -0.06, 0.46, { rx: 0.35, rz: -s * 0.25, outline: 0.04 });
    voPart(r, hp, 0.16, 0.14, 0.08, dark, s * 0.34, 0.2, 0.08, { rz: -s * 0.35, outline: 0 });
  }
  voEyes(r, hp, { z: 0.415, y: 0.12, sx: 0.16, w: 0.11, h: 0.1, sclera: 0xffe066, pupil: 0x260808, glow: true, lidCol: dark });
  voBrows(r, hp, { z: 0.43, y: 0.2, sx: 0.16, w: 0.16, col: 0x2a0c0a, angle: 0.32 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const lg = new THREE.Group();
    lg.position.set(sx * 0.24, 0.32, sz * 0.38);
    voPart(r, lg, 0.2, 0.32, 0.2, dark, 0, -0.16, 0);
    r.sq.add(lg);
    r.legs.push({ g: lg, ph: sx * sz > 0 ? 0 : Math.PI, ax: 'x', base: 0, amp: 0.65 });
  }
  return voAttachRig(r);
}

/* ---- 9. CHERUB (Aether) ---- */
function voCherubMesh() {
  const r = voRig({ kind: 'biped', outline: 0.04, ink: 0x283254, shadowRadius: 0.36, seed: 36.2 });
  const robe = 0xfafbff, gold = 0xffd74a, skin = 0xffe8cc, sky = 0x6ce5ff;
  for (const s of [-1, 1]) {
    const lg = new THREE.Group();
    lg.position.set(s * 0.1, 0.36, 0);
    voPart(r, lg, 0.15, 0.36, 0.16, 0xd8dff2, 0, -0.18, 0);
    r.sq.add(lg);
    r.legs.push({ g: lg, ph: s > 0 ? 0 : Math.PI, ax: 'x', base: 0, amp: 0.45 });
  }
  r.body = voPart(r, r.sq, 0.42, 0.48, 0.3, robe, 0, 0.6, 0);
  voPart(r, r.sq, 0.44, 0.08, 0.32, gold, 0, 0.44, 0, { outline: 0 });
  for (const s of [-1, 1]) {
    const ar = new THREE.Group();
    ar.position.set(s * 0.28, 0.78, 0);
    voPart(r, ar, 0.14, 0.38, 0.14, robe, 0, -0.16, 0);
    r.sq.add(ar);
    if (s < 0) r.aL = ar; else r.aR = ar;
  }
  // Puffy fluttering feathered wings
  const wings = [];
  for (const s of [-1, 1]) {
    const wg = new THREE.Group();
    wg.position.set(s * 0.18, 0.72, -0.16);
    voPart(r, wg, 0.46, 0.28, 0.07, 0xffffff, s * 0.24, 0.08, -0.04, { outline: 0.04 });
    r.sq.add(wg);
    wings.push({ g: wg, s });
  }
  const hp = new THREE.Group();
  hp.position.set(0, 1.06, 0);
  r.sq.add(hp);
  r.head = hp;
  voPart(r, hp, 0.46, 0.44, 0.44, skin, 0, 0, 0);
  const halo = voPart(r, hp, 0.4, 0.055, 0.4, gold, 0, 0.36, 0, { emissiveOnly: true, noFlash: true, outline: 0 });
  voEyes(r, hp, { z: 0.225, y: 0.02, sx: 0.11, w: 0.12, h: 0.13, sclera: 0xffffff, pupil: sky, glowPupil: true, lidCol: skin });
  r.onAnim = (e, dt, rig) => {
    for (const w of wings) w.g.rotation.y = w.s * (0.28 + Math.sin(rig._idleT * 12) * 0.38);
    halo.rotation.y += dt * 3;
    halo.position.y = 0.36 + Math.sin(rig._idleT * 4) * 0.04;
  };
  return voAttachRig(r);
}

const VO_BOSS_MOBS = {
  dragon: () => voDragonMesh(false),
  dking: () => voDragonMesh(true),
  infernis: voInfernisMesh,
  valkyra: voValkyraMesh,
  titan: voTitanMesh,
  boss: voWardenMesh,
  imp: voImpMesh,
  hellhog: voHellhogMesh,
  cherub: voCherubMesh,
};
function voBossMobMesh(mt) {
  if (typeof voBlenderMobMesh === 'function') {
    const bl = voBlenderMobMesh(mt);
    if (bl) return bl;
  }
  const fn = VO_BOSS_MOBS[mt];
  return fn ? fn() : null;
}

Object.assign(VOEX, { VO_BOSS_MOBS, voBossMobMesh, voRageFactor });
