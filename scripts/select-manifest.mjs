import { copyFile, mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';

const platform = process.argv[2];
if (platform !== 'firefox' && platform !== 'chromium') {
  throw new Error('用法：node scripts/select-manifest.mjs <firefox|chromium>');
}

const projectRoot = resolve(import.meta.dirname, '..');
const source = resolve(projectRoot, 'manifests', `manifest.${platform}.json`);
const destinationDirectory = resolve(projectRoot, 'dist');
await mkdir(destinationDirectory, { recursive: true });
await copyFile(source, resolve(destinationDirectory, 'manifest.json'));
