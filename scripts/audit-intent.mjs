import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const pagesRoot = path.join(root, 'src', 'pages');
const siteFile = path.join(root, 'src', 'lib', 'site.ts');
const errors = [];
const warnings = [];

const read = (file) => {
  const absolute = path.isAbsolute(file) ? file : path.join(root, file);
  return fs.readFileSync(absolute, 'utf8');
};

const walk = (dir) => {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
};

const astroFiles = walk(pagesRoot).filter((file) => file.endsWith('.astro') && !file.includes(`${path.sep}ca${path.sep}`));
const routeForFile = (file) => {
  const rel = path.relative(pagesRoot, file).replaceAll(path.sep, '/');
  if (rel === 'index.astro') return '/';
  return `/${rel.replace(/\/index\.astro$/, '').replace(/\.astro$/, '')}`;
};
const routeExists = (route) => {
  if (route === '/') return fs.existsSync(path.join(pagesRoot, 'index.astro'));
  const direct = path.join(pagesRoot, route.slice(1) + '.astro');
  const index = path.join(pagesRoot, route.slice(1), 'index.astro');
  return fs.existsSync(direct) || fs.existsSync(index);
};

for (const file of astroFiles) {
  const source = read(file);
  const rel = path.relative(root, file).replaceAll(path.sep, '/');
  const route = routeForFile(file);
  if (!source.includes('<Layout')) warnings.push(`${rel}: no <Layout> usage detected`);
  if (route.startsWith('/en/') && /href=["']\/(laboral|extranjeria|empresas|recursos|contacto|sobre-nosotros)(?:["'])/.test(source)) {
    warnings.push(`${route}: hard-coded Spanish internal link detected; check locale parity`);
  }
}

const site = read(siteFile);
const catalanTemplate = read('src/components/CatalanPage.astro');
const catalanPages = JSON.parse(read('src/data/catalanPages.json'));
if (catalanPages.length !== 43 || !catalanTemplate.includes('import Layout') || !catalanTemplate.includes('<h1>{page.title}</h1>')) errors.push('Catalan route template must wrap all 43 content records in Layout with a single H1');
const mapMatch = site.match(/export const localizedPathMap: Record<string, string> = \{([\s\S]*?)\n\};/);
if (!mapMatch) errors.push('localizedPathMap could not be parsed');
else {
  const entries = [...mapMatch[1].matchAll(/['"]([^'"]+)['"]\s*:\s*['"]([^'"]+)['"]/g)].map((m) => [m[1], m[2]]);
  const map = new Map(entries);
  for (const [from, to] of entries) {
    if (map.get(to) !== from) errors.push(`localizedPathMap is not reciprocal: ${from} -> ${to}`);
    if (!routeExists(from)) errors.push(`localizedPathMap source route missing: ${from}`);
    if (!routeExists(to)) errors.push(`localizedPathMap target route missing: ${to}`);
  }
}

const indexMatch = site.match(/export const indexableRoutes = \[([\s\S]*?)\] as const;/);
if (indexMatch) {
  const routes = [...indexMatch[1].matchAll(/['"]([^'"]+)['"]/g)].map((m) => m[1]);
  for (const route of routes) if (!routeExists(route)) errors.push(`indexableRoutes route missing: ${route}`);
}

const commercialChecks = [
  ['/laboral', ['Abogado laboralista en Barcelona', '/contacto']],
  ['/extranjeria', ['Abogado de Extranjería en Barcelona', '/contacto']],
  ['/en/employment', ['Employment Lawyer in Barcelona', '/en/contact']],
  ['/en/immigration', ['Immigration lawyer in Barcelona', '/en/contact']],
  ['/laboral/incapacidad-permanente', ['incapacidad permanente']],
  ['/en/employment/permanent-disability', ['Permanent Disability Lawyer']],
  ['/laboral/incapacidad-temporal', ['incapacidad temporal']],
  ['/laboral/jubilacion-pensiones', ['jubilación y pensiones', '/laboral/jubilacion-anticipada']],
  ['/laboral/jubilacion-anticipada', ['jubilación anticipada', '/contacto']],
  ['/laboral/reclamacion-pension', ['reclamación de una pensión', '/contacto']],
  ['/en/employment/retirement-pensions', ['Spanish retirement pensions', '/en/employment/early-retirement']],
  ['/en/employment/early-retirement', ['early retirement', '/en/contact']],
  ['/en/employment/pension-claims', ['pension claims', '/en/contact']],
  ['/en/employment/temporary-sickness-leave', ['temporary sickness leave']],
  ['/recursos/incapacidad-permanente-ley-2025', ['incapacidad permanente']],
  ['/en/resources/permanent-disability-employment-2025', ['permanent disability']],
];

for (const [route, needles] of commercialChecks) {
  const file = astroFiles.find((candidate) => routeForFile(candidate) === route);
  if (!file) { errors.push(`Intent route missing from source tree: ${route}`); continue; }
  const body = read(file).toLowerCase();
  for (const needle of needles) {
    if (!body.includes(String(needle).toLowerCase())) warnings.push(`${route}: expected intent/CTA phrase not found: ${needle}`);
  }
  const hasContact = body.includes('/contacto') || body.includes('/en/contact') || body.includes('site.emailHref') || body.includes('site.whatsapp');
  if (!hasContact) warnings.push(`${route}: no obvious contact path detected`);
}

const retirementMain = read(path.join(root, 'src/pages/laboral/jubilacion-pensiones.astro'));
const retirementEarly = read(path.join(root, 'src/pages/laboral/jubilacion-anticipada.astro'));
const retirementClaims = read(path.join(root, 'src/pages/laboral/reclamacion-pension.astro'));
const retirementMainEn = read(path.join(root, 'src/pages/en/employment/retirement-pensions.astro'));
const retirementEarlyEn = read(path.join(root, 'src/pages/en/employment/early-retirement.astro'));
const retirementClaimsEn = read(path.join(root, 'src/pages/en/employment/pension-claims.astro'));
const indexableRouteSource = read(path.join(root, 'src/lib/site.ts'));
const requiredRetirementIndexableRoutes = ['/laboral/jubilacion-pensiones', '/laboral/jubilacion-anticipada', '/laboral/reclamacion-pension', '/en/employment/retirement-pensions', '/en/employment/early-retirement', '/en/employment/pension-claims'];
for (const route of requiredRetirementIndexableRoutes) if (!indexableRouteSource.includes(`'${route}'`)) errors.push(`Retirement route missing from indexableRoutes: ${route}`);
const caManifest = JSON.parse(read(path.join(root, 'src/data/catalanPages.json')));
const caRetirement = caManifest.filter((page) => page.path.startsWith('/ca/dret-laboral/jubilacio-') || page.path === '/ca/dret-laboral/reclamacions-pensions');
for (const [label, body] of [
  ['ES retirement 2026 base formula', retirementMain],
  ['ES pension claims 2026 base formula', retirementClaims],
  ['EN retirement 2026 base formula', retirementMainEn],
  ['EN pension claims 2026 base formula', retirementClaimsEn]
]) if (!body.includes('302') || !/352[.,]33/.test(body) || !body.includes('304')) errors.push(`${label}: transitional calculation details missing`);
for (const [label, body, minimumYears] of [
  ['ES voluntary early-retirement recent contribution window', retirementEarly, '35'],
  ['EN voluntary early-retirement recent contribution window', retirementEarlyEn, '35'],
  ['ES involuntary early-retirement recent contribution window', retirementEarly, '33'],
  ['EN involuntary early-retirement recent contribution window', retirementEarlyEn, '33']
]) {
  const contributionYears = body.includes(`${minimumYears} years`) || body.includes(`${minimumYears} años`);
  const recentWindow = /(?:al menos 2 deben estar|2 años.{0,120}15 años|at least 2 years must fall|2 years.{0,120}15 years|2 han d’estar.{0,240}15 anys)/i.test(body);
  if (!contributionYears || !recentWindow) errors.push(`${label}: the ${minimumYears}-year threshold and recent 2-of-15-year condition must both be stated`);
}
for (const page of caRetirement) {
  if (page.path.endsWith('jubilacio-pensions') || page.path.endsWith('reclamacions-pensions')) {
    if (!page.bodyHtml.includes('302') || !page.bodyHtml.includes('304') || !page.bodyHtml.includes('352,33')) errors.push(`${page.path}: Catalan 2026 contribution-base formula missing`);
  }
  if (page.path.endsWith('jubilacio-anticipada')) {
    const voluntary = page.bodyHtml.match(/35 anys[^<]*/i)?.[0] ?? '';
    const involuntary = page.bodyHtml.match(/33 anys[^<]*/i)?.[0] ?? '';
    if (!/almenys 2.{0,100}15 anys/i.test(voluntary) || !/almenys 2.{0,100}15 anys/i.test(involuntary)) errors.push(`${page.path}: both early-retirement routes must state the 2-of-15-year contribution test`);
  }
}
if (caRetirement.length !== 3) errors.push(`Expected 3 new Catalan retirement routes, found ${caRetirement.length}`);
const caRetirementMain = caRetirement.find((page) => page.path.endsWith('jubilacio-pensions'));
if (!retirementMain.includes('RETA') || !retirementMainEn.includes('RETA') || !caRetirementMain?.bodyHtml.includes('RETA')) errors.push('Retirement hub must address self-employed and mixed-regime contribution histories in all three languages.');

const layoutFile = path.join(root, 'src', 'layouts', 'Layout.astro');
const layoutSource = read(layoutFile);
if (layoutSource.includes('hreflang=\"x-default\" href={site.url}')) errors.push('x-default still points every localized page to the Spanish home page');
if (layoutSource.includes('href=\"/brand/logo.svg\"')) warnings.push('structured/header logo path still references the SVG in a selector check; visual logo is expected to use the official black-background lockup');

const labourHub = path.join(pagesRoot, 'laboral', 'index.astro');
if (fs.existsSync(labourHub) && read(labourHub).includes('href=\"/laboral/asesoramiento-empresas\"')) warnings.push('/laboral still links to duplicate business-employment advice route');

const requiredFiles = [
  'src/pages/laboral/incapacidad-temporal.astro',
  'src/pages/laboral/incapacidad-permanente.astro',
  'src/pages/recursos/incapacidad-permanente-ley-2025.astro',
  'src/pages/en/employment/temporary-sickness-leave.astro',
  'src/pages/en/employment/permanent-disability.astro',
  'src/pages/en/resources/permanent-disability-employment-2025.astro',
  'public/brand/logo.svg',
];
for (const rel of requiredFiles) if (!fs.existsSync(path.join(root, rel))) errors.push(`Required asset/page missing: ${rel}`);

if (errors.length) {
  console.error(`Intent audit FAILED: ${errors.length} error(s), ${warnings.length} warning(s)`);
  errors.forEach((item) => console.error(`ERROR: ${item}`));
  warnings.forEach((item) => console.warn(`WARN: ${item}`));
  process.exit(1);
}
console.log(`Intent audit OK: ${astroFiles.length} source Astro pages + ${catalanPages.length} Catalan records; localized routes reciprocal, indexable routes resolvable, commercial intent checks present.`);
if (warnings.length) warnings.forEach((item) => console.warn(`WARN: ${item}`));
