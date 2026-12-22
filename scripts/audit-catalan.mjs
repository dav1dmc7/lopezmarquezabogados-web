import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const read = (file) => readFileSync(join(root, file), 'utf8');
const pages = JSON.parse(read('src/data/catalanPages.json'));
const site = read('src/lib/site.ts');
const template = read('src/components/CatalanPage.astro');
const layout = read('src/layouts/Layout.astro');
const contactForm = read('src/components/CatalanContactForm.astro');
const worker = read('worker.ts');
const email = read('src/lib/email.ts');
const sitemap = read('src/pages/sitemap.xml.ts');
const routesFile = read('src/pages/ca/[...slug].astro');
const stagingSmoke = read('scripts/smoke-contact-staging.mjs');
const safeStagingDeploy = read('scripts/deploy-staging-safe.mjs');
const packageSource = JSON.parse(read('package.json'));
const catalanReleaseEnabled = process.env.PUBLIC_CATALAN_RELEASE_ENABLED === 'true' || /PUBLIC_CATALAN_RELEASE_ENABLED=true/.test(packageSource.scripts?.build ?? '');
const errors = [];
const warnings = [];
const expectedNoindex = new Set(['/ca/avis-legal', '/ca/privacitat', '/ca/cookies', '/ca/consulta-rebuda']);
const pathMapBlock = site.match(/export const catalanPathMap[^=]*=\s*\{([\s\S]*?)\n\};/);
const pathMap = {};
if (!pathMapBlock) errors.push('catalanPathMap is missing.');
else for (const match of pathMapBlock[1].matchAll(/["']([^"']+)["']\s*:\s*["']([^"']+)["']/g)) pathMap[match[1]] = match[2];

const pagePaths = pages.map((page) => page.path);
const sourcePaths = pages.map((page) => page.sourcePath);
const pagePathSet = new Set(pagePaths);
if (pages.length !== 44) errors.push(`Expected exactly 44 Catalan pages, found ${pages.length}.`);
if (pagePathSet.size !== 44) errors.push('Catalan route manifest contains duplicate page paths.');
if (new Set(sourcePaths).size !== 44) errors.push('Catalan route manifest contains duplicate Spanish source paths.');
if (Object.keys(pathMap).length !== 44) errors.push(`catalanPathMap contains ${Object.keys(pathMap).length} entries instead of 44.`);
if (!routesFile.includes("page.path !== '/ca/'") || !routesFile.includes('getStaticPaths')) errors.push('Dynamic Catalan route module does not emit the 43 non-home static paths.');
if (!template.includes('<h1>{page.title}</h1>')) errors.push('Catalan page template must render a dynamic H1.');
if (!template.includes('href="/ca/contacte"')) errors.push('Catalan shared template is missing its contact CTA.');
if (!template.includes("import.meta.env.PUBLIC_CATALAN_RELEASE_ENABLED !== 'true'")) errors.push('Catalan pages must remain noindex while the release gate is closed.');
if (!layout.includes("import.meta.env.PUBLIC_CATALAN_RELEASE_ENABLED === 'true'")) errors.push('Layout does not gate Catalan SEO alternates with PUBLIC_CATALAN_RELEASE_ENABLED.');
if (!sitemap.includes("import.meta.env.PUBLIC_CATALAN_RELEASE_ENABLED === 'true'")) errors.push('Sitemap does not gate Catalan indexable URLs.');

for (const page of pages) {
  const prefix = `${page.path}:`;
  if (pathMap[page.sourcePath] !== page.path) errors.push(`${prefix} path map and manifest do not match.`);
  if (page.path !== '/ca/' && !page.path.startsWith('/ca/')) errors.push(`${prefix} route is outside /ca/.`);
  if (page.noindex !== expectedNoindex.has(page.path)) errors.push(`${prefix} noindex flag should be ${expectedNoindex.has(page.path)}.`);
  for (const field of ['title', 'seoTitle', 'description', 'lead', 'bodyHtml']) {
    if (typeof page[field] !== 'string' || !page[field].trim()) errors.push(`${prefix} missing ${field}.`);
  }
  if (/[`*_]{1,2}/.test(page.title)) errors.push(`${prefix} page title contains raw Markdown styling characters.`);
  if (/[`*_]{1,2}/.test(page.lead)) errors.push(`${prefix} lead contains raw Markdown styling characters that are not rendered by the Catalan page template.`);
  if (/quitança/i.test(`${page.title} ${page.seoTitle} ${page.description} ${page.lead} ${page.bodyHtml}`)) errors.push(`${prefix} use the clearer Catalan term liquidació instead of quitança in user-facing copy.`);
  const finalSeoTitle = page.seoTitle.includes('López Márquez') ? page.seoTitle : `${page.seoTitle} | López Márquez Abogados`;
  if (finalSeoTitle.length < 30 || finalSeoTitle.length > 70) warnings.push(`${prefix} final SEO title length ${finalSeoTitle.length} (recommended 30–70 including the firm name).`);
  if (page.description.length < 50 || page.description.length > 160) errors.push(`${prefix} meta description length ${page.description.length} is outside 50–160 characters.`);
  if (page.bodyHtml.length < 450) warnings.push(`${prefix} short body content; confirm that the page is intentionally concise.`);
  if (!existsSync(join(root, 'docs', page.sourceDoc))) errors.push(`${prefix} source document ${page.sourceDoc} is missing.`);
  if (/(?:NO PUBLICAR|ESBORRANY INTERN|REVISI[ÓO] JUR[IÍ]DICA IMPRESCINDIBLE|PENDENT D['’]APROVACI[ÓO]|Lorem ipsum|TODO|TBD|Capçalera|Descripció:|Nota:|Enllaços?:|Acció:|\{adreça\}|\{correu|\{referència|\[Adreça del despatx\])/i.test(`${page.title} ${page.seoTitle} ${page.description} ${page.lead} ${page.bodyHtml}`)) errors.push(`${prefix} internal draft/reviewer note leaked into public content.`);
  for (const match of page.bodyHtml.matchAll(/href="([^"]+)"/g)) {
    const href = match[1].replace(/&amp;/g, '&');
    if (href.startsWith('/')) {
      const route = href.split('#')[0].replace(/\/$/, '') || '/';
      if (!pagePathSet.has(route) && !pagePathSet.has(`${route}/`)) errors.push(`${prefix} internal link does not resolve to a Catalan page: ${href}.`);
    } else if (!(href.startsWith('https://') || href.startsWith('mailto:') || href.startsWith('tel:'))) {
      errors.push(`${prefix} external link must use HTTPS (or an explicit mailto:/tel: contact link): ${href}.`);
    }
  }
  if (/Enllaç(?:os)?:\s*<strong>/i.test(page.bodyHtml)) errors.push(`${prefix} still contains a non-clickable editorial link placeholder.`);
  if (/Acció:\s*<strong>/i.test(page.bodyHtml)) errors.push(`${prefix} contains a non-clickable action label.`);
}

for (const route of expectedNoindex) {
  if (!pages.some((page) => page.path === route && page.noindex === true)) errors.push(`Legal/private confirmation route must remain noindex: ${route}.`);
}
if (sourcePaths.some((path) => path === '/')) {
  if (pathMap['/'] !== '/ca/') errors.push('Spanish home must map to /ca/.');
} else errors.push('Catalan home source path is missing.');

// Check the dated legal references that became time-sensitive during the review.
const q3 = pages.find((page) => page.path === '/ca/actualitat/cataleg-ocupacions-dificil-cobertura-t3-2026');
if (!q3?.bodyHtml.includes('BOE-A-2026-18504')) errors.push('Q3 2026 shortage-occupation catalogue must link to its official archived BOE publication.');
if (!q3?.bodyHtml.includes('BOE-A-2026-25347') || !q3?.bodyHtml.includes('quart trimestre de 2026')) errors.push('Q3 archive must point visitors to the current Q4 2026 catalogue.');
const news = pages.find((page) => page.path === '/ca/actualitat-juridica');
if (!news?.bodyHtml.includes('BOE-A-2026-25347') || !news?.bodyHtml.includes('2 de desembre')) errors.push('Catalan legal updates index is missing the current Q4 2026 catalogue update.');
const arraigo = pages.find((page) => page.path === '/ca/estrangeria/arrelament');
if (!arraigo?.bodyHtml.includes('30 de juny de 2026') || !/termini[^<]{0,100}finalitzar|termini[^<]{0,100}exhaurit/i.test(arraigo?.bodyHtml ?? '')) errors.push('Extraordinary 2026 arraigo route must say the application deadline expired on 30 June 2026.');
const dismissal = pages.find((page) => page.path === '/ca/recursos/termini-acomiadament-20-dies-habils');
if (!dismissal?.bodyHtml.includes('20 dies hàbils') || !dismissal?.bodyHtml.includes('article 59.4') || !dismissal?.bodyHtml.includes('BOE-A-2026-24121') || !dismissal?.bodyHtml.includes('article 65')) errors.push('Dismissal deadline guide must distinguish the current ET article 59.4 and LRJS article 65 sources.');
if (!dismissal?.bodyHtml.includes('interrupció') || !dismissal?.bodyHtml.includes('suspensió')) errors.push('Dismissal deadline guide must explain the wording in both current legal provisions without calculating a case deadline.');
const permanent = pages.find((page) => page.path === '/ca/recursos/incapacitat-permanent-llei-2-2025');
if (!permanent?.bodyHtml.includes('deu dies naturals') || !permanent?.bodyHtml.includes('tres mesos') || !permanent?.bodyHtml.includes('Llei 2/2025')) errors.push('Permanent incapacity guide is missing the verified 10-day/3-month framework.');

// Form and Worker must use Catalan for presentation while preserving canonical storage categories.
if (!contactForm.includes('data-locale="ca"') || !contactForm.includes('name="locale" value="ca"')) errors.push('Catalan contact form does not submit locale=ca.');
if (!contactForm.includes('<ContactTurnstile locale="ca"')) errors.push('Catalan contact form does not pass ca to Turnstile.');
for (const value of ['Laboral', 'Extranjería', 'Empresas', 'Otras áreas']) if (!contactForm.includes(`value="${value}"`)) errors.push(`Catalan form must preserve canonical database area value ${value}.`);
if (!worker.includes("body.locale === 'ca'") || !worker.includes("requestedFormLocale === 'ca'") || !worker.includes("'/ca/consulta-rebuda'")) errors.push('Worker contact endpoint does not accept and route Catalan enquiries.');
if (!email.includes("locale === 'ca'") || !email.includes('Dret laboral') || !email.includes('Nova consulta')) errors.push('Internal/customer email templates are missing Catalan locale and localized area labels.');
if (!email.includes('BARCELONA · ESPANYA')) errors.push('Catalan email header does not use the localized place label.');
if (!stagingSmoke.includes("locale: 'ca'") || !stagingSmoke.includes("locale: 'en'") || !stagingSmoke.includes("locale: 'es'")) errors.push('Staging contact smoke test must cover Spanish, English and Catalan.');
const migrationIndex = safeStagingDeploy.indexOf('d1_migrations');
const buildIndex = safeStagingDeploy.indexOf("npm, ['run', 'build:staging']");
if (!safeStagingDeploy.includes('APLICAR-MIGRACIONES-STAGING') || migrationIndex < 0 || buildIndex < 0 || migrationIndex > buildIndex) {
  errors.push('Staging deployment must require explicit confirmation and verify migrations before invoking the npm staging build.');
}

const approval = JSON.parse(read('docs/release-approval.json'));
if (catalanReleaseEnabled) {
  for (const field of ['catalanTranslationReviewed', 'catalanLegalReviewed']) {
    if (approval[field] !== true) errors.push(`Catalan publication is enabled but ${field} is not approved in the release manifest.`);
    if (typeof approval.evidence?.[field] !== 'string' || !approval.evidence[field].trim()) errors.push(`Catalan publication is enabled but evidence for ${field} is missing.`);
  }
  const approvedRoutes = Array.isArray(approval.approvedSourceRoutes) ? approval.approvedSourceRoutes : [];
  if (new Set(approvedRoutes).size !== sourcePaths.length || sourcePaths.some((path) => !approvedRoutes.includes(path))) {
    errors.push(`Catalan publication approval does not cover all ${sourcePaths.length} source routes.`);
  }
}

console.log(`Catalan QA pages: ${pages.length}`);
console.log(`Catalan routes matched: ${Object.keys(pathMap).length}/44`);
console.log(`Catalan noindex-only routes: ${expectedNoindex.size}`);
console.log(`Catalan release flag: ${catalanReleaseEnabled ? 'enabled' : 'disabled'}`);
console.log(`Catalan QA errors: ${errors.length}`);
console.log(`Catalan QA warnings: ${warnings.length}`);
for (const error of errors) console.error(`ERROR ${error}`);
for (const warning of warnings) console.warn(`WARN ${warning}`);
if (errors.length) process.exit(1);
