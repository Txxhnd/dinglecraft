// Build a separate offline edition from the shipped game, preserving the release bytes.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { strict as assert } from 'node:assert';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
let html = read('DINGLECRAFT.html');
const legacy = read('assets/vendor/three.r128.min.js');
assert(!/<\/script|<!--/i.test(legacy));
function replaceOnce(from, to) {
  const i = html.indexOf(from);
  assert(i >= 0 && i === html.lastIndexOf(from), 'Unexpected release layout, check the compatibility build');
  html = html.replace(from, () => to);
}
const modern = read('assets/vendor/three.r187.min.js').trimEnd();
// Reuse the game canvas so the probe doesn't consume another WebGL context.
replaceOnce(modern, `if(document.getElementById('gl').getContext('webgl2')){
${modern}
}else{
${legacy}
}`);
replaceOnce('if(THREE.ShaderChunk?.lights_lambert_fragment)', "if(THREE.REVISION!=='128'&&THREE.ShaderChunk?.lights_lambert_fragment)");
replaceOnce('Dinglecraft needs WebGL 2.', 'Dinglecraft needs WebGL 1 or 2.');
mkdirSync(new URL('../dist/', import.meta.url), {recursive:true});
writeFileSync(new URL('../dist/DINGLECRAFT-compat.html', import.meta.url), html);
