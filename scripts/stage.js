import { copyFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { siteFiles } from './site-files.js';

const destination = '.site';
for (const file of siteFiles) {
  const target = join(destination, file);
  await mkdir(dirname(target), { recursive: true });
  await copyFile(file, target);
}
