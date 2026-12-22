import fs from 'node:fs';
import assert from 'node:assert/strict';

const layout = fs.readFileSync('src/layouts/Layout.astro', 'utf8');
const home = fs.readFileSync('src/pages/index.astro', 'utf8');
const css = fs.readFileSync('src/styles/global.css', 'utf8');
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));

for (const [route, label] of [
  ['/ca/dret-laboral/jubilacio-pensions', 'Jubilació'],
  ['/en/employment/retirement-pensions', 'Retirement'],
  ['/laboral/jubilacion-pensiones', 'Jubilación']
]) {
  assert.ok(layout.includes(route), 'Missing nav route: ' + route);
  assert.ok(layout.includes('>' + label + '</a>'), 'Missing nav label: ' + label);
}
assert.ok(layout.includes("language.code === 'CA' ? 'Català' : language.code"), 'Català must be visible in the language selector');
assert.ok(home.includes('id="retirement-home-title"'), 'Homepage retirement panel is missing');
assert.ok(home.includes('href="/laboral/simulador-jubilacion"'), 'Homepage simulator link is missing');
assert.ok(home.includes('retirement-home-disclaimer'), 'Homepage disclaimer is missing');
assert.ok(css.includes('/* NAV-CATALAN-RETIREMENT-HOME v1 */'), 'Homepage panel styles are missing');
assert.ok(pkg.scripts.audit.includes('npm run audit:nav-retirement'), 'Audit is not registered in npm run audit');
const simulatorPages = [
  ['src/pages/laboral/simulador-jubilacion.astro', 'Spanish simulator source'],
  ['src/pages/ca/dret-laboral/simulador-jubilacio.astro', 'Catalan simulator source'],
];
for (const [file, label] of simulatorPages) {
  assert.ok(fs.existsSync(file), label + ' is missing');
}
const spanishSimulator = fs.readFileSync('src/pages/laboral/simulador-jubilacion.astro', 'utf8');
const catalanSimulator = fs.readFileSync('src/pages/ca/dret-laboral/simulador-jubilacio.astro', 'utf8');
const englishService = fs.readFileSync('src/pages/en/employment/retirement-pensions.astro', 'utf8');
assert.ok(spanishSimulator.includes('RetirementChecker'), 'Spanish simulator integration is missing');
assert.ok(catalanSimulator.includes('RetirementChecker'), 'Catalan simulator integration is missing');
assert.ok(englishService.includes('href="/en/employment/retirement-checker"'), 'English service page must retain its separate simulator link');
for (const route of [
  '/ca/dret-laboral/simulador-jubilacio',
  '/en/employment/retirement-checker',
  '/laboral/simulador-jubilacion'
]) {
  assert.ok(!layout.includes(`href="${route}"`), 'Simulator must not be a primary menu destination: ' + route);
}
console.log('Navigation / Catalan selector / retirement homepage audit: OK');
