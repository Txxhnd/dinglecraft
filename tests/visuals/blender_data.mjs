import assert from 'node:assert/strict';
import fs from 'node:fs';

const roles = JSON.parse(fs.readFileSync(new URL('./blender_roles.json', import.meta.url), 'utf8'));
// Remove each allowance when its source model is repaired.
const limits = {
  tool_axe: 4, tool_sword: 8, gd_grap: 8, gd_claw: 24, gd_pig: 32,
  char_dan: 16, bot_creepah: 60, pg_bat: 20, subbtn: 16, pg_programme: 16,
  pg_card: 32, pg_tomato: 32,
};

function decode(text, bytes, label) {
  const buffer = Buffer.from(text, 'base64');
  assert.ok(buffer.length === bytes && buffer.toString('base64') === text, label);
  return buffer;
}

export function checkBlenderData(source) {
  const data = JSON.parse(source.match(/const VO_BL_DATA = (\{.*\});\s*$/s)[1]);
  assert.deepEqual(Object.keys(data).sort(), Object.keys(roles).sort(), 'Blender asset keys');
  for (const [key, model] of Object.entries(data)) {
    let triangles = 0, collapsed = 0;
    for (const role of roles[key].split(' ')) {
      assert.ok(model.parts.some(p => p.role === role), key + ' missing ' + role);
    }
    for (const part of model.parts) {
      const { role, piv, n, pal } = part;
      const label = key + '/' + role;
      assert.ok(piv.length === 3 && piv.every(Number.isFinite), label + ' pivot');
      assert.ok(Number.isInteger(n) && n > 0 && n <= 65535 && n % 3 === 0, label + ' vertices');
      assert.ok(pal.length <= 256 && pal.every(c => Number.isInteger(c) && c >= 0 && c <= 0xffffff), label + ' palette');
      const xyz = decode(part.p, n * 6, label + ' positions');
      const indices = decode(part.i, n * 2, label + ' indices');
      const colors = decode(part.v, n, label + ' colors');
      assert.ok(colors.every(i => i < pal.length), label + ' palette index');
      // Test the packed integer coordinates so rounding-induced collapses count too.
      function vertex(i) {
        const j = indices.readUInt16LE(i * 2);
        assert.ok(j < n, label + ' vertex index');
        return [0, 2, 4].map(offset => xyz.readInt16LE(j * 6 + offset));
      }
      for (let i = 0; i < n; i += 3) {
        const a = vertex(i);
        const [x, y, z] = vertex(i + 1).map((v, j) => v - a[j]);
        const [u, v, w] = vertex(i + 2).map((value, j) => value - a[j]);
        if (y*w === z*v && z*u === x*w && x*v === y*u) collapsed++;
        triangles++;
      }
    }
    assert.equal(triangles, model.tris, key + ' triangle count');
    assert.ok(collapsed <= (limits[key] ?? 0), key + ' has ' + collapsed + ' collapsed triangles');
  }
}
