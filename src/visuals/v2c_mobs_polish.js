/* ---- PART 58: v2c_mobs_polish.js ---- */
/* ===================================================================== */
/* PART 58 (Grand Cartoony Overhaul) — Phase 2 Polish for Puppet         */
/* Purgatory (40 cast/props + 3 Headliner Bosses) and Malgorath (6).     */
/* Zero bytes added inside PART 55 / PART 57 size-guarded regions and    */
/* zero changes to p8_recast.js animation/name contracts!                */
/* ===================================================================== */

const VO_PG_HEADLINERS = new Set(['pgbomber', 'pgbigpig', 'pgbigfrog']);

/* Subtle cartoony ink outline & golden spotlight punch on Purgatory Headliner Bosses. */
function voPolishPurgMesh(mt, G) {
  if (!G || VO._q === 0) return false;
  if (!VO_PG_HEADLINERS.has(mt)) return false;
  if (G.userData && G.userData._voPgPolished) return false;
  G.userData = G.userData || {};
  G.userData._voPgPolished = 1;
  let outlined = 0;
  // Add crisp ink outlines to the biggest silhouette blocks (cap 14 meshes for crispness + speed)
  if (typeof G.traverse === 'function') {
    G.traverse(node => {
      if (!node || !node.geometry || node.name === 'vo_outline') return;
      if (node.material && !Array.isArray(node.material)) {
        if (!node.material.transparent && typeof voToonify === 'function') {
          voToonify(node.material, { norm: 'grain', rimStr: 0.8 });
        }
        if (node.material.transparent) return;
      }
      if (outlined >= 14) return;
      const sx = node.scale ? node.scale.x : 1;
      const sy = node.scale ? node.scale.y : 1;
      const sz = node.scale ? node.scale.z : 1;
      if (sx * sy * sz < 0.08) return;
      if (voAddOutline(node, 0.045, 0x160f1e)) outlined++;
    });
  }
  return outlined > 0;
}

/* Harmonize Malgorath's adds with the cartoony world (glowing inner mouths / ember halos / toxic sac). */
function voPolishMalgMesh(mt, G) {
  if (!G || VO._q === 0) return false;
  if (G.userData && G.userData._voMgPolished) return false;
  G.userData = G.userData || {};
  G.userData._voMgPolished = 1;
  if (typeof G.traverse === 'function' && typeof voToonify === 'function') {
    G.traverse(node => {
      if (!node || !node.material || Array.isArray(node.material) || node.name === 'vo_outline') return;
      if (!node.material.transparent) voToonify(node.material, { norm: 'scale', rimStr: 0.9 });
    });
  }
  if (mt === 'mgmorsel') {
    const core = new THREE.Mesh(voUnitBox(), voEmissive(0xff6b22));
    core.scale.set(0.54, 0.24, 0.14);
    core.position.set(0, 0.84, 0.56);
    G.add(core);
    return true;
  }
  if (mt === 'mghusk') {
    const ember = new THREE.Mesh(voUnitBox(), voEmissive(0xff9933));
    ember.scale.set(0.32, 0.08, 0.32);
    ember.position.set(0, 2.02, 0);
    G.add(ember);
    return true;
  }
  if (mt === 'mgbloat') {
    const sac = new THREE.Mesh(voUnitBox(), voEmissive(0xa6ff2b));
    sac.scale.set(0.42, 0.42, 0.08);
    sac.position.set(0, 0.88, 0.36);
    G.add(sac);
    return true;
  }
  return false;
}

Object.assign(VOEX, { voPolishPurgMesh, voPolishMalgMesh });
