import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, test } from 'node:test';
import { syncMarketplaceVersions } from '../scripts/sync-marketplace-versions.mjs';

const catalogPaths = [
  '.agent/marketplace.json',
  '.cloud/marketplace.json',
  '.codex/marketplace.json',
  '.github/plugin/marketplace.json',
  '.claude-plugin/marketplace.json',
];
const temporaryRoots = [];

async function createFixture({ pluginVersion = '2.0.0', catalogVersion = '1.0.0', source = './plugins/sample-plugin' } = {}) {
  const root = await mkdtemp(path.join(tmpdir(), 'agentic-marketplace-test-'));
  temporaryRoots.push(root);
  await mkdir(path.join(root, 'plugins/sample-plugin'), { recursive: true });
  await writeFile(path.join(root, 'plugins/sample-plugin/plugin.json'), JSON.stringify({ name: 'sample-plugin', version: pluginVersion }, null, 2) + '\n');
  for (const relativePath of catalogPaths) {
    const filePath = path.join(root, relativePath);
    await mkdir(path.dirname(filePath), { recursive: true });
    const catalog = {
      name: 'agentic-resources',
      metadata: { version: '1.0.0' },
      plugins: [{ name: 'sample-plugin', source, version: catalogVersion }],
    };
    await writeFile(filePath, JSON.stringify(catalog, null, 2) + '\n');
  }
  return root;
}

afterEach(async () => {
  await Promise.all(temporaryRoots.splice(0).map((root) => rm(root, { recursive: true, force: true })));
});

test('updates every marketplace plugin entry to the root plugin.json version', async () => {
  const root = await createFixture({ pluginVersion: '2.4.1', catalogVersion: '1.0.0' });

  const updates = await syncMarketplaceVersions(root, catalogPaths);

  assert.equal(updates.length, catalogPaths.length);
  for (const relativePath of catalogPaths) {
    const catalog = JSON.parse(await readFile(path.join(root, relativePath), 'utf8'));
    assert.equal(catalog.plugins[0].version, '2.4.1');
    assert.equal(catalog.metadata.version, '1.0.0', 'marketplace catalog version is not a plugin version');
  }
});

test('does not rewrite catalogs that already match', async () => {
  const root = await createFixture({ pluginVersion: '2.4.1', catalogVersion: '2.4.1' });
  const before = await Promise.all(catalogPaths.map((file) => readFile(path.join(root, file), 'utf8')));

  const updates = await syncMarketplaceVersions(root, catalogPaths);

  const after = await Promise.all(catalogPaths.map((file) => readFile(path.join(root, file), 'utf8')));
  assert.deepEqual(updates, []);
  assert.deepEqual(after, before);
});

test('rejects plugin source paths that escape the repository root', async () => {
  const root = await createFixture({ source: './../../outside' });
  const before = await Promise.all(catalogPaths.map((file) => readFile(path.join(root, file), 'utf8')));

  await assert.rejects(() => syncMarketplaceVersions(root, catalogPaths), /escapes repository root/i);

  const after = await Promise.all(catalogPaths.map((file) => readFile(path.join(root, file), 'utf8')));
  assert.deepEqual(after, before, 'invalid source path must not partially rewrite catalogs');
});
