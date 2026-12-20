import { readFileSync } from 'node:fs';

const smoke = readFileSync(new URL('./smoke-contact-staging.mjs', import.meta.url), 'utf8');
const cleanup = readFileSync(new URL('./cleanup-failed-staging-smoke.mjs', import.meta.url), 'utf8');
const deploy = readFileSync(new URL('./deploy-staging-safe.mjs', import.meta.url), 'utf8');

const expectedEmailsDeclaration = smoke.indexOf('const expectedEmails = new Set(created.map((item) => item.email));');
const matchingRowsDeclaration = smoke.indexOf('let matchingRows = [];');
const cleanupUse = smoke.indexOf('!expectedEmails.has(String(row.email))', expectedEmailsDeclaration + 1);
if (expectedEmailsDeclaration < 0 || matchingRowsDeclaration < 0 || expectedEmailsDeclaration < matchingRowsDeclaration || cleanupUse < 0) {
  throw new Error('Smoke staging audit: expectedEmails must be declared in the cleanup scope before identity validation.');
}
if (!smoke.includes('firstTouchPath: testCase.firstTouchPath')
  || !smoke.includes('source_path, first_touch_path FROM consultations')
  || !smoke.includes('Attribution mismatch')
  || !smoke.includes("firstTouchPath: ''")
  || !smoke.includes('const jsonStart = stdout.indexOf(\'[\')')
  || !deploy.includes('0006_add_first_touch_path.sql')
  || !deploy.includes('verifiedCount !== REQUIRED_MIGRATIONS.length')) {
  throw new Error('Staging smoke audit: contact attribution assertions or migration 0006 staging guard is missing.');
}
if (!cleanup.includes("const DATABASE = 'lopezmarquez-consultas-staging';")
  || !cleanup.includes("const CONFIG = 'wrangler.staging.jsonc';")
  || !cleanup.includes('LIMPIAR-PRUEBAS-STAGING-20261218')
  || !cleanup.includes("event_name='page_view' AND locale='ca' AND path='/ca/'")) {
  throw new Error('Smoke staging audit: recovery cleanup is missing a staging-only guard or test-event identity check.');
}
if (/lopezmarquez-consultas['"\s,]/.test(cleanup)) {
  throw new Error('Smoke staging audit: recovery cleanup contains a production D1 database reference.');
}
console.log('Staging smoke cleanup audit: OK (expectedEmails scope, staging-only recovery guards and exact test fixtures).');
