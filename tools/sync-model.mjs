/**
 * Copies the model assets from the brain_standalone prototype.
 * Run after its build has finished, then `npm test` to check every volume.
 * A region whose latest build failed stays Focus-only, even if the manifest is older and still lists it.
 *   npm run sync:model [-- path/to/brain_standalone]
 */
import { copyFileSync, cpSync, existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const source = process.argv[2] ?? '../brain_standalone';
if (!existsSync(join(source, 'public/assets/brain.glb'))) throw new Error(`No model assets in ${source}`);

rmSync('public/assets/isolation', { recursive: true, force: true });
cpSync(join(source, 'public/assets'), 'public/assets', { recursive: true });
copyFileSync(join(source, 'src/engine/volumes.json'), 'engine/volumes.json');
copyFileSync(join(source, 'docs/isolation-region-classification.csv'), 'engine/isolation-region-classification.csv');
const builds = join(source, 'data/isolation/regions');
const failed = !existsSync(builds)
  ? []
  : readdirSync(builds)
      .filter((name) => /^dk_.*\.json$/.test(name))
      .map((name) => JSON.parse(readFileSync(join(builds, name), 'utf8')))
      .filter((region) => region.status === 'failed');

for (const path of ['public/assets/isolation/manifest.json', 'engine/volumes.json']) {
  const manifest = JSON.parse(readFileSync(path, 'utf8'));
  for (const { id, reasons } of failed) {
    const entry = manifest.regions[id];
    if (entry?.status !== 'passed') continue;
    if (entry.file) rmSync(join('public/assets', entry.file), { force: true });
    manifest.regions[id] = { status: 'failed', reasons };
    console.log(`${id}: Focus only, ${reasons} (${path})`);
  }
  writeFileSync(path, JSON.stringify(manifest, null, 1) + '\n');
}

console.log('Model assets synced. Run `npm test` to verify them.');
