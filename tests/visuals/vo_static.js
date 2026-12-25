/* vo_static.js: Phase 0-7 Grand Cartoony Visual Overhaul static & unit checks.
   Run with: node tests/visuals/vo_static.js */
'use strict';
const boot = require('../lib/game_boot.js'), { ok } = boot;
const fs = require('fs'), path = require('path');
const REPO = path.resolve(__dirname, '..', '..');
const V = boot({});

boot.run(async () => {
  /* ---- exports ---- */
  for (const k of ['VO', 'voQuality', 'voSyncQuality', 'voColNum', 'voInkColor', 'voToonify',
    'voMat', 'voEmissive', 'voAddOutline', 'voApplyGlint', 'voGlintIcon', 'voGroundShadow',
    'voExtrudeCanvas', 'voFrame', 'voUnitBox', 'voUnitSphere',
    'voRig', 'voPart', 'voEyes', 'voBrows', 'voSquash', 'voAnimMob', 'voStartDeath', 'voTickDeaths']) {
    ok('__vox exports ' + k, V[k] !== undefined);
  }

  /* ---- color & ink helpers ---- */
  ok('voColNum parses hex string & number', V.voColNum('#ff8800') === 0xff8800 && V.voColNum(0x123456) === 0x123456);
  const ink = V.voInkColor('#ff8844', 0.25);
  ok('voInkColor darkens & stays in 24-bit RGB range', typeof ink === 'number' && ink >= 0 && ink < 0x808080);

  /* ---- material & emissive caches ---- */
  const m1 = V.voMat('#e8b88f');
  const m2 = V.voMat(0xe8b88f);
  const m3 = V.voMat('#e8b88f', { unique: true });
  ok('voMat caches shared identical materials', m1 === m2 && m1 !== m3);
  const em1 = V.voEmissive('#ff2233');
  const em2 = V.voEmissive(0xff2233);
  ok('voEmissive caches identical glowing materials', em1 === em2);

  /* ---- rig creation & animation ticks ---- */
  const rig = V.voRig({ kind: 'biped', shadowRadius: 0.45, outline: 0.05 });
  ok('voRig returns expected hierarchy', !!rig.G && !!rig.sq && rig.voRig === 1 && Array.isArray(rig.mats) && Array.isArray(rig.emMats));
  const body = V.voPart(rig, rig.sq, 0.5, 0.7, 0.3, '#d9822b', 0, 1.0, 0);
  const head = V.voPart(rig, rig.sq, 0.5, 0.5, 0.5, '#e8b88f', 0, 1.6, 0);
  rig.body = body; rig.head = head;
  const eyes = V.voEyes(rig, head, { glow: true, z: 0.52 });
  const brows = V.voBrows(rig, head, { z: 0.53 });
  ok('voEyes builds 2 blinking glowing eyes in emMats', eyes.length === 2 && rig.emMats.length > 0 && rig.eyes.length === 2);
  ok('voBrows builds 2 angry eyebrows', brows.length === 2 && rig.brows.length === 2);
  rig.G.userData = rig.G.userData || {};
  rig.G.userData.voRig = rig;
  const fakeEnt = { mt: 'zombie', mesh: rig.G, vx: 2.0, vz: 0.5, hurtT: 0, atkT: 0.5, mode: 'chase', anim: 0, fuse: 0, mats: rig.mats };
  V.voSquash(fakeEnt, 1.3, 0.7, 1.3);
  for (let i = 0; i < 40; i++) {
    V.voAnimMob(fakeEnt, 0.05, { spd: 2 });
    fakeEnt.atkT = Math.max(0, fakeEnt.atkT - 0.05);
    V.voFrame(0.05);
  }
  const sq = rig.sq.scale;
  ok('voAnimMob springs squash back near rest with zero NaN',
    Number.isFinite(sq.x) && Number.isFinite(sq.y) && Number.isFinite(sq.z) &&
    Math.abs(sq.x - 1) < 0.15 && Math.abs(sq.y - 1) < 0.15);

  /* ---- Phase 0 bug fixes ---- */
  for (const mt of ['imp', 'hellhog', 'cherub', 'infernis', 'valkyra']) {
    const T = V.MOBT[mt];
    ok('MOBT.' + mt + ' defines legc (no white legs bug)', !!T && typeof T.legc === 'string' && T.legc.startsWith('#') && T.legs === undefined);
  }
  ok('MOBT.hellhog is a quadruped', V.MOBT.hellhog.quad === 1);
  ok('mobNameOf("boss") is Warden', typeof V.mobNameOf === 'function' ? V.mobNameOf('boss') === 'Warden' : true);

  const srcP11 = fs.readFileSync(path.join(REPO, 'src/features/p11_thirdperson_lava_disasters.js'), 'utf8');
  ok('Dan mkPlayerModel parents shoes to leg pivots & calls shadowify', srcP11.includes('lL.add(shL)') && srcP11.includes('lR.add(shR)') && srcP11.includes('shadowify(G)'));
  const srcP47 = fs.readFileSync(path.join(REPO, 'src/features/part47.js'), 'utf8');
  ok('Eternal Snail calls shadowify(g)', srcP47.includes('shadowify(g)'));
  const srcP49 = fs.readFileSync(path.join(REPO, 'src/features/part49.js'), 'utf8');
  ok('Ghost sets depthWrite=false for clean sorting', srcP49.includes('m.depthWrite=false'));
  const srcA7 = fs.readFileSync(path.join(REPO, 'src/ai_players/a7_combat.js'), 'utf8');
  ok('MOB_NAME maps boss to Warden', srcA7.includes("boss:'Warden'"));

  /* ---- source hygiene ---- */
  const vDir = path.join(REPO, 'src/visuals');
  const vFiles = fs.readdirSync(vDir).filter(f => f.endsWith('.js')).sort();
  for (const f of vFiles) {
    const txt = fs.readFileSync(path.join(vDir, f), 'utf8');
    ok('src/visuals/' + f + ' has PART 58 marker', txt.startsWith('/* ---- PART 58: ' + f + ' ---- */'));
    ok('src/visuals/' + f + ' avoids new THREE.Float32BufferAttribute', !/new\s+THREE\.Float32BufferAttribute/.test(txt));
    ok('src/visuals/' + f + ' has no CR bytes', !txt.includes('\r'));
  }

  /* ---- Phase 1 cartoony core/critter/keg/horror rigs ---- */
  for (const mt of ['pig', 'cow', 'sheep', 'zombie', 'skel', 'boomer', 'spider', 'alien', 'creep', 'nuker']) {
    const res = V.voCoreMobMesh(mt);
    ok('Phase 1 voCoreMobMesh(' + mt + ') builds valid voRig', !!res && !!res.G && !!res.G.userData.voRig && res.mats.length > 0);
    const fe = { mt, mesh: res.G, vx: 1.5, vz: 0.4, hurtT: 0, atkT: mt === 'zombie' ? 0.6 : 0, fuse: mt === 'boomer' ? 0.7 : 0, mode: 'chase', anim: 0, mats: res.mats };
    for (let i = 0; i < 15; i++) { V.voAnimMob(fe, 0.05, V.MOBT[mt]); fe.atkT = Math.max(0, fe.atkT - 0.05); }
    const s = res.G.userData.voRig.sq.scale;
    ok('Phase 1 ' + mt + ' animates cleanly (zero NaN)', Number.isFinite(s.x) && Number.isFinite(s.y) && Number.isFinite(s.z));
  }
  const blk = V.voBlocklingMesh();
  ok('Phase 1 voBlocklingMesh builds blkcube + voRig', !!blk.G.userData.voRig && !!blk.G.getObjectByName('blkcube'));
  const snk = V.voSnakeMesh();
  ok('Phase 1 voSnakeMesh builds snakehead + snaketongue', !!snk.G.getObjectByName('snakehead') && !!snk.G.getObjectByName('snaketongue'));
  const snl = V.voSnailMesh();
  ok('Phase 1 voSnailMesh builds valid group', !!snl && snl.children.length > 0);
  const gh = V.voGhostMesh();
  ok('Phase 1 voGhostMesh builds translucent ghost', !!gh.G && gh.mats.length > 0 && gh.mats[0].depthWrite === false);
  const tw = V.voTwinMesh();
  ok('Phase 1 voTwinMesh builds multi-part Dan twin', !!tw && ((tw.userData && tw.userData.voRig && tw.userData.voRig.sq.children.length >= 6) || tw.children.length >= 6));

  /* ---- Phase 2 hero-tier bosses & Nether/Aether rigs ---- */
  for (const mt of ['dragon', 'dking', 'infernis', 'valkyra', 'titan', 'boss', 'imp', 'hellhog', 'cherub']) {
    const res = V.voBossMobMesh(mt);
    const T = V.MOBT[mt];
    ok('Phase 2 voBossMobMesh(' + mt + ') builds valid voRig', !!res && !!res.G && !!res.G.userData.voRig && res.mats.length > 0);
    if (T.fly) ok('Phase 2 flyer ' + mt + ' puts 2 wings in legs[0..1]', res.legs.length >= 2 && res.G.userData.voRig.wings.length === 2);
    // Test idle + Phase-2 rage (<50% HP) animation ticks
    const fe = { mt, mesh: res.G, hp: T.hp * 0.35, vx: 2.0, vz: 0.5, hurtT: 0, atkT: 0.7, fT: 1.9, flap: 1.2, mode: 'chase', anim: 0, mats: res.mats };
    for (let i = 0; i < 15; i++) { V.voAnimMob(fe, 0.05, T); fe.atkT = Math.max(0, fe.atkT - 0.05); }
    const s = res.G.userData.voRig.sq.scale;
    ok('Phase 2 ' + mt + ' rage animates cleanly (zero NaN)', Number.isFinite(s.x) && Number.isFinite(s.y) && Number.isFinite(s.z));
  }
  ok('Phase 2 voRageFactor triggers below 50% HP', V.voRageFactor({ hp: 40 }, { hp: 100 }) === 1 && V.voRageFactor({ hp: 80 }, { hp: 100 }) === 0);
  ok('Phase 2 voPolishPurgMesh & voPolishMalgMesh exported', typeof V.voPolishPurgMesh === 'function' && typeof V.voPolishMalgMesh === 'function');

  /* ---- Phase 3 player, AI bots, sculpted armor & store hats ---- */
  const pm = V.voPlayerModel();
  ok('Phase 3 voPlayerModel builds Dan 3P with attached shoes & blinking lids', !!pm && !!pm.G && !!pm.lL && !!pm.lR && Array.isArray(pm.shoes) && pm.shoes.length === 2 && pm._lids.length === 2);
  for (const h of ['helmet', 'hood', 'antennae']) {
    const bm = V.voBotModel({ skin: '#e8b88f', shirt: '#4488cc', pants: '#222233', shoe: '#111111', hat: h });
    ok('Phase 3 voBotModel(' + h + ') builds bot rig', !!bm && !!bm.G && bm.mats.length > 0 && (h !== 'antennae' || bm._wings.length === 2));
    V.voTickCharExtras(bm, 0.05);
  }
  // Sculpted armor on Dan (Iron, Gold, Diamond, Dragon)
  for (let m = 0; m < 4; m++) {
    const arr = [0, 1, 2, 3].map(s => ({ id: 230 + m * 4 + s, count: 1 }));
    V.voSyncArmorModel(pm, arr);
    ok('Phase 3 voSyncArmorModel tier ' + m + ' shows all 4 slots', pm._arm && pm._arm.every(g => g[0].visible === true));
  }
  for (const hk of ['tophat', 'cone', 'crown', 'prop', 'horns', 'halo']) {
    const hat = V.voBuildHat(hk);
    ok('Phase 3 voBuildHat(' + hk + ') builds valid hat group', !!hat && hat.name === 'hat' && hat.children.length > 0);
  }

  /* ---- Phase 4 items, hero 3D models, empty hand, drops, vehicles & arrows ---- */
  for (const k of ['MG_JAW', 'NUKE', 'BALL', 'BALLF', 'BUCKET', 'BUCKET_W', 'BUCKET_L', 'COMPASS', 'PCOMPASS', 'GRENADE', 'ROD', 'ROD_R', 'POPCORN', 'M8BALL', 'APPLE', 'DIAMOND', 'GOLD', 'IRON', 'DSCALE', 'CRYSTAL']) {
    const id = V.IT[k];
    ok('Phase 4 IT.' + k + ' exists', id !== undefined);
    const m = V.voHeroItemMesh(id, 1, { mob: { t: 'pig' } });
    ok('Phase 4 voHeroItemMesh(IT.' + k + ') builds 3D model', !!m && m.isT3D === true && m.children.length > 0);
  }
  ok('Phase 4 voDrawHeroItemIcon exported & draws all key icons',
    typeof V.voDrawHeroItemIcon === 'function' &&
    (() => {
      let rects = 0;
      const g = {
        fillStyle: '', strokeStyle: '', lineWidth: 1, lineCap: 'round',
        fillRect() { rects++; }, strokeRect() { rects++; },
        beginPath() {}, moveTo() {}, lineTo() {}, closePath() {},
        fill() { rects++; }, stroke() { rects++; }, arc() {},
      };
      return ['MG_JAW', 'NUKE', 'BALL', 'BALLF', 'BUCKET', 'BUCKET_W', 'BUCKET_L',
        'COMPASS', 'PCOMPASS', 'GRENADE', 'ROD', 'ROD_R', 'POPCORN', 'M8BALL',
        'DSCALE', 'CRYSTAL', 'DIAMOND', 'GOLD', 'IRON', 'APPLE', 'ARROW', 'CAR',
        'BOAT', 'CART', 'PLANE', 'SKATE', 'DOOR', 'WHEEL'].every(k => V.voDrawHeroItemIcon(g, V.IT[k]) === true) && rects > 20;
    })());
  ok('Phase 4 voDraw3DItemIcon draws tool & gun icons cleanly',
    typeof V.voDraw3DItemIcon === 'function' &&
    (() => {
      const g = { drawImage() {}, clearRect() {}, fillRect() {} };
      return V.voDraw3DItemIcon(g, 120) === true && V.voDraw3DItemIcon(g, 200) === true && V.voDraw3DItemIcon(g, V.IT.BOW) === true;
    })());
  ok('Phase 4 voEmptyHandMesh builds Dan 3D arm', V.voEmptyHandMesh().children.length >= 1);
  ok('Phase 4 voCarMesh builds wheels & mats', (() => { const c = V.voCarMesh(); return c.wheels.length === 4 && c.mats.length > 0; })());
  ok('Phase 4 voBoatMesh builds boat & oars', (() => { const b = V.voBoatMesh(); return !!b && !!b.G && b.G.children.length >= 1 && b.mats.length > 0; })());
  ok('Phase 4 voCartMesh builds cart & 4 wheels', V.voCartMesh().wheels.length === 4);
  ok('Phase 4 voPlaneMesh builds plane & prop', !!V.voPlaneMesh().prop);
  ok('Phase 4 voArrowMesh builds feathered 3D arrow', V.voArrowMesh().children.length >= 1);
  ok('Phase 4 voSpawnDropMesh makes 3D block cube drop', (() => { const d = V.voSpawnDropMesh({ id: V.B.STONE, count: 1 }); return !!d && !!d.sp._hrCube; })());
  ok('Phase 4 voIsRareDrop flags enchanted & boss loot', V.voIsRareDrop({ id: V.B.DIRT, ench: { sharp: 1 } }) === true && V.voIsRareDrop({ id: V.B.DIRT }) === false);

  /* ---- Phase 5 enriched 32x32 procedural atlas, water waves & custom 3D block meshes ---- */
  ok('Phase 5 exports VO_TILE32, voPaintTile32, voEnrichAtlas, voTickAtlasAnim, voEnhanceWaterMat, voMeshCustomBlock',
    typeof V.VO_TILE32 === 'object' && typeof V.voPaintTile32 === 'function' &&
    typeof V.voEnrichAtlas === 'function' && typeof V.voTickAtlasAnim === 'function' &&
    typeof V.voEnhanceWaterMat === 'function' && typeof V.voMeshCustomBlock === 'function');
  const _am = V.voAtlasMeta();
  ok('Phase 5 upgrades atlas resolution to 32x32 per tile (1024x1024)', _am.tpx === 32 && _am.atpx === 1024 && _am.canvas && _am.canvas.width === 1024);
  ok('Phase 5 VO_TILE32 defines bespoke 32x32 painters for core, ore, wood, masonry, dimension & flower tiles',
    Object.keys(V.VO_TILE32).length >= 75 &&
    ['dirt', 'grass_top', 'grass_side', 'stone', 'cobble', 'ore_dia', 'plank_o', 'log_o', 'leaf_o',
      'water', 'lava', 'glass', 'ice', 'nethrock', 'glowstone', 'obsidian', 'cloudstone', 'skygrass',
      'craft_t', 'furn_f', 'chest_f', 'tnt_s', 'ench_t', 'spawner', 'bunk', 'tallgrass', 'flower_r'].every(k => typeof V.VO_TILE32[k] === 'function'));
  let blockTileErrs = 0, blockCount = 0;
  for (const idS in V.DEFS) {
    const id = +idS, d = V.DEFS[id];
    if (!d || d.item || !d.tiles) continue;
    blockCount++;
    if (!d._t || d._t.top === undefined || d._t.side === undefined || d._t.bot === undefined || !_am.avgcol || !_am.avgcol[id]) blockTileErrs++;
  }
  ok('Phase 5 resolves _t and AVGCOL for all ' + blockCount + ' blocks (' + blockTileErrs + ' errs)', blockCount >= 150 && blockTileErrs === 0);
  V.voTickAtlasAnim(0.2);
  for (const bk of ['JAR', 'SHELF', 'ENCH', 'TORCH', 'TORCH_PX', 'TORCH_NX', 'TORCH_PZ', 'TORCH_NZ']) {
    const id = V.B[bk];
    if (id === undefined) continue;
    const buf = { p: [], n: [], u: [], c: [], ix: [], vg: [], vc: 0 };
    const hit = V.voMeshCustomBlock(buf, 2, 10, 3, id, V.DEFS[id]);
    ok('Phase 5 voMeshCustomBlock(B.' + bk + ') emits custom geometry with synced vg',
      hit === true && buf.vc > 0 && buf.p.length === buf.vc * 3 && buf.vg.length === buf.vc && buf.ix.length > 0);
  }
  const _p04dSrc = fs.readFileSync(path.join(REPO, 'src/core/p04d_player_update.js'), 'utf8');
  ok('Placement rules fix B.RAILUP, fullSupportAt, and underwater torch/rail/flower blocking',
    _p04dSrc.includes('function fullSupportAt(') && _p04dSrc.includes('isRailUp?B.RAILUP:B.RAMP') &&
    _p04dSrc.includes('if(cur===B.WATER){blocked=true;}'));
  const _p10Src = fs.readFileSync(path.join(REPO, 'src/features/p10_doors_skateboards.js'), 'utf8');
  ok('popDoor clears upper door half at y+1', _p10Src.includes('setBlock(x,y+1,z,B.AIR)'));

  /* ---- Phase 6 stylized sky dome, hemi light, pooled VFX & shockwave ---- */
  ok('Phase 6 exports sky, hemi, pooled VFX & shockwave',
    typeof V.voInitSkyDome === 'function' && typeof V.voInitHemiLight === 'function' &&
    typeof V.voTickAtmo === 'function' && typeof V.voBurstParticles === 'function' && typeof V.voShockwave === 'function');
  V.voTickAtmo(0.05);
  const _shdSrc = fs.readFileSync(path.join(REPO, 'src/features/p31_shaders.js'), 'utf8');
  ok('Phase 6 SHD shader includes ACES filmic blend', _shdSrc.includes('voAces') && _shdSrc.includes('mix(col,voAces'));
  ok('Phase 6 SHD shader includes waterline mask, meniscus & underwater light shafts',
    _shdSrc.includes('uWLine') && _shdSrc.includes('wMask') && _shdSrc.includes('meniscus') &&
    _shdSrc.includes('uSun') && _shdSrc.includes('rayField'));
  const _watSrc = fs.readFileSync(path.join(REPO, 'src/visuals/v5_world_atlas.js'), 'utf8');
  ok('Phase 5 water shader includes wave normal bending, Kelvin wake, water excluders & volumetric light shafts',
    _watSrc.includes('grazeBend') && _watSrc.includes('nAlongBent') && _watSrc.includes('Rraw.y<0.04') &&
    _watSrc.includes('dHdx') && _watSrc.includes('uVoWakePos') && _watSrc.includes('0.3535') &&
    _watSrc.includes('uVoExclPos') && _watSrc.includes('eSdf<0.0') &&
    _watSrc.includes('Lrefr') && _watSrc.includes('wShaft'));
  ok('Phase 6 SHD shader includes aspect-corrected, occluded underwater light shafts',
    _shdSrc.includes('rayOcc') && _shdSrc.includes('snellGlow') && _shdSrc.includes('shaftTint'));
  ok('Phase 5/6 exports voWaterWaveH, voTickWaterWakes, voTickWaterExcluders, voComputeWaterline',
    typeof V.voWaterWaveH === 'function' && typeof V.voTickWaterWakes === 'function' &&
    typeof V.voTickWaterExcluders === 'function' && typeof V.voSetWaterExcluder === 'function' &&
    typeof V.voPointInWaterExcluder === 'function' && typeof V.voComputeWaterline === 'function');
  const wh = V.voWaterWaveH(12.5, -4.2, 3.1);
  ok('voWaterWaveH returns finite bounded wave height', Number.isFinite(wh) && Math.abs(wh) <= 0.08);

  /* ---- Phase 7 sculpted Blender 3.6 models (14 assets, Int16 base64) ---- */
  ok('Blender loader exports voBlenderMobMesh/ItemMesh/Vehicle',
    typeof V.voBlenderMobMesh === 'function' && typeof V.voBlenderItemMesh === 'function' && typeof V.voBlenderVehicle === 'function');
  for (const bk of ['dking', 'dragon', 'infernis', 'valkyra', 'titan', 'boss', 'pig', 'cow', 'sheep', 'spider',
    'zombie', 'skel', 'boomer', 'alien', 'creep', 'nuker', 'imp', 'hellhog', 'cherub', 'esnail', 'ghost']) {
    const res = V.voBlenderMobMesh(bk);
    ok('Blender mob ' + bk + ' decodes into articulated voRig', !!res && !!res.G && !!res.G.userData.voRig && res.mats.length > 0);
  }
  for (const ik of ['mg_jaw', 'nuke', 'jar_f', 'compass', 'grenade', 'popcorn', 'orb']) {
    const bi = V.voBlenderItemMesh(ik, 1);
    ok('Blender item ' + ik + ' decodes cleanly', !!bi && bi.isT3D === true && bi.children.length >= 1);
  }
  for (const ik of ['mg_jaw', 'nuke', 'jar_f', 'jar_e', 'bucket', 'bucket_w', 'bucket_l', 'rod', 'rod_r', 'compass', 'grenade', 'popcorn', 'orb', 'apple', 'diamond', 'ingot_g', 'ingot_i', 'dscale', 'crystal', 'arrow', 'meat', 'fish', 'egg', 'skate', 'hat_tophat', 'hat_cone', 'hat_crown', 'hat_prop', 'hat_horns', 'hat_halo', 'tool_pick', 'tool_axe', 'tool_shovel', 'tool_sword', 'wpn_pistol', 'wpn_shotgun', 'wpn_smg', 'wpn_sniper', 'wpn_bow']) {
    const im = V.voBlenderItemMesh(ik, 1);
    ok('Blender item ' + ik + ' decodes into 3D group', !!im && im.isT3D === true && im.children.length > 0);
  }
  ok('Blender tool/weapon/hat helpers build tinted 3D groups',
    typeof V.voBlenderToolMesh === 'function' && !!V.voBlenderToolMesh(123, 0.6) &&
    typeof V.voBlenderWpnMesh === 'function' && !!V.voBlenderWpnMesh(200, 0.6) && !!V.voBlenderWpnMesh(V.IT.BOW, 0.7) &&
    typeof V.voBlenderHatMesh === 'function' && !!V.voBlenderHatMesh('prop').getObjectByName('hatspin'));
  for (const pb of ['pgbomber', 'pgbigpig', 'pgbigfrog']) {
    const r = V.voBlenderPurgBoss(pb);
    ok('Blender Purgatory boss ' + pb + ' builds rig & legs handles', !!r && !!r.G && !!r.legs.head && !!r.legs.jaw && Array.isArray(r.legs.arms));
  }
  for (const ma of ['mgmorsel', 'mghusk', 'mgbloat']) {
    const r = V.voBlenderMalgAdd(ma);
    ok('Blender Malgorath add ' + ma + ' builds rig & mg3a', !!r && !!r.G && typeof r.G.userData.mg3a === 'function');
  }
  ok('Blender Horror Twin decodes cleanly', !!V.voBlenderMobMesh('twin'));
  for (const gk of ['gd_dj', 'gd_jet', 'gd_grap', 'gd_glide', 'gd_mag', 'gd_claw', 'gd_tramp', 'gd_blink', 'gd_grav', 'gd_pig',
    'stick', 'coal', 'clayball', 'brick', 'gunpowder', 'string', 'bullet', 'shell', 'wheel', 'door', 'figurine', 'dsph']) {
    const gm = V.voBlenderItemMesh(gk, 1);
    ok('Blender Batch 6 ' + gk + ' decodes cleanly', !!gm && gm.isT3D === true && gm.children.length > 0);
  }
  ok('Blender voBlenderWpnMesh handles Dungeon Gadgets (Jetpack, Pig Cannon)',
    !!V.voBlenderWpnMesh(V.IT.G_JET, 0.6) && !!V.voBlenderWpnMesh(V.IT.G_PIG, 0.6));
  for (const ck of ['char_dan', 'bot_brad', 'bot_creepah', 'bot_honeybee']) {
    const cm = V.voBlenderCharModel(ck, 0xf0be92);
    ok('Blender Batch 7 character ' + ck + ' builds full rig', !!cm && !!cm.G && !!cm.head && !!cm.aR && !!cm.lL && cm.shoes.length === 2 && cm._lids.length === 2);
  }
  ok('Blender Batch 7 hand_dan decodes cleanly', !!V.voBlenderItemMesh('hand_dan', 1));
  for (const pm of ['pgwhat', 'pghollow', 'pgposs', 'pghand', 'pgfeltdan', 'pgcomic', 'pghen', 'pgpelican', 'pgdrummer',
    'pgrat', 'pgrat2', 'pgrat4', 'pgratb', 'pgyeti', 'pgdare', 'pgfrog', 'pgpig', 'pgcook', 'pgprof', 'pgoldgoat', 'pgoldergoat', 'pgweather']) {
    const pr = V.voBlenderPurgCast(pm);
    ok('Blender Batch 8 Purgatory Cast ' + pm + ' builds pr rig', !!pr && !!pr.G && !!pr.G.userData.pr && !!pr.G.userData.pr.root);
  }
  const frog = V.voBlenderPurgCast('pgfrog').G.userData.pr;
  ok('Frog tongue starts hidden and follows the head', !frog.tongueG.visible && frog.tongueG.parent === frog.head);
  const phTest = V.voBlenderPurgCast('pghand');
  ok('Blender Batch 8 pghand preserves 4 articulated fingers', !!phTest && phTest.G.userData.pr.fingers && phTest.G.userData.pr.fingers.length === 4);
  const pgTest = V.voBlenderPurgCast('pgoldgoat');
  ok('Blender Batch 8 pgoldgoat preserves tippable seat & legsG', !!pgTest && !!pgTest.G.userData.pr.seat && !!pgTest.G.userData.pr.legsG);
  for (const gk of ['pg_pick', 'pg_shears', 'pg_scoop', 'pg_slapper', 'pg_bat', 'pg_rapier', 'pg_stiletto',
    'pg_gauntlet', 'pg_chopglove', 'pg_mitt', 'pg_vmirror', 'pg_fly', 'pg_pie', 'pg_charge', 'pg_plunger',
    'pg_stapler', 'pg_svfrog', 'pg_boa', 'pg_pearls']) {
    ok('Blender Batch 9 gear ' + gk + ' decodes cleanly', !!V.voBlenderItemMesh(gk, 1));
  }
  ok('Blender Batch 9 voBlenderWpnMesh handles Purgatory gear (Floppy Pick, Disco Pick, Vanity Mirror)',
    !!V.voBlenderWpnMesh(V.IT.PG_FLOPPY, 0.6) && !!V.voBlenderWpnMesh(V.IT.PG_DISCO, 0.6) && !!V.voBlenderWpnMesh(V.IT.PG_VMIRROR, 0.6));
  for (const pp of ['pghog', 'pgstation', 'pgcleat', 'pgbigone', 'pgspot', 'pgbundle', 'pgfinger']) {
    const r = V.voBlenderPurgProp(pp);
    ok('Blender Batch 9 prop ' + pp + ' builds cleanly', !!r && !!r.G && r.G.children.length > 0);
  }
  ok('Blender Batch 9 pgstation/pgcleat/pgspot preserve animated handles',
    !!V.voBlenderPurgProp('pgstation').legs.handle && !!V.voBlenderPurgProp('pgcleat').legs.arm && !!V.voBlenderPurgProp('pgspot').legs.can);
  const bDemon = V.voBlenderMalgHero();
  ok('Blender Batch 10 Hero Malgorath (demon) builds articulated boss rig',
    !!bDemon && !!bDemon.G && !!bDemon.G.userData.voMalgHero && !!bDemon.G.userData.voMalgHero.mandL && !!bDemon.G.userData.voMalgHero.mandR);
  const torso = bDemon.G.getObjectByName('bl_body');
  const canopy = torso.getObjectByName('bl_canopy');
  const leaves = (canopy || torso).children[0];
  const oakInk = leaves.getObjectByName('vo_outline');
  const heights = leaves.geometry.attributes.position.array.filter((_, i) => i % 3 === 1);
  const upper = Math.max(...heights) * (oakInk.scale.y - 1);
  const lower = -Math.min(...heights) * (oakInk.scale.y - 1);
  ok('Oak outline extends 2-3 cm above and below foliage in side projection',
    canopy && upper > .02 && upper < .03 && lower > .02 && lower < .03);
  const arm = bDemon.G.getObjectByName('bl_armL');
  arm.rotation.x = 0.6;
  ok('Moving arm retains its outline and separate pivot', arm.getObjectByName('vo_outline') && !arm.getObjectByName('bl_canopy'));
  const quality = V.VO._q;
  V.VO._q = 0;
  ok('Low quality omits hero outlines', !V.voBlenderMalgHero().G.getObjectByName('vo_outline'));
  V.VO._q = quality;
  for (const fk of ['mgeye', 'mgpart']) {
    const r = V.voBlenderMalgAdd(fk);
    ok('Blender Batch 10 Malgorath add ' + fk + ' builds mg3a rig', !!r && !!r.G && typeof r.G.userData.mg3a === 'function');
  }
  for (const ak of ['snake_head', 'snake_seg', 'armor_helm', 'armor_helm_dragon', 'armor_chest', 'armor_leg', 'armor_boot',
    'blockling_foot', 'armor_wig', 'armor_tiara', 'armor_skirt', 'subbtn', 'bobber',
    'pg_programme', 'pg_cloth', 'pg_rod', 'pg_eye', 'pg_stuff', 'pg_grease', 'pg_card',
    'pg_hanger', 'pg_coil', 'pg_sequin', 'pg_knuckle', 'pg_pins', 'pg_drumstick', 'pg_tomato']) {
    ok('Blender Batch 10/11 ' + ak + ' decodes cleanly', !!V.voBlenderItemMesh(ak, 1));
  }
  for (const pp2 of ['pgtip', 'pgelbow', 'pgshand', 'pgpiglet', 'pgtoss']) {
    const r = V.voBlenderPurgProp(pp2);
    ok('Blender Batch 11 prop ' + pp2 + ' builds cleanly', !!r && !!r.G && r.G.children.length > 0);
  }
  ok('Blender Batch 11 pgshand preserves 4 bandaged finger handles & pgtoss preserves hat',
    V.voBlenderPurgProp('pgshand').legs.fingers.length === 4 && !!V.voBlenderPurgProp('pgtoss').legs.hat);
  ok('Blender Batch 11 voHeroItemMesh handles mini vehicles & Purgatory craft drops',
    !!V.voHeroItemMesh(V.IT.CAR, 1) && !!V.voHeroItemMesh(V.IT.PG_FELT, 1) && !!V.voHeroItemMesh(V.IT.PG_HANGER, 1) && !!V.voBlenderWpnMesh(V.IT.SUBBTN, 0.6));
  const bcart = V.voBlenderVehicle('cart');
  ok('Blender vehicle cart has 4 wheels', !!bcart && bcart.wheels.length === 4);
  const bcar = V.voBlenderVehicle('car');
  ok('Blender vehicle car has 4 wheels', !!bcar && bcar.wheels.length === 4);
  const bboat = V.voBlenderVehicle('boat');
  ok('Blender vehicle boat decodes cleanly', !!bboat && bboat.mats.length > 0);
  const bplane = V.voBlenderVehicle('plane');
  ok('Blender vehicle plane has prop group', !!bplane && !!bplane.prop);

  /* ---- Phase 8 one-click Visual Showcase World ---- */
  ok('Showcase exports voLaunchShowcase & voTickShowcase',
    typeof V.voLaunchShowcase === 'function' && typeof V.voTickShowcase === 'function');
  const scOk = V.voLaunchShowcase();
  const scMts = new Set(V.VO_SC.mobs.map(m => m && m.mt));
  const reqBosses = ['dking', 'dragon', 'valkyra', 'titan', 'infernis', 'boss', 'pgbomber', 'pgbigpig', 'pgbigfrog'];
  const missingBosses = reqBosses.filter(mt => !scMts.has(mt));
  const reqAdds = ['mgmorsel', 'mghusk', 'mgbloat'];
  const missingAdds = reqAdds.filter(mt => !scMts.has(mt));
  const reqPurg = ['pgwhat', 'pghollow', 'pgposs', 'pghand', 'pgfeltdan', 'pgcomic', 'pghen', 'pgpelican', 'pgdrummer',
    'pgrat', 'pgyeti', 'pgdare', 'pgfrog', 'pgpig', 'pgcook', 'pgprof', 'pgratb', 'pgoldgoat', 'pgoldergoat', 'pgweather'];
  const missingPurg = reqPurg.filter(mt => !scMts.has(mt));
  ok('Showcase world launches cleanly with mobs, armor mannequins & hats',
    scOk === true && V.VO_SC.on === true && V.VO_SC.mobs.length >= 45 && V.VO_SC.hats.length >= 11);
  ok('Showcase world spawns all 9 entity bosses (' + missingBosses.join(',') + ')',
    missingBosses.length === 0);
  ok('Showcase world spawns all 3 Malgorath adds (' + missingAdds.join(',') + ')',
    missingAdds.length === 0);
  ok('Showcase world spawns all 20 Purgatory Cast mobs & NPCs (' + missingPurg.join(',') + ')',
    missingPurg.length === 0);
  ok('Showcase world attaches Malgorath statue aura',
    V.VO_SC.auras.length >= 1);
  V.voTickShowcase(0.05);
  ok('Showcase world ticks animations & auras cleanly', V.VO_SC.clock > 0);
  // Test Kelvin wake tracking & exponential decay (with live player & world)
  const prevInW = V.P.inWater, prevVx = V.P.vx, prevVz = V.P.vz;
  V.P.inWater = true; V.P.vx = 3.5; V.P.vz = 1.2;
  V.voTickWaterWakes(0.1);
  const wPeak = V._VO_WAKES.reduce((m, w) => Math.max(m, w.str), 0);
  V.P.vx = 0; V.P.vz = 0; V.P.inWater = false;
  V.voTickWaterWakes(0.5);
  const wDecay = V._VO_WAKES.reduce((m, w) => Math.max(m, w.str), 0);
  V.P.inWater = prevInW; V.P.vx = prevVx; V.P.vz = prevVz;
  ok('voTickWaterWakes activates on swimming player & decays smoothly when stopped',
    wPeak > 0.25 && wDecay < wPeak && wDecay > 0.01 &&
    V.VO.watU && Array.isArray(V.VO.watU.uVoWakePos.value) && V.VO.watU.uVoWakePos.value.length === 4);
  // Test waterline mask calculation in air, straddling surface, and submerged
  const wx = Math.floor(V.P.x), wz = Math.floor(V.P.z), wy = 40;
  const origB0 = V.getBlock(wx, wy, wz), origB1 = V.getBlock(wx, wy + 1, wz);
  V.setBlock(wx, wy, wz, V.B.WATER); V.setBlock(wx, wy + 1, wz, V.B.AIR);
  const wlSplit = Object.assign({}, V.voComputeWaterline({ x: wx + 0.5, y: wy + 0.88, z: wz + 0.5 }));
  const wlSub = Object.assign({}, V.voComputeWaterline({ x: wx + 0.5, y: wy + 0.15, z: wz + 0.5 }));
  const wlAir = Object.assign({}, V.voComputeWaterline({ x: wx + 0.5, y: wy + 3.0, z: wz + 0.5 }));
  V.setBlock(wx, wy, wz, origB0); V.setBlock(wx, wy + 1, wz, origB1);
  ok('voComputeWaterline distinguishes split waterline, submerged, and dry air',
    wlSplit.active === true && wlSplit.lineY > 0 && wlSplit.lineY < 1 && wlSplit.waveAmp > 0 &&
    wlSub.active === true && wlSub.sub === 1 && wlAir.active === false);
  // Test water excluder SDF containment & waterline suppression
  V.voSetWaterExcluder('test_hull', wx + 0.5, wy + 0.5, wz + 0.5, 0, -1, 0.5, 0.9, 0.55);
  V.voTickWaterExcluders();
  const inExcl = V.voPointInWaterExcluder(wx + 0.5, wy + 0.5, wz + 0.5);
  const outExcl = V.voPointInWaterExcluder(wx + 2.5, wy + 0.5, wz + 0.5);
  V.setBlock(wx, wy, wz, V.B.WATER);
  const wlExcl = Object.assign({}, V.voComputeWaterline({ x: wx + 0.5, y: wy + 0.5, z: wz + 0.5 }));
  V.setBlock(wx, wy, wz, origB0);
  V.voClearWaterExcluder('test_hull');
  V.voTickWaterExcluders();
  ok('Water excluders exclude interior points, sync uniforms, and suppress underwater waterline',
    inExcl === true && outExcl === false && wlExcl.active === false &&
    V.VO.watU && Array.isArray(V.VO.watU.uVoExclPos.value) && V.VO.watU.uVoExclPos.value.length === 4);

  /* ---- Phase 9 Hero Boss auras, orbiting crystals & Phase-2 rage VFX ---- */
  ok('Boss FX exports VO_BOSS_CFG, voAttachBossAura, voTickBossFX',
    typeof V.VO_BOSS_CFG === 'object' && Object.keys(V.VO_BOSS_CFG).length === 10 &&
    typeof V.voAttachBossAura === 'function' && typeof V.voTickBossFX === 'function');
  const hen = V.voBlenderPurgCast('pghen').G.userData.pr;
  ok('Hen head and beak follow the moving neck', hen.head.parent === hen.neck && hen.jaw.parent === hen.head);
  for (const mt of ['titan', 'spider', 'creep', 'nuker']) {
    const { G } = V.voBlenderMobMesh(mt);
    const rig = G.userData.voRig;
    const e = { mt, mesh: G, onGround: true, vx: 1, anim: 0 };
    let error = 0;
    for (let frame = 0; frame < 36; frame++) {
      V.voAnimMob(e, 0.05, V.MOBT[mt]);
      let bottom = Infinity;
      for (const { g } of rig.legs) {
        const pos = g.children[0].geometry.attributes.position.array;
        const angle = mt === 'spider' ? g.rotation.z : g.rotation.x;
        for (let i = 0; i < pos.length; i += 3) {
          const edge = mt === 'spider' ? pos[i] : -pos[i + 2];
          bottom = Math.min(bottom, g.position.y + pos[i + 1] * Math.cos(angle) + edge * Math.sin(angle));
        }
      }
      error = Math.max(error, Math.abs(bottom * rig.sq.scale.y + rig.sq.position.y));
    }
    ok(mt + ' planted foot meets the floor throughout a stride', error < 0.001);
  }

  for (const mt of ['boss', 'infernis']) {
    const { G } = V.voBlenderMobMesh(mt);
    const arm = G.userData.voRig.aR;
    const angles = [1.4, 1.25, 1, 0].map(atkT => {
      V.voAnimMob({ mt, mesh: G, atkT, anim: 0 }, 0.05, V.MOBT[mt]);
      return arm.rotation.x;
    });
    ok(mt + ' swings forward and returns to its grip',
      angles[0] === 0 && angles[1] > angles[2] && angles[2] > 0 && angles[3] === 0);
  }
  const bTest = V.voBlenderMobMesh('dking');
  const aura = V.voAttachBossAura('dking', bTest.G);
  ok('Boss FX attaches glowing ground ring & orbiting crystals', !!aura && aura.orbs.length >= 2);
  V.voTickBossFX(0.05);

  /* ---- every core/dimension MOBT key spawns cleanly ---- */
  let spawnErrs = [];
  for (const mt of Object.keys(V.MOBT)) {
    const T = V.MOBT[mt];
    if (T.pmob || T.mg || mt === 'bot') continue;
    try {
      const before = V.entities.length;
      V.spawnMob(mt, 0, 40, 0);
      if (V.entities.length === before) spawnErrs.push(mt + ':no-ent');
    } catch (e) {
      spawnErrs.push(mt + ':' + e.message);
    }
  }
  ok('All non-pmob/mg MOBT keys spawn cleanly (' + spawnErrs.length + ' errs)', spawnErrs.length === 0 || (console.log('  errs:', spawnErrs.join(', ')), false));

  /* ---- Normal Mapping (blocks, items, mobs, vehicles, armor) ---- */
  for (const k of ['voSurfNormTex', 'voNormKindFor', 'voBuildAtlasNormals', 'voEnhanceBlockMat', 'VO_NORM_TILE', 'VO_NORM_SPEC']) {
    ok('__vox exports normal-mapping seam ' + k, V[k] !== undefined);
  }
  const snt = V.voSurfNormTex();
  ok('voSurfNormTex builds 256x64 4-archetype surface normal atlas',
    !!snt && !!V.VO._surfNormCanvas && V.VO._surfNormCanvas.width === 256 && V.VO._surfNormCanvas.height === 64 && V.VO.normU.uVoSurfNorm.value === snt);
  const am = V.voAtlasMeta();
  ok('voBuildAtlasNormals builds 1024x1024 block normal+gloss atlas at boot',
    !!am.normalTex && !!am.normalCanvas && am.normalCanvas.width === am.atpx && am.normalCanvas.height === am.atpx && V.VO.normU.uVoBlockNorm.value === am.normalTex);
  ok('voNormKindFor maps mobs, items, vehicles, armor, Purgatory & Malgorath accurately',
    V.voNormKindFor('dragon', 'mob') === 'scale' &&
    V.voNormKindFor('pig', 'mob') === 'skin' &&
    V.voNormKindFor('alien', 'mob') === 'metal' &&
    V.voNormKindFor('car', 'veh') === 'metal' &&
    V.voNormKindFor('boat', 'veh') === 'grain' &&
    V.voNormKindFor('pgbomber', 'purg') === 'grain' &&
    V.voNormKindFor('mgmorsel', 'malg') === 'scale');

  /* Verify shader injection on voToonify (triplanar) and voEnhanceBlockMat (opaque/cutout/decor) */
  const mMetal = { onBeforeCompile() {}, userData: {} };
  V.voToonify(mMetal, { norm: 'metal' });
  const shMob = { uniforms: {}, vertexShader: '#include <project_vertex>', fragmentShader: '#include <dithering_fragment>' };
  mMetal.onBeforeCompile(shMob);
  ok('voToonify triplanar normal shader injects uniforms & GLSL cleanly',
    !!shMob.uniforms.uVoSurfNorm && !!shMob.uniforms.uVoSunDir && shMob.uniforms.uVoNormTile.value === 2 &&
    shMob.vertexShader.includes('vVoObjP') && shMob.fragmentShader.includes('voTriUv') && shMob.fragmentShader.includes('uVoSurfNorm'));

  for (const mode of ['opaque', 'cutout', 'decor']) {
    const bm = { onBeforeCompile: null, userData: {} };
    bm.onBeforeCompile = () => {};
    V.voEnhanceBlockMat(bm, mode);
    const shBlk = {
      uniforms: {},
      vertexShader: '#include <begin_vertex>\n#include <uv_vertex>\n#include <project_vertex>',
      fragmentShader: '#include <map_fragment>\n#include <dithering_fragment>',
    };
    bm.onBeforeCompile(shBlk);
    ok('voEnhanceBlockMat(' + mode + ') injects block normal map uniforms & GLSL',
      !!shBlk.uniforms.uVoBlockNorm && !!shBlk.uniforms.uVoSunDir &&
      shBlk.vertexShader.includes('vVoWN') && shBlk.fragmentShader.includes('uVoBlockNorm') &&
      (mode !== 'opaque' || shBlk.fragmentShader.includes('dcUv')));
  }
});
