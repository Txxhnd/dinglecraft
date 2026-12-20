// @ts-check
// Zero-dependency deterministic ES module inline bundler for the offline single-file HTML build.
// Bundles src/esm/*.mjs into an IIFE defining `const DC_MOD = ...` so the same ES modules run
// natively in Node (import / JSDoc typecheck / unit tests) AND offline on file:// in DINGLECRAFT.html.
import fs from 'node:fs';
import path from 'node:path';

export const ESM_ORDER = [
  'errors.mjs',
  'resources.mjs',
  'entities.mjs',
  'state.mjs',
  'loop.mjs',
  'index.mjs',
];

/**
 * Strip top-level ESM import/export syntax for safe inline IIFE bundling.
 * @param {string} src
 * @returns {string}
 */
function stripEsmSyntax(src) {
  return src
    .replace(/^\s*import\s+[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm, '')
    .replace(/^\s*export\s+\{[\s\S]*?\};?\s*$/gm, '')
    .replace(/^\s*export\s+(?=(?:async\s+)?function\b|const\b|let\b|class\b)/gm, '');
}

/**
 * Bundle src/esm/*.mjs into an inline JS block exposing `const DC_MOD`.
 * @param {string} srcDir
 * @returns {{ code: string, files: string[] }}
 */
export function bundleEsm(srcDir) {
  const esmDir = path.join(srcDir, 'esm');
  const parts = ['/* ---- ES MODULES BUNDLE (src/esm/*.mjs) ---- */\nconst DC_MOD=(function(){\n'];
  /** @type {string[]} */
  const files = [];
  for (const name of ESM_ORDER) {
    const full = path.join(esmDir, name);
    if (!fs.existsSync(full)) throw new Error('missing ESM module: src/esm/' + name);
    const raw = fs.readFileSync(full, 'utf8').replace(/\r\n/g, '\n');
    parts.push('/* esm/' + name + ' */\n');
    parts.push(stripEsmSyntax(raw).trim() + '\n');
    files.push('esm/' + name);
  }
  parts.push('return {createRuntime,createErrorHandler,createResourceManager,createEntityManager,createGameState,createFrameLoop};\n})();\n');
  parts.push('const DC_RT=DC_MOD.createRuntime({notify:function(m){if(typeof showToast==="function")showToast(m);}});\n');
  return { code: parts.join(''), files };
}
