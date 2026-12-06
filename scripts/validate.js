import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { dirname, extname, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { siteFiles } from './site-files.js';

const supportedScopes = ['https://example.test/', 'https://example.test/schuettelbox/'];
const published = new Set(siteFiles);
const root = new URL('../', import.meta.url);

function checkReference(file, reference) {
  assert.match(reference, /^\.{1,2}\//, `${file} must use a relative URL for ${reference}`);
  const target = posix.normalize(posix.join(dirname(file), reference));
  assert.ok(published.has(target), `${file} references an unpublished file: ${target}`);
}

for (const file of siteFiles) {
  const url = new URL(file, root);
  const data = await readFile(url);
  if (file !== '.nojekyll') assert.ok(data.length, `${file} is empty`);
  if (extname(file) === '.js') {
    const { status, stderr } = spawnSync(process.execPath, ['--check', fileURLToPath(url)], { encoding: 'utf8' });
    assert.equal(status, 0, stderr);
    for (const [, reference] of data.toString().matchAll(/from ['"]([^'"]+)['"]/g)) {
      checkReference(file, reference);
    }
    for (const [, reference] of data.toString().matchAll(/new URL\(['"]([^'"]+)['"], import\.meta\.url\)/g)) {
      checkReference(file, reference);
    }
  }
}

const html = await readFile(new URL('index.html', root), 'utf8');
for (const [, reference] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
  checkReference('index.html', reference);
}

const manifest = JSON.parse(await readFile(new URL('manifest.webmanifest', root), 'utf8'));
assert.equal(manifest.display, 'standalone');
for (const scope of supportedScopes) {
  for (const field of ['id', 'start_url', 'scope']) {
    assert.equal(new URL(manifest[field], scope).href, scope, field);
  }
}
function checkPng(data, size) {
  assert.equal(data.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  assert.equal(data.readUInt32BE(16), size);
  assert.equal(data.readUInt32BE(20), size);
}
for (const icon of manifest.icons) {
  checkReference('manifest.webmanifest', icon.src);
  const size = Number(icon.sizes.split('x')[0]);
  assert.equal(icon.sizes, `${size}x${size}`);
  checkPng(await readFile(new URL(icon.src, root)), size);
}
for (const sizes of ['192x192', '512x512']) {
  assert.ok(manifest.icons.some((icon) => icon.sizes === sizes && icon.purpose === 'any'));
}
assert.ok(manifest.icons.some((icon) => icon.purpose === 'maskable'));
checkPng(await readFile(new URL('icons/apple-touch-icon.png', root)), 180);

const worker = await readFile(new URL('sw.js', root), 'utf8');
const precache = JSON.parse(worker.match(/const SHELL = (\[[\s\S]*?\]);/)[1]);
const expected = siteFiles.filter((file) => !['sw.js', '.nojekyll', 'LICENSE'].includes(file));
assert.deepEqual(precache.sort(), expected.map((file) => `./${file}`).sort());
console.log(`Validated ${siteFiles.length} static files, manifest icons, and service-worker precache.`);
