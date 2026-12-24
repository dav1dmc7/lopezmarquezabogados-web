import fs from 'node:fs';

const home = fs.readFileSync('src/pages/ca/index.astro', 'utf8');
const catalog = JSON.parse(fs.readFileSync('src/data/catalanPages.json', 'utf8'));
const labor = catalog.find((page) => page.path === '/ca/dret-laboral');
const failures = [];
const requireText = (condition, message) => { if (!condition) failures.push(message); };

requireText(home.includes('Advocats laboralistes a Barcelona.'), 'Catalan homepage must use the aligned lawyer/service headline.');
requireText(home.includes('per a persones i empreses'), 'Catalan homepage must identify individuals and businesses.');
requireText(home.includes('Tinc una incapacitat o una pensió per revisar'), 'Hero must include the disability/pension journey.');
requireText(home.includes('href={calculatorHref}'), 'Homepage must retain a direct severance-calculator entry.');
requireText((home.match(/<section\b/g) || []).length === 9, 'Homepage must contain the nine planned commercial sections.');
requireText(home.includes('retirement-home-section'), 'Homepage must include the retirement/pensions information panel.');
requireText(home.includes('Abast de l’encàrrec'), 'Homepage must explain the scope of engagement.');
requireText(!home.includes('/ca/dret-laboral/simulador-jubilacio'), 'Homepage must not promote the Catalan retirement simulator while its review gate is pending.');
requireText(!home.includes('Eina orientativa</span><h2>Calcula una primera estimació'), 'Homepage must not repeat the standalone calculator section.');
requireText(Boolean(labor), 'Catalan employment overview record must exist.');
requireText(Boolean(labor?.bodyHtml?.includes('href="/ca/dret-laboral/indemnitzacio-acomiadament">Calcular una estimació</a>')), 'The employment overview must link the indemnity journey directly to the calculator.');
requireText(!labor?.bodyHtml?.includes('href="/ca/recursos">Veure què cal revisar</a>'), 'The employment overview must not send the indemnity journey to generic resources.');

if (failures.length) {
  console.error('Catalan homepage parity audit failed:');
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}
console.log('Catalan homepage parity audit: OK (9 sections, equivalent commercial hierarchy, calculator access, no retirement-simulator promotion).');
