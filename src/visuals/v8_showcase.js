/* ---- PART 58: v8_showcase.js ---- */
/* ===================================================================== */
/* PART 58 (Grand Cartoony Overhaul) — One-Click Visual Showcase World!  */
/* Builds a sunlit 64x64 exhibition plaza showcasing EVERY visual        */
/* upgrade in Dinglecraft v7.4:                                          */
/*   - North Two-Tier Dais: ALL 10 HERO BOSSES with glowing ground rings */
/*     & orbiting rune crystals/embers (6 Blender 3.6 Hero Bosses:       */
/*     dking, dragon, valkyra, infernis, titan, boss + Malgorath statue  */
/*     + 3 Purgatory headliners: pgbomber, pgbigpig, pgbigfrog)          */
/*   - West Wing: ALL Blender 3.6 mobs (pig, cow, sheep, spider, zombie, */
/*     skel, boomer, alien, creep, nuker, imp, hellhog, cherub, esnail,  */
/*     ghost), blockling, snake, Horror Twin, & Malgorath adds           */
/*   - East Wing: 3 AI Bot showcases + 4 Armored Mannequins (Iron,       */
/*     Golden, Diamond, Dragon) + 6 floating Store Hats                  */
/*   - South Wing: Blender Car, Boat (in animated water), Prop Plane,    */
/*     Coaster Cart on rails, 3D Hero Items & spinning block drops       */
/*   - Center Courtyard: Animated Water Fountain, Lava Pool, Nether &    */
/*     Aether Portals, Custom 3D Blocks (JAR w/ mob, SHELF w/ dking      */
/*     figurine, ENCH, BED, TORCH, TCORE, CASINO, COMP, RIG)             */
/* ===================================================================== */

const VO_SC = { on: false, props: [], signs: [], mobs: [], hats: [], auras: [], clock: 0 };

function _voScClear() {
  for (const obj of VO_SC.props) {
    if (typeof scene !== 'undefined' && scene && typeof scene.remove === 'function') scene.remove(obj);
  }
  VO_SC.props.length = 0;
  VO_SC.signs.length = 0;
  VO_SC.mobs.length = 0;
  VO_SC.hats.length = 0;
  VO_SC.auras.length = 0;
  VO_SC.on = false;
  VO_SC.clock = 0;
}

/* Crisp floating cartoony canvas nameplate sprite (for labeling every exhibit!). */
function _voScLabel(text, x, y, z, col, scale) {
  if (typeof document === 'undefined' || typeof THREE === 'undefined' || !THREE.Sprite || !THREE.SpriteMaterial || !THREE.CanvasTexture) return null;
  const cv = document.createElement('canvas');
  cv.width = 320; cv.height = 56;
  const g = cv.getContext && cv.getContext('2d');
  if (g) {
    g.clearRect(0, 0, 320, 56);
    g.fillStyle = 'rgba(18, 13, 30, 0.78)';
    g.fillRect(6, 6, 308, 44);
    g.strokeStyle = col || '#ffd74a';
    g.lineWidth = 4;
    g.strokeRect(8, 8, 304, 40);
    g.fillStyle = '#ffffff';
    g.font = 'bold 21px sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(String(text), 160, 29, 290);
  }
  const tx = new THREE.CanvasTexture(cv);
  const mat = new THREE.SpriteMaterial({ map: tx, transparent: true, depthTest: true });
  const sp = new THREE.Sprite(mat);
  const s = scale || 2.1;
  sp.scale.set(s * 1.25, s * 0.22, 1);
  sp.position.set(x, y, z);
  sp.renderOrder = 15;
  scene.add(sp);
  VO_SC.props.push(sp);
  VO_SC.signs.push(sp);
  return sp;
}

/* Spawn a posed showcase mob facing the walkway (keeps full animations, zero chasing!). */
function _voScMob(mt, x, y, z, yaw, label, extra) {
  if (typeof MOBT === 'undefined' || !MOBT[mt] || typeof spawnMob !== 'function') return null;
  spawnMob(mt, x, y, z);
  const e = entities[entities.length - 1];
  if (!e) return null;
  e.yaw = yaw;
  e.mode = 'idle';
  if (extra && extra.testLod) {
    e.showcase = 0;
    e.pkeep = 1;
    e.lodTest = 1;
  } else {
    e.showcase = 1;
  }
  if (mt === 'titan' && e.mesh) e.mesh.scale.set(1.65, 1.55, 1.65);
  if (extra && extra.blockId && typeof voApplyBlocklingTex === 'function') {
    e.blockId = extra.blockId;
    voApplyBlocklingTex(e, extra.blockId);
  }
  if (extra && extra.rage) {
    e.hp = MOBT[mt].hp * 0.35; // showcase Phase-2 rage glow!
  }
  if (extra && extra.fuse) {
    e.fuse = 0.65; // show glowing fuse crack preview without exploding!
  }
  if (e.mesh) {
    e.mesh.position.set(x, y, z);
    e.mesh.rotation.y = yaw;
    if (typeof voAttachBossAura === 'function' && typeof VO_BOSS_CFG !== 'undefined' && VO_BOSS_CFG[mt]) {
      const aura = voAttachBossAura(mt, e.mesh);
      if (aura && extra && extra.rage) aura.enraged = false; // triggers Phase-2 rage burst on first frame!
    }
  }
  VO_SC.mobs.push(e);
  if (label) {
    const isBoss = !!MOBT[mt].boss;
    const ly = (extra && extra.labelY) ? y + extra.labelY : y + (isBoss ? 4.4 : 2.35);
    _voScLabel(label, x, ly, z, isBoss ? '#ff9f1c' : '#8ef5ff', isBoss ? 2.9 : 1.75);
  }
  return e;
}

/* Safe static Malgorath (demon) statue proxy using MGF_FIG=1 so it never sinks or hijacks arenas! */
function _voScDemonStatue(x, y, z, yaw, label) {
  if (typeof makeMobMesh !== 'function' || typeof scene === 'undefined' || !scene) return null;
  let r = null;
  const prevFig = typeof MGF_FIG !== 'undefined' ? MGF_FIG : 0;
  try {
    if (typeof MGF_FIG !== 'undefined') MGF_FIG = 1;
    r = makeMobMesh('demon');
  } finally {
    if (typeof MGF_FIG !== 'undefined') MGF_FIG = prevFig;
  }
  const G = r && r.G ? r.G : null;
  if (!G) return null;
  G.position.set(x, y, z);
  G.rotation.y = yaw;
  scene.add(G);
  VO_SC.props.push(G);
  if (typeof voAttachBossAura === 'function') {
    const aura = voAttachBossAura('demon', G);
    if (aura) VO_SC.auras.push(aura);
  }
  if (label) _voScLabel(label, x, y + 6.4, z, '#ff5a36', 3.4);
  return G;
}

/* Build a flat cartoony block pedestal cleanly in chunk storage. */
function _voScPed(cx, py, cz, w, d, h, topId, sideId) {
  for (let dx = -w; dx <= w; dx++) for (let dz = -d; dz <= d; dz++) {
    for (let dy = 0; dy < h; dy++) {
      setBlock(cx + dx, py + dy, cz + dz, dy === h - 1 ? topId : sideId);
    }
  }
}

/* Spawn an armored mannequin / AI bot lookalike using our Phase 3 rigs! */
function _voScMannequin(x, y, z, yaw, name, hat, armorTier) {
  if (typeof voBotModel !== 'function') return null;
  const palettes = {
    helmet:   { skin: '#e8b88f', shirt: '#4f5d3a', pants: '#343a2e', shoe: '#22241f' },
    hood:     { skin: '#e8b88f', shirt: '#3a8c36', pants: '#2a3428', shoe: '#1e1f24' },
    antennae: { skin: '#f0c8a0', shirt: '#f2c12e', pants: '#2b2832', shoe: '#1f1d24' },
    plain:    { skin: '#f0be92', shirt: '#e88a2e', pants: '#363642', shoe: '#262630' },
  };
  const pal = palettes[hat] || palettes.plain;
  const M = voBotModel({ skin: pal.skin, shirt: pal.shirt, pants: pal.pants, shoe: pal.shoe, hat: hat === 'plain' ? null : hat });
  if (!M || !M.G) return null;
  M.G.position.set(x, y, z);
  M.G.rotation.y = yaw;
  if (armorTier !== undefined && armorTier >= 0 && typeof voSyncArmorModel === 'function') {
    const arr = [0, 1, 2, 3].map(s => ({ id: 230 + armorTier * 4 + s, count: 1 }));
    voSyncArmorModel(M, arr);
  }
  scene.add(M.G);
  VO_SC.props.push(M.G);
  VO_SC.hats.push({ M, kind: 'char' });
  if (name) _voScLabel(name, x, y + 2.45, z, armorTier === 3 ? '#ff4fd8' : '#7ae8ff', 1.9);
  return M;
}

/* Build & launch the one-click Visual Overhaul Showcase World! */
function voLaunchShowcase() {
  if (typeof startNewWorld !== 'function') return false;
  _voScClear();
  startNewWorld('Visual Showcase', '7474', 'c', false);
  // Safe daylight museum settings: no hostile deaths, crisp sun, smooth animations
  if (typeof GR !== 'undefined') {
    GR.peaceful = true;
    GR.mobSpawn = false;
    GR.mobGrief = false;
    GR.freezeMobs = true;
    GR.snail = false;
    GR.ghosts = false;
  }
  if (typeof timeOfDay !== 'undefined') timeOfDay = 0.16; // bright morning sun hitting North/West faces!
  if (typeof GFX !== 'undefined') {
    if (GFX.shq < 2) GFX.shq = 2;
    if (GFX.ao < 2) GFX.ao = 2;
    GFX.wat = 1;
    if (typeof applyGfxSettings === 'function') applyGfxSettings();
  }
  if (typeof setVegSway === 'function') setVegSway(true);
  if (typeof P !== 'undefined' && P) {
    P.mode = 'c';
    P.fly = false;
  }

  const OX = 0, OY = 40, OZ = 0;
  // Pre-load flat plaza chunks around (0,0), South Promenades (z=32..56), AND East LOD Test Runway (x=56..136)!
  if (typeof forceChunksNear === 'function') {
    forceChunksNear(0, 0);
    forceChunksNear(0, 32);
    forceChunksNear(-24, 32);
    forceChunksNear(24, 32);
    forceChunksNear(0, 52);
    forceChunksNear(-24, 52);
    forceChunksNear(24, 52);
    forceChunksNear(56, 0);
    forceChunksNear(88, 0);
    forceChunksNear(120, 0);
  }

  const S_BRICK = B.SBRICK || B.STONEBRICK || B.STONE;
  const A_BRICK = B.ABRICK || B.STONE;
  const N_BRICK = B.NBRICK || B.STONE;
  const GLOW = B.GLOWSTONE || B.TORCH;
  const PLANK = B.PLANK_O || B.WOOD_O || B.STONE;

  // Clear air & lay crisp 64x88 exhibition plaza floor (extended South for Purgatory Props & Batch 9-11 Gear!)
  for (let x = -30; x <= 30; x++) {
    for (let z = -30; z <= 56; z++) {
      const isRoad = Math.abs(x) <= 2 || Math.abs(z) <= 2;
      const isBorder = Math.abs(x) === 30 || z === -30 || z === 56;
      const tile = isBorder ? GLOW : (isRoad ? (((x + z) & 1) ? PLANK : S_BRICK) : (((Math.floor(x / 4) + Math.floor(z / 4)) & 1) ? B.GRASS : S_BRICK));
      setBlock(OX + x, OY - 1, OZ + z, tile);
      for (let y = OY; y <= OY + 14; y++) setBlock(OX + x, y, OZ + z, B.AIR);
    }
  }
  // Corner glowing lamp posts with tapered 3D torches!
  for (const lx of [-24, -12, -4, 4, 12, 24]) for (const lz of [-24, -12, -4, 4, 12, 24]) {
    if (Math.abs(lx) === 4 && Math.abs(lz) === 4) {
      setBlock(OX + lx, OY, OZ + lz, S_BRICK);
      setBlock(OX + lx, OY + 1, OZ + lz, B.TORCH);
      if (typeof torches !== 'undefined' && torches && typeof bkey === 'function') torches.add(bkey(OX + lx, OY + 1, OZ + lz));
    } else if (Math.abs(lx) === 24 || Math.abs(lz) === 24) {
      setBlock(OX + lx, OY, OZ + lz, S_BRICK);
      setBlock(OX + lx, OY + 1, OZ + lz, S_BRICK);
      setBlock(OX + lx, OY + 2, OZ + lz, GLOW);
    }
  }

  /* ---- ZONE 1: NORTH TWO-TIER AMPHITHEATER — ALL 10 HERO BOSSES ---- */
  // Upper Back Tier: Blender Titans/Flyers flanking Malgorath Statue!
  _voScPed(OX, OY, OZ - 23, 25, 3, 2, N_BRICK, B.OBSIDIAN || S_BRICK);
  // Lower Front Tier: Infernis, Warden & ALL 3 Purgatory Headliner Bosses!
  _voScPed(OX, OY, OZ - 16, 22, 2, 1, A_BRICK, B.OBSIDIAN || S_BRICK);
  _voScLabel('★ ALL 10 HERO BOSSES (BLENDER + FX AURAS) ★', OX, OY + 8.8, OZ - 23, '#ffd74a', 5.8);
  // Flyers face -Z in dragonBrain, so yaw=Math.PI faces South (+Z) toward Dan!
  _voScMob('dking',    OX - 19, OY + 4.0, OZ - 23, Math.PI, 'DRAGON KING (Hero · Rage)', { rage: true });
  _voScMob('dragon',   OX - 11, OY + 3.6, OZ - 23, Math.PI, 'DRAGON (Hero)');
  _voScDemonStatue(OX, OY + 2.0, OZ - 23, 0, 'MALGORATH (Hero Blender)');
  _voScMob('valkyra',  OX + 11, OY + 3.2, OZ - 23, Math.PI, 'VALKYRA (Hero · Rage)', { rage: true });
  _voScMob('titan',    OX + 19, OY + 2.0, OZ - 23, 0,       'STONE TITAN (Hero)', { labelY: 4.8 });
  // Lower Front Tier (5 ground bosses with glowing ground rings & orbiting crystals!)
  _voScMob('infernis',  OX - 16, OY + 1.0, OZ - 16, 0, 'INFERNIS (Hero · Rage)', { rage: true });
  _voScMob('boss',      OX - 8,  OY + 1.0, OZ - 16, 0, 'WARDEN (Hero)');
  _voScMob('pgbomber',  OX,      OY + 1.0, OZ - 16, 0, 'DEMOLITIONIST (Blender · Rage)', { rage: true, labelY: 3.8 });
  _voScMob('pgbigpig',  OX + 8,  OY + 1.0, OZ - 16, 0, 'THE PIG (Blender)', { labelY: 3.8 });
  _voScMob('pgbigfrog', OX + 16, OY + 1.0, OZ - 16, 0, 'THE FROG (Blender)', { labelY: 3.6 });

  /* ---- ZONE 2: WEST WING — ALL BLENDER MOBS, CRITTERS, ADDS & HORROR ---- */
  _voScLabel('★ MOBS, CRITTERS, ADDS & HORROR ★', OX - 18, OY + 5.0, OZ, '#7ae8ff', 5.0);
  const westRow1 = [
    ['pig', 'PIG (Blender)'], ['cow', 'COW (Blender)'], ['sheep', 'SHEEP (Blender)'], ['spider', 'SPIDER (Blender)'],
    ['zombie', 'ZOMBIE (Blender)'], ['skel', 'SKELETON (Blender)'], ['boomer', 'BOOMER (Blender)'], ['alien', 'ALIEN (Blender)'],
  ];
  westRow1.forEach(([mt, lbl], i) => {
    _voScMob(mt, OX - 12, OY, OZ - 10 + i * 3, Math.PI * 0.5, lbl, mt === 'boomer' ? { fuse: true } : null);
  });
  const westRow2 = [
    ['creep', 'NUKE KEG (Blender)'], ['nuker', 'ARMED KEG (Blender)'], ['blockling', 'BLOCKLING (Grass)', { blockId: B.GRASS }],
    ['snake', 'SNAKE (Blender)'], ['imp', 'IMP (Blender)'], ['hellhog', 'HELLHOG (Blender)'], ['cherub', 'CHERUB (Blender)'],
  ];
  westRow2.forEach(([mt, lbl, ex], i) => {
    _voScMob(mt, OX - 18, OY, OZ - 9 + i * 3, Math.PI * 0.5, lbl, ex);
  });
  // Horror & Malgorath Adds Row
  if (typeof voSnailMesh === 'function') {
    const sn = voSnailMesh();
    sn.position.set(OX - 24, OY, OZ - 8);
    sn.rotation.y = Math.PI * 0.5;
    scene.add(sn); VO_SC.props.push(sn);
    _voScLabel('ETERNAL SNAIL (Blender)', OX - 24, OY + 2.0, OZ - 8, '#99ff99', 1.85);
  }
  if (typeof voGhostMesh === 'function') {
    const gh = voGhostMesh();
    gh.G.position.set(OX - 24, OY + 0.8, OZ - 4);
    gh.G.rotation.y = Math.PI * 0.5;
    scene.add(gh.G); VO_SC.props.push(gh.G);
    _voScLabel('GUILT GHOST (Blender)', OX - 24, OY + 2.8, OZ - 4, '#cceeff', 1.85);
  }
  if (typeof voTwinMesh === 'function') {
    const tw = voTwinMesh();
    tw.position.set(OX - 24, OY, OZ);
    tw.rotation.y = Math.PI * 0.5;
    scene.add(tw); VO_SC.props.push(tw);
    _voScLabel('HORROR TWIN (Blender)', OX - 24, OY + 2.5, OZ, '#d9b3ff', 1.85);
  }
  [['mgmorsel', 'MORSEL (Blender)'], ['mghusk', 'HUSK (Blender)'], ['mgbloat', 'BLOATER (Blender)']].forEach(([mt, lbl], i) => {
    _voScMob(mt, OX - 24, OY, OZ + 4 + i * 3, Math.PI * 0.5, lbl);
  });

  /* ---- ZONE 3: EAST WING — AI BOTS, SCULPTED ARMOR & STORE HATS ---- */
  _voScLabel('★ ARMOR, BOTS & HATS ★', OX + 17, OY + 5.0, OZ, '#ff85d8', 4.6);
  // 4 Sculpted Armor Mannequins (Iron, Golden, Diamond, Dragon!)
  [['IRON ARMOR', 0], ['GOLDEN ARMOR', 1], ['DIAMOND ARMOR', 2], ['DRAGON ARMOR', 3]].forEach(([lbl, tier], i) => {
    _voScPed(OX + 12, OY, OZ - 6 + i * 4, 1, 1, 1, S_BRICK, B.COBBLE || S_BRICK);
    _voScMannequin(OX + 12, OY + 1, OZ - 6 + i * 4, Math.PI * 0.5, lbl, 'plain', tier);
  });
  // Dan (Blender 3P) + 3 AI Bot Character Showcases (Blender!)
  [['DAN (Blender 3P)', 'plain'], ['BunkerBrad (Blender)', 'helmet'], ['xx_lilcreepah_xx (Blender)', 'hood'], ['honeybee_mc (Blender)', 'antennae']].forEach(([nm, hk], i) => {
    _voScPed(OX + 18, OY, OZ - 8 + i * 4, 1, 1, 1, PLANK, S_BRICK);
    _voScMannequin(OX + 18, OY + 1, OZ - 8 + i * 4, Math.PI * 0.5, nm, hk, -1);
  });
  // 6 Floating Store Hats on pedestals
  if (typeof voBuildHat === 'function') {
    ['tophat', 'cone', 'crown', 'prop', 'horns', 'halo'].forEach((hk, i) => {
      const px = OX + 24, pz = OZ - 8 + i * 3;
      setBlock(px, OY, pz, S_BRICK);
      const h = voBuildHat(hk);
      h.position.set(px + 0.5, OY + 1.55, pz + 0.5);
      scene.add(h); VO_SC.props.push(h);
      VO_SC.hats.push({ G: h, kind: 'hat', y0: OY + 1.55, ph: i });
      _voScLabel(hk.toUpperCase() + ' HAT', px + 0.5, OY + 2.55, pz + 0.5, '#ffe066', 1.45);
    });
  }

  /* ---- ZONE 4: SOUTH WING — BLENDER VEHICLES & 3D HERO ITEMS/DROPS ---- */
  _voScLabel('★ VEHICLES & 3D HERO ITEMS ★', OX, OY + 5.2, OZ + 18, '#ffd74a', 4.8);
  if (typeof spawnCar === 'function') { spawnCar(OX - 10, OY, OZ + 16, 0.35); _voScLabel('CAR (Blender)', OX - 10, OY + 2.3, OZ + 16, '#ff6b6b', 1.9); }
  // Animated Water Basin for hollowed Blender Boat!
  for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
    setBlock(OX + dx, OY - 2, OZ + 16 + dz, A_BRICK);
    setBlock(OX + dx, OY - 1, OZ + 16 + dz, (Math.abs(dx) === 2 || Math.abs(dz) === 2) ? S_BRICK : B.WATER);
  }
  if (typeof spawnBoat === 'function') { spawnBoat(OX, OY - 0.15, OZ + 16, 0.4); _voScLabel('BOAT (Blender)', OX, OY + 2.1, OZ + 16, '#8fe4ff', 1.9); }
  if (typeof spawnPlane === 'function') { spawnPlane(OX + 11, OY, OZ + 16, -0.45); _voScLabel('PLANE (Blender)', OX + 11, OY + 2.8, OZ + 16, '#ff9f1c', 2.0); }
  // Rail track + Coaster Cart
  if (B.RAIL) for (let dx = -3; dx <= 3; dx++) setBlock(OX + dx, OY, OZ + 22, B.RAIL);
  if (typeof spawnCart === 'function') { spawnCart(OX, OY + 0.1, OZ + 22, 0); _voScLabel('COASTER CART (Blender)', OX, OY + 1.8, OZ + 22, '#ffe066', 1.85); }

  // 3D Hero Items & Spinning Mini-Cube Drops Counter (ALL real IT.* keys + Batch 3 Blender items!)
  const dropItems = [
    { id: IT.MG_JAW, count: 1 }, { id: IT.NUKE, count: 1 }, { id: IT.BALLF, count: 1, mob: { t: 'pig' } },
    { id: IT.BALL, count: 1 }, { id: IT.BUCKET_W, count: 1 }, { id: IT.BUCKET_L, count: 1 },
    { id: IT.COMPASS, count: 1 }, { id: IT.GRENADE, count: 1 }, { id: IT.POPCORN, count: 1 },
    { id: IT.M8BALL, count: 1 }, { id: IT.DSCALE, count: 1 }, { id: IT.CRYSTAL, count: 1 },
    { id: IT.DIAMOND, count: 1 }, { id: IT.GOLD, count: 1 }, { id: IT.APPLE, count: 1 },
    { id: IT.ROD_R, count: 1 }, { id: toolId(3, 3), count: 1, ench: { sharp: 3 } },
  ];
  dropItems.forEach((st, i) => {
    if (!st.id || typeof DEFS === 'undefined' || !DEFS[st.id]) return;
    const dx = OX - 16 + i * 2, dz = OZ + 10;
    setBlock(dx, OY, dz, S_BRICK);
    if (typeof spawnDrop === 'function') spawnDrop(dx + 0.5, OY + 1.35, dz + 0.5, st, 0, 0, 0);
  });
  _voScLabel('BLENDER 3D ITEMS & ENCHANT GLINT', OX, OY + 2.8, OZ + 10, '#c066ff', 3.8);

  // All 10 Batch 6 Blender Dungeon Gadgets Counter
  const gadgetIds = [IT.G_DJ, IT.G_JET, IT.G_GRAP, IT.G_GLIDE, IT.G_MAG, IT.G_CLAW, IT.G_TRAMP, IT.G_BLINK, IT.G_GRAV, IT.G_PIG];
  gadgetIds.forEach((gid, i) => {
    if (!gid || typeof DEFS === 'undefined' || !DEFS[gid]) return;
    const gx = OX - 18 + i * 4, gz = OZ + 13;
    setBlock(gx, OY, gz, PLANK);
    if (typeof spawnDrop === 'function') spawnDrop(gx + 0.5, OY + 1.35, gz + 0.5, { id: gid, count: 1 }, 0, 0, 0);
  });
  _voScLabel('ALL 10 DUNGEON GADGETS (BLENDER)', OX, OY + 2.8, OZ + 13, '#66ffd9', 3.8);

  /* ---- ZONE 6: SOUTH PROMENADE — PURGATORY CAST (ALL 14 MOBS + 6 NPCS, BLENDER!) ---- */
  _voScLabel('★ PURGATORY CAST — 14 MOBS & 6 NPCS (BLENDER) ★', OX, OY + 5.6, OZ + 31, '#ffb347', 5.6);
  const purgMobs = [
    ['pgwhat', 'BLANK'], ['pghollow', 'HOLLOW'], ['pgposs', 'POSSESSED'], ['pghand', 'THE HANDS'],
    ['pgfeltdan', 'FELT DAN'], ['pgcomic', 'THE COMIC'], ['pghen', 'RUBBER HEN'], ['pgpelican', 'PELICAN'],
    ['pgdrummer', 'DRUMMER'], ['pgrat', 'LAB RAT'], ['pgyeti', 'THE YETI'], ['pgdare', 'DAREDEVIL'],
    ['pgfrog', 'THIEVING FROG'], ['pgpig', 'CHORUS PIG'],
  ];
  purgMobs.forEach(([mt, lbl], i) => {
    const mx = OX - 26 + i * 4, mz = OZ + 28;
    _voScMob(mt, mx, OY, mz, Math.PI, lbl + ' (Blender)', mt === 'pgyeti' ? { labelY: 3.3 } : null);
  });
  const purgNpcs = [
    ['pgcook', 'THE COOK'], ['pgprof', 'PROFESSOR'], ['pgratb', 'LAB RAT NPC'],
    ['pgoldgoat', 'OLD GOAT'], ['pgoldergoat', 'OLDER GOAT'], ['pgweather', 'WEATHERMAN'],
  ];
  purgNpcs.forEach(([mt, lbl], i) => {
    const nx = OX - 15 + i * 6, nz = OZ + 36;
    _voScPed(nx, OY, nz, 1, 1, 1, PLANK, S_BRICK);
    _voScMob(mt, nx, OY + 1.0, nz, Math.PI, lbl + ' (NPC · Blender)', { labelY: 2.75 });
  });

  /* ---- ZONE 7: FAR SOUTH — PURGATORY STAGE PROPS & BATCH 9-11 GEAR (BLENDER!) ---- */
  _voScLabel('★ STAGE PROPS, GEAR & DROPS (BATCH 9-11 BLENDER) ★', OX, OY + 5.6, OZ + 45, '#7affb2', 5.8);
  const purgProps = [
    ['pghog', 'HERO HOG'], ['pgstation', 'TNT STATION'], ['pgcleat', 'CLEAT/LEVER'],
    ['pgbigone', 'BIG ONE'], ['pgspot', 'FOLLOWSPOT'], ['pgbundle', 'TNT BUNDLE'],
    ['pgfinger', 'FINGER'], ['pgtip', 'TONGUE TIP'], ['pgelbow', 'ELBOW'],
    ['pgshand', 'STAGEHAND'], ['pgpiglet', 'PIGLET'], ['pgtoss', 'CHORUS TOSS'],
  ];
  purgProps.forEach(([mt, lbl], i) => {
    if (typeof MOBT === 'undefined' || !MOBT[mt] || typeof voBlenderPurgProp !== 'function') return;
    const pr = voBlenderPurgProp(mt);
    if (!pr || !pr.G) return;
    const px = OX - 24 + i * 4.4, pz = OZ + 45;
    pr.G.position.set(px, OY, pz);
    pr.G.rotation.y = Math.PI;
    if (mt === 'pgshand') pr.G.scale.set(0.32, 0.32, 0.32);
    scene.add(pr.G);
    VO_SC.props.push(pr.G);
    _voScLabel(lbl + ' (Blender)', px, OY + (mt === 'pgbigone' ? 3.9 : 2.35), pz, '#a6ffd4', 1.75);
  });

  // Purgatory Gear, Subscribe Button & Craft Drops Counter (z = +51)
  const b911Ids = [
    IT.SUBBTN, IT.PG_FLOPPY, IT.PG_SLAPPER, IT.PG_BAT, IT.PG_RAPIER, IT.PG_STILETTO,
    IT.PG_GAUNTLET, IT.PG_VMIRROR, IT.PG_PIE, IT.PG_CHARGE, IT.PG_PLUNGER, IT.PG_STAPLER,
    IT.PG_BOA, IT.PG_PEARLS, IT.PG_PROGRAMME, IT.PG_HANGER, IT.PG_TOMATO,
  ];
  b911Ids.forEach((gid, i) => {
    if (!gid || typeof DEFS === 'undefined' || !DEFS[gid]) return;
    const gx = OX - 24 + i * 3, gz = OZ + 51;
    setBlock(gx, OY, gz, S_BRICK);
    if (typeof spawnDrop === 'function') spawnDrop(gx + 0.5, OY + 1.35, gz + 0.5, { id: gid, count: 1 }, 0, 0, 0);
  });
  _voScLabel('SUBBTN + PURGATORY GEAR & CRAFT DROPS (BLENDER)', OX, OY + 2.8, OZ + 51, '#ffe066', 4.4);

  /* ---- ZONE 5: CENTER COURTYARD — CUSTOM 3D BLOCKS, WATER, LAVA & PORTALS ---- */
  // Custom 3D Block Display Row
  const customRow = [B.JAR, B.SHELF, B.ENCH, B.BED, B.TORCH, B.TCORE, B.CASINO, B.COMP, B.RIG].filter(Boolean);
  customRow.forEach((bid, i) => {
    const bx = OX - Math.floor(customRow.length / 2) * 2 + i * 2;
    setBlock(bx, OY, OZ - 7, bid);
    if (bid === B.JAR && typeof ensureBE === 'function' && typeof dispRefresh === 'function') {
      const be = ensureBE(bx, OY, OZ - 7, 'disp'); be.fig = { t: 'pig' }; dispRefresh(bx, OY, OZ - 7);
    } else if (bid === B.SHELF && typeof ensureBE === 'function' && typeof dispRefresh === 'function') {
      const be = ensureBE(bx, OY, OZ - 7, 'disp'); be.fig = { t: 'dking' }; dispRefresh(bx, OY, OZ - 7);
    }
  });
  _voScLabel('CUSTOM 3D BLOCKS (JAR · SHELF · ENCH · BED · TORCH)', OX, OY + 2.5, OZ - 7, '#6ce5ff', 3.8);

  // Tiered Depth-Based Water Lagoon (1 -> 3 -> 6 blocks deep) + Shadow Arch + Slower Animated Lava Pool!
  const lagX = OX - 7, lagZ = OZ + 2;
  for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) {
    const ad = Math.max(Math.abs(dx), Math.abs(dz));
    const depth = ad === 3 ? 1 : (ad === 2 ? 3 : 6);
    const floorY = OY - 1 - depth;
    setBlock(lagX + dx, floorY, lagZ + dz, ad >= 2 ? (B.SAND || A_BRICK) : A_BRICK);
    for (let y = floorY + 1; y <= OY - 1; y++) setBlock(lagX + dx, y, lagZ + dz, B.WATER);
    if (ad === 3) {
      // Sandy shoreline rim around the lagoon
      if (Math.abs(dx) === 3) setBlock(lagX + dx + Math.sign(dx), OY - 1, lagZ + dz, B.SAND || A_BRICK);
      if (Math.abs(dz) === 3) setBlock(lagX + dx, OY - 1, lagZ + dz + Math.sign(dz), B.SAND || A_BRICK);
    }
  }
  // Wooden Shadow Arch spanning the lagoon to showcase directional soft shadows on water
  for (let y = 0; y <= 2; y++) {
    setBlock(lagX - 4, OY + y, lagZ, S_BRICK);
    setBlock(lagX + 4, OY + y, lagZ, S_BRICK);
  }
  for (let dx = -4; dx <= 4; dx++) setBlock(lagX + dx, OY + 3, lagZ, PLANK);
  _voScLabel('SLW DEPTH WATER · SOFT SHADOWS (DIVE IN!)', lagX, OY + 4.4, lagZ, '#4de3d8', 2.4);

  // Slower Animated Lava Pool on the East side of the courtyard
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
    setBlock(OX + 6 + dx, OY - 3, OZ - 1 + dz, B.OBSIDIAN || S_BRICK);
    if (B.LAVA) {
      setBlock(OX + 6 + dx, OY - 2, OZ - 1 + dz, B.LAVA);
      setBlock(OX + 6 + dx, OY - 1, OZ - 1 + dz, B.LAVA);
    }
  }
  _voScLabel('ANIMATED LAVA', OX + 6, OY + 1.8, OZ - 1, '#ff7b29', 1.8);

  // Baked Ambient Occlusion & 90% Torch Alcove (stepped stone-brick corner + standing & wall torch)
  const aoX = OX + 6, aoZ = OZ + 4;
  for (let dx = -1; dx <= 1; dx++) {
    setBlock(aoX + dx, OY, aoZ - 1, S_BRICK);
    setBlock(aoX + dx, OY + 1, aoZ - 1, S_BRICK);
    setBlock(aoX + dx, OY + 2, aoZ - 1, S_BRICK);
  }
  for (let dz = 0; dz <= 1; dz++) {
    setBlock(aoX + 1, OY, aoZ + dz, S_BRICK);
    setBlock(aoX + 1, OY + 1, aoZ + dz, S_BRICK);
  }
  setBlock(aoX, OY, aoZ, S_BRICK);
  setBlock(aoX - 1, OY, aoZ, B.TORCH);
  if (typeof B.TORCH_NZ === 'number') setBlock(aoX, OY + 1, aoZ, B.TORCH_NZ);
  if (typeof torches !== 'undefined' && torches && typeof bkey === 'function') {
    torches.add(bkey(aoX - 1, OY, aoZ));
    if (typeof B.TORCH_NZ === 'number') torches.add(bkey(aoX, OY + 1, aoZ));
  }
  _voScLabel('BAKED AO · 90% TORCHES', aoX, OY + 3.4, aoZ, '#ffd74a', 2.0);

  // Nether & Aether swirling portals
  if (B.OBSIDIAN && B.NPORTAL) {
    for (let y = 0; y < 4; y++) { setBlock(OX - 7, OY + y, OZ - 11, B.OBSIDIAN); setBlock(OX - 4, OY + y, OZ - 11, B.OBSIDIAN); }
    for (let x = -7; x <= -4; x++) { setBlock(OX + x, OY + 4, OZ - 11, B.OBSIDIAN); }
    for (let x = -6; x <= -5; x++) for (let y = 0; y < 4; y++) setBlock(OX + x, OY + y, OZ - 11, B.NPORTAL);
  }
  if (B.GLOWSTONE && B.APORTAL) {
    for (let y = 0; y < 4; y++) { setBlock(OX + 4, OY + y, OZ - 11, B.GLOWSTONE); setBlock(OX + 7, OY + y, OZ - 11, B.GLOWSTONE); }
    for (let x = 4; x <= 7; x++) { setBlock(OX + x, OY + 4, OZ - 11, B.GLOWSTONE); }
    for (let x = 5; x <= 6; x++) for (let y = 0; y < 4; y++) setBlock(OX + x, OY + y, OZ - 11, B.APORTAL);
  }

  // Place Dan RIGHT in the center facing the towering Hero Boss Dais!
  P.x = OX + 0.5; P.y = OY + 0.01; P.z = OZ + 3.5;
  P.yaw = 0; P.pitch = 0.08; // looks straight North (-Z) toward the Hero Boss Gallery!
  P.vx = P.vy = P.vz = 0;
  // Load showcase hotbar (1-9) so Dan can inspect every hero 3D model & 2D icon immediately!
  const hb = [
    { id: IT.MG_JAW, count: 1 },
    { id: toolId(3, 3), count: 1, ench: { sharp: 3 } },
    { id: IT.NUKE, count: 1 },
    { id: IT.BALLF, count: 1, mob: { t: 'pig' } },
    { id: IT.BUCKET_L, count: 1 },
    { id: IT.ROD_R, count: 1 },
    { id: IT.M8BALL, count: 1 },
    { id: IT.CRYSTAL, count: 1 },
    { id: IT.APPLE, count: 4 },
  ];
  for (let i = 0; i < 9; i++) P.inv[i] = hb[i] && hb[i].id && DEFS[hb[i].id] ? hb[i] : null;
  P.sel = 0;
  if (typeof redrawHotbar === 'function') redrawHotbar();
  if (typeof refreshHand === 'function') refreshHand();

  /* ---- ZONE 8: EAST LOD TEST RUNWAY (x = +31..+145, 115m straight sightline!) ---- */
  // Lets you test EVERY Continuous LOD feature live: flora sink-fade, wind sway, water detail fade,
  // mob/boss outline taper, animation LOD, shadow filter LOD, and chunk shadow-caster culling!
  const rwStart = 31, rwEnd = 144;
  const SAND = B.SAND || A_BRICK;
  const WOOD = B.WOOD_O || PLANK;
  const LEAF = B.LEAF_O || B.GRASS;
  // Clear runway corridor & lay floor: center stone walkway (z=-2..2), North flora meadow (z=-11..-3), South water canal (z=3..11)
  for (let x = rwStart; x <= rwEnd; x++) {
    for (let z = -11; z <= 11; z++) {
      for (let y = OY; y <= OY + 10; y++) setBlock(OX + x, y, OZ + z, B.AIR);
      if (z >= -2 && z <= 2) {
        const stripe = ((x - rwStart) % 16 === 0);
        setBlock(OX + x, OY - 1, OZ + z, stripe ? GLOW : (((x + z) & 1) ? S_BRICK : PLANK));
      } else if (z <= -3) {
        setBlock(OX + x, OY - 1, OZ + z, B.GRASS);
        // Lush dense ground flora strip (tall grass & flowers) for testing continuous matDec sink-fade & culling!
        if (x >= rwStart + 3 && x <= rwEnd - 4 && z >= -9 && z <= -4) {
          const h = ((x * 73 + z * 31) & 15);
          if (h < 9 && B.TALLGRASS) setBlock(OX + x, OY, OZ + z, B.TALLGRASS);
          else if (h === 10 && B.FLOWER_R) setBlock(OX + x, OY, OZ + z, B.FLOWER_R);
          else if (h === 11 && B.FLOWER_Y) setBlock(OX + x, OY, OZ + z, B.FLOWER_Y);
        }
      } else {
        // South Water Canal (z = 4..10): sandy shoreline at z=4 & 10, tiered 1->3->5 depth water in z=5..9!
        if (z === 3 || z === 11 || x === rwStart || x === rwEnd) {
          setBlock(OX + x, OY - 1, OZ + z, S_BRICK);
        } else if (z === 4 || z === 10) {
          setBlock(OX + x, OY - 1, OZ + z, SAND);
        } else {
          const depth = (z === 5 || z === 9) ? 1 : ((z === 6 || z === 8) ? 3 : 5);
          const fy = OY - 1 - depth;
          setBlock(OX + x, fy, OZ + z, depth <= 1 ? SAND : A_BRICK);
          for (let y = fy + 1; y <= OY - 1; y++) setBlock(OX + x, y, OZ + z, B.WATER);
        }
      }
    }
  }
  // Runway Entry Gate & Signpost at x = 30
  _voScLabel('→ LOD TEST RUNWAY (115m: FLORA · WATER · OUTLINES · SHADOWS) →', OX + 30, OY + 5.2, OZ, '#7affb2', 5.4);
  _voScLabel('FLORA SINK-FADE & TREE SILHOUETTE LANE', OX + 37, OY + 3.2, OZ - 7, '#9dff70', 2.6);
  _voScLabel('WATER WAVE / CAUSTIC / FOAM LOD CANAL', OX + 37, OY + 3.2, OZ + 7, '#4de3d8', 2.6);

  // Distance Marker Pillars + Shadow-Casting Stone Arches every 16 blocks (16m .. 112m from overlook x=30)
  for (let d = 16; d <= 112; d += 16) {
    const mx = OX + 30 + d;
    for (let y = 0; y <= 4; y++) {
      setBlock(mx, OY + y, OZ - 3, S_BRICK);
      setBlock(mx, OY + y, OZ + 3, S_BRICK);
    }
    for (let z = -3; z <= 3; z++) setBlock(mx, OY + 5, OZ + z, PLANK);
    setBlock(mx, OY + 6, OZ - 3, GLOW);
    setBlock(mx, OY + 6, OZ + 3, GLOW);
    _voScLabel(d + 'm', mx, OY + 7.2, OZ, '#ffd74a', 2.4);
  }

  // Oak Trees along North meadow edge (z = -10) every 18 blocks — verify leaves stay visible while ground flora fades!
  for (let tx = 40; tx <= 134; tx += 18) {
    for (let y = 0; y < 5; y++) setBlock(OX + tx, OY + y, OZ - 10, WOOD);
    for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
      if (Math.abs(dx) === 2 && Math.abs(dz) === 2) continue;
      setBlock(OX + tx + dx, OY + 4, OZ - 10 + dz, LEAF);
      setBlock(OX + tx + dx, OY + 5, OZ - 10 + dz, LEAF);
    }
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      setBlock(OX + tx + dx, OY + 6, OZ - 10 + dz, LEAF);
    }
  }

  // Live LOD Test Mobs (testLod=true => showcase=0, pkeep=1) spaced along center walkway so outlines & anims taper live!
  const lodMobs = [
    ['pig',      46, 'LOD PIG · 16m (Full)'],
    ['zombie',   58, 'LOD ZOMBIE · 28m (Mid Taper)'],
    ['skel',     70, 'LOD SKEL · 40m (Outline Gone)'],
    ['sheep',    84, 'LOD SHEEP · 54m (Far Stride)'],
    ['infernis', 102, 'LOD BOSS · 72m (Long Outline)'],
  ];
  lodMobs.forEach(([mt, mx, lbl]) => {
    setBlock(OX + mx, OY, OZ, S_BRICK);
    _voScMob(mt, OX + mx + 0.5, OY + 1.0, OZ + 0.5, -Math.PI * 0.5, lbl, { testLod: true, labelY: mt === 'infernis' ? 4.4 : 2.35 });
  });

  // Trigger a clean chunk rebuild & flag showcase active
  VO_SC.on = true;
  if (typeof updateChunks === 'function') updateChunks();
  if (typeof showToast === 'function') showToast('Visual Showcase v7.4: Head EAST for the 115m LOD Test Runway! Toggle Settings → LOD (Aggressive/Balanced/Quality)!');
  return true;
}

/* Keep frozen showcase mobs breathing, blinking, wing-flapping, auras pulsing & hats spinning! */
function voTickShowcase(dt) {
  if (!VO_SC.on || !dt) return;
  VO_SC.clock += dt;
  for (let i = 0; i < VO_SC.mobs.length; i++) {
    const e = VO_SC.mobs[i];
    if (!e || e.dead || !e.mesh) continue;
    const T = MOBT[e.mt];
    if (!T) continue;
    if (T.fly) {
      e.flap = (e.flap || 0) + dt * 5.2;
      for (let wi = 0; wi < e.legs.length; wi++) {
        const s = wi === 0 ? -1 : 1;
        const w = e.legs[wi] && e.legs[wi].rotation ? e.legs[wi] : null;
        if (w) w.rotation.z = s * Math.sin(e.flap) * 0.45;
      }
    }
    if (e.mesh.userData && e.mesh.userData.voRig && typeof voAnimMob === 'function') {
      voAnimMob(e, dt, T);
    } else if (e.mesh.userData && e.mesh.userData.pr) {
      const pr = e.mesh.userData.pr;
      const ph = VO_SC.clock * 2.8 + i * 0.9;
      if (pr.bob && pr.root && e.mt !== 'pghollow') pr.root.position.y = (1 + Math.sin(ph)) * 0.02;
      if (pr.jaw) pr.jaw.rotation.x = 0.05 + Math.max(0, Math.sin(ph * 1.4)) * 0.14;
      if (pr.wings && pr.wings.length === 2) {
        const fl = Math.sin(ph * 3.0) * 0.25;
        pr.wings[0].rotation.z = -fl; pr.wings[1].rotation.z = fl;
      }
    }
    e.mesh.rotation.y = e.yaw;
  }
  for (let i = 0; i < VO_SC.auras.length; i++) {
    const a = VO_SC.auras[i];
    if (!a) continue;
    a.phase += dt;
    if (a.orbG) {
      a.orbG.rotation.y += dt * 1.15;
      a.orbG.position.y = a.cfg.oy + Math.sin(a.phase * 2.0) * 0.18;
    }
    if (a.ring) {
      const rs = 1 + Math.sin(a.phase * 3.0) * 0.04;
      a.ring.scale.set(rs, 1, rs);
    }
    for (let oi = 0; oi < a.orbs.length; oi++) {
      a.orbs[oi].rotation.x += dt * 1.6;
      a.orbs[oi].rotation.z += dt * 1.1;
    }
  }
  for (let i = 0; i < VO_SC.props.length; i++) {
    const mh = VO_SC.props[i] && VO_SC.props[i].userData && VO_SC.props[i].userData.voMalgHero;
    if (!mh) continue;
    mh.t += dt;
    const s = Math.sin(mh.t * 2.1);
    if (mh.head) mh.head.rotation.x = 0.04 + s * 0.06;
    if (mh.mandL) { mh.mandL.rotation.x = 0.08 + Math.max(0, s) * 0.22; mh.mandL.rotation.y = -Math.max(0, s) * 0.16; }
    if (mh.mandR) { mh.mandR.rotation.x = 0.08 + Math.max(0, s) * 0.22; mh.mandR.rotation.y =  Math.max(0, s) * 0.16; }
    if (mh.armL) mh.armL.rotation.x = -0.06 + Math.sin(mh.t * 1.5) * 0.10;
    if (mh.armR) mh.armR.rotation.x = -0.06 - Math.sin(mh.t * 1.5) * 0.10;
    if (mh.tail) mh.tail.rotation.y = Math.sin(mh.t * 2.4) * 0.18;
    if (mh.core) { const cs = 1 + Math.sin(mh.t * 4.5) * 0.05; mh.core.scale.set(cs, cs, cs); }
  }
  for (let i = 0; i < VO_SC.hats.length; i++) {
    const h = VO_SC.hats[i];
    if (h.kind === 'hat' && h.G) {
      h.G.rotation.y += dt * 1.4;
      h.G.position.y = h.y0 + Math.sin(VO_SC.clock * 2.4 + h.ph) * 0.14;
      const sp = h.G.getObjectByName && h.G.getObjectByName('hatspin');
      if (sp) sp.rotation.y += dt * 9;
    } else if (h.kind === 'char' && h.M && typeof voTickCharExtras === 'function') {
      voTickCharExtras(h.M, dt);
    }
  }
}

/* Wire the one-click Showcase button if present in DOM. */
function voWireShowcaseBtn() {
  if (typeof document === 'undefined' || !document.getElementById) return;
  const b = document.getElementById('t_showcase');
  if (b && !b._voBound) {
    b._voBound = 1;
    b.onclick = () => voLaunchShowcase();
  }
  if (typeof location !== 'undefined' && location && /[?&]showcase=1\b/.test(location.search || '') && !VO_SC._auto) {
    VO_SC._auto = 1;
    if (typeof setTimeout === 'function') setTimeout(() => voLaunchShowcase(), 150);
  }
}

Object.assign(VOEX, { VO_SC, voLaunchShowcase, voTickShowcase, voWireShowcaseBtn });
