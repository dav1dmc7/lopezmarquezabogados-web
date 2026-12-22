import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const logoPath = join(root, 'public/brand/logo.webp');
if (!existsSync(logoPath)) {
  console.error(`Missing ${logoPath}`);
  process.exit(1);
}
const logoSize = readFileSync(logoPath).byteLength;
const faviconPath = join(root, 'public/favicon.png');
const faviconExists = existsSync(faviconPath);

console.log('=== EMBEDDED ASSET AUDIT ===');
console.log(`Official brand lockup: public/brand/logo.webp (${logoSize} bytes)`);
console.log(`Official favicon mark: ${faviconExists ? 'present' : 'missing'}`);
if (logoSize > 200_000) {
  console.error('Brand lockup exceeds the 200 KB asset budget.');
  process.exitCode = 1;
} else if (!faviconExists) {
  process.exitCode = 1;
} else console.log('Brand asset budget: OK');
