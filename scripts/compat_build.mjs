#!/usr/bin/env node
// @ts-check
// Automated compatibility build pipeline:
//   1. Runs offline single-file HTML build (scripts/build.mjs)
//   2. Syncs dist/dinglecraft_v<VER>.html -> root DINGLECRAFT.html
//   3. Audits offline self-containment & cross-browser compatibility guards
//   4. Writes dist/compat-report.json
//   5. Runs typecheck + automated regression suite
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { REPO } from './lib/paths.mjs';
import { readVersion } from './lib/version.mjs';

/**
 * @param {string} label
 * @param {string[]} args
 */
function runStep(label, args) {
  const r = spawnSync(process.execPath, args, { cwd: REPO, encoding: 'utf8' });
  if (r.stdout) process.stdout.write(r.stdout);
  if (r.stderr) process.stderr.write(r.stderr);
  if (r.status !== 0) {
    console.error(`COMPAT BUILD FAILED at step "${label}" (exit ${r.status})`);
    process.exit(r.status || 1);
  }
}

const ver = readVersion(REPO);
const distHtml = path.join(REPO, 'dist', `dinglecraft_v${ver}.html`);
const rootHtml = path.join(REPO, 'DINGLECRAFT.html');

// 1. Offline HTML build
runStep('build', [path.join(REPO, 'scripts', 'build.mjs')]);

// 2. Sync root DINGLECRAFT.html
fs.copyFileSync(distHtml, rootHtml);

// 3. Offline & browser compatibility audit
const html = fs.readFileSync(distHtml, 'utf8');
const game = fs.readFileSync(path.join(REPO, 'build', 'game.js'), 'utf8');
const checks = {
  offlineNoExternalScripts: !/<script[^>]+src=["']https?:/i.test(html),
  offlineNoExternalStyles: !/<link[^>]+href=["']https?:/i.test(html),
  fileProtocolLocalStorageFallback: game.includes('window.localStorage') && game.includes('!window.storage'),
  pointerLockGracefulFallback: game.includes('requestPointerLock') && game.includes('plockFail'),
  gamepadFeatureGuarded: game.includes("typeof navigator.getGamepads!=='function'"),
  instancedMeshFallbackPresent: game.includes('THREE.InstancedMesh&&THREE.Object3D'),
  esmBundleInlined: game.includes('const DC_MOD='),
  noCarriageReturns: !html.includes('\r'),
};

const failedChecks = Object.entries(checks).filter(([, ok]) => !ok).map(([k]) => k);
const report = {
  version: ver,
  builtAt: new Date().toISOString(),
  artifact: `dist/dinglecraft_v${ver}.html`,
  rootSynced: 'DINGLECRAFT.html',
  bytes: Buffer.byteLength(html, 'utf8'),
  targets: ['Chrome/Edge (WebGL1+2)', 'Firefox (WebGL1+2)', 'Safari/WebKit (WebGL1+2)', 'Offline file://'],
  checks,
  ok: failedChecks.length === 0,
};
fs.writeFileSync(path.join(REPO, 'dist', 'compat-report.json'), JSON.stringify(report, null, 2) + '\n');

if (failedChecks.length) {
  console.error('COMPAT AUDIT FAILED:', failedChecks.join(', '));
  process.exit(1);
}

// 4. JSDoc typecheck + automated regression suite
runStep('typecheck', [path.join(REPO, 'scripts', 'typecheck.mjs')]);
runStep('regression', [path.join(REPO, 'tests', 'core', 'regression.mjs')]);

console.log(`COMPAT BUILD OK -> dist/dinglecraft_v${ver}.html (${report.bytes} B), synced DINGLECRAFT.html, report dist/compat-report.json`);
