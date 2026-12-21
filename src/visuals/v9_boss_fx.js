/* ---- PART 58: v9_boss_fx.js ---- */
/* ===================================================================== */
/* PART 58 (Grand Cartoony Overhaul) — Hero Boss Auras, Ground Rings,    */
/* Orbiting Crystals/Embers, & Phase-2 Rage Shockwave Transitions!       */
/* Applies to ALL 10 bosses in Dinglecraft:                              */
/*   dking, dragon, infernis, valkyra, titan, boss,                      */
/*   pgbomber, pgbigpig, pgbigfrog, demon (Malgorath)                    */
/* Zero-GC per frame; headless Node stub safe; auto-scales on laptop.    */
/* ===================================================================== */

const VO_BOSS_CFG = {
  dking:     { col: 0xffd700, rage: 0xff2e63, r: 2.2, orbs: 3, oy: 2.0, s: 0.24 },
  dragon:    { col: 0xff7b29, rage: 0xff3b3b, r: 1.7, orbs: 2, oy: 1.6, s: 0.18 },
  infernis:  { col: 0xff5a1f, rage: 0xffe066, r: 1.6, orbs: 3, oy: 1.8, s: 0.2  },
  valkyra:   { col: 0x56d8ff, rage: 0xffe866, r: 1.5, orbs: 3, oy: 1.6, s: 0.18 },
  titan:     { col: 0x46e2cf, rage: 0xffae33, r: 1.6, orbs: 3, oy: 1.8, s: 0.22 },
  boss:      { col: 0x45f0ff, rage: 0xc05aff, r: 1.5, orbs: 3, oy: 1.7, s: 0.2  },
  pgbomber:  { col: 0xff3848, rage: 0xffaa22, r: 1.4, orbs: 2, oy: 1.5, s: 0.16 },
  pgbigpig:  { col: 0xff85c0, rage: 0xffd74a, r: 1.6, orbs: 2, oy: 1.6, s: 0.18 },
  pgbigfrog: { col: 0x72f03c, rage: 0xffe066, r: 1.5, orbs: 2, oy: 1.4, s: 0.18 },
  demon:     { col: 0xff3b1f, rage: 0xff9f1c, r: 3.4, orbs: 3, oy: 3.2, s: 0.34 },
};

/* Attach a glowing ground boss halo ring & orbiting rune crystals/embers to a boss group. */
function voAttachBossAura(mt, G) {
  const cfg = VO_BOSS_CFG[mt];
  if (!cfg || !G || VO._q === 0) return null;
  if (G.userData && G.userData._voBossAura) return G.userData._voBossAura;
  if (typeof THREE === 'undefined' || !THREE.RingGeometry || typeof THREE.MeshBasicMaterial !== 'function') return null;

  const auraG = new THREE.Group();
  auraG.name = 'vo_boss_aura';

  // Glowing ground ring (lies flat on XZ plane)
  const rg = new THREE.RingGeometry(cfg.r * 0.78, cfg.r, 24);
  if (typeof rg.rotateX === 'function') rg.rotateX(-Math.PI / 2);
  const rm = new THREE.MeshBasicMaterial({
    color: cfg.col, transparent: true, opacity: 0.42, depthWrite: false,
    side: THREE.DoubleSide !== undefined ? THREE.DoubleSide : undefined,
  });
  const ring = new THREE.Mesh(rg, rm);
  ring.position.y = 0.06;
  auraG.add(ring);

  // Orbiting rune crystals / molten embers around boss!
  const orbG = new THREE.Group();
  orbG.position.y = cfg.oy;
  const om = new THREE.MeshBasicMaterial({ color: cfg.col });
  const orbs = [];
  for (let i = 0; i < cfg.orbs; i++) {
    const a = (i / cfg.orbs) * Math.PI * 2;
    const m = new THREE.Mesh(voUnitBox(), om);
    m.scale.set(cfg.s, cfg.s * 1.4, cfg.s);
    m.position.set(Math.sin(a) * (cfg.r * 0.85), Math.sin(i * 2.1) * 0.25, Math.cos(a) * (cfg.r * 0.85));
    m.rotation.set(0.4, a, 0.35);
    orbG.add(m);
    orbs.push(m);
  }
  auraG.add(orbG);
  G.add(auraG);

  const aura = { mt, cfg, auraG, ring, rm, orbG, om, orbs, phase: 0, enraged: false, sparkAcc: 0 };
  G.userData = G.userData || {};
  G.userData._voBossAura = aura;
  return aura;
}

/* Tick all active boss auras, orbiting crystals, ambient sparks, and Phase-2 Rage shockwave burst! */
function voTickBossFX(dt) {
  if (!dt || typeof entities === 'undefined' || !entities) return;
  for (let i = 0; i < entities.length; i++) {
    const e = entities[i];
    if (!e || e.dead || e.t !== 'mob' || !e.mesh) continue;
    const cfg = VO_BOSS_CFG[e.mt];
    if (!cfg) continue;
    let aura = e.mesh.userData && e.mesh.userData._voBossAura;
    if (!aura && VO._q >= 1) aura = voAttachBossAura(e.mt, e.mesh);
    if (!aura) continue;

    const T = typeof MOBT !== 'undefined' ? MOBT[e.mt] : null;
    const frac = (T && T.hp) ? (e.hp !== undefined ? e.hp : T.hp) / T.hp : 1;
    const isRage = frac < 0.5;
    aura.phase += dt * (isRage ? 2.8 : 1.0);

    // One-time Phase-2 Rage shockwave & comic particle burst!
    if (isRage && !aura.enraged) {
      aura.enraged = true;
      if (typeof voShockwave === 'function') voShockwave(e.x, e.y, e.z, cfg.r * 2.2, cfg.rage);
      if (typeof voBurstParticles === 'function') voBurstParticles(e.x, e.y + cfg.oy, e.z, cfg.rage, 14, 1.15);
    }

    const col = isRage ? cfg.rage : cfg.col;
    if (aura.rm && aura.rm.color && aura.rm.color.setRGB) {
      aura.rm.color.setRGB(((col >> 16) & 255) / 255, ((col >> 8) & 255) / 255, (col & 255) / 255);
      aura.rm.opacity = (isRage ? 0.62 : 0.38) + Math.sin(aura.phase * 4) * 0.12;
    }
    if (aura.om && aura.om.color && aura.om.color.setRGB) {
      aura.om.color.setRGB(((col >> 16) & 255) / 255, ((col >> 8) & 255) / 255, (col & 255) / 255);
    }
    if (aura.orbG) {
      aura.orbG.rotation.y += dt * (isRage ? 2.9 : 1.15);
      aura.orbG.position.y = cfg.oy + Math.sin(aura.phase * 2.0) * 0.18;
    }
    if (aura.ring) {
      const rs = 1 + Math.sin(aura.phase * 3.0) * (isRage ? 0.08 : 0.04);
      aura.ring.scale.set(rs, 1, rs);
    }
    for (let oi = 0; oi < aura.orbs.length; oi++) {
      aura.orbs[oi].rotation.x += dt * (isRage ? 4.2 : 1.6);
      aura.orbs[oi].rotation.z += dt * 1.1;
    }

    // Occasional ambient themed sparks rising from the boss
    aura.sparkAcc += dt;
    const rate = isRage ? 0.35 : 1.1;
    if (aura.sparkAcc >= rate && typeof voBurstParticles === 'function') {
      aura.sparkAcc = 0;
      voBurstParticles(e.x, e.y + cfg.oy * 0.8, e.z, col, isRage ? 3 : 1, 0.55);
    }
  }
}

Object.assign(VOEX, { VO_BOSS_CFG, voAttachBossAura, voTickBossFX });
