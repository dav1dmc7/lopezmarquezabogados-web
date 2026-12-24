import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const root = process.cwd();
const read = (file) => readFileSync(resolve(root, file), 'utf8');
const errors = [];
const requireText = (file, needle, label = needle) => {
  if (!read(file).includes(needle)) errors.push(`${file}: missing ${label}`);
};

for (const [file, route, label] of [
  ['src/pages/index.astro', '/laboral/indemnizacion-despido', 'Spanish homepage calculator entry'],
  ['src/pages/en/index.astro', '/en/employment-severance', 'English homepage calculator entry'],
  ['src/pages/ca/index.astro', '/ca/dret-laboral/indemnitzacio-acomiadament', 'Catalan homepage calculator entry'],
  ['src/pages/laboral/index.astro', '/laboral/indemnizacion-despido', 'Spanish employment overview calculator entry'],
  ['src/pages/en/employment/index.astro', '/en/employment-severance', 'English employment overview calculator entry']
]) requireText(file, route, label);

const esDismissal = read('src/pages/laboral/despidos.astro');
if (!esDismissal.includes('secondaryHref="/laboral/indemnizacion-despido"')) errors.push('Spanish dismissal detail page lacks a direct calculator CTA.');
const enDismissal = read('src/pages/en/employment-dismissal.astro');
if (!enDismissal.includes('secondaryHref="/en/employment-severance"')) errors.push('English dismissal detail page lacks a direct calculator CTA.');

const catalanPages = JSON.parse(read('src/data/catalanPages.json'));
for (const route of ['/ca/dret-laboral', '/ca/dret-laboral/acomiadaments']) {
  const page = catalanPages.find((entry) => entry.path === route);
  if (!page) errors.push(`Catalan page record missing: ${route}`);
  else if (!page.bodyHtml.includes('/ca/dret-laboral/indemnitzacio-acomiadament')) errors.push(`${route}: no direct link to the Catalan compensation calculator`);
}

const caHome = read('src/pages/ca/index.astro');
if (!caHome.includes('hero hero-home') || !caHome.includes('hero-panel-premium') || caHome.includes('CatalanPage')) {
  errors.push('Catalan homepage must use its dedicated hero-home composition, not the generic CatalanPage template.');
}
if (caHome.includes('/ca/dret-laboral/simulador-jubilacio')) {
  errors.push('Catalan homepage must not promote the retirement simulator while its separate release status remains noindex.');
}
const caRetirementDraft = read('src/pages/ca/dret-laboral/simulador-jubilacio.astro');
if (!caRetirementDraft.includes('<Layout noindex={true}')) {
  errors.push('Catalan retirement simulator must remain explicitly noindex.');
}

const calculator = read('src/components/IndemnizacionCalculator.astro');
for (const needle of ['id="calc-inicio"', 'id="calc-fin"', 'id="calc-fin-future-note"', 'id="calculadora-future-notice"', 'calculator-context-nav']) {
  if (!calculator.includes(needle)) errors.push(`Calculator component missing ${needle}`);
}
const calculatorJs = read('public/indemnizacion-calculator.js');
for (const needle of ['startInput.max = today', 'endInput.min = startInput.value', 'futureStart', 'futureTermination', 'futureResultNote']) {
  if (!calculatorJs.includes(needle)) errors.push(`Calculator browser validation missing ${needle}`);
}
const engine = read('public/indemnizacion-calculation.mjs');
if (!engine.includes('Employment start date cannot be in the future')) errors.push('Calculation engine does not reject a future employment start date.');
if (!engine.includes('referenceDate = localTodayDate()')) errors.push('Calculation engine must use a dynamic local-date reference by default.');
if (!existsSync(resolve(root, 'scripts/qa-multilingual-comprehensive.py'))) errors.push('Comprehensive Playwright navigation/date QA script is missing.');

if (errors.length) {
  console.error('Calculator and multilingual journey audit: FAIL');
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}
console.log('Calculator and multilingual journey audit: OK (ES/EN/CA entry points, future-date guards, planned-termination notice and dedicated Catalan homepage).');
