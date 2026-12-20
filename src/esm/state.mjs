// @ts-check
/**
 * @typedef {{
 *   getPlaying?: () => boolean,
 *   getPaused?: () => boolean,
 *   getDim?: () => string,
 *   getSeed?: () => number,
 *   getWorldName?: () => string,
 *   getChunkCount?: () => number,
 *   getEntityCount?: () => number
 * }} StateBindings
 */

/**
 * Structured read-only game state facade reducing direct global coupling
 * for new ES modules, HUD monitors, and automated tests.
 * @param {StateBindings} [initial]
 */
export function createGameState(initial = {}) {
  /** @type {StateBindings} */
  let bindings = { ...initial };

  /**
   * Bind runtime getters from the core game once initialized.
   * @param {StateBindings} next
   */
  function bind(next) {
    bindings = { ...bindings, ...next };
  }

  /** @returns {{ playing: boolean, paused: boolean, dim: string, seed: number, worldName: string, chunks: number, entities: number }} */
  function snapshot() {
    return {
      playing: !!(bindings.getPlaying && bindings.getPlaying()),
      paused: !!(bindings.getPaused && bindings.getPaused()),
      dim: (bindings.getDim && bindings.getDim()) || 'over',
      seed: (bindings.getSeed && bindings.getSeed()) || 0,
      worldName: (bindings.getWorldName && bindings.getWorldName()) || 'world',
      chunks: (bindings.getChunkCount && bindings.getChunkCount()) || 0,
      entities: (bindings.getEntityCount && bindings.getEntityCount()) || 0,
    };
  }

  return { bind, snapshot };
}
