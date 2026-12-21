/* ---- PART 58: v2a_mobs_core.js ---- */
/* ===================================================================== */
/* PART 58 (Grand Cartoony Overhaul) — Phase 1: Core Overworld, Critters */
/* Nuke Kegs & Horror Entities (15 bespoke cartoony voxel rigs).         */
/* ===================================================================== */

function voAttachRig(r) {
  r.G.userData = r.G.userData || {};
  r.G.userData.voRig = r;
  return { G: r.G, legs: r.legs, mats: r.mats };
}

/* Helper: crisp 16x16 cartoony procedural canvas texture (cached by key). */
const _VO_TEXC = new Map();
function voCanvasTex(key, w, h, paint) {
  if (_VO_TEXC.has(key)) return _VO_TEXC.get(key);
  if (typeof document === 'undefined') return null;
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const c = cv.getContext('2d');
  if (c) { c.imageSmoothingEnabled = false; paint(c, w, h); }
  const tx = new THREE.CanvasTexture(cv);
  tx.magFilter = THREE.NearestFilter;
  tx.minFilter = THREE.NearestFilter;
  _VO_TEXC.set(key, tx);
  return tx;
}

/* Build a textured box part inside a voRig using a cached CanvasTexture. */
function voTexPart(r, parent, w, h, d, tx, tint, x, y, z, opts) {
  const o = opts || {};
  const m = voMat(tint !== undefined ? tint : 0xffffff, {
    unique: !o.shared && !o.noFlash,
    map: tx,
    rimCol: o.rimCol,
    rimStr: o.rimStr,
    emissive: o.emissive,
    emissiveIntensity: o.emissiveIntensity,
  });
  if (o.noFlash) r.emMats.push(m);
  else r.mats.push(m);
  const mesh = new THREE.Mesh(voUnitBox(), m);
  mesh.scale.set(w, h, d);
  mesh.position.set(x || 0, y || 0, z || 0);
  if (o.name) mesh.name = o.name;
  if ((o.outline !== undefined ? o.outline : r.outline) > 0) {
    voAddOutline(mesh, o.outline !== undefined ? o.outline : r.outline, r.ink);
  }
  parent.add(mesh);
  return mesh;
}

/* ---- 1. PIG ---- */
function voPigMesh() {
  const r = voRig({ kind: 'quad', outline: 0.045, ink: 0x3b1721, shadowRadius: 0.56, seed: 1.1 });
  const pink = 0xffa6b2, dpink = 0xe87b8c, hoof = 0x5c343d;
  const body = voPart(r, r.sq, 0.82, 0.62, 1.18, pink, 0, 0.62, 0);
  r.body = body;
  // Subtle chunky pink rump spot & back ridge
  voPart(r, r.sq, 0.38, 0.08, 0.44, dpink, 0.14, 0.91, -0.18, { outline: 0 });
  voPart(r, r.sq, 0.28, 0.07, 0.28, 0xffc4cc, -0.18, 0.91, 0.24, { outline: 0 });
  // Head pivot
  const hp = new THREE.Group();
  hp.position.set(0, 0.72, 0.68);
  r.sq.add(hp);
  r.head = hp;
  voPart(r, hp, 0.58, 0.54, 0.52, pink, 0, 0.02, 0.16);
  // Chunky protruding snout + nostrils
  voPart(r, hp, 0.32, 0.22, 0.14, 0xff8ea0, 0, -0.07, 0.45);
  voPart(r, hp, 0.06, 0.08, 0.04, 0x612734, -0.08, -0.06, 0.52, { noFlash: true, outline: 0 });
  voPart(r, hp, 0.06, 0.08, 0.04, 0x612734, 0.08, -0.06, 0.52, { noFlash: true, outline: 0 });
  // Floppy angled ears
  const ears = [];
  for (const s of [-1, 1]) {
    const eg = new THREE.Group();
    eg.position.set(s * 0.28, 0.22, 0.12);
    voPart(r, eg, 0.18, 0.18, 0.08, dpink, s * 0.08, -0.04, 0.04, { rz: -s * 0.45, outline: 0.05 });
    hp.add(eg);
    ears.push({ g: eg, s });
  }
  voEyes(r, hp, { z: 0.43, y: 0.1, sx: 0.16, w: 0.13, h: 0.13, lidCol: pink });
  // Curly spring tail
  const tg = new THREE.Group();
  tg.position.set(0, 0.68, -0.6);
  voPart(r, tg, 0.12, 0.12, 0.12, dpink, 0, 0.06, -0.06, { outline: 0.05 });
  voPart(r, tg, 0.1, 0.1, 0.1, 0xffc4cc, 0.06, 0.14, -0.14, { outline: 0 });
  r.sq.add(tg);
  r.tail.push(tg);
  // 4 stubby legs with hooves
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const lg = new THREE.Group();
    lg.position.set(sx * 0.25, 0.34, sz * 0.39);
    voPart(r, lg, 0.21, 0.26, 0.21, dpink, 0, -0.13, 0);
    voPart(r, lg, 0.22, 0.09, 0.22, hoof, 0, -0.295, 0, { outline: 0 });
    r.sq.add(lg);
    r.legs.push({ g: lg, ph: sx * sz > 0 ? 0 : Math.PI, ax: 'x', base: 0, amp: 0.65 });
  }
  r.onAnim = (e, dt, rig, T, st) => {
    for (const er of ears) {
      er.g.rotation.z = Math.sin(rig._idleT * (4 + st.moveAmt * 8)) * (0.08 + st.moveAmt * 0.22) * er.s;
    }
  };
  return voAttachRig(r);
}

/* ---- 2. COW ---- */
function voCowMesh() {
  const r = voRig({ kind: 'quad', outline: 0.045, ink: 0x241612, shadowRadius: 0.62, seed: 2.3 });
  const hideTx = voCanvasTex('cow_hide', 16, 16, c => {
    c.fillStyle = '#6f4830'; c.fillRect(0, 0, 16, 16);
    c.fillStyle = '#fff5ea';
    c.fillRect(2, 2, 5, 4); c.fillRect(9, 8, 6, 5); c.fillRect(1, 11, 4, 4);
    c.fillStyle = '#4e2f1d';
    c.fillRect(10, 1, 4, 3); c.fillRect(0, 7, 3, 2);
  });
  const body = voTexPart(r, r.sq, 0.88, 0.78, 1.28, hideTx, 0xffffff, 0, 0.88, 0);
  r.body = body;
  // Pink udder underneath
  voPart(r, r.sq, 0.34, 0.14, 0.3, 0xffa8b8, 0, 0.45, -0.32, { outline: 0 });
  // Head pivot
  const hp = new THREE.Group();
  hp.position.set(0, 1.08, 0.7);
  r.sq.add(hp);
  r.head = hp;
  voPart(r, hp, 0.6, 0.58, 0.56, 0x6f4830, 0, 0.04, 0.16);
  // White forehead blaze
  voPart(r, hp, 0.2, 0.26, 0.04, 0xfff5ea, 0, 0.16, 0.44, { outline: 0 });
  // Big cream muzzle + nostrils
  voPart(r, hp, 0.52, 0.26, 0.18, 0xe8cdb8, 0, -0.1, 0.44);
  voPart(r, hp, 0.07, 0.09, 0.04, 0x452c22, -0.12, -0.09, 0.53, { noFlash: true, outline: 0 });
  voPart(r, hp, 0.07, 0.09, 0.04, 0x452c22, 0.12, -0.09, 0.53, { noFlash: true, outline: 0 });
  // Curved ivory 3D horns + ears
  for (const s of [-1, 1]) {
    voPart(r, hp, 0.1, 0.22, 0.1, 0xfff2d2, s * 0.26, 0.37, 0.08, { rz: -s * 0.35, outline: 0.05 });
    voPart(r, hp, 0.08, 0.12, 0.08, 0xd8c298, s * 0.33, 0.48, 0.1, { rz: -s * 0.65, outline: 0 });
    voPart(r, hp, 0.18, 0.12, 0.08, 0x563624, s * 0.36, 0.18, 0.08, { rz: -s * 0.2, outline: 0 });
  }
  voEyes(r, hp, { z: 0.45, y: 0.12, sx: 0.18, w: 0.13, h: 0.13, lidCol: 0x563624 });
  // Swishing tufted tail
  const tg = new THREE.Group();
  tg.position.set(0, 1.05, -0.66);
  voPart(r, tg, 0.09, 0.42, 0.09, 0x4e2f1d, 0, -0.2, -0.04, { rx: 0.25, outline: 0 });
  voPart(r, tg, 0.14, 0.16, 0.14, 0x2c1b13, 0, -0.44, -0.08, { outline: 0 });
  r.sq.add(tg);
  r.tail.push(tg);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const lg = new THREE.Group();
    lg.position.set(sx * 0.28, 0.5, sz * 0.44);
    voPart(r, lg, 0.23, 0.4, 0.23, 0x5a3a26, 0, -0.2, 0);
    voPart(r, lg, 0.24, 0.1, 0.24, 0x2b201c, 0, -0.45, 0, { outline: 0 });
    r.sq.add(lg);
    r.legs.push({ g: lg, ph: sx * sz > 0 ? 0 : Math.PI, ax: 'x', base: 0, amp: 0.55 });
  }
  r.onAnim = (e, dt, rig, T, st) => {
    if (st.moveAmt < 0.08 && Math.sin(rig._idleT * 0.55) > 0.72) {
      rig.head.rotation.x = 0.52;
    } else {
      rig.head.rotation.x = 0;
    }
  };
  return voAttachRig(r);
}

/* ---- 3. SHEEP ---- */
function voSheepMesh() {
  const r = voRig({ kind: 'quad', outline: 0.04, ink: 0x2a2736, shadowRadius: 0.58, seed: 3.7 });
  const wool = 0xfaf8f2, woolD = 0xe8e3d8, skin = 0xcbb499;
  // Fluffy cloud-like layered wool coat
  r.body = voPart(r, r.sq, 0.92, 0.76, 1.24, wool, 0, 0.84, 0);
  voPart(r, r.sq, 0.98, 0.46, 0.88, wool, 0, 0.88, 0.02, { outline: 0 });
  voPart(r, r.sq, 0.72, 0.16, 0.96, woolD, 0, 1.22, -0.02, { outline: 0 });
  voPart(r, r.sq, 0.54, 0.3, 0.26, wool, 0, 0.86, -0.66, { outline: 0.04 });
  const hp = new THREE.Group();
  hp.position.set(0, 1.0, 0.64);
  r.sq.add(hp);
  r.head = hp;
  voPart(r, hp, 0.5, 0.48, 0.52, skin, 0, 0.02, 0.18);
  // Fluffy wool crown cap & ears
  voPart(r, hp, 0.58, 0.26, 0.46, wool, 0, 0.24, 0.06, { outline: 0.04 });
  voPart(r, hp, 0.28, 0.14, 0.18, wool, 0, 0.36, 0.1, { outline: 0 });
  for (const s of [-1, 1]) {
    voPart(r, hp, 0.16, 0.12, 0.07, 0xb69c80, s * 0.3, 0.08, 0.1, { rz: -s * 0.45, outline: 0 });
  }
  voEyes(r, hp, { z: 0.45, y: 0.06, sx: 0.14, w: 0.12, h: 0.12, lidCol: skin });
  voPart(r, hp, 0.14, 0.08, 0.05, 0x8f765a, 0, -0.1, 0.44, { noFlash: true, outline: 0 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const lg = new THREE.Group();
    lg.position.set(sx * 0.26, 0.48, sz * 0.38);
    voPart(r, lg, 0.2, 0.48, 0.2, skin, 0, -0.24, 0);
    voPart(r, lg, 0.26, 0.16, 0.26, wool, 0, -0.06, 0, { outline: 0 });
    r.sq.add(lg);
    r.legs.push({ g: lg, ph: sx * sz > 0 ? 0 : Math.PI, ax: 'x', base: 0, amp: 0.58 });
  }
  return voAttachRig(r);
}

/* ---- 4. ZOMBIE ---- */
function voZombieMesh() {
  const r = voRig({ kind: 'biped', fixedArms: true, outline: 0.05, ink: 0x162415, shadowRadius: 0.48, seed: 4.9 });
  const skin = 0x6ea44e, dskin = 0x528238, shirt = 0x3b7ea1, pants = 0x433b5c;
  const shirtTx = voCanvasTex('zom_shirt', 16, 16, c => {
    c.fillStyle = '#3b7ea1'; c.fillRect(0, 0, 16, 16);
    c.fillStyle = '#295b78'; c.fillRect(0, 11, 16, 5);
    c.fillStyle = '#528238'; c.fillRect(3, 12, 3, 4); c.fillRect(10, 13, 3, 3);
    c.fillStyle = '#f2ead9'; c.fillRect(5, 5, 6, 2); c.fillRect(6, 8, 4, 1);
  });
  for (const s of [-1, 1]) {
    const lg = new THREE.Group();
    lg.position.set(s * 0.135, 0.74, 0);
    voPart(r, lg, 0.24, 0.74, 0.26, pants, 0, -0.37, 0);
    voPart(r, lg, 0.25, 0.14, 0.28, 0x262133, 0, -0.68, 0.02, { outline: 0 });
    r.sq.add(lg);
    r.legs.push({ g: lg, ph: s > 0 ? 0 : Math.PI, ax: 'x', base: 0, amp: 0.6 });
  }
  r.body = voTexPart(r, r.sq, 0.54, 0.74, 0.32, shirtTx, 0xffffff, 0, 1.11, 0);
  // Zombie outstretched arms
  for (const s of [-1, 1]) {
    const ar = new THREE.Group();
    ar.position.set(s * 0.39, 1.38, 0);
    voPart(r, ar, 0.22, 0.24, 0.22, shirt, 0, -0.06, 0);
    voPart(r, ar, 0.2, 0.5, 0.2, skin, 0, -0.4, 0);
    ar.rotation.x = -Math.PI / 2 + s * 0.08;
    r.sq.add(ar);
    if (s < 0) r.aL = ar; else r.aR = ar;
  }
  // Exaggerated slouching head
  const hp = new THREE.Group();
  hp.position.set(0, 1.72, 0.05);
  r.sq.add(hp);
  r.head = hp;
  voPart(r, hp, 0.54, 0.54, 0.54, skin, 0, 0, 0);
  voPart(r, hp, 0.56, 0.14, 0.56, dskin, 0, 0.22, 0, { outline: 0 });
  voEyes(r, hp, { z: 0.275, y: 0.04, sx: 0.135, w: 0.12, h: 0.12, sclera: 0xc2ff66, pupil: 0x162415, glow: true, lidCol: dskin });
  voBrows(r, hp, { z: 0.285, y: 0.13, sx: 0.135, w: 0.18, col: 0x26441b, angle: 0.3 });
  // Goofy hanging lower jaw
  const jw = new THREE.Group();
  jw.position.set(0, -0.14, 0.16);
  voPart(r, jw, 0.36, 0.12, 0.22, dskin, 0, -0.03, 0.06, { outline: 0.04 });
  voPart(r, jw, 0.24, 0.06, 0.06, 0xe8e2d0, 0, 0.02, 0.15, { noFlash: true, outline: 0 });
  hp.add(jw);
  r.jaw = jw;
  r.onAnim = (e, dt, rig, T, st) => {
    rig.body.rotation.z = Math.sin(e.anim || 0) * 0.08 * st.moveAmt;
    rig.head.rotation.z = -Math.sin(e.anim || 0) * 0.12 * st.moveAmt + 0.06;
  };
  return voAttachRig(r);
}

/* ---- 5. SKELETON ---- */
function voSkelMesh() {
  const r = voRig({ kind: 'biped', outline: 0.05, ink: 0x1a1926, shadowRadius: 0.44, seed: 5.5 });
  const bone = 0xf2eee6, boneD = 0xcfc9ba;
  for (const s of [-1, 1]) {
    const lg = new THREE.Group();
    lg.position.set(s * 0.14, 0.74, 0);
    voPart(r, lg, 0.13, 0.74, 0.13, bone, 0, -0.37, 0);
    r.sq.add(lg);
    r.legs.push({ g: lg, ph: s > 0 ? 0 : Math.PI, ax: 'x', base: 0, amp: 0.62 });
  }
  // True voxel pelvis, spine, and ribcage
  voPart(r, r.sq, 0.44, 0.16, 0.26, boneD, 0, 0.8, 0);
  voPart(r, r.sq, 0.12, 0.6, 0.12, boneD, 0, 1.15, -0.04, { outline: 0 });
  r.body = voPart(r, r.sq, 0.48, 0.12, 0.28, bone, 0, 1.4, 0);
  for (let i = 0; i < 3; i++) {
    voPart(r, r.sq, 0.46, 0.075, 0.28, bone, 0, 1.02 + i * 0.14, 0, { outline: 0.04 });
  }
  // Arms + miniature 3D bow in right hand
  for (const s of [-1, 1]) {
    const ar = new THREE.Group();
    ar.position.set(s * 0.34, 1.38, 0);
    voPart(r, ar, 0.12, 0.66, 0.12, bone, 0, -0.3, 0);
    if (s > 0) {
      voPart(r, ar, 0.06, 0.56, 0.08, 0x8a562c, 0, -0.58, 0.26, { outline: 0.05 });
      voPart(r, ar, 0.03, 0.5, 0.03, 0xfff8ea, 0, -0.58, 0.14, { noFlash: true, outline: 0 });
    }
    r.sq.add(ar);
    if (s < 0) r.aL = ar; else r.aR = ar;
    r.legs.push({ g: ar, ph: s > 0 ? Math.PI : 0, ax: 'x', base: s > 0 ? -0.9 : 0, amp: s > 0 ? 0.15 : 0.4 });
  }
  // Skull + chattering jaw + glowing pale pinpoint pupils
  const hp = new THREE.Group();
  hp.position.set(0, 1.72, 0);
  r.sq.add(hp);
  r.head = hp;
  voPart(r, hp, 0.52, 0.5, 0.5, bone, 0, 0.03, 0);
  voPart(r, hp, 0.08, 0.1, 0.06, 0x262133, 0, -0.05, 0.24, { noFlash: true, outline: 0 });
  voEyes(r, hp, { z: 0.255, y: 0.06, sx: 0.135, w: 0.15, h: 0.13, sclera: 0x1e1928, pupil: 0xb8f4ff, pw: 0.06, ph: 0.06, glowPupil: true, spark: false, lidCol: bone });
  voBrows(r, hp, { z: 0.265, y: 0.16, sx: 0.135, w: 0.18, col: boneD, angle: 0.22 });
  const jw = new THREE.Group();
  jw.position.set(0, -0.14, 0.04);
  voPart(r, jw, 0.36, 0.14, 0.34, bone, 0, -0.04, 0.04, { outline: 0.04 });
  for (let i = -1; i <= 1; i++) {
    voPart(r, jw, 0.06, 0.06, 0.04, 0x262133, i * 0.1, 0.01, 0.21, { noFlash: true, outline: 0 });
  }
  hp.add(jw);
  r.jaw = jw;
  r.onAnim = (e, dt, rig) => {
    if (e.mode === 'chase' && rig.aR) rig.aR.rotation.x = -1.35 + Math.sin(rig._idleT * 6) * 0.05;
  };
  return voAttachRig(r);
}

/* ---- 6. BOOMER ---- */
function voBoomerMesh() {
  const r = voRig({ kind: 'biped', fixedArms: true, outline: 0.05, ink: 0x142614, shadowRadius: 0.5, seed: 6.2 });
  const mossTx = voCanvasTex('vo_boomer_moss', 16, 16, c => {
    c.fillStyle = '#52b846'; c.fillRect(0, 0, 16, 16);
    const cols = ['#3e9436', '#6fd65c', '#2d702a', '#86e86b'];
    for (let i = 0; i < 32; i++) {
      c.fillStyle = cols[i % 4];
      c.fillRect((i * 7) % 14, (i * 5) % 14, 2 + (i % 2), 2);
    }
  });
  for (const s of [-1, 1]) {
    const lg = new THREE.Group();
    lg.position.set(s * 0.14, 0.62, 0);
    voTexPart(r, lg, 0.24, 0.62, 0.26, mossTx, 0xeeffee, 0, -0.31, 0);
    r.sq.add(lg);
    r.legs.push({ g: lg, ph: s > 0 ? 0 : Math.PI, ax: 'x', base: 0, amp: 0.58 });
  }
  r.body = voTexPart(r, r.sq, 0.54, 0.68, 0.36, mossTx, 0xffffff, 0, 0.96, 0);
  // Glowing internal fuse-crack stripe on chest (flares bright when fuse ticks!)
  const crackM = voEmissive(0xffe066, 1.0);
  const crack = new THREE.Mesh(voUnitBox(), crackM);
  crack.scale.set(0.14, 0.42, 0.04); crack.position.set(0, 0.95, 0.185);
  crack.visible = false; crack.name = 'boomcrack';
  r.sq.add(crack);
  // Short bumpy arms
  for (const s of [-1, 1]) {
    const ar = new THREE.Group();
    ar.position.set(s * 0.36, 1.2, 0);
    voTexPart(r, ar, 0.2, 0.52, 0.22, mossTx, 0xeeffee, 0, -0.22, 0);
    ar.rotation.x = -Math.PI / 2;
    r.sq.add(ar);
    if (s < 0) r.aL = ar; else r.aR = ar;
  }
  const hp = new THREE.Group();
  hp.position.set(0, 1.54, 0);
  r.sq.add(hp);
  r.head = hp;
  voTexPart(r, hp, 0.56, 0.54, 0.54, mossTx, 0xffffff, 0, 0, 0);
  // Glowing angry crack eyes + comic frown
  voEyes(r, hp, { z: 0.275, y: 0.06, sx: 0.14, w: 0.14, h: 0.14, sclera: 0x162016, pupil: 0xbaff4a, pw: 0.07, ph: 0.07, glowPupil: true, spark: false, lidCol: 0x3e9436 });
  voBrows(r, hp, { z: 0.285, y: 0.15, sx: 0.14, w: 0.18, col: 0x1e4a1c, angle: 0.36 });
  voPart(r, hp, 0.28, 0.09, 0.04, 0x142414, 0, -0.1, 0.27, { noFlash: true, outline: 0 });
  voPart(r, hp, 0.09, 0.11, 0.04, 0x142414, -0.12, -0.16, 0.27, { noFlash: true, outline: 0 });
  voPart(r, hp, 0.09, 0.11, 0.04, 0x142414, 0.12, -0.16, 0.27, { noFlash: true, outline: 0 });
  r.onAnim = (e) => { crack.visible = !!(e.fuse && e.fuse > 0.05); };
  return voAttachRig(r);
}

/* ---- 7. SPIDER ---- */
function voSpiderMesh() {
  const r = voRig({ kind: 'spider', outline: 0.045, ink: 0x120c18, shadowRadius: 0.85, seed: 7.4 });
  const bodyC = 0x342938, stripe = 0x6b2848, legC = 0x241d28;
  // Compact thorax + bulbous striped abdomen
  r.body = voPart(r, r.sq, 0.62, 0.42, 0.56, bodyC, 0, 0.48, 0.08);
  voPart(r, r.sq, 0.96, 0.68, 0.98, bodyC, 0, 0.58, -0.56);
  voPart(r, r.sq, 0.68, 0.12, 0.2, stripe, 0, 0.9, -0.45, { outline: 0 });
  voPart(r, r.sq, 0.46, 0.12, 0.18, stripe, 0, 0.88, -0.74, { outline: 0 });
  // Head + 8 emissive ruby-red eyes + chomping mandibles
  const hp = new THREE.Group();
  hp.position.set(0, 0.5, 0.56);
  r.sq.add(hp);
  r.head = hp;
  voPart(r, hp, 0.64, 0.48, 0.48, bodyC, 0, 0, 0.14);
  for (const [ex, ey, sz] of [[-0.1, 0.06, 0.1], [0.1, 0.06, 0.1], [-0.22, 0.04, 0.075], [0.22, 0.04, 0.075], [-0.15, 0.16, 0.055], [0.15, 0.16, 0.055], [-0.05, 0.17, 0.045], [0.05, 0.17, 0.045]]) {
    voPart(r, hp, sz, sz, 0.04, 0xff2942, ex, ey, 0.39, { emissiveOnly: true, noFlash: true, outline: 0 });
  }
  const mandL = new THREE.Group(), mandR = new THREE.Group();
  mandL.position.set(-0.14, -0.14, 0.36); mandR.position.set(0.14, -0.14, 0.36);
  voPart(r, mandL, 0.1, 0.18, 0.16, 0x18121c, 0, -0.04, 0.06, { outline: 0 });
  voPart(r, mandR, 0.1, 0.18, 0.16, 0x18121c, 0, -0.04, 0.06, { outline: 0 });
  hp.add(mandL, mandR);
  // 8 two-segment articulated legs (alternating tripod scuttle)
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
    const lg = new THREE.Group();
    lg.position.set(s * 0.28, 0.48, -0.26 + i * 0.24);
    voPart(r, lg, 0.52, 0.11, 0.11, legC, s * 0.26, 0.12, 0, { rz: s * 0.35 });
    voPart(r, lg, 0.52, 0.09, 0.09, legC, s * 0.64, -0.14, 0, { rz: -s * 0.65 });
    r.sq.add(lg);
    const ph = ((i + (s > 0 ? 1 : 0)) % 2) * Math.PI;
    r.legs.push({ g: lg, ph, ax: 'z', base: s * 0.12, amp: 0.32 });
  }
  r.onAnim = (e, dt, rig) => {
    const c = Math.sin(rig._idleT * (e.mode === 'chase' ? 12 : 4)) * 0.22;
    mandL.rotation.y = c; mandR.rotation.y = -c;
  };
  return voAttachRig(r);
}

/* ---- 8. ALIEN ---- */
function voAlienMesh() {
  const r = voRig({ kind: 'biped', outline: 0.045, ink: 0x1b3a1a, shadowRadius: 0.46, seed: 8.8 });
  const green = 0x7ee359, suit = 0x454e7a, accent = 0x5ff0ff;
  for (const s of [-1, 1]) {
    const lg = new THREE.Group();
    lg.position.set(s * 0.13, 0.72, 0);
    voPart(r, lg, 0.22, 0.72, 0.24, suit, 0, -0.36, 0);
    voPart(r, lg, 0.23, 0.12, 0.26, 0x2c3252, 0, -0.66, 0.02, { outline: 0 });
    r.sq.add(lg);
    r.legs.push({ g: lg, ph: s > 0 ? 0 : Math.PI, ax: 'x', base: 0, amp: 0.55 });
  }
  r.body = voPart(r, r.sq, 0.52, 0.72, 0.3, suit, 0, 1.08, 0);
  // Retro sci-fi collar + glowing chest badge
  voPart(r, r.sq, 0.62, 0.12, 0.38, 0xd8e8ff, 0, 1.42, 0, { outline: 0.04 });
  voPart(r, r.sq, 0.16, 0.16, 0.04, accent, 0, 1.18, 0.16, { emissiveOnly: true, noFlash: true, outline: 0 });
  for (const s of [-1, 1]) {
    const ar = new THREE.Group();
    ar.position.set(s * 0.36, 1.34, 0);
    voPart(r, ar, 0.18, 0.64, 0.2, suit, 0, -0.26, 0);
    voPart(r, ar, 0.17, 0.14, 0.18, green, 0, -0.6, 0, { outline: 0 });
    r.sq.add(ar);
    if (s < 0) r.aL = ar; else r.aR = ar;
    r.legs.push({ g: ar, ph: s > 0 ? Math.PI : 0, ax: 'x', base: 0, amp: 0.45 });
  }
  const hp = new THREE.Group();
  hp.position.set(0, 1.72, 0);
  r.sq.add(hp);
  r.head = hp;
  voPart(r, hp, 0.58, 0.56, 0.52, green, 0, 0.02, 0);
  // Oversized expressive blinking alien eyes
  voEyes(r, hp, { z: 0.265, y: 0.04, sx: 0.16, w: 0.19, h: 0.22, sclera: 0x121426, pupil: 0x8ef5ff, pw: 0.08, ph: 0.08, glowPupil: true, lidCol: 0x5cc43e });
  voPart(r, hp, 0.12, 0.04, 0.03, 0x2c6422, 0, -0.14, 0.265, { noFlash: true, outline: 0 });
  // Bouncy glowing-tip antennae
  const ants = [];
  for (const s of [-1, 1]) {
    const ag = new THREE.Group();
    ag.position.set(s * 0.16, 0.3, 0);
    voPart(r, ag, 0.055, 0.34, 0.055, green, 0, 0.16, 0, { outline: 0 });
    voPart(r, ag, 0.13, 0.13, 0.13, accent, 0, 0.36, 0, { emissiveOnly: true, noFlash: true, sphere: true, outline: 0 });
    hp.add(ag);
    ants.push({ g: ag, s });
  }
  r.onAnim = (e, dt, rig) => {
    for (const a of ants) {
      a.g.rotation.z = Math.sin(rig._idleT * 4.5 + a.s) * 0.18 + a.s * 0.16;
    }
    if (e.mood !== 'h' && rig.aR && typeof dlgOpen !== 'undefined' && dlgOpen && typeof DLGE !== 'undefined' && DLGE === e) {
      rig.aR.rotation.x = -2.4;
      rig.aR.rotation.z = Math.sin(rig._idleT * 10) * 0.35 + 0.3;
    } else if (rig.aR) {
      rig.aR.rotation.z = 0;
    }
  };
  return voAttachRig(r);
}

/* ---- 9. BLOCKLING (with live block atlas UV!) ---- */
function voBlocklingMesh(G, mats) {
  const r = voRig({ kind: 'critter', outline: 0.05, ink: 0x1e1829, shadowRadius: 0.5, seed: 9.1 });
  const bodyMat = voMat(0x8a8a8a, { unique: true });
  r.mats.push(bodyMat);
  const cube = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.82, 0.82), bodyMat);
  cube.name = 'blkcube'; cube.position.y = 0.64;
  voAddOutline(cube, 0.05, 0x1e1829);
  r.sq.add(cube);
  r.body = cube;
  // Huge expressive blinking cartoon eyes + animated teardrop splashes (faces -Z to match blocklingBrain!)
  const fg = new THREE.Group();
  fg.position.set(0, 0.64, -0.425);
  fg.rotation.y = Math.PI;
  r.sq.add(fg);
  voEyes(r, fg, { z: 0.01, y: 0.1, sx: 0.19, w: 0.22, h: 0.26, pw: 0.11, ph: 0.13, lidCol: 0x6c6c78 });
  const tears = [];
  for (const s of [-1, 1]) {
    const tr = voPart(r, fg, 0.08, 0.22, 0.04, 0x68c4ff, s * 0.19, -0.1, 0.015, { emissiveOnly: true, noFlash: true, outline: 0 });
    tears.push({ m: tr, s });
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const piv = new THREE.Group();
    piv.position.set(sx * 0.25, 0.24, sz * 0.25);
    const bf = typeof voBlenderItemMesh === 'function' ? voBlenderItemMesh('blockling_foot', 1) : null;
    if (bf) piv.add(bf);
    else voPart(r, piv, 0.15, 0.24, 0.15, 0x33333e, 0, -0.12, 0);
    r.sq.add(piv);
    r.legs.push({ g: piv, ph: (sx + 1) + (sz + 1) * 0.5, ax: 'x', base: 0, amp: 0.72 });
  }
  r.onAnim = (e, dt, rig) => {
    for (const tr of tears) {
      const f = (rig._idleT * 2.2 + (tr.s > 0 ? 0.5 : 0)) % 1;
      tr.m.position.y = -0.06 - f * 0.22;
      tr.m.scale.y = 0.14 + Math.sin(f * Math.PI) * 0.12;
    }
  };
  return voAttachRig(r);
}
function voApplyBlocklingTex(e, id) {
  if (!e || !e.mesh || typeof DEFS === 'undefined' || !DEFS[id] || !DEFS[id]._t) return;
  if (typeof atlasTex === 'undefined' || !atlasTex || typeof tileUV !== 'function') return;
  const cube = e.mesh.getObjectByName && e.mesh.getObjectByName('blkcube');
  if (!cube || !cube.geometry || !cube.geometry.attributes || !cube.geometry.attributes.uv) return;
  try {
    const t = DEFS[id]._t;
    const uvAttr = cube.geometry.attributes.uv;
    // Apply atlas UV for each box face (+X, -X, +Y, -Y, +Z, -Z)
    for (let f = 0; f < 6; f++) {
      const ti = f === 2 ? t.top : (f === 3 ? t.bot : t.side);
      const U = tileUV(ti);
      const b = f * 4;
      if (uvAttr.setXY) {
        uvAttr.setXY(b, U[0], U[3]);
        uvAttr.setXY(b + 1, U[2], U[3]);
        uvAttr.setXY(b + 2, U[0], U[1]);
        uvAttr.setXY(b + 3, U[2], U[1]);
      }
    }
    uvAttr.needsUpdate = true;
    cube.material.map = atlasTex;
    if (cube.material.color && cube.material.color.setHex) cube.material.color.setHex(0xffffff);
    cube.material.needsUpdate = true;
  } catch (err) {}
}

/* ---- 10. SNAKE ---- */
function voSnakeMesh() {
  if (typeof voBlenderItemMesh === 'function') {
    const bh = voBlenderItemMesh('snake_head', 1.0);
    if (bh) {
      const G = new THREE.Group(), mats = [];
      const head = new THREE.Group();
      head.name = 'snakehead';
      head.position.y = 0.24;
      // snakeBrain sets the parent's yaw every tick. The exported face points along -Z.
      bh.rotation.y = Math.PI;
      head.add(bh);
      bh.traverse(n => { if (n.isMesh && n.material && !n.userData.voOutline) mats.push(n.material); });
      G.add(head);
      return { G, legs: [], mats };
    }
  }
  const G = new THREE.Group(), mats = [];
  const headMat = voMat(0x52cc58, { unique: true });
  mats.push(headMat);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.36, 0.56), headMat);
  head.name = 'snakehead'; head.position.y = 0.24;
  voAddOutline(head, 0.055, 0x16381a);
  G.add(head);
  // Crown diamond mark + cute snout ridge (attached to head so snakeBrain rotates them cleanly)
  const dm = new THREE.Mesh(voUnitBox(), voMat(0x2d7f38));
  dm.scale.set(0.18, 0.05, 0.22); dm.position.set(0, 0.19, 0.02); head.add(dm);
  // Glowing yellow slit eyes facing +Z (matching snakeBrain forward rotation.y = dir)
  for (const s of [-1, 1]) {
    const scl = new THREE.Mesh(voUnitBox(), voEmissive(0xffe84d));
    scl.scale.set(0.11, 0.12, 0.04); scl.position.set(s * 0.14, 0.09, 0.28); head.add(scl);
    const slt = new THREE.Mesh(voUnitBox(), voEmissive(0x181320));
    slt.scale.set(0.038, 0.1, 0.048); slt.position.set(s * 0.14, 0.09, 0.286); head.add(slt);
  }
  // Forked red tongue (flickers inside snakehead!)
  const tng = new THREE.Group();
  tng.name = 'snaketongue';
  tng.position.set(0, -0.05, 0.28);
  const tm = voEmissive(0xff355e);
  const stem = new THREE.Mesh(voUnitBox(), tm); stem.scale.set(0.045, 0.028, 0.2); stem.position.z = 0.1; tng.add(stem);
  const fL = new THREE.Mesh(voUnitBox(), tm); fL.scale.set(0.04, 0.024, 0.1); fL.position.set(-0.04, 0, 0.22); fL.rotation.y = -0.45; tng.add(fL);
  const fR = new THREE.Mesh(voUnitBox(), tm); fR.scale.set(0.04, 0.024, 0.1); fR.position.set(0.04, 0, 0.22); fR.rotation.y = 0.45; tng.add(fR);
  head.add(tng);
  return { G, legs: [], mats };
}

/* ---- 11 & 12. NUKE KEG (creep) & ARMED NUKE KEG (nuker) ---- */
function voCreepMesh(mt) {
  const thin = mt === 'creep';
  const r = voRig({ kind: thin ? 'quad' : 'biped', fixedArms: !thin, outline: 0.05, ink: 0x26140a, shadowRadius: thin ? 0.5 : 0.56, seed: thin ? 11.2 : 12.4 });
  const bw = thin ? 0.54 : 0.6, bd = bw, bh = thin ? 0.5 : 0.48, hh = 0.5, legH = thin ? 0.42 : 0.5;
  const barrelTx = typeof camoTex === 'function' ? camoTex() : null;
  const hoopC = 0x3b3d4a;
  r.body = barrelTx
    ? voTexPart(r, r.sq, bw, bh, bd, barrelTx, 0xffffff, 0, legH + bh * 0.5, 0)
    : voPart(r, r.sq, bw, bh, bd, 0x8a5a2e, 0, legH + bh * 0.5, 0);
  const hp = new THREE.Group();
  hp.position.set(0, legH + bh + hh * 0.5, 0);
  r.sq.add(hp);
  r.head = hp;
  if (barrelTx) voTexPart(r, hp, bw, hh, bd, barrelTx, 0xffffff, 0, 0, 0);
  else voPart(r, hp, bw, hh, bd, 0x8a5a2e, 0, 0, 0);
  // Crisp cartoon face: big round eyes + stitched grin
  voEyes(r, hp, { z: bd * 0.5 + 0.012, y: 0.07, sx: 0.145, w: 0.15, h: 0.15, lidCol: 0x6b4222 });
  voPart(r, hp, 0.34, 0.055, 0.03, 0x241208, 0, -0.1, bd * 0.5 + 0.01, { noFlash: true, outline: 0 });
  for (const sx of [-0.1, 0, 0.1]) {
    voPart(r, hp, 0.035, 0.11, 0.035, 0xf2e0b4, sx, -0.1, bd * 0.5 + 0.018, { noFlash: true, outline: 0 });
  }
  const top = legH + bh + hh;
  // Riveted iron hoops
  for (const [y, k] of [[legH + 0.06, 0.05], [legH + bh, 0.08], [top - 0.05, 0.05]]) {
    if (!thin && k > 0.06) continue;
    voPart(r, r.sq, bw + k, 0.075, bd + k, hoopC, 0, y, 0, { outline: 0.04 });
  }
  // Armed keg: glowing hazard band + radiation trefoil core
  if (!thin) {
    const hz = typeof kegHazardTex === 'function' ? kegHazardTex() : null;
    if (hz) voTexPart(r, r.sq, bw + 0.08, 0.15, bd + 0.08, hz, 0xffffff, 0, legH + bh, 0, { outline: 0.04 });
    else voPart(r, r.sq, bw + 0.08, 0.15, bd + 0.08, 0xf2c81e, 0, legH + bh, 0, { outline: 0.04 });
    const treCv = typeof kegTrefoilCv === 'function' ? kegTrefoilCv() : null;
    if (treCv) {
      const treTx = new THREE.CanvasTexture(treCv);
      treTx.magFilter = THREE.NearestFilter; treTx.minFilter = THREE.NearestFilter;
      voTexPart(r, r.sq, 0.3, 0.3, 0.03, treTx, 0xffffff, 0, legH + bh * 0.42, bd * 0.5 + 0.02, { emissive: 0xffd23f, emissiveIntensity: 0.4, outline: 0 });
    }
  }
  // Animated blazing fuse spark at top
  voPart(r, r.sq, 0.06, 0.24, 0.06, 0x3a2618, 0.08, top + 0.12, -0.04, { outline: 0 });
  const spark = voPart(r, r.sq, 0.12, 0.12, 0.12, 0xffaa22, 0.08, top + 0.26, -0.04, { emissiveOnly: true, noFlash: true, sphere: true, outline: 0 });
  const sparkCore = voPart(r, r.sq, 0.065, 0.065, 0.065, 0xffffe0, 0.08, top + 0.26, -0.04, { emissiveOnly: true, noFlash: true, outline: 0 });
  if (thin) {
    for (const [sx, sz, ph] of [[-1, -1, 0], [1, -1, Math.PI], [-1, 1, Math.PI], [1, 1, 0]]) {
      const lg = new THREE.Group();
      lg.position.set(sx * 0.15, legH, sz * 0.15);
      voPart(r, lg, 0.19, legH, 0.21, 0x6e4522, 0, -legH * 0.5, 0);
      r.sq.add(lg);
      r.legs.push({ g: lg, ph, ax: 'x', base: 0, amp: 0.62 });
    }
  } else {
    for (const s of [-1, 1]) {
      const lg = new THREE.Group();
      lg.position.set(s * 0.16, legH, 0);
      voPart(r, lg, 0.24, legH, 0.26, 0x6e4522, 0, -legH * 0.5, 0);
      r.sq.add(lg);
      r.legs.push({ g: lg, ph: s > 0 ? Math.PI : 0, ax: 'x', base: 0, amp: 0.62 });
      const ar = new THREE.Group();
      ar.position.set(s * (bw * 0.5 + 0.12), legH + bh + 0.18, 0);
      voPart(r, ar, 0.19, 0.62, 0.21, 0x7c5028, 0, -0.27, 0);
      ar.rotation.x = -Math.PI / 2;
      r.sq.add(ar);
      if (s < 0) r.aL = ar; else r.aR = ar;
    }
  }
  r.onAnim = (e, dt, rig) => {
    const rate = (e.fuse && e.fuse > 0) ? 28 : 11;
    const sc = 0.8 + Math.abs(Math.sin(rig._idleT * rate)) * (e.fuse > 0 ? 1.1 : 0.45);
    spark.scale.set(0.12 * sc, 0.12 * sc, 0.12 * sc);
    sparkCore.rotation.y += dt * 10;
  };
  return voAttachRig(r);
}

/* ---- 13. THE ETERNAL SNAIL ---- */
function voSnailMesh() {
  if (typeof voBlenderMobMesh === 'function') {
    const bl = voBlenderMobMesh('esnail');
    if (bl && bl.G) return bl.G;
  }
  const r = voRig({ kind: 'critter', outline: 0.045, ink: 0x1e1829, shadowRadius: 0.55, seed: 13.3 });
  // Slimy neon-tinted body
  voPart(r, r.sq, 0.42, 0.24, 0.88, 0x99d98c, 0, 0.12, 0);
  // Glossy swirled cartoon shell
  voPart(r, r.sq, 0.64, 0.62, 0.62, 0xb85d38, 0, 0.46, -0.14);
  voPart(r, r.sq, 0.68, 0.36, 0.36, 0xdc7f4a, 0, 0.46, -0.14, { outline: 0 });
  voPart(r, r.sq, 0.7, 0.18, 0.18, 0xffe194, 0, 0.46, -0.14, { outline: 0 });
  // Tall expressive eyestalks (bobbing menacingly!)
  const stalks = [];
  for (const s of [-1, 1]) {
    const sg = new THREE.Group();
    sg.position.set(s * 0.12, 0.24, 0.34);
    voPart(r, sg, 0.065, 0.42, 0.065, 0x76c893, 0, 0.2, 0.06, { rx: 0.32, outline: 0.04 });
    voPart(r, sg, 0.14, 0.14, 0.14, 0xffffff, 0, 0.42, 0.14, { sphere: true, outline: 0.05 });
    voPart(r, sg, 0.065, 0.065, 0.04, 0x1a1324, 0, 0.42, 0.21, { emissiveOnly: true, noFlash: true, outline: 0 });
    r.sq.add(sg);
    stalks.push({ g: sg, s });
  }
  r.onAnim = (e, dt, rig) => {
    for (const st of stalks) {
      st.g.rotation.z = Math.sin(rig._idleT * 2.2 + st.s) * 0.14;
      st.g.rotation.x = Math.cos(rig._idleT * 1.8) * 0.08;
    }
  };
  return r.G;
}

/* ---- 14. GUILT GHOST ---- */
function voGhostMesh() {
  if (typeof voBlenderMobMesh === 'function') {
    const bl = voBlenderMobMesh('ghost');
    if (bl && bl.G) {
      for (const m of bl.mats) { if (m) { m.transparent = true; m.opacity = 0.42; m.depthWrite = false; } }
      return { G: bl.G, mats: bl.mats };
    }
  }
  const r = voRig({ kind: 'critter', outline: 0, seed: 14.7 });
  const gm = voMat(0xcceeff, { unique: true, transparent: true, opacity: 0.38, depthWrite: false, emissive: 0x66b8ff, emissiveIntensity: 0.45, toon: false });
  r.mats.push(gm);
  const mkG = (w, h, d, x, y, z) => {
    const m = new THREE.Mesh(voUnitBox(), gm);
    m.scale.set(w, h, d); m.position.set(x, y, z); r.sq.add(m); return m;
  };
  mkG(0.68, 0.72, 0.56, 0, 1.12, 0);
  mkG(0.56, 0.42, 0.46, 0, 0.68, 0);
  // Scalloped wispy tail tips
  for (let i = -1; i <= 1; i++) mkG(0.18, 0.26 + (i === 0 ? 0.12 : 0), 0.24, i * 0.19, 0.42, 0);
  // Cute worried arms
  for (const s of [-1, 1]) mkG(0.18, 0.28, 0.18, s * 0.4, 1.0, 0.12);
  // Glowing sad oval eyes
  for (const s of [-1, 1]) {
    voPart(r, r.sq, 0.13, 0.18, 0.04, 0xeefaff, s * 0.15, 1.2, 0.29, { emissiveOnly: true, noFlash: true, outline: 0 });
  }
  voPart(r, r.sq, 0.16, 0.12, 0.04, 0x3b6ea5, 0, 0.96, 0.29, { noFlash: true, transparent: true, opacity: 0.5, depthWrite: false, outline: 0 });
  return { G: r.G, mats: r.mats };
}

/* ---- 15. HORROR TWIN ---- */
function voTwinMesh() {
  if (typeof voBlenderMobMesh === 'function') {
    const bm = voBlenderMobMesh('twin');
    if (bm && bm.G) return bm.G;
  }
  const g = new THREE.Group();
  const dark = c => voMat(c, { toon: true, outline: 0.05 });
  const skin = dark(0x9a7a62), shirt = dark(0x884c1e), pants = dark(0x1f1f26);
  const head = new THREE.Mesh(voUnitBox(), skin); head.scale.set(0.52, 0.52, 0.52); head.position.y = 1.64; head.rotation.z = 0.14;
  voAddOutline(head, 0.06, 0x09070e); g.add(head);
  // Unblinking pinhole white eyes staring straight into your soul
  for (const s of [-1, 1]) {
    const sock = new THREE.Mesh(voUnitBox(), voEmissive(0x0a080f));
    sock.scale.set(0.12, 0.1, 0.03); sock.position.set(s * 0.11, 0.04, 0.265); head.add(sock);
    const pin = new THREE.Mesh(voUnitBox(), voEmissive(0xffffff));
    pin.scale.set(0.04, 0.04, 0.038); pin.position.set(s * 0.11, 0.04, 0.27); head.add(pin);
  }
  const body = new THREE.Mesh(voUnitBox(), shirt); body.scale.set(0.5, 0.72, 0.28); body.position.y = 1.02;
  voAddOutline(body, 0.05, 0x09070e); g.add(body);
  for (const s of [-1, 1]) {
    const arm = new THREE.Mesh(voUnitBox(), shirt); arm.scale.set(0.17, 0.68, 0.17); arm.position.set(s * 0.35, 1.04, 0);
    voAddOutline(arm, 0.05, 0x09070e); g.add(arm);
    const leg = new THREE.Mesh(voUnitBox(), pants); leg.scale.set(0.2, 0.66, 0.2); leg.position.set(s * 0.12, 0.33, 0);
    voAddOutline(leg, 0.05, 0x09070e); g.add(leg);
  }
  return g;
}

/* Dispatch table for Phase 1 core/critter/keg mobs (called by makeMobMesh). */
const VO_CORE_MOBS = {
  pig: voPigMesh,
  cow: voCowMesh,
  sheep: voSheepMesh,
  zombie: voZombieMesh,
  skel: voSkelMesh,
  boomer: voBoomerMesh,
  spider: voSpiderMesh,
  alien: voAlienMesh,
  creep: () => voCreepMesh('creep'),
  nuker: () => voCreepMesh('nuker'),
};
function voCoreMobMesh(mt) {
  if (typeof voBlenderMobMesh === 'function') {
    const bl = voBlenderMobMesh(mt);
    if (bl) return bl;
  }
  const fn = VO_CORE_MOBS[mt];
  return fn ? fn() : null;
}

Object.assign(VOEX, {
  VO_CORE_MOBS, voCoreMobMesh, voBlocklingMesh, voApplyBlocklingTex,
  voSnakeMesh, voSnailMesh, voGhostMesh, voTwinMesh,
});
