import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const packagePath = path.join(root, 'package.json');
const pkg = JSON.parse(await fs.readFile(packagePath, 'utf8'));
pkg.scripts ||= {};

const requiredScripts = {
  'audit:retirement-gaps': 'node scripts/audit-retirement-gaps.mjs'
};
for (const [name, command] of Object.entries(requiredScripts)) {
  if (pkg.scripts[name] && pkg.scripts[name] !== command) {
    throw new Error(`El script ${name} ya existe con otro comando; no se ha sobrescrito: ${pkg.scripts[name]}`);
  }
  pkg.scripts[name] = command;
}

if (typeof pkg.scripts.audit !== 'string' || !pkg.scripts.audit.trim()) {
  throw new Error('No existe una cadena npm run audit válida en package.json.');
}
const auditCommand = requiredScripts['audit:retirement-gaps'];
const parts = pkg.scripts.audit.split('&&').map((part) => part.trim()).filter(Boolean);
if (!parts.includes(auditCommand)) parts.push(auditCommand);
pkg.scripts.audit = parts.join(' && ');

const tempPath = `${packagePath}.tmp-${process.pid}`;
await fs.writeFile(tempPath, `${JSON.stringify(pkg, null, 2)}\n`, { flag: 'wx' });
try {
  await fs.rename(tempPath, packagePath);
} catch (error) {
  await fs.rm(tempPath, { force: true });
  throw error;
}
console.log('package.json actualizado de forma idempotente: audit:retirement-gaps registrado en npm run audit.');
