import { spawnSync } from 'node:child_process';
import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';

const REQUIRED_CONFIRMATION = 'APLICAR-MIGRACIONES-STAGING';
const DATABASE = 'lopezmarquez-consultas-staging';
const CONFIG = 'wrangler.staging.jsonc';
const REQUIRED_MIGRATIONS = [
  '0001_create_consultations.sql',
  '0002_add_source_path.sql',
  '0003_add_email_delivery_status.sql',
  '0004_analytics_and_pipeline.sql',
  '0005_allow_catalan_analytics_locale.sql',
  '0006_add_first_touch_path.sql'
];

function stop(message, code = 1) {
  console.error(`\n${message}`);
  process.exit(code);
}

if (!stdin.isTTY) {
  stop('Este proceso necesita una terminal interactiva. No se ha migrado la base de datos ni se ha desplegado nada.', 2);
}

const rl = createInterface({ input: stdin, output: stdout });
let confirmation = '';
try {
  console.log('PREPARACIÓN DE STAGING — LÓPEZ MÁRQUEZ ABOGADOS');
  console.log(`Base de datos de destino: ${DATABASE}`);
  console.log('Solo se aplicarán las migraciones a la base de datos de PRUEBAS, nunca a producción.');
  console.log(`Migraciones previstas: ${REQUIRED_MIGRATIONS.join(', ')}`);
  console.log('La ejecución se detendrá si no puede verificar las seis migraciones.');
  confirmation = (await rl.question(`\nPara continuar, escribe exactamente ${REQUIRED_CONFIRMATION}: `)).trim();
} finally {
  rl.close();
}

if (confirmation !== REQUIRED_CONFIRMATION) {
  stop('Confirmación no reconocida. Operación cancelada; no se ha migrado la base de datos ni se ha desplegado nada.', 2);
}

const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
function runInherit(label, args) {
  console.log(`\n>>> ${label}`);
  const result = spawnSync(npx, args, {
    cwd: process.cwd(),
    env: process.env,
    // stdin is deliberately detached: Wrangler will not open a second prompt
    // whose cancellation might return a successful exit code.
    stdio: ['ignore', 'inherit', 'inherit'],
    shell: false
  });
  if (result.error) stop(`${label} no se pudo ejecutar: ${result.error.message}`);
  if (result.status !== 0) stop(`${label} ha fallado (código ${result.status ?? 'desconocido'}). Se detiene el despliegue.`);
}

function runCapture(label, args) {
  console.log(`\n>>> ${label}`);
  const result = spawnSync(npx, args, {
    cwd: process.cwd(),
    env: process.env,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'inherit'],
    shell: false
  });
  if (result.error) stop(`${label} no se pudo ejecutar: ${result.error.message}`);
  if (result.status !== 0) stop(`${label} ha fallado (código ${result.status ?? 'desconocido'}). Se detiene el despliegue.`);
  return result.stdout ?? '';
}

runInherit('Aplicar migraciones exclusivamente en D1 de staging', [
  'wrangler', 'd1', 'migrations', 'apply', DATABASE,
  '--remote', '--config', CONFIG
]);

const verificationSql = `SELECT COUNT(DISTINCT name) AS verified FROM d1_migrations WHERE name IN (${REQUIRED_MIGRATIONS.map((name) => `'${name}'`).join(', ')})`;
const verificationOutput = runCapture('Verificar que las seis migraciones figuran como aplicadas', [
  'wrangler', 'd1', 'execute', DATABASE,
  '--remote', '--config', CONFIG,
  '--command', verificationSql,
  '--json'
]);

let parsed;
try {
  parsed = JSON.parse(verificationOutput.trim());
} catch {
  stop('No se pudo interpretar la respuesta JSON de D1. Por seguridad, no se compila ni se despliega.');
}

const stack = [parsed];
let verifiedCount = null;
while (stack.length) {
  const item = stack.pop();
  if (Array.isArray(item)) {
    stack.push(...item);
  } else if (item && typeof item === 'object') {
    if (Object.prototype.hasOwnProperty.call(item, 'verified')) {
      verifiedCount = Number(item.verified);
      break;
    }
    stack.push(...Object.values(item));
  }
}

if (verifiedCount !== REQUIRED_MIGRATIONS.length) {
  stop(`D1 confirma ${verifiedCount ?? 'un valor no identificable'} de ${REQUIRED_MIGRATIONS.length} migraciones. No se compila ni se despliega.`);
}
console.log(`D1 confirma ${verifiedCount}/${REQUIRED_MIGRATIONS.length} migraciones aplicadas.`);

const build = spawnSync(npm, ['run', 'build:staging'], { cwd: process.cwd(), env: process.env, stdio: 'inherit', shell: false });
if (build.error) stop(`Compilar el sitio para staging no se pudo ejecutar: ${build.error.message}`);
if (build.status !== 0) stop(`La compilación de staging ha fallado (código ${build.status ?? 'desconocido'}). Se detiene el despliegue.`);
runInherit('Desplegar el Worker de staging', ['wrangler', 'deploy', '--config', CONFIG]);
console.log('\nStaging desplegado después de verificar las migraciones. Producción no se ha modificado.');
