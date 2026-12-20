// @ts-check
/**
 * @typedef {{
 *   simulate: (dt: number) => void,
 *   render: (dt: number) => void,
 *   onError?: (phase: 'simulate' | 'render', err: unknown) => void,
 *   maxDt?: number
 * }} FrameLoopOpts
 */

/**
 * Decoupled frame loop orchestrator separating simulation stepping from rendering.
 * Both phases are independently callable for headless testing and isolated against crashes.
 * @param {FrameLoopOpts} opts
 */
export function createFrameLoop(opts) {
  const maxDt = opts.maxDt || 0.05;
  let lastT = 0;
  let simTicks = 0;
  let renderFrames = 0;

  /**
   * Compute clamped delta time from a rAF timestamp.
   * @param {number} ts
   * @param {number} [speed]
   * @returns {number}
   */
  function computeDt(ts, speed = 1) {
    const raw = lastT ? (ts - lastT) / 1000 : 0.016;
    lastT = ts;
    const clamped = raw > 0 ? (raw < maxDt ? raw : maxDt) : 0.016;
    return clamped * speed;
  }

  /**
   * Step simulation phase only (can run headless without WebGL).
   * @param {number} dt
   */
  function stepSim(dt) {
    try {
      opts.simulate(dt);
      simTicks++;
    } catch (err) {
      if (typeof opts.onError === 'function') opts.onError('simulate', err);
      else throw err;
    }
  }

  /**
   * Run rendering/presentation phase only.
   * @param {number} dt
   */
  function stepRender(dt) {
    try {
      opts.render(dt);
      renderFrames++;
    } catch (err) {
      if (typeof opts.onError === 'function') opts.onError('render', err);
      else throw err;
    }
  }

  /**
   * Execute one full frame: compute dt -> simulate -> render.
   * @param {number} ts
   * @param {number} [speed]
   * @returns {number}
   */
  function tick(ts, speed = 1) {
    const dt = computeDt(ts, speed);
    stepSim(dt);
    stepRender(dt);
    return dt;
  }

  function resetClock() {
    lastT = 0;
  }

  /** @returns {{ simTicks: number, renderFrames: number }} */
  function stats() {
    return { simTicks, renderFrames };
  }

  return { computeDt, stepSim, stepRender, tick, resetClock, stats };
}
