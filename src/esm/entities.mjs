// @ts-check
/**
 * @typedef {{ t: string, dead?: boolean, _eid?: number, mesh?: any, mats?: any[] | null, hrM?: any, pdisp?: any }} EntityRecord
 * @typedef {{ onSpawn?: (e: EntityRecord) => void, onRemove?: (e: EntityRecord) => void }} EntityHooks
 */

/**
 * Centralized entity lifecycle manager with monotonic IDs, deferred pruning,
 * safe material disposal, and type statistics.
 * @param {EntityHooks} [hooks]
 */
export function createEntityManager(hooks = {}) {
  let nextId = 1;
  let spawnedTotal = 0;
  let removedTotal = 0;

  /**
   * Stamp an entity with a unique monotonic lifecycle ID and push to list.
   * @template {EntityRecord} T
   * @param {EntityRecord[]} list
   * @param {T} ent
   * @returns {T}
   */
  function register(list, ent) {
    if (!ent._eid) ent._eid = nextId++;
    list.push(ent);
    spawnedTotal++;
    if (typeof hooks.onSpawn === 'function') {
      try { hooks.onSpawn(ent); } catch (_) {}
    }
    return ent;
  }

  /**
   * Mark an entity dead and run removal cleanup once (idempotent).
   * @param {EntityRecord} ent
   * @param {(e: EntityRecord) => void} [cleanup]
   * @returns {boolean}
   */
  function markDead(ent, cleanup) {
    if (!ent || ent.dead) return false;
    ent.dead = true;
    removedTotal++;
    if (typeof cleanup === 'function') cleanup(ent);
    if (typeof hooks.onRemove === 'function') {
      try { hooks.onRemove(ent); } catch (_) {}
    }
    return true;
  }

  /**
   * Compact dead entities out of the active list in-place.
   * @param {EntityRecord[]} list
   * @returns {number}
   */
  function prune(list) {
    let removed = 0;
    let w = 0;
    for (let r = 0; r < list.length; r++) {
      if (list[r].dead) {
        removed++;
      } else {
        if (w !== r) list[w] = list[r];
        w++;
      }
    }
    if (removed > 0) list.length = w;
    return removed;
  }

  /**
   * Count live entities grouped by type (`ent.t`).
   * @param {EntityRecord[]} list
   * @returns {Record<string, number>}
   */
  function countByType(list) {
    /** @type {Record<string, number>} */
    const out = {};
    for (let i = 0; i < list.length; i++) {
      const e = list[i];
      if (!e || e.dead) continue;
      out[e.t] = (out[e.t] || 0) + 1;
    }
    return out;
  }

  /** @returns {{ nextId: number, spawnedTotal: number, removedTotal: number }} */
  function stats() {
    return { nextId, spawnedTotal, removedTotal };
  }

  return { register, markDead, prune, countByType, stats };
}
