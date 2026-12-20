import { existsSync, readFileSync } from 'node:fs';
const errors = [];
const warnings = [];
const read = (file) => readFileSync(file, 'utf8');
for (const file of ['public/analytics.js','src/pages/gestion-captacion.astro','migrations/0004_analytics_and_pipeline.sql','migrations/0005_allow_catalan_analytics_locale.sql','wrangler.staging.jsonc','wrangler.jsonc']) {
  if (!existsSync(file)) errors.push(`missing ${file}`);
}
if (!errors.length) {
  const analytics = read('public/analytics.js');
  const worker = read('worker.ts');
  const layout = read('src/layouts/Layout.astro');
  const migration = read('migrations/0004_analytics_and_pipeline.sql');
  const localeMigration = read('migrations/0005_allow_catalan_analytics_locale.sql');
  const dashboard = read('src/pages/gestion-captacion.astro');
  const staging = read('wrangler.staging.jsonc');
  const production = read('wrangler.jsonc');
  for (const token of ['lm_consent','sendBeacon','/api/analytics','visitor_id','session_id','referrerHost']) if (!analytics.includes(token) && !worker.includes(token)) errors.push(`first-party analytics missing ${token}`);
  for (const token of ['lm-consent-accept','lm-consent-reject','lm-consent-manage','lm-consent-save']) if (!layout.includes(token)) errors.push(`consent interface missing ${token}`);
  for (const token of ["request.method !== 'POST'", "request.headers.get('Origin')", "lm_consent=analytics", 'ANALYTICS_EVENT_NAMES', 'visitor_id', 'session_id']) if (!worker.includes(token)) errors.push(`analytics endpoint missing security check ${token}`);
  for (const column of ['visitor_id','session_id','event_name','locale','path','page_category','referrer_host','channel','depth','active_seconds','tool_name','contact_area']) if (!migration.includes(`${column} `)) errors.push(`analytics schema missing ${column}`);
  if (!worker.includes("body.locale === 'ca'")) errors.push('analytics Worker must accept Catalan locale events');
  if (!worker.includes('company_assessment_continue') || !analytics.includes('company_assessment_continue')) errors.push('company assessment continuation must be an aggregate analytics event only');
  if (!localeMigration.includes("CHECK (locale IN ('es', 'en', 'ca'))")) errors.push('analytics D1 upgrade must allow es/en/ca locales');
  if (!localeMigration.includes('INSERT INTO analytics_events_new') || !localeMigration.includes('FROM analytics_events;') || !localeMigration.includes('DROP TABLE analytics_events;')) errors.push('analytics locale migration must preserve existing rows while rebuilding the CHECK constraint');
  for (const indexName of ['idx_analytics_created_at','idx_analytics_event_created','idx_analytics_path_created','idx_analytics_session_created','idx_analytics_category_created']) if (!localeMigration.includes(indexName)) errors.push(`analytics locale migration must recreate ${indexName}`);
  for (const forbidden of [/\bname\s+TEXT/i,/\bemail\s+TEXT/i,/\bphone\s+TEXT/i,/\bmessage\s+TEXT/i,/\bip_address\b/i,/\buser_agent\b/i,/\bfull_referrer\b/i,/\bquery_string\b/i]) if (forbidden.test(migration)) errors.push(`analytics schema must not contain PII field ${forbidden}`);
  if (!worker.includes("DELETE FROM analytics_events WHERE datetime(created_at) < datetime('now', ?)") || !worker.includes('async scheduled')) errors.push('analytics 90-day scheduled retention missing');
  const scheduledBody = worker.split('async scheduled')[1] || '';
  if (/DELETE FROM consultations|DELETE FROM consultation_pipeline/i.test(scheduledBody)) errors.push('contact records must not be deleted automatically');
  for (const token of ['verifyCloudflareAccess','Cf-Access-Jwt-Assertion','crypto.subtle.verify','CF_ACCESS_TEAM_DOMAIN','CF_ACCESS_AUD','ACCESS_ALLOWED_EMAILS','private, no-store, max-age=0','X-Robots-Tag']) if (!worker.includes(token)) errors.push(`dashboard Access guard missing ${token}`);
  for (const token of ['/gestion-captacion/api/dashboard','/gestion-captacion/api/pipeline','/gestion-captacion/api/delete-lead','not_accepted','referred','spam','landing_pages','journeys','Origin']) if (!worker.includes(token)) errors.push(`dashboard API missing ${token}`);
  for (const token of ['lopezmarquez-consultas-staging','f2a4e291-9dc3-4cfa-bb26-91de4b36645f','STAGING_MODE','TURNSTILE_TEST_MODE','TURNSTILE_SECRET_KEY']) if (!staging.includes(token)) errors.push(`staging configuration missing ${token}`);
  if (staging.includes('a4901a59-32b5-499d-a1d4-142c28d023de')) errors.push('staging must not be bound to production D1');
  if (staging.includes('send_email') || staging.includes('RESEND_API_KEY')) errors.push('staging must not send real customer emails');
  if (!production.includes('lopezmarquezabogados.cloudflareaccess.com') || !production.includes('1fe10cec58fa156058be219331a1de474caca364f712c9f4614eba402f645255') || !production.includes('itciardavid@gmail.com')) errors.push('production Cloudflare Access allowlist/AUD vars missing');
  if (!dashboard.includes('data-dashboard-root') || !dashboard.includes('/gestion-captacion/api/dashboard')) errors.push('private dashboard frontend/API incomplete');
  if (!dashboard.includes('not_accepted') || !dashboard.includes('spam') || !dashboard.includes('qualified')) errors.push('dashboard pipeline controls incomplete');
  if (!dashboard.includes('noindex={true}')) errors.push('dashboard must be noindex');
  if (!analytics.includes("localStorage.removeItem('lm_visitor')") || !analytics.includes("sessionStorage.removeItem('lm_session')")) errors.push('withdrawing analytics consent must clear local visitor/session identifiers');
  if (!analytics.includes('formData') && !analytics.includes('new FormData')) {
    // Expected: analytics has no access to form fields.
  } else errors.push('analytics must never read FormData or form fields');
  if (layout.includes('window.zaraz.track')) warnings.push('Zaraz is not used by first-party analytics; make sure no legacy script depends on it.');
}
console.log(`Analytics QA errors: ${errors.length}`);
console.log(`Analytics QA warnings: ${warnings.length}`);
for (const error of errors) console.error(`ERROR ${error}`);
for (const warning of warnings) console.warn(`WARN ${warning}`);
if (errors.length) process.exit(1);
