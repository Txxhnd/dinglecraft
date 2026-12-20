// @ts-check
/**
 * @typedef {{ ts: number, scope: string, message: string, stack?: string }} ErrorEntry
 * @typedef {{ notify?: (msg: string) => void, maxLog?: number, toastCooldownMs?: number }} ErrorHandlerOpts
 */

/**
 * Create a centralized error handler with ring-buffer logging, throttled user notifications,
 * safe call wrappers, and browser global error guards.
 * @param {ErrorHandlerOpts} [opts]
 */
export function createErrorHandler(opts = {}) {
  const maxLog = opts.maxLog || 50;
  const toastCooldownMs = opts.toastCooldownMs || 4000;
  /** @type {ErrorEntry[]} */
  const log = [];
  /** @type {Map<string, number>} */
  const lastToast = new Map();
  let installed = false;

  /**
   * @param {string} scope
   * @param {unknown} err
   * @param {{ userMessage?: string, silent?: boolean }} [extra]
   * @returns {ErrorEntry}
   */
  function report(scope, err, extra = {}) {
    const message = err instanceof Error ? err.message : String(err ?? 'Unknown error');
    const stack = err instanceof Error ? err.stack : undefined;
    /** @type {ErrorEntry} */
    const entry = { ts: Date.now(), scope, message, stack };
    log.push(entry);
    if (log.length > maxLog) log.shift();
    if (!extra.silent && typeof opts.notify === 'function') {
      const now = entry.ts;
      const prev = lastToast.get(scope) || 0;
      if (now - prev >= toastCooldownMs) {
        lastToast.set(scope, now);
        try {
          opts.notify(extra.userMessage || `[${scope}] ${message}`);
        } catch (_) {}
      }
    }
    return entry;
  }

  /**
   * Run a function safely, reporting any thrown error and returning fallback.
   * @template T
   * @param {string} scope
   * @param {() => T} fn
   * @param {T} [fallback]
   * @param {{ userMessage?: string, silent?: boolean }} [extra]
   * @returns {T | undefined}
   */
  function safeCall(scope, fn, fallback, extra) {
    try {
      return fn();
    } catch (err) {
      report(scope, err, extra);
      return fallback;
    }
  }

  /**
   * Install window-level error and unhandledrejection guards once.
   */
  function installGlobalGuards() {
    if (installed || typeof globalThis === 'undefined' || typeof globalThis.addEventListener !== 'function') return;
    installed = true;
    globalThis.addEventListener('error', (ev) => {
      report('runtime', ev.error || ev.message || 'Unhandled error', { silent: true });
    });
    globalThis.addEventListener('unhandledrejection', (ev) => {
      report('promise', ev.reason || 'Unhandled promise rejection', { silent: true });
    });
  }

  /** @returns {ErrorEntry[]} */
  function getLog() {
    return log.slice();
  }

  function clear() {
    log.length = 0;
    lastToast.clear();
  }

  return { report, safeCall, installGlobalGuards, getLog, clear };
}
