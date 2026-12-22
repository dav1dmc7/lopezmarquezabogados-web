import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = process.cwd();
const pagesRoot = join(root, 'src', 'pages');
const site = readFileSync(join(root, 'src', 'lib', 'site.ts'), 'utf8');
const layout = readFileSync(join(root, 'src', 'layouts', 'Layout.astro'), 'utf8');
const catalanTemplate = readFileSync(join(root, 'src', 'components', 'CatalanPage.astro'), 'utf8');
const retirementChecker = readFileSync(join(root, 'src', 'components', 'RetirementChecker.astro'), 'utf8');
const retirementCheckerHasLocalizedContact = retirementChecker.includes('class="rc-report-actions"') && /href=\{locale === 'en' \? '\/en\/contact' : locale === 'ca' \? '\/ca\/contacte' : '\/contacto'\}/.test(retirementChecker);
const hasEmbeddedRetirementContact = (source) => retirementCheckerHasLocalizedContact && /import\s+RetirementChecker\s+from\s+['"][^'"]*\/RetirementChecker\.astro['"]/.test(source) && /<RetirementChecker\b/.test(source);
const catalanPages = JSON.parse(readFileSync(join(root, 'src', 'data', 'catalanPages.json'), 'utf8'));
const errors = [];
const isInformationalLegal = (rel) => /(?:aviso-legal|privacidad|privacy|cookies|legal-notice)/i.test(rel);
const warnings = [];

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else if (name.endsWith('.astro') && !name.startsWith('404') && !full.endsWith('/gestion-captacion.astro') && !full.includes('/src/pages/ca/')) out.push(full);
  }
  return out;
}

function routeFromFile(file) {
  const rel = relative(pagesRoot, file).replaceAll('\\', '/');
  if (rel === 'index.astro') return '/';
  return '/' + rel.replace(/\.astro$/, '').replace(/\/index$/, '');
}

const pages = walk(pagesRoot);
const commercial = pages.filter((file) => {
  const p = routeFromFile(file);
  return !p.startsWith('/recursos/') && !p.startsWith('/en/resources/') &&
    !p.includes('/legal-notice') && !p.includes('/privacy') && !p.includes('/cookies') &&
    !p.endsWith('/faqs') && !p.endsWith('/preguntas-frecuentes') &&
    !p.endsWith('/legal-updates') && !p.endsWith('/actualidad-juridica') &&
    !p.endsWith('/sitemap.xml');
});

// Contact paths available site-wide through navigation and footer links.
const globalContact =
  layout.includes('class="nav-cta"') &&
  layout.includes('site.whatsapp') &&
  layout.includes('site.emailHref') &&
  layout.includes('site.phoneHref');

if (!globalContact) {
  errors.push('Layout: expected navigation CTA plus WhatsApp, email and phone contact paths');
}
if (catalanPages.length !== 44 || !catalanTemplate.includes('<h1>{page.title}</h1>') || !catalanTemplate.includes('href="/ca/contacte"')) {
  errors.push('Catalan shared template: expected 44 routes, one H1 and a contextual contact path');
}

for (const file of commercial) {
  const source = readFileSync(file, 'utf8');
  const rel = relative(root, file).replaceAll('\\', '/');
  const isEnglish = rel.startsWith('src/pages/en/');

  const hasLocalContact =
    /href=["'](?:\/contacto|\/en\/contact)["']/.test(source) ||
    source.includes('site.emailHref') ||
    source.includes('site.phoneHref') ||
    source.includes('site.whatsapp');

  const hasHeroCTA =
    (source.includes('<PageHero') && source.includes('primaryLabel=')) ||
    /class=["'][^"']*hero-actions[^"']*/.test(source) ||
    source.includes('<CTA ') || hasEmbeddedRetirementContact(source);

  // Global contact is valid conversion coverage; local CTA is an additional quality signal.
  if (!hasLocalContact && !globalContact) {
    errors.push(`${rel}: no contact path detected locally or through Layout`);
  }

  if (!hasHeroCTA) {
    if (!isInformationalLegal(rel)) warnings.push(`${rel}: no prominent contextual CTA detected; review conversion hierarchy`);
  }

  if (isEnglish && /href=["']\/empresas\//.test(source)) {
    errors.push(`${rel}: Spanish business path found in English page`);
  }
  if (!isEnglish && /href=["']\/en\//.test(source)) {
    warnings.push(`${rel}: English internal link found; confirm deliberate language handoff`);
  }
}

if (!layout.includes('/brand/logo.webp')) {
  errors.push('Layout: current brand logo is not referenced');
}
if (!existsSync(join(root, 'public', 'brand', 'logo.webp'))) {
  errors.push('public/brand/logo.webp missing from working tree');
}
if (!layout.includes('/favicon.png') || !existsSync(join(root, 'public', 'favicon.png'))) {
  errors.push('official company mark favicon is not referenced or is missing');
}
if (!site.includes("'/en/business/employment-advice': '/empresas/asesoramiento-laboral'")) {
  errors.push('site.ts: business employment route pair is not reciprocal');
}
if (!site.includes("'/empresas/asesoramiento-laboral': '/en/business/employment-advice'")) {
  errors.push('site.ts: Spanish business employment route pair is not reciprocal');
}

const packageJson = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
if (!packageJson.scripts?.audit?.includes('audit-ux.mjs')) {
  errors.push('package.json: audit-ux.mjs not chained into npm audit');
}

console.log(`UX / authority audit: ${pages.length} source Astro pages + ${catalanPages.length} Catalan records inspected.`);
console.log(`Errors: ${errors.length}`);
console.log(`Warnings: ${warnings.length}`);
for (const e of errors) console.error(`ERROR ${e}`);
for (const w of warnings) console.warn(`WARN ${w}`);
if (errors.length) process.exit(1);
