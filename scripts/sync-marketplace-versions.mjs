import { readFile, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const MARKETPLACE_PATHS = [
  '.agent/marketplace.json',
  '.cloud/marketplace.json',
  '.codex/marketplace.json',
  '.github/plugin/marketplace.json',
  '.claude-plugin/marketplace.json',
];

function isInside(root, target) {
  const relativePath = path.relative(root, target);
  return relativePath === '' || (relativePath !== '..' && !relativePath.startsWith(`..${path.sep}`) && !path.isAbsolute(relativePath));
}

async function readJson(filePath, label) {
  let content;
  try {
    content = await readFile(filePath, 'utf8');
  } catch (error) {
    throw new Error(`Cannot read ${label} at ${filePath}: ${error.message}`, { cause: error });
  }

  try {
    return JSON.parse(content);
  } catch (error) {
    throw new Error(`Invalid JSON in ${label} at ${filePath}: ${error.message}`, { cause: error });
  }
}

export async function syncMarketplaceVersions(root = process.cwd(), marketplacePaths = MARKETPLACE_PATHS) {
  const repositoryRoot = path.resolve(root);
  const pendingWrites = [];
  const updates = [];

  for (const marketplaceRelativePath of marketplacePaths) {
    const marketplacePath = path.resolve(repositoryRoot, marketplaceRelativePath);
    if (!isInside(repositoryRoot, marketplacePath)) {
      throw new Error(`Marketplace path escapes repository root: ${marketplaceRelativePath}`);
    }

    const marketplace = await readJson(marketplacePath, 'marketplace manifest');
    if (!Array.isArray(marketplace.plugins)) {
      throw new Error(`Marketplace manifest must contain a plugins array: ${marketplaceRelativePath}`);
    }

    let changed = false;
    for (const pluginEntry of marketplace.plugins) {
      if (!pluginEntry || typeof pluginEntry !== 'object' || Array.isArray(pluginEntry)) {
        throw new Error(`Marketplace plugin entries must be objects: ${marketplaceRelativePath}`);
      }

      // Only local path sources can be resolved against this checkout.
      if (typeof pluginEntry.source !== 'string' || /^(https?:|github:|git:)/i.test(pluginEntry.source)) {
        continue;
      }

      const pluginDirectory = path.resolve(repositoryRoot, pluginEntry.source);
      if (!isInside(repositoryRoot, pluginDirectory)) {
        throw new Error(`Plugin source escapes repository root: ${pluginEntry.source}`);
      }

      const pluginManifestPath = path.join(pluginDirectory, 'plugin.json');
      const pluginManifest = await readJson(pluginManifestPath, 'plugin manifest');
      if (typeof pluginManifest.version !== 'string' || pluginManifest.version.trim() === '') {
        throw new Error(`Plugin manifest has no version: ${pluginManifestPath}`);
      }
      if (typeof pluginEntry.name === 'string' && typeof pluginManifest.name === 'string' && pluginEntry.name !== pluginManifest.name) {
        throw new Error(`Plugin name mismatch in ${marketplaceRelativePath}: ${pluginEntry.name} != ${pluginManifest.name}`);
      }

      if (pluginEntry.version !== pluginManifest.version) {
        updates.push({
          marketplace: marketplaceRelativePath,
          plugin: pluginEntry.name ?? path.basename(pluginDirectory),
          from: pluginEntry.version ?? null,
          to: pluginManifest.version,
        });
        pluginEntry.version = pluginManifest.version;
        changed = true;
      }
    }

    if (changed) {
      pendingWrites.push({
        filePath: marketplacePath,
        content: `${JSON.stringify(marketplace, null, 2)}\n`,
      });
    }
  }

  // Validate every manifest before writing any file, avoiding partial updates on bad input.
  const temporaryPaths = [];
  try {
    for (const pending of pendingWrites) {
      const temporaryPath = `${pending.filePath}.tmp-${process.pid}`;
      temporaryPaths.push(temporaryPath);
      await writeFile(temporaryPath, pending.content, 'utf8');
      await rename(temporaryPath, pending.filePath);
    }
  } catch (error) {
    await Promise.all(temporaryPaths.map((temporaryPath) => rm(temporaryPath, { force: true }).catch(() => {})));
    throw error;
  }

  return updates;
}

const invokedPath = process.argv[1] ? path.resolve(process.argv[1]) : '';
if (invokedPath === fileURLToPath(import.meta.url)) {
  try {
    const updates = await syncMarketplaceVersions();
    if (updates.length === 0) {
      console.log('Marketplace plugin versions already match plugin.json.');
    } else {
      for (const update of updates) {
        console.log(`${update.marketplace}: ${update.plugin} ${update.from ?? '(unset)'} -> ${update.to}`);
      }
    }
  } catch (error) {
    console.error(`Marketplace version sync failed: ${error.message}`);
    process.exitCode = 1;
  }
}
