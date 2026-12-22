import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';

const DATABASE = 'lopezmarquez-consultas-staging';
const CONFIG = 'wrangler.staging.jsonc';
const EXPECTED_CONFIRMATION = 'LIMPIAR-PRUEBAS-STAGING-20261218';
const ANALYTICS_WINDOW_START = '2026-12-18T10:45:00.000Z';
const ANALYTICS_WINDOW_END = '2026-12-18T10:55:00.000Z';

const expectedCases = [
  {
    reference: 'LM-4DB2768B',
    locale: 'es',
    area: 'Laboral',
    name: 'Prueba automatizada ES',
    sourcePath: '/contacto',
    emailPattern: 'qa-staging-es-%@example.invalid',
    messagePrefix: 'Missatge fictici de prova tècnica (es).'
  },
  {
    reference: 'LM-200501F0',
    locale: 'en',
    area: 'Employment',
    name: 'Automated staging test EN',
    sourcePath: '/en/contact',
    emailPattern: 'qa-staging-en-%@example.invalid',
    messagePrefix: 'Missatge fictici de prova tècnica (en).'
  },
  {
    reference: 'LM-D2503D36',
    locale: 'ca',
    area: 'Laboral',
    name: 'Prova automatitzada CA',
    sourcePath: '/ca/contacte',
    emailPattern: 'qa-staging-ca-%@example.invalid',
    messagePrefix: 'Missatge fictici de prova tècnica (ca).'
  }
];

function stop(message) {
  console.error(`Safety stop: ${message}`);
  process.exit(2);
}

if (!process.cwd().endsWith('lopezmarquezabogados-web')) {
  stop('ejecuta el script desde la raíz de lopezmarquezabogados-web.');
}
if (!existsSync(CONFIG) || !existsSync('wrangler.jsonc')) {
  stop(`no se encuentran ${CONFIG} y wrangler.jsonc en el directorio actual.`);
}
if (process.env.NODE_ENV === 'production' || process.env.CLOUDFLARE_ENV === 'production') {
  stop('se detectó un entorno etiquetado como producción.');
}

function quote(value) {
  return `'${String(value).replaceAll("'", "''")}'`;
}

function runWranglerJson(args, label) {
  let stdoutText;
  try {
    stdoutText = execFileSync('npx', ['wrangler', ...args], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe']
    });
  } catch (error) {
    const detail = error?.stderr
      ? String(error.stderr)
      : error instanceof Error ? error.message : 'error desconocido';
    throw new Error(`${label}: ${detail}`);
  }
  let parsed;
  try {
    parsed = JSON.parse(stdoutText);
  } catch {
    const jsonStart = stdoutText.indexOf('[');
    const jsonEnd = stdoutText.lastIndexOf(']');
    if (jsonStart < 0 || jsonEnd <= jsonStart) throw new Error(`${label}: Wrangler no devolvió JSON válido.`);
    try { parsed = JSON.parse(stdoutText.slice(jsonStart, jsonEnd + 1)); }
    catch { throw new Error(`${label}: Wrangler no devolvió JSON válido.`); }
  }
  const entries = Array.isArray(parsed) ? parsed : [parsed];
  if (entries.some((entry) => entry && entry.success === false)) {
    throw new Error(`${label}: D1 informó de una operación fallida.`);
  }
  return entries;
}

function rowsFrom(entries) {
  const rows = [];
  const visit = (value) => {
    if (Array.isArray(value)) {
      for (const item of value) visit(item);
    } else if (value && typeof value === 'object') {
      if (Array.isArray(value.results)) rows.push(...value.results);
    }
  };
  visit(entries);
  return rows;
}

function executeQuery(sql, label) {
  const entries = runWranglerJson([
    'd1', 'execute', DATABASE, '--remote', '--config', CONFIG,
    '--command', sql, '--json'
  ], label);
  return rowsFrom(entries);
}

const consultationClauses = expectedCases.map((item) => {
  const prefix = item.reference.slice(3);
  return `(
    upper(substr(id,1,8))=${quote(prefix)}
    AND locale=${quote(item.locale)}
    AND area=${quote(item.area)}
    AND name=${quote(item.name)}
    AND source_path=${quote(item.sourcePath)}
    AND email LIKE ${quote(item.emailPattern)}
    AND message LIKE ${quote(`${item.messagePrefix}%`)}
    AND date(created_at)='2026-12-18'
  )`;
});

console.log('RECUPERACIÓN DE PRUEBA FALLIDA — SOLO STAGING');
console.log(`D1 de destino: ${DATABASE}`);
console.log(`Worker/configuración: ${CONFIG}`);
console.log('No se consulta ni modifica la base de datos de producción.');

let consultationRows;
let analyticsRows;
try {
  consultationRows = executeQuery(
    `SELECT id, created_at, locale, area, name, email, source_path, message
     FROM consultations WHERE ${consultationClauses.join(' OR ')};`,
    'Identificación exacta de consultas sintéticas'
  );
  analyticsRows = executeQuery(
    `SELECT id, created_at, visitor_id, session_id, event_name, locale, path, page_category,
            referrer_host, channel, tool_name, contact_area
     FROM analytics_events
     WHERE created_at >= ${quote(ANALYTICS_WINDOW_START)}
       AND created_at <= ${quote(ANALYTICS_WINDOW_END)}
       AND event_name='page_view' AND locale='ca' AND path='/ca/'
       AND page_category='other' AND referrer_host='' AND channel=''
       AND tool_name='' AND contact_area='';`,
    'Identificación de evento analítico sintético'
  );
} catch (error) {
  console.error(error instanceof Error ? error.message : 'Error de lectura de staging.');
  process.exit(1);
}

const byPrefix = new Map(expectedCases.map((item) => [item.reference.slice(3), []]));
for (const row of consultationRows) {
  const id = String(row.id ?? '');
  const prefix = id.slice(0, 8).toUpperCase();
  if (byPrefix.has(prefix)) byPrefix.get(prefix).push(row);
}

const consultationProblems = [];
for (const item of expectedCases) {
  const matches = byPrefix.get(item.reference.slice(3)) ?? [];
  if (matches.length !== 1) {
    consultationProblems.push(`${item.reference}: ${matches.length} coincidencias (se esperaba exactamente 1).`);
    continue;
  }
  const row = matches[0];
  const email = String(row.email ?? '');
  const emailRegex = new RegExp(`^qa-staging-${item.locale}-[^@]+@example\\.invalid$`, 'i');
  const checks = [
    String(row.locale) === item.locale,
    String(row.area) === item.area,
    String(row.name) === item.name,
    String(row.source_path) === item.sourcePath,
    emailRegex.test(email),
    String(row.message).startsWith(item.messagePrefix),
    /^\d{4}-12-18/.test(String(row.created_at))
  ];
  if (checks.some((ok) => !ok)) consultationProblems.push(`${item.reference}: los datos no coinciden exactamente con la prueba automatizada.`);
  if (!/^[0-9a-f-]{36}$/i.test(String(row.id ?? ''))) consultationProblems.push(`${item.reference}: ID D1 no válido.`);
}

if (consultationRows.length !== expectedCases.length || consultationProblems.length) {
  console.error('No se borrará ningún registro. La selección de consultas no coincide exactamente:');
  for (const issue of consultationProblems) console.error(`- ${issue}`);
  console.error(`- Total encontrado: ${consultationRows.length}; total esperado: ${expectedCases.length}.`);
  process.exit(1);
}

if (analyticsRows.length !== 1) {
  console.error('No se borrará ningún registro porque el evento analítico no se puede identificar de forma inequívoca.');
  console.error(`Eventos que coinciden con la ventana de staging: ${analyticsRows.length}; se esperaba exactamente 1.`);
  for (const row of analyticsRows.slice(0, 10)) {
    console.error(`- ${row.created_at} | ${row.locale} | ${row.path} | session ${String(row.session_id).slice(0, 8)}…`);
  }
  console.error(`Ventana UTC comprobada: ${ANALYTICS_WINDOW_START} — ${ANALYTICS_WINDOW_END}`);
  process.exit(1);
}

const analytics = analyticsRows[0];
if (!/^[0-9a-f-]{36}$/i.test(String(analytics.id ?? ''))
  || !/^[0-9a-f-]{36}$/i.test(String(analytics.session_id ?? ''))
  || !/^[0-9a-f-]{36}$/i.test(String(analytics.visitor_id ?? ''))) {
  stop('el evento analítico encontrado no tiene identificadores UUID válidos.');
}

const ids = consultationRows.map((row) => String(row.id));
const idList = ids.map(quote).join(', ');
const analyticsId = String(analytics.id);
const analyticsSessionId = String(analytics.session_id);

console.log('\nRegistros identificados (todavía NO borrados):');
for (const row of consultationRows) {
  console.log(`- ${row.locale.toUpperCase()} ${row.name} | ${row.email} | ${row.created_at} | ID ${String(row.id).slice(0, 8)}…`);
}
console.log(`- Analítica CA page_view /ca/ | ${analytics.created_at} | evento ${analyticsId.slice(0, 8)}…`);
console.log('Se borrarán también las filas vinculadas de pipeline e historial de esas tres consultas.');

if (process.argv.includes('--inspect')) {
  console.log('\nModo inspect: no se ha borrado ningún registro.');
  process.exit(0);
}
if (!process.argv.includes('--apply')) {
  console.log('\nPara ejecutar la limpieza tras revisar estos identificadores, vuelve a ejecutar con --apply.');
  process.exit(0);
}

const rl = createInterface({ input: stdin, output: stdout });
let confirmation = '';
try {
  confirmation = await rl.question(`\nEscribe ${EXPECTED_CONFIRMATION} para borrar SOLO estos registros de staging: `);
} finally {
  rl.close();
}
if (confirmation.trim() !== EXPECTED_CONFIRMATION) stop('confirmación incorrecta; no se ha borrado nada.');

const deleteSql = [
  `DELETE FROM analytics_events WHERE id=${quote(analyticsId)} AND session_id=${quote(analyticsSessionId)} AND locale='ca' AND event_name='page_view' AND path='/ca/';`,
  `DELETE FROM consultation_stage_history WHERE consultation_id IN (${idList});`,
  `DELETE FROM consultation_pipeline WHERE consultation_id IN (${idList});`,
  `DELETE FROM consultations WHERE id IN (${idList});`
].join('\n');

runWranglerJson([
  'd1', 'execute', DATABASE, '--remote', '--config', CONFIG,
  '--command', deleteSql, '--yes', '--json'
], 'Limpieza de registros sintéticos de staging');

const verify = executeQuery(
  `SELECT
    (SELECT COUNT(*) FROM consultations WHERE id IN (${idList})) AS consultations_remaining,
    (SELECT COUNT(*) FROM consultation_pipeline WHERE consultation_id IN (${idList})) AS pipeline_remaining,
    (SELECT COUNT(*) FROM consultation_stage_history WHERE consultation_id IN (${idList})) AS history_remaining,
    (SELECT COUNT(*) FROM analytics_events WHERE id=${quote(analyticsId)} AND session_id=${quote(analyticsSessionId)}) AS analytics_remaining;`,
  'Verificación posterior a la limpieza'
);
if (verify.length !== 1) throw new Error('La verificación posterior no devolvió una fila agregada.');
const counts = ['consultations_remaining', 'pipeline_remaining', 'history_remaining', 'analytics_remaining']
  .map((key) => Number(verify[0][key]));
if (counts.some((value) => !Number.isFinite(value) || value !== 0)) {
  throw new Error(`Limpieza NO verificada: consultas=${counts[0]}, pipeline=${counts[1]}, historial=${counts[2]}, analítica=${counts[3]}.`);
}
console.log('\nLIMPIEZA VERIFICADA: 3 consultas sintéticas, filas de pipeline/historial y 1 evento analítico eliminados de STAGING.');
