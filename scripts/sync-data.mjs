// Copy the parcel snapshot that scripts/build-parcels.py writes to data/ into
// public/data/, which Vite serves at <base>/data/. Run after rebuilding parcels.
import { copyFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
mkdirSync(join(root, 'public', 'data'), { recursive: true });
for (const f of ['parcels.json', 'address-index.json', 'parcels-meta.json']) {
  copyFileSync(join(root, 'data', f), join(root, 'public', 'data', f));
  console.log(`copied data/${f} -> public/data/${f}`);
}
