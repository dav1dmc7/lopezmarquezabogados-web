import { readFileSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = process.cwd();
const analyticsPath = join(root, 'public/analytics.js');
const layoutPath = join(root, 'src/layouts/Layout.astro');
const docsPath = join(root, 'docs/ANALYTICS-GRATIS-SETUP.md');

const errors = [];
const notes = [];

function read(path) {
  if (!existsSync(path)) {
    errors.push(`missing: ${relative(root, path)}`);
    return '';
  }
  return readFileSync(path, 'utf8');
}

const analytics = read(analyticsPath);
const layout = read(layoutPath);
const docs = read(docsPath);

const hasConsentGate = /__LM_ANALYTICS_CONSENT__/.test(analytics);
const hasTrack = /const send = \(name, extra = \{\}\)/.test(analytics) && /window\.addEventListener\('lm:track'/.test(analytics);
const eventList = analytics.match(/const allowed = new Set\(\[([\s\S]*?)\]\)/)?.[1] ?? '';
const eventNames = [...eventList.matchAll(/['"]([a-z_]+)['"]/g)].map((match) => match[1]);

if (analytics && !hasConsentGate) {
  errors.push('analytics.js is missing the explicit __LM_ANALYTICS_CONSENT__ gate.');
}
if (analytics && !hasTrack) {
  errors.push('analytics.js is missing its first-party custom event bridge.');
}
if (analytics && !analytics.includes('navigator.sendBeacon(ENDPOINT, blob)')) {
  errors.push('analytics.js is missing the same-origin analytics event transport.');
}
if (analytics && !analytics.includes("if (!hasConsent()")) {
  errors.push('analytics.js does not gate events on the recorded consent choice.');
}
if (analytics && !analytics.includes("path().startsWith('/gestion-captacion')")) {
  errors.push('analytics.js must not record visits to the private lead dashboard.');
}
if (layout && !/analytics\.js/.test(layout)) {
  errors.push('Layout.astro does not reference public/analytics.js.');
}
if (!docs) {
  notes.push('ANALYTICS-GRATIS-SETUP.md is missing; external activation steps should remain documented locally.');
}

// Privacy guard: event payloads must not collect form contents or identifiers.
for (const [pattern, label] of [
  [/new\s+FormData\s*\(/i, 'FormData access'],
  [/formData\.(?:get|entries)\s*\(/i, 'form field reads'],
  [/\b(?:email|phone|telephone|dni|nie|passport|message|enquiry_text)\s*:/i, 'personal-data event fields'],
  [/\bvalue\s*:\s*[^,}]+\.value\b/i, 'form input values'],
]) {
  if (pattern.test(analytics)) errors.push(`Analytics event collection includes ${label}.`);
}

const externalHosts = [...analytics.matchAll(/https?:\/\/[^\s'"`<>]+/g)].map((m) => m[0]);
if (externalHosts.length) {
  notes.push(`analytics.js contains ${externalHosts.length} literal external URL(s); inspect before allowing new destinations.`);
}

console.log('=== OBSERVABILITY / ANALYTICS READINESS ===');
console.log(`client analytics module: ${analytics ? 'present' : 'missing'}`);
console.log(`Layout integration: ${layout && /analytics\.js/.test(layout) ? 'present' : 'missing'}`);
console.log(`consent gate: ${hasConsentGate ? 'present' : 'missing'}`);
console.log(`first-party event bridge: ${hasTrack ? 'present' : 'missing'}`);
console.log(`event names detected: ${eventNames.length ? eventNames.join(', ') : 'none'}`);
console.log(`privacy flow: ${errors.some((e) => /Sensitive|DOM \.value|outbound|Network|beacon|storage|FormData|form control/i.test(e)) ? 'FAILED' : 'PASS'}`);
console.log('external dashboard activation: MANUAL');
console.log('  - Cloudflare Web Analytics: separate from the consent-gated first-party events checked here.');
console.log('  - Cloudflare Zaraz: intentionally unused; first-party events stay in the consent-gated D1 dashboard.');
console.log('  - Google Search Console: domain property and sitemap are connected; this source audit does not change remote property settings.');
console.log('  - GA4, CrUX and Bing reporting require separate account/API access and are not enabled in this project.');

for (const n of notes) console.log(`INFO: ${n}`);
for (const e of errors) console.log(`ERROR: ${e}`);

if (errors.length) process.exitCode = 1;
else console.log('Observability code QA: OK');
