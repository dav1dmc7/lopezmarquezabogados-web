import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const endpoint = process.env.STAGING_CONTACT_URL;
if (!endpoint) {
  console.error('Set STAGING_CONTACT_URL to the staging Worker URL ending in /api/contact.');
  process.exit(2);
}
const parsed = new URL(endpoint);
if (parsed.pathname !== '/api/contact' || !parsed.hostname.endsWith('.workers.dev')) {
  console.error('Safety stop: STAGING_CONTACT_URL must point to a *.workers.dev /api/contact endpoint.');
  process.exit(2);
}
if (!process.cwd().endsWith('lopezmarquezabogados-web') || !process.env.STAGING_CONTACT_URL.includes('lopezmarquezabogados-staging')) {
  console.error('Safety stop: run from the project directory and use the named staging Worker URL.');
  process.exit(2);
}

const stamp = Date.now();
const cases = [
  { locale: 'es', name: 'Prueba automatizada ES', area: 'Laboral', sourcePath: '/laboral/indemnizacion-despido', firstTouchPath: '/laboral', refererPath: '/contacto' },
  { locale: 'en', name: 'Automated staging test EN', area: 'Employment', sourcePath: '/en/business/employment-advice', firstTouchPath: '/en/business', refererPath: '/en/contact' },
  // Empty firstTouchPath models a visitor who has not accepted optional analytics.
  { locale: 'ca', name: 'Prova automatitzada CA', area: 'Laboral', sourcePath: '/ca/contacte', firstTouchPath: '', refererPath: '/ca/contacte' }
];
const created = [];
const analyticsVisitorId = crypto.randomUUID();
const analyticsSessionId = crypto.randomUUID();
let analyticsCreated = false;
let failed = false;

function runWranglerJson(args, label) {
  let stdout;
  try {
    stdout = execFileSync('npx', ['wrangler', ...args], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe']
    });
  } catch (error) {
    const detail = error?.stderr ? String(error.stderr) : error instanceof Error ? error.message : 'unknown error';
    throw new Error(`${label}: ${detail}`);
  }
  let data;
  try {
    data = JSON.parse(stdout);
  } catch {
    const jsonStart = stdout.indexOf('[');
    const jsonEnd = stdout.lastIndexOf(']');
    if (jsonStart < 0 || jsonEnd <= jsonStart) throw new Error(`${label}: Wrangler no devolvió JSON válido.`);
    try { data = JSON.parse(stdout.slice(jsonStart, jsonEnd + 1)); }
    catch { throw new Error(`${label}: Wrangler no devolvió JSON válido.`); }
  }
  const entries = Array.isArray(data) ? data : [data];
  if (entries.some((entry) => entry && entry.success === false)) {
    throw new Error(`${label}: D1 informó de una operación fallida.`);
  }
  return entries;
}

function getRows(entries) {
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

function sqlQuote(value) {
  return `'${String(value).replaceAll("'", "''")}'`;
}

for (const testCase of cases) {
  const email = `qa-staging-${testCase.locale}-${stamp}@example.invalid`;
  const payload = {
    locale: testCase.locale,
    name: testCase.name,
    email,
    phone: '',
    area: testCase.area,
    relevantDate: '',
    message: `Missatge fictici de prova tècnica (${testCase.locale}). No correspon a cap persona ni assumpte real.`,
    consent: true,
    turnstileToken: 'XXXX.DUMMY.TOKEN.XXXX',
    website: '',
    sourcePath: testCase.sourcePath,
    firstTouchPath: testCase.firstTouchPath
  };

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Origin: parsed.origin,
        Referer: `${parsed.origin}${testCase.refererPath}`
      },
      body: JSON.stringify(payload)
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || result.ok !== true || result.notification !== 'pending' || result.confirmation !== 'pending' || !/^LM-[0-9A-F]{8}$/.test(String(result.reference ?? ''))) {
      throw new Error(`HTTP ${response.status}; error=${String(result.error || 'unexpected_response')}`);
    }
    created.push({ reference: String(result.reference), email, locale: testCase.locale, sourcePath: testCase.sourcePath, firstTouchPath: testCase.firstTouchPath });
    console.log(`Contact staging ${testCase.locale.toUpperCase()}: OK (${result.reference}).`);
  } catch (error) {
    failed = true;
    console.error(`Contact staging ${testCase.locale.toUpperCase()}: FAILED — ${error instanceof Error ? error.message : 'unknown error'}`);
    break;
  }
}

// Regression: the consented Catalan analytics event must be accepted by Worker + D1.
try {
  const analyticsResponse = await fetch(new URL('/api/analytics', parsed.origin), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Origin: parsed.origin,
      Cookie: 'lm_consent=analytics'
    },
    body: JSON.stringify({
      visitor_id: analyticsVisitorId,
      session_id: analyticsSessionId,
      event_name: 'page_view',
      locale: 'ca',
      path: '/ca/',
      referrer_host: '',
      channel: '',
      tool_name: '',
      contact_area: ''
    })
  });
  const analyticsResult = await analyticsResponse.json().catch(() => ({}));
  if (analyticsResponse.status !== 202 || analyticsResult.ok !== true) {
    throw new Error(`HTTP ${analyticsResponse.status}; error=${String(analyticsResult.error || 'unexpected_response')}`);
  }
  analyticsCreated = true;
  console.log('Catalan analytics staging: OK (consent accepted; ca event stored).');
} catch (error) {
  failed = true;
  console.error(`Catalan analytics staging: FAILED — ${error instanceof Error ? error.message : 'unknown error'}`);
}

if (process.env.KEEP_STAGING_TEST === 'true') {
  console.log(`KEEP_STAGING_TEST=true — ${created.length} dummy consultation(s) and ${analyticsCreated ? '1 Catalan analytics event' : '0 analytics events'} retained for inspection.`);
  if (failed || created.length !== cases.length || !analyticsCreated) process.exit(1);
  process.exit(0);
}

if (created.length || analyticsCreated) {
  const cleanupDir = mkdtempSync(join(tmpdir(), 'lma-staging-clean-'));
  const sqlFile = join(cleanupDir, 'cleanup.sql');
  let cleaned = false;
  try {
    let matchingRows = [];
    const expectedEmails = new Set(created.map((item) => item.email));
    if (created.length) {
      const clauses = created.map(({ reference, email }) => {
        const prefix = reference.slice(3);
        return `(upper(substr(id,1,8))=${sqlQuote(prefix)} AND email=${sqlQuote(email)})`;
      });
      const where = clauses.join(' OR ');
      const selected = runWranglerJson([
        'd1', 'execute', 'lopezmarquez-consultas-staging', '--remote',
        '--config', 'wrangler.staging.jsonc', '--command',
        `SELECT id, email, source_path, first_touch_path FROM consultations WHERE ${where};`, '--json'
      ], 'Pre-cleanup identity and attribution check');
      matchingRows = getRows(selected);
      if (matchingRows.length !== created.length) {
        throw new Error(`Pre-cleanup check found ${matchingRows.length} matching consultation(s), expected ${created.length}; no rows were deleted.`);
      }
      const idsToCheck = matchingRows.map((row) => String(row.id ?? ''));
      if (idsToCheck.some((id) => !/^[A-Za-z0-9_-]{1,128}$/.test(id)) || matchingRows.some((row) => !expectedEmails.has(String(row.email)))) {
        throw new Error('Pre-cleanup check returned an unexpected ID or email; no rows were deleted.');
      }
      for (const row of matchingRows) {
        const expected = created.find((item) => item.email === String(row.email));
        if (!expected || String(row.source_path ?? '') !== expected.sourcePath || String(row.first_touch_path ?? '') !== expected.firstTouchPath) {
          throw new Error(`Attribution mismatch for ${String(row.email)}: expected source=${expected?.sourcePath ?? 'unknown'}, firstTouch=${expected?.firstTouchPath ?? 'unknown'}; found source=${String(row.source_path ?? '')}, firstTouch=${String(row.first_touch_path ?? '')}. No rows were deleted.`);
        }
      }
      console.log('Contact attribution staging: PASS (first touch and immediate source path stored; blank first touch accepted without analytics consent).');
    }
    const ids = matchingRows.map((row) => String(row.id ?? ''));
    if (ids.some((id) => !/^[A-Za-z0-9_-]{1,128}$/.test(id)) || matchingRows.some((row) => !expectedEmails.has(String(row.email)))) {
      throw new Error('Pre-cleanup check returned an unexpected ID or email; no rows were deleted.');
    }
    const idList = ids.map(sqlQuote).join(', ');
    const sqlStatements = [];
    if (analyticsCreated) sqlStatements.push(`DELETE FROM analytics_events WHERE session_id=${sqlQuote(analyticsSessionId)};`);
    if (ids.length) sqlStatements.push(
      `DELETE FROM consultation_stage_history WHERE consultation_id IN (${idList});`,
      `DELETE FROM consultation_pipeline WHERE consultation_id IN (${idList});`,
      `DELETE FROM consultations WHERE id IN (${idList});`
    );
    const sql = sqlStatements.join('\n');
    writeFileSync(sqlFile, sql, 'utf8');

    runWranglerJson([
      'd1', 'execute', 'lopezmarquez-consultas-staging', '--remote',
      '--config', 'wrangler.staging.jsonc', '--file', sqlFile, '--yes', '--json'
    ], 'Staging cleanup');

    const verification = runWranglerJson([
      'd1', 'execute', 'lopezmarquez-consultas-staging', '--remote',
      '--config', 'wrangler.staging.jsonc', '--command',
      `SELECT (SELECT COUNT(*) FROM consultations WHERE id IN (${idList || "'__no_test_ids__'"})) AS consultations_remaining, (SELECT COUNT(*) FROM consultation_pipeline WHERE consultation_id IN (${idList || "'__no_test_ids__'"})) AS pipeline_remaining, (SELECT COUNT(*) FROM consultation_stage_history WHERE consultation_id IN (${idList || "'__no_test_ids__'"})) AS history_remaining, (SELECT COUNT(*) FROM analytics_events WHERE session_id=${sqlQuote(analyticsSessionId)}) AS analytics_remaining;`,
      '--json'
    ], 'Post-cleanup verification');
    const rows = getRows(verification);
    if (rows.length !== 1) throw new Error('Post-cleanup verification did not return exactly one aggregate row.');
    const counts = ['consultations_remaining', 'pipeline_remaining', 'history_remaining', 'analytics_remaining'].map((key) => Number(rows[0][key]));
    if (counts.some((count) => !Number.isFinite(count) || count !== 0)) {
      throw new Error(`Post-cleanup verification failed: consultations=${counts[0]}, pipeline=${counts[1]}, history=${counts[2]}, analytics=${counts[3]}.`);
    }
    cleaned = true;
    console.log(`Cleanup verified: ${created.length} dummy staging consultation(s), pipeline/history rows and ${analyticsCreated ? '1 analytics event' : '0 analytics events'} removed.`);
  } catch (error) {
    if (existsSync(sqlFile)) {
      console.error(`Cleanup NOT verified. Do not rerun the test. The generated cleanup SQL is at: ${sqlFile}`);
    } else {
      console.error('Cleanup NOT verified. No cleanup.sql was generated; do not rerun the test. Use npm run cleanup:staging-smoke -- --inspect to identify only the synthetic staging records.');
    }
    console.error(error instanceof Error ? error.message : 'unknown cleanup error');
    process.exitCode = 1;
  } finally {
    if (cleaned) rmSync(cleanupDir, { recursive: true, force: true });
  }
}

if (failed || created.length !== cases.length || !analyticsCreated) process.exit(1);
if (process.exitCode !== 1) {
  console.log('Contact staging ES/EN/CA + Catalan analytics: PASS. Turnstile test token accepted; real email delivery intentionally suppressed.');
}
