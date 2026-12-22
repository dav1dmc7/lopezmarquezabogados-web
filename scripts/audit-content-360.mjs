import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = process.cwd();
const pagesRoot = join(root, 'src/pages');
const pageHeroPath = join(root, 'src/components/PageHero.astro');
const errors = [];
const warnings = [];
const files = [];
const read = (file) => readFileSync(file, 'utf8');

function walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const abs = join(dir, entry.name);
    if (entry.isDirectory()) walk(abs);
    else if (entry.isFile() && entry.name.endsWith('.astro') && entry.name !== 'gestion-captacion.astro' && !['ca/index.astro', 'ca/[...slug].astro'].some((suffix) => abs.endsWith(suffix))) files.push(abs);
  }
}
walk(pagesRoot);

const catalanPages = JSON.parse(read('src/data/catalanPages.json'));
const pageHeroHasH1 = existsSync(pageHeroPath) && /<h1\b/i.test(read(pageHeroPath));
const placeholderRe = /(?:lorem ipsum|texto provisional|contenido provisional|contenido pendiente|por definir|pendiente de completar|xxxxx+)/i;
const explicitMarkerRe = /\b(?:TODO|TBD)\b/;
const internalEditorialRe = /(?:ESBORRANY INTERN|NO PUBLICAR|REVISI[ÓO] JUR[IÍ]DICA IMPRESCINDIBLE|PENDENT D['’]APROVACI[ÓO])/i;
const retirementChecker = read('src/components/RetirementChecker.astro');
const retirementCheckerHasLocalizedContact = retirementChecker.includes('class="rc-report-actions"') && /href=\{locale === 'en' \? '\/en\/contact' : locale === 'ca' \? '\/ca\/contacte' : '\/contacto'\}/.test(retirementChecker);
const hasEmbeddedRetirementContact = (source) => retirementCheckerHasLocalizedContact && /import\s+RetirementChecker\s+from\s+['"][^'"]*\/RetirementChecker\.astro['"]/.test(source) && /<RetirementChecker\b/.test(source);

function renderedMarkup(source) {
  let value = source;
  value = value.replace(/^---[\s\S]*?---/m, ' ');
  value = value.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ');
  value = value.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ');
  value = value.replace(/<!--[\s\S]*?-->/g, ' ');
  return value;
}
function editorialText(source) { return renderedMarkup(source).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(); }

for (const file of files) {
  const source = read(file);
  const rel = relative(root, file).replaceAll('\\', '/');
  const visibleSource = renderedMarkup(source);
  const rawH1Count = (visibleSource.match(/<h1\b/gi) || []).length;
  const usesPageHero = /import\s+PageHero\s+from\s+['"][^'"]*\/PageHero\.astro['"]/.test(source) && /<PageHero\b/.test(source);
  const renderedH1Count = rawH1Count + (usesPageHero && pageHeroHasH1 && rawH1Count === 0 ? 1 : 0);
  const text = editorialText(source);
  if (placeholderRe.test(text) || explicitMarkerRe.test(text)) errors.push(`${rel}: placeholder editorial text detected`);
  if (renderedH1Count !== 1) warnings.push(`${rel}: expected exactly one rendered H1, found ${renderedH1Count}`);
  const isLegal = /(?:privacy|privacidad|cookies|aviso-legal|legal-notice)/i.test(rel);
  const hasContextualContact = /data-track=|mailto:|tel:|whatsapp|\/contacto|\/en\/contact|\/ca\/contacte/i.test(visibleSource) || /import\s+CTA\s+from\s+['"][^'"]*\/CTA\.astro['"]/.test(source) || hasEmbeddedRetirementContact(source);
  if (!hasContextualContact && !isLegal) warnings.push(`${rel}: no obvious contextual contact path`);
}

for (const page of catalanPages) {
  const rel = `Catalan ${page.path}`;
  const fields = ['title', 'seoTitle', 'description', 'lead', 'bodyHtml'];
  for (const field of fields) if (typeof page[field] !== 'string' || !page[field].trim()) errors.push(`${rel}: empty ${field}`);
  if (placeholderRe.test(`${page.title} ${page.seoTitle} ${page.description} ${page.lead} ${page.bodyHtml}`) || explicitMarkerRe.test(`${page.title} ${page.seoTitle} ${page.description} ${page.lead} ${page.bodyHtml}`)) errors.push(`${rel}: placeholder editorial text detected`);
  if (internalEditorialRe.test(`${page.title} ${page.seoTitle} ${page.description} ${page.lead} ${page.bodyHtml}`)) errors.push(`${rel}: internal editorial note could appear in public content`);
  if (page.title.length < 20) warnings.push(`${rel}: H1/title is unusually short`);
  if (page.description.length < 50 || page.description.length > 180) warnings.push(`${rel}: meta description length ${page.description.length}; review for search display`);
  // All non-legal Catalan content pages receive a localized shared CTA from CatalanPage.astro;
  // keep this check on the shared template rather than requiring every JSON body to duplicate it.
  if (!['/ca/avis-legal', '/ca/privacitat', '/ca/cookies', '/ca/consulta-rebuda'].includes(page.path) && !read('src/components/CatalanPage.astro').includes('href="/ca/contacte"')) warnings.push(`${rel}: shared Catalan contact CTA is missing from the rendered page template`);
}

const catalanTemplate = read('src/components/CatalanPage.astro');
if (!/<h1\b[^>]*>\{page\.title\}<\/h1>/.test(catalanTemplate)) errors.push('Catalan page template must render exactly one dynamic H1 from page.title.');
if (!catalanTemplate.includes('href="/ca/contacte"')) errors.push('Catalan page template is missing its contextual contact CTA.');

console.log(`Content/360 QA pages: ${files.length + catalanPages.length} (${files.length} source pages + ${catalanPages.length} Catalan records)`);
console.log(`Content/360 QA errors: ${errors.length}`);
console.log(`Content/360 QA warnings: ${warnings.length}`);
for (const error of errors) console.error(`ERROR ${error}`);
for (const warning of warnings) console.warn(`WARN ${warning}`);
if (errors.length) process.exit(1);
