import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = process.cwd();
const read = (p) => readFileSync(join(root, p), 'utf8');
const errors = [];
const warnings = [];
const site = read('src/lib/site.ts');
const layout = read('src/layouts/Layout.astro');
const calc = read('src/components/IndemnizacionCalculator.astro');
const calcJs = read('public/indemnizacion-calculator.js');
const calcRules = read('public/indemnizacion-calculation.mjs');
const triage = read('src/components/ExtranjeriaTriage.astro');
const triageJs = read('public/extranjeria-triage.js');
const company = read('src/components/CompanySelfAssessment.astro');
const contactForm = read('src/components/CatalanContactForm.astro');
const catalanPageComponent = read('src/components/CatalanPage.astro');
const analytics = read('public/analytics.js');
const worker = read('worker.ts');
const email = read('src/lib/email.ts');
const sitemap = read('src/pages/sitemap.xml.ts');
const redirects = read('public/_redirects');
const catalanPages = JSON.parse(read('src/data/catalanPages.json'));

function astroPages(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return astroPages(path);
    return path.endsWith('.astro') ? [path] : [];
  });
}

const pageRoot = join(root, 'src/pages');
const spanishRoutes = astroPages(pageRoot).filter((path) =>
  !path.includes(`${join('src/pages', 'en')}/`) &&
  !path.includes(`${join('src/pages', 'ca')}/`) &&
  !path.endsWith(`${join('src/pages', '404.astro')}`) &&
  !path.endsWith(`${join('src/pages', 'gestion-captacion.astro')}`)
);
const spanishRoutePaths = spanishRoutes.map((path) => {
  const rel = relative(pageRoot, path).replaceAll('\\', '/').replace(/\.astro$/, '');
  const route = `/${rel}`.replace(/\/index$/, '');
  return route === '/index' || route === '' ? '/' : route;
}).sort((a, b) => a === '/' ? -1 : b === '/' ? 1 : a.localeCompare(b, 'en'));

const mapMatch = site.match(/export const catalanPathMap[^=]*=\s*\{([\s\S]*?)\n\};/);
const pathMap = {};
if (mapMatch) {
  for (const match of mapMatch[1].matchAll(/["']([^"']+)["']\s*:\s*["']([^"']+)["']/g)) pathMap[match[1]] = match[2];
} else errors.push('Catalan route map is missing from src/lib/site.ts.');

const caPaths = catalanPages.map((page) => page.path);
const caSourcePaths = catalanPages.map((page) => page.sourcePath);
const caSet = new Set(caPaths);
const sourceSet = new Set(caSourcePaths);
if (catalanPages.length !== 44) errors.push(`Catalan content manifest must contain 44 pages; found ${catalanPages.length}.`);
if (caSet.size !== catalanPages.length) errors.push('Catalan content manifest contains duplicate paths.');
if (sourceSet.size !== catalanPages.length) errors.push('Catalan content manifest contains duplicate sourcePath values.');
if (Object.keys(pathMap).length !== catalanPages.length) errors.push(`Catalan path map has ${Object.keys(pathMap).length} entries; expected ${catalanPages.length}.`);
for (const page of catalanPages) {
  if (pathMap[page.sourcePath] !== page.path) errors.push(`Catalan route map mismatch for ${page.sourcePath}.`);
  if (!spanishRoutePaths.includes(page.sourcePath)) errors.push(`Catalan source route does not exist: ${page.sourcePath}.`);
  for (const field of ['title', 'seoTitle', 'description', 'lead', 'bodyHtml']) {
    if (typeof page[field] !== 'string' || !page[field].trim()) errors.push(`Catalan page ${page.path} is missing ${field}.`);
  }
  if (page.path !== '/ca/' && !page.path.startsWith('/ca/')) errors.push(`Catalan route is outside /ca/: ${page.path}.`);
}
const standaloneNoindexCatalanDrafts = new Map([
  ['/laboral/simulador-jubilacion', 'src/pages/ca/dret-laboral/simulador-jubilacio.astro']
]);
for (const route of spanishRoutePaths) {
  if (sourceSet.has(route)) continue;
  const draftFile = standaloneNoindexCatalanDrafts.get(route);
  if (!draftFile) {
    errors.push(`Catalan source content missing for Spanish route ${route}.`);
    continue;
  }
  if (!existsSync(join(root, draftFile)) || !read(draftFile).includes('<Layout noindex={true}')) {
    errors.push(`Standalone Catalan draft for ${route} must exist and remain explicitly noindex.`);
  }
}

const draftFiles = readdirSync(join(root, 'docs')).filter((name) => name.startsWith('traduccio-catala-esborrany-') && name.endsWith('.md'));
const draftPaths = draftFiles.flatMap((name) => [...read(`docs/${name}`).matchAll(/—\s+`(\/[^`]*)`/g)].map((match) => match[1]));
if (new Set(draftPaths).size !== draftPaths.length) errors.push('Catalan draft source documents contain duplicate source routes.');
if (draftFiles.length !== 8) warnings.push(`Expected 8 internal Catalan source documents, found ${draftFiles.length}.`);

const approval = JSON.parse(read('docs/release-approval.json'));
const catalanEnabled = process.env.PUBLIC_CATALAN_RELEASE_ENABLED === 'true';
const approvedRoutes = Array.isArray(approval.approvedSourceRoutes) ? new Set(approval.approvedSourceRoutes) : new Set();
if (catalanEnabled) {
  if (approval.catalanTranslationReviewed !== true || approval.catalanLegalReviewed !== true) errors.push('Catalan release flag is enabled but professional language/legal approvals are not recorded.');
  if (approvedRoutes.size !== catalanPages.length || caSourcePaths.some((path) => !approvedRoutes.has(path))) errors.push('Catalan release flag is enabled without all Catalan source routes in the approval manifest.');
} else {
  if (approval.catalanTranslationReviewed === true && approval.catalanLegalReviewed === true && approvedRoutes.size !== catalanPages.length) warnings.push('Catalan approval fields are marked true but approvedSourceRoutes is incomplete.');
}
if (!layout.includes('PUBLIC_CATALAN_RELEASE_ENABLED') || !catalanPageComponent.includes('PUBLIC_CATALAN_RELEASE_ENABLED')) errors.push('Catalan noindex/release gate is missing from Layout or CatalanPage.');
if (!sitemap.includes('PUBLIC_CATALAN_RELEASE_ENABLED') || !sitemap.includes('catalanIndexableRoutes')) errors.push('Sitemap does not gate Catalan routes behind the release flag.');
if (!site.includes('catalanIndexableRoutes') || !site.includes('/ca/avis-legal') || !site.includes('/ca/privacitat') || !site.includes('/ca/cookies') || !site.includes('/ca/consulta-rebuda')) errors.push('Catalan legal, privacy, cookies and confirmation routes must remain excluded from indexable routes.');

for (const route of ['/ca/avis-legal', '/ca/privacitat', '/ca/cookies', '/ca/consulta-rebuda']) {
  const page = catalanPages.find((item) => item.path === route);
  if (!page?.noindex) errors.push(`Catalan route should remain noindex: ${route}.`);
}

for (const [label, source] of [
  ['calculator component', calc], ['immigration triage component', triage], ['company assessment component', company]
]) if (!source.includes("'ca'")) errors.push(`${label}: Catalan locale is missing.`);
if (!calcJs.includes("locale === 'ca'") && !calcJs.includes("locale === \"ca\"")) errors.push('Calculator JS: Catalan result/error strings are missing.');
if (!triage.includes("const isCatalan = Astro.url.pathname.startsWith('/ca')")) errors.push('Immigration triage: Catalan locale is not derived from the route.');
if (!triageJs.includes("const ca = locale === 'ca'")) errors.push('Immigration triage JS: Catalan branching is missing.');
if (!company.includes("const isCatalan = Astro.url.pathname.startsWith('/ca')")) errors.push('Company assessment: Catalan locale is not derived from the route.');
if (!contactForm.includes('data-locale="ca"') || !contactForm.includes('name="locale" value="ca"')) errors.push('Catalan contact form must submit locale=ca.');
if (!contactForm.includes('<ContactTurnstile locale="ca"')) errors.push('Catalan form does not pass locale ca to Turnstile.');
if (!worker.includes("body.locale === 'ca'") || !worker.includes("requestedFormLocale === 'ca'")) errors.push('Worker contact endpoint does not accept Catalan submissions.');
if (!email.includes("locale === 'ca'") || !email.includes("'ca'")) errors.push('Contact email templates do not support Catalan.');
if (!analytics.includes("document.documentElement.lang === 'ca'")) errors.push('First-party analytics does not derive the Catalan locale from the document language.');
if (!worker.includes("path === '/ca/contacte'") || !worker.includes("path === '/ca/dret-laboral'")) errors.push('Worker analytics page categories do not classify Catalan routes.');

if (!calcRules.includes('capDays: 360') && !calcRules.includes('capDays = 360') && !calcRules.includes('daily * 360')) errors.push('calculator: objective cap not based on 360 daily salary units');
if (!calcRules.includes('capDays: 720') && !calcRules.includes('capDays = 720') && !calcRules.includes('daily * 720')) errors.push('calculator: unfair cap not based on 720 daily salary units');
if (!calcRules.includes('1260')) errors.push('calculator: legacy cap not based on 1,260 daily salary units');

for (const required of [
  'src/pages/en/index.astro', 'src/pages/en/employment/index.astro', 'src/pages/en/immigration/index.astro',
  'src/pages/en/employment/temporary-sickness-leave.astro', 'src/pages/en/employment/permanent-disability.astro',
  'src/pages/en/employment/retirement-pensions.astro', 'src/pages/en/employment/early-retirement.astro', 'src/pages/en/employment/pension-claims.astro',
  'src/pages/en/business/index.astro', 'src/pages/en/about.astro', 'src/pages/en/faqs.astro', 'src/pages/en/contact.astro',
  'src/pages/en/resources/index.astro', 'src/pages/en/resources/first-hours-after-dismissal.astro', 'src/pages/en/resources/dismissal-deadline-spain.astro', 'src/pages/en/resources/arraigo-two-years-spain.astro', 'src/pages/en/resources/spanish-nationality-residence-period.astro', 'src/pages/en/legal-updates.astro'
]) if (!existsSync(join(root, required))) errors.push(`missing English route: ${required}`);

for (const needle of ["'/laboral/jubilacion-pensiones': '/en/employment/retirement-pensions'", "'/laboral/jubilacion-anticipada': '/en/employment/early-retirement'", "'/laboral/reclamacion-pension': '/en/employment/pension-claims'", "'/laboral': '/en/employment'", "'/extranjeria': '/en/immigration'", "'/sobre-nosotros': '/en/about'", "'/preguntas-frecuentes': '/en/faqs'", "'/contacto': '/en/contact'"]) {
  if (!site.includes(needle)) errors.push(`localizedPathMap missing: ${needle}`);
}
if (!layout.includes("isCatalan ? '/ca/'")) errors.push('Layout: Catalan logo does not return to Catalan home.');
if (!layout.includes("isCatalan ? 'Navegació principal'")) errors.push('Layout: Catalan primary navigation label missing.');
if (!layout.includes("isCatalan ? 'Contacte'")) errors.push('Layout: Catalan contact/navigation labels missing.');
if (!layout.includes('hreflang="ca"')) errors.push('Layout: Catalan hreflang link missing.');
if (!layout.includes('catalanIndexableRoutes') && !layout.includes('catalanPathMap')) errors.push('Layout: Catalan localized path map is not connected.');
if (layout.includes('class="floating-contact"') || layout.includes('class="mobile-conversion-bar"')) errors.push('Layout: fixed contact controls can obscure mobile content');

if (!calc.includes("lang?: 'es' | 'en' | 'ca'")) errors.push('calculator component does not declare all three locales.');

for (const legacy of ['/es/index.html / 301', '/en/index_en.html /en 301', '/laboral/asesoramiento-empresas /empresas/asesoramiento-laboral 301']) {
  if (!redirects.includes(legacy)) errors.push(`_redirects missing 301: ${legacy}`);
}
if (redirects.includes('/en/index_en.html /\n')) errors.push('legacy English index still redirects to Spanish home');
const enFiles = ['src/pages/en/index.astro', 'src/pages/en/business/index.astro', 'src/pages/en/resources/index.astro'].map(read);
if (enFiles.join('\n').includes('href="/empresas/')) errors.push('English commercial navigation contains an unintended Spanish business link');

console.log(`Catalan content coverage: ${catalanPages.length}/${spanishRoutePaths.length}${catalanEnabled ? ' (release flag enabled)' : ' (release gated)'}`);
console.log(`Catalan path-map coverage: ${Object.keys(pathMap).length}/${catalanPages.length}`);
console.log(`Catalan draft documents: ${draftFiles.length}; documented source references: ${new Set(draftPaths).size}`);
console.log(`Catalan approval: ${approval.catalanTranslationReviewed === true && approval.catalanLegalReviewed === true ? 'professional review recorded' : 'formal professional review pending'}`);
console.log(`International QA errors: ${errors.length}`);
console.log(`International QA warnings: ${warnings.length}`);
for (const warning of warnings) console.warn(`WARN ${warning}`);
for (const error of errors) console.error(`ERROR ${error}`);
if (errors.length) process.exit(1);
