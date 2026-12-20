#!/usr/bin/env node
// @ts-check
// JSDoc type-checking + ESM syntax/annotation verification (uses `tsc` when installed,
// and always runs zero-dependency Node syntax + JSDoc contract checks on src/esm/*.mjs).
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { REPO, SRC } from './lib/paths.mjs';
import { ESM_ORDER } from './lib/esm_bundle.mjs';

const esmFiles = ESM_ORDER.map((f) => path.join(SRC, 'esm', f));
const extraFiles = [
  path.join(REPO, 'scripts', 'lib', 'esm_bundle.mjs'),
  path.join(REPO, 'scripts', 'compat_build.mjs'),
  path.join(REPO, 'tests', 'core', 'regression.mjs'),
].filter((f) => fs.existsSync(f));

let errors = 0;

// 1. Node --check syntax validation on all ESM modules
for (const file of [...esmFiles, ...extraFiles]) {
  const r = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  if (r.status !== 0) {
    console.error('SYNTAX FAIL:', path.relative(REPO, file), r.stderr || r.stdout);
    errors++;
  }
}

// 2. JSDoc @ts-check and annotation audit on src/esm/*.mjs
for (const file of esmFiles) {
  const text = fs.readFileSync(file, 'utf8');
  if (!text.startsWith('// @ts-check')) {
    console.error('JSDOC FAIL:', path.relative(REPO, file), 'missing // @ts-check pragma');
    errors++;
  }
  if (!/@param|@returns|@typedef/.test(text)) {
    console.error('JSDOC FAIL:', path.relative(REPO, file), 'missing JSDoc type annotations');
    errors++;
  }
}

// 3. Optional full TypeScript JSDoc check when `tsc` is installed
const tsc = spawnSync('tsc', ['--noEmit', '-p', path.join(REPO, 'jsconfig.json')], { encoding: 'utf8' });
const hasTsc = !(tsc.error && /** @type {any} */ (tsc.error).code === 'ENOENT');
if (hasTsc && tsc.status !== 0) {
  console.error('TSC FAIL:\n' + (tsc.stdout || '') + (tsc.stderr || ''));
  errors++;
}

if (errors > 0) {
  console.error(`TYPECHECK FAILED (${errors} issue(s))`);
  process.exit(1);
}
console.log(
  `TYPECHECK OK: ${esmFiles.length} ESM modules + ${extraFiles.length} scripts verified` +
  (hasTsc ? ' (tsc --noEmit + JSDoc + syntax)' : ' (JSDoc + syntax; install TypeScript for full tsc --noEmit)')
);
