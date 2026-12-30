const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
function files(dir, suffix) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const file = path.join(dir, entry.name);
    return entry.isDirectory() ? files(file, suffix) : file.endsWith(suffix) ? [file] : [];
  });
}
for (const file of files(path.join(root, 'docs'), '.mdx')) {
  assert.doesNotMatch(fs.readFileSync(file, 'utf8'), /^canonicalUrl:.*https:\/\/promptql.io\/docs\//m, file);
}
console.log('PASS: no obsolete cross-domain canonical overrides in source docs');
if (process.argv.includes('--build')) {
  const rendered = files(path.join(root, 'build'), '.html');
  let checked = 0;
  for (const file of rendered) {
    const html = fs.readFileSync(file, 'utf8');
    const canonical = html.match(/<link[^>]+rel="canonical"[^>]+href="([^"]+)"/);
    if (!canonical) continue;
    assert.doesNotMatch(canonical[1], /^https:\/\/promptql.io\/docs\//, file);
    if (file.includes('/reference/cli/') || file.includes('/reference/metadata-reference/')) {
      assert.match(canonical[1], /^https:\/\/hasura.io\/docs\/3.0\/reference\//, file);
      const relative = path.relative(path.join(root, 'build'), file).replace(/index\.html$/, '');
      assert.equal(canonical[1], `https://hasura.io/docs/3.0/${relative}`, file);
      checked++;
    }
  }
  assert.ok(checked >= 130, `Expected reference canonicals, got ${checked}`);
  console.log(`PASS: ${checked} generated reference pages self-canonicalize at hasura.io`);
}
