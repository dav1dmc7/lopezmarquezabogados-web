import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';

const root = process.cwd();
const holdPath = `${root}/docs/release-hold-hashes.json`;
const holds = JSON.parse(readFileSync(holdPath, 'utf8'));
const errors = [];

function digest(value) {
  return createHash('sha256').update(value).digest('hex');
}

for (const [file, expected] of Object.entries(holds.files)) {
  if (!existsSync(`${root}/${file}`)) {
    errors.push(`Held file is missing: ${file}`);
    continue;
  }
  const actual = digest(readFileSync(`${root}/${file}`));
  if (actual !== expected) errors.push(`Held file changed without privacy/data review: ${file}`);
}

const catalan = JSON.parse(readFileSync(`${root}/src/data/catalanPages.json`, 'utf8'));
for (const [route, expected] of Object.entries(holds.catalanRecords)) {
  const record = catalan.find((item) => item.path === route);
  if (!record) errors.push(`Held Catalan legal route is missing: ${route}`);
  else if (digest(JSON.stringify(record)) !== expected) errors.push(`Held Catalan legal route changed without review: ${route}`);
}

const layout = readFileSync(`${root}/src/layouts/Layout.astro`, 'utf8');
const analytics = readFileSync(`${root}/public/analytics.js`, 'utf8');
const worker = readFileSync(`${root}/worker.ts`, 'utf8');
if (existsSync(`${root}/public/lead-attribution.js`)) errors.push('Lead-attribution script must remain outside this independent release.');
if (/lead-attribution\.js|firstTouchPath|first_touch_path/.test(layout + worker)) errors.push('A first-touch attribution feature is present in the independent release.');
if (/company_assessment_continue/.test(analytics)) errors.push('Analytics event schema changed in the independent release.');
if (/gtag\(|googletagmanager\.com|google-analytics\.com/.test(layout)) errors.push('A new third-party analytics tag is present in the independent release.');

console.log(`Independent release: ${errors.length ? 'BLOCKED' : 'READY'}`);
console.log(`Protected provider, contact, analytics and legal sources: ${Object.keys(holds.files).length + Object.keys(holds.catalanRecords).length} checks`);
for (const error of errors) console.error(`BLOCKER ${error}`);
if (errors.length) process.exitCode = 1;
