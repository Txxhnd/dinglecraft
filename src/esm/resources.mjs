// @ts-check
/**
 * @typedef {{ dispose?: () => void }} Disposable
 * @typedef {'geo' | 'mat' | 'tex' | 'canvas' | 'other'} ResourceBucket
 */

/**
 * Centralized GPU and procedural resource registry.
 * Deduplicates shared assets by (bucket, key) and tracks per-world transient disposables.
 */
export function createResourceManager() {
  /** @type {Record<ResourceBucket, Map<string, any>>} */
  const buckets = {
    geo: new Map(),
    mat: new Map(),
    tex: new Map(),
    canvas: new Map(),
    other: new Map(),
  };
  /** @type {Set<Disposable>} */
  const transient = new Set();
  let disposedCount = 0;

  /**
   * Get or lazily construct a shared resource in the given bucket.
   * @template T
   * @param {ResourceBucket} bucket
   * @param {string} key
   * @param {() => T} factory
   * @returns {T}
   */
  function getOrCreate(bucket, key, factory) {
    const map = buckets[bucket] || buckets.other;
    if (map.has(key)) return map.get(key);
    const value = factory();
    map.set(key, value);
    return value;
  }

  /**
   * Register a per-world transient disposable to be cleaned up on world reset.
   * @template {Disposable} T
   * @param {T} obj
   * @returns {T}
   */
  function trackTransient(obj) {
    if (obj && typeof obj.dispose === 'function') transient.add(obj);
    return obj;
  }

  /**
   * Dispose all tracked transient resources (e.g. on world reset).
   * @returns {number}
   */
  function disposeTransient() {
    let n = 0;
    for (const obj of transient) {
      try {
        if (obj && typeof obj.dispose === 'function') {
          obj.dispose();
          n++;
          disposedCount++;
        }
      } catch (_) {}
    }
    transient.clear();
    return n;
  }

  /**
   * Safely dispose a material list, skipping any shared materials.
   * @param {Array<Disposable | null | undefined> | null | undefined} mats
   * @param {Set<unknown>} [shared]
   * @returns {number}
   */
  function disposeMaterials(mats, shared) {
    if (!mats || !mats.length) return 0;
    let n = 0;
    /** @type {Set<unknown>} */
    const seen = new Set();
    for (let i = 0; i < mats.length; i++) {
      const m = mats[i];
      if (!m || seen.has(m) || (shared && shared.has(m))) continue;
      seen.add(m);
      if (typeof m.dispose === 'function') {
        try {
          m.dispose();
          n++;
          disposedCount++;
        } catch (_) {}
      }
    }
    return n;
  }

  /** @returns {{ geo: number, mat: number, tex: number, canvas: number, other: number, transient: number, disposed: number }} */
  function stats() {
    return {
      geo: buckets.geo.size,
      mat: buckets.mat.size,
      tex: buckets.tex.size,
      canvas: buckets.canvas.size,
      other: buckets.other.size,
      transient: transient.size,
      disposed: disposedCount,
    };
  }

  return { getOrCreate, trackTransient, disposeTransient, disposeMaterials, stats };
}
