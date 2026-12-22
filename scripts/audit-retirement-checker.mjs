import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(new URL('../', import.meta.url).pathname);
const read = (file) => readFileSync(resolve(root, file), 'utf8');
const errors = [];

for (const file of [
  'src/components/RetirementChecker.astro',
  'public/retirement-checker.js',
  'public/retirement-engine.js',
  'public/retirement-history.js',
  'public/retirement-rules.js',
  'src/pages/laboral/simulador-jubilacion.astro',
  'src/pages/en/employment/retirement-checker.astro',
  'src/pages/ca/dret-laboral/simulador-jubilacio.astro',
  'scripts/audit-retirement-engine.mjs'
]) {
  if (!existsSync(resolve(root, file))) errors.push(`Missing file: ${file}`);
}

const component = read('src/components/RetirementChecker.astro');
const script = read('public/retirement-checker.js');
const rules = read('public/retirement-rules.js');
const site = read('src/lib/site.ts');
const hub = read('src/pages/laboral/jubilacion-pensiones.astro');
const laborIndex = read('src/pages/laboral/index.astro');
const caPage = read('src/pages/ca/dret-laboral/simulador-jubilacio.astro');

if (!component.includes('data-locale={locale}') || !component.includes('ca: {') || !component.includes('en: {')) errors.push('Component: language-specific variants missing.');
if (!component.includes('name="militaryServiceMonths"') || !component.includes('name="qualifyingCauseType"')) errors.push('Component: early-retirement service-credit and Article 207 cause inputs missing.');
if (!component.includes('name="minimumAtOrdinaryAge"')) errors.push('Component: deferred-retirement minimum-period confirmation missing.');
if (!component.includes('name="ordinaryQualificationDate"')) errors.push('Component: deferred-retirement qualification date input missing.');
if (!component.includes('name="recentBaseIncreasesReviewed"')) errors.push('Component: Article 209.2–4 base-increase review confirmation missing.');
if (!component.includes('id="retirement-advanced-form"')) errors.push('Component: advanced form missing.');
if (!component.includes('id="rc-rules-version"')) errors.push('Component: rules version must be visible in every result.');
if (!script.includes("setText('rc-rules-version'")) errors.push('Client script: active legal-rules version is not shown in result.');
if (!component.includes('retirement-checker.js')) errors.push('Component: module script not included.');
if (!script.includes("from '/retirement-engine.js'")) errors.push('Client script: calculation engine import missing.');
if (!script.includes("from '/retirement-history.js'")) errors.push('Client script: contribution-history diagnosis module missing.');
if (!script.includes("from '/retirement-ipc.js'")) errors.push('Client script: official INE IPC snapshot validator missing.');
if (!script.includes("from '/retirement-gaps.js'")) errors.push('Client script: official annual minimum-base validator missing.');
if (!existsSync(resolve(root, 'public/data/ss-minimum-bases-annual-floor.json'))) errors.push('Official annual minimum-base floor dataset missing.');
if (!read('public/retirement-gaps.js').includes('annual-lowest-minimum-floor')) errors.push('Gap module must explicitly identify the annual lower-bound precision.');
if (!script.includes("fetch('/data/ine-ipc-monthly.json'")) errors.push('Client script: same-origin official IPC snapshot is not loaded.');
if (!script.includes("fetch('/data/ss-minimum-bases-annual-floor.json'")) errors.push('Client script: same-origin official annual minimum-base reference is not loaded.');
if (!component.includes('id="rc-minimum-base-source-status"')) errors.push('Component: annual minimum-base source and precision status missing.');
if (!component.includes('id="rc-gap-provenance"')) errors.push('Component: provisional annual-floor provenance disclosure missing.');
if (!script.includes('inspectBaseHistory(baseHistory')) errors.push('Client script: monthly-history diagnosis is not called.');
if (!component.includes('id="rc-history-diagnostics"')) errors.push('Component: accessible monthly-history diagnosis panel missing.');
if (!component.includes('id="rc-provisional-note"')) errors.push('Component: explicit provisional amount disclosure for unverified CPI factors missing.');
if (!script.includes("provisionalNote.hidden = !calculation.pension.provisional")) errors.push('Client script: provisional CPI provenance disclosure is not controlled by the engine result.');
if (!script.includes('parseBaseCsv') || !script.includes('createBaseCsvTemplate')) errors.push('Client script: CSV support missing.');
if (!script.includes("recentBaseIncreasesReviewed: checked('recentBaseIncreasesReviewed')")) errors.push('Client script: base-increase review flag not passed to engine.');
if (!script.includes("ordinaryQualificationDate: String(value('ordinaryQualificationDate') || '')")) errors.push('Client script: deferred-retirement qualification date not passed to engine.');
if (!read('public/retirement-engine.js').includes('La simulación proyecta cotización continua')) errors.push('Engine: future contribution projection warning missing.');
if (!read('public/retirement-engine.js').includes('No se muestra una cuantía mensual hasta confirmar la revisión')) errors.push('Engine: Article 209.2–4 economic amount guard missing.');
if (!read('public/retirement-engine.js').includes("'user-supplied-unverified'")) errors.push('Engine: user-supplied CPI-factor provenance is not recorded.');
if (!read('public/retirement-engine.js').includes("pension.provisional = true")) errors.push('Engine: unverified CPI-based amounts are not marked provisional.');
const fetchCalls = [...script.matchAll(/fetch\s*\(([^)]*)\)/g)].map((match) => match[1]);
if (fetchCalls.some((args) => !(args.includes("'/data/ine-ipc-monthly.json'") || args.includes("'/data/ss-minimum-bases-annual-floor.json'")) || /method\s*:\s*['\"]POST|body\s*:/.test(args))) errors.push('Client script: network access is restricted to same-origin GETs of public INE/Social Security statistical snapshots.');
if (/navigator\.sendBeacon|XMLHttpRequest/.test(script)) errors.push('Client script: personal data must not be sent over the network.');
if (!rules.includes("version: '2026-12-17.10'")) errors.push('Rules version mismatch.');
if (!rules.includes('2027: { windowMonths: 308, selectedMonths: 304, divisor: 354.67 }')) errors.push('2027 regulatory-base rule missing.');
if (!rules.includes('through2040: { firstYear: 2026, lastYear: 2040, windowMonths: 300, months: 300, divisor: 350')) errors.push('Rules: the statutory alternative 300/350 calculation through 2040 is missing.');
if (!rules.includes('delayedAndFlexible2026')) errors.push('Rules: Royal Decree 416/2026 source is missing.');
if (!site.includes("'/laboral/simulador-jubilacion': '/en/employment/retirement-checker'")) errors.push('Spanish/English route map missing.');
if (!site.includes("'/en/employment/retirement-checker': '/laboral/simulador-jubilacion'")) errors.push('English/Spanish route map missing.');
if (site.includes('"/laboral/simulador-jubilacion": "/ca/dret-laboral/simulador-jubilacio"')) errors.push('Catalan simulator draft must remain outside the approved Catalan SEO path map while noindex is active.');
if (!caPage.includes('noindex={true}')) errors.push('Catalan simulator draft must remain noindex until formal translation/legal approval.');
for (const [label, page] of [['Spanish', read('src/pages/laboral/simulador-jubilacion.astro')], ['English', read('src/pages/en/employment/retirement-checker.astro')], ['Catalan', caPage]]) {
  if (!page.includes('2026-12-17.10')) errors.push(`${label} simulator page footer has an outdated legal-rules version.`);
}
const indexable = site.slice(site.indexOf('export const indexableRoutes'), site.indexOf('export const catalanPathMap'));
if (!indexable.includes("'/laboral/simulador-jubilacion'") || !indexable.includes("'/en/employment/retirement-checker'")) errors.push('Spanish/English simulator routes missing from indexableRoutes.');
const spanishSimulatorPage = read('src/pages/laboral/simulador-jubilacion.astro');
const englishHub = read('src/pages/en/employment/retirement-pensions.astro');
const englishSimulatorPage = read('src/pages/en/employment/retirement-checker.astro');
if (hub.includes('import RetirementChecker') || hub.includes('<RetirementChecker lang="es" />')) errors.push('Spanish pension service page must not embed the advanced checker.');
if (!hub.includes('href="/laboral/simulador-jubilacion"') || !hub.includes('retirement_simulator_open')) errors.push('Spanish pension service page must link to the separate advanced simulator.');
if (!spanishSimulatorPage.includes('<RetirementChecker lang="es" />')) errors.push('Spanish advanced simulator page must embed the checker.');
if (englishHub.includes('import RetirementChecker') || englishHub.includes('<RetirementChecker lang="en" />')) errors.push('English pension service page must not embed the advanced checker.');
if (!englishHub.includes('href="/en/employment/retirement-checker"') || !englishHub.includes('retirement_simulator_open')) errors.push('English pension service page must link to the separate advanced simulator.');
if (!englishSimulatorPage.includes('<RetirementChecker lang="en" />')) errors.push('English advanced simulator page must embed the checker.');
if (!/En 2026 se comparan dos fórmulas(?: transitorias)?: la anterior/.test(hub) || !/2040/.test(hub) || !/2041/.test(hub) || !/2042/.test(hub) || !/2043/.test(hub)) errors.push('Spanish pension hub must explain the legally required alternative base-regulatory calculation through 2040 and 2041–2043 transitions.');
if (!laborIndex.includes('/laboral/simulador-jubilacion')) errors.push('Spanish employment hub entry point missing.');

if (errors.length) {
  console.error(`Retirement checker audit: ${errors.length} error(s)`);
  for (const error of errors) console.error(`ERROR ${error}`);
  process.exit(1);
}
console.log('Retirement checker audit: OK (ES/EN/CA routes, privacy boundary, CSV and advanced engine integration).');
