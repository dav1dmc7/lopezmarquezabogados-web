#!/usr/bin/env node

const origin = 'https://lopezmarquezabogados.com';
const modern = ['/', '/sitemap.xml', '/robots.txt', '/contacto/', '/laboral/despidos/', '/extranjeria/arraigo/', '/empresas/', '/en/', '/en/contact/', '/privacidad/', '/en/privacy/', '/ca/privacitat/'];
const legacy = ['/index.html', '/en/index.html', '/en/about.html', '/en/laboral.html', '/en/civil.html', '/es/index.html', '/es/servicios.html', '/es/laboral.html', '/es/contact.html', '/es', '/es/index', '/es/about', '/es/servicios', '/es/laboral', '/es/extranjeria', '/es/civil', '/es/penal', '/es/administrativo', '/es/contact', '/es/faqs', '/en/index_en', '/en/about_en', '/en/servicios_en', '/en/laboral_en', '/en/extranjeria_en', '/en/civil_en', '/en/penal_en', '/en/administrativo_en', '/en/contact_en', '/en/faqs_en'];
const legacyMarker = /Bienvenido a López Márquez Abogados|Servicios en Derecho Laboral|695 802 513/i;
const errors = [];
const concurrency = 8;
const internalPrivacyReviewPattern = /Nota de revisi[oó]n|Nota de revisi[oó]: abans de publicar|before publication|before this notice is published|base de datos de staging|staging database|datos registrales\/profesionales|professional\/registry details/i;

async function request(path) {
  let url = new URL(path, origin);
  let redirects = 0;
  try {
    while (redirects <= 10) {
      const response = await fetch(url, {
        redirect: 'manual',
        headers: { 'user-agent': 'LopezMarquezProductionAudit/1.0 (+https://lopezmarquezabogados.com)' },
        signal: AbortSignal.timeout(20000)
      });
      const location = response.headers.get('location');
      if (response.status >= 300 && response.status < 400 && location) {
        if (redirects === 10) throw new Error('redirecciones superiores al límite de 10');
        url = new URL(location, url);
        redirects += 1;
        continue;
      }
      return { status: response.status, finalUrl: url.href, redirects, contentType: response.headers.get('content-type') || '', body: await response.text() };
    }
    throw new Error('redirección no resuelta');
  } catch (error) {
    return { status: 0, finalUrl: url.href, redirects, contentType: '', body: '', error: error instanceof Error ? error.message : String(error) };
  }
}

async function mapConcurrent(items, workerCount, callback) {
  const results = new Array(items.length);
  let cursor = 0;
  await Promise.all(Array.from({ length: Math.min(workerCount, items.length) }, async () => {
    while (cursor < items.length) {
      const index = cursor++;
      results[index] = await callback(items[index], index);
    }
  }));
  return results;
}

function printResult(path, result) {
  const legacyFound = legacyMarker.test(result.body);
  console.log(`${path.padEnd(34)} -> ${String(result.status).padEnd(3)} final=${result.finalUrl} redirects=${result.redirects}${legacyFound ? ' [LEGACY-CONTENT]' : ''}${result.error ? ` [${result.error}]` : ''}`);
  return legacyFound;
}

console.log('=== PRODUCTION LIVE SMOKE ===');
console.log(`Origin: ${origin}`);
console.log(`Audit mode: one request per URL, concurrency ${concurrency}`);

const modernResults = await mapConcurrent(modern, concurrency, async (path) => ({ path, result: await request(path) }));
let sitemapXml = '';
for (const { path, result } of modernResults) {
  const legacyFound = printResult(path, result);
  if (result.status === 0) errors.push(`${path}: no HTTP response (${result.error}).`);
  else if (result.status >= 400) errors.push(`${path}: HTTP ${result.status}.`);
  if (path === '/' && legacyFound) errors.push('Home: se detectó una marca de contenido antiguo.');
  if (/^\/(?:privacidad|en\/privacy|ca\/privacitat)\/?$/.test(path) && internalPrivacyReviewPattern.test(result.body)) {
    console.log(`  PRIVACY REVIEW NOTE FOUND: ${path}`);
    errors.push(`${path}: contiene datos operativos internos o verificaciones previas a publicación pendientes.`);
  }
  if (path === '/sitemap.xml' && result.status === 200) sitemapXml = result.body;
}
if (sitemapXml && !/<(?:urlset|sitemapindex)\b/i.test(sitemapXml)) errors.push('sitemap.xml: HTTP 200 pero el contenido no parece XML de sitemap.');

const sitemapUrls = [...sitemapXml.matchAll(/<loc>\s*([^<]+)\s*<\/loc>/gi)].map((match) => match[1].trim().replaceAll('&amp;', '&'));
if (!sitemapUrls.length) errors.push('sitemap.xml: no contiene URLs loc que se puedan auditar.');
const uniqueSitemapUrls = [...new Set(sitemapUrls)];
if (uniqueSitemapUrls.length !== sitemapUrls.length) errors.push(`sitemap.xml contiene ${sitemapUrls.length - uniqueSitemapUrls.length} URL duplicadas.`);
console.log(`--- SITEMAP ROUTES (${uniqueSitemapUrls.length}) ---`);
const routeResults = await mapConcurrent(uniqueSitemapUrls, concurrency, async (url) => ({ url, result: await request(url) }));
for (const { url, result } of routeResults) {
  const parsedUrl = new URL(url);
  const path = `${parsedUrl.pathname}${parsedUrl.search}`;
  const title = /<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(result.body)?.[1]?.replace(/\s+/g, ' ').trim() || '';
  const h1Count = [...result.body.matchAll(/<h1\b/gi)].length;
  const htmlLang = /<html\b[^>]*\blang=["']([^"']+)["']/i.exec(result.body)?.[1] || '';
  const canonicalHref = /<link\b[^>]*\brel=["']canonical["'][^>]*\bhref=["']([^"']+)["'][^>]*>/i.exec(result.body)?.[1]
    || /<link\b[^>]*\bhref=["']([^"']+)["'][^>]*\brel=["']canonical["'][^>]*>/i.exec(result.body)?.[1]
    || '';
  const canonicalUrl = canonicalHref ? new URL(canonicalHref, result.finalUrl).href.replace(/\/$/, '') : '';
  const expectedCanonical = url.replace(/\/$/, '');
  const internalNote = internalPrivacyReviewPattern.test(result.body);
  console.log(`${path.padEnd(44)} -> ${String(result.status).padEnd(3)} lang=${htmlLang || '-'} h1=${h1Count} title=${title ? 'yes' : 'NO'} canonical=${canonicalUrl === expectedCanonical ? 'self' : 'CHECK'}${internalNote ? ' [INTERNAL-NOTE]' : ''}`);
  if (parsedUrl.origin !== origin) errors.push(`${path}: sitemap URL points off-domain (${parsedUrl.origin}).`);
  if (result.status !== 200) errors.push(`${path}: final HTTP ${result.status}.`);
  if (!result.contentType.includes('text/html')) errors.push(`${path}: unexpected content type ${result.contentType || '(empty)'}.`);
  if (!title) errors.push(`${path}: missing title.`);
  if (h1Count !== 1) errors.push(`${path}: expected one H1, found ${h1Count}.`);
  if (!['es', 'ca', 'en'].includes(htmlLang.split('-')[0])) errors.push(`${path}: unsupported or missing HTML language (${htmlLang || 'empty'}).`);
  if (canonicalUrl !== expectedCanonical) errors.push(`${path}: canonical mismatch (${canonicalUrl || 'missing'}).`);
  if (internalNote) errors.push(`${path}: internal privacy review note is publicly visible.`);
}

console.log('--- LEGACY URLS ---');
const legacyResults = await mapConcurrent(legacy, concurrency, async (path) => ({ path, result: await request(path) }));
for (const { path, result } of legacyResults) {
  const legacyFound = printResult(path, result);
  if (result.status === 0) errors.push(`${path}: no HTTP response (${result.error}).`);
  else if (result.status >= 400) errors.push(`${path}: HTTP ${result.status}; requiere una redirección válida.`);
  else if (legacyFound) errors.push(`${path}: sirve contenido antiguo detectable.`);
}

const www = await request('https://www.lopezmarquezabogados.com/');
console.log(`www canonical routing             -> ${www.status} final=${www.finalUrl} redirects=${www.redirects}${www.error ? ` [${www.error}]` : ''}`);
if (www.status === 0) errors.push(`www: no HTTP response (${www.error}).`);
else if (www.status !== 200 || www.finalUrl !== `${origin}/`) errors.push(`www: debe redirigir a ${origin}/ y terminar en HTTP 200.`);

if (errors.length) {
  console.log(`\nProduction live errors: ${errors.length}`);
  for (const error of [...new Set(errors)]) console.error('ERROR', error);
  process.exitCode = 1;
} else {
  console.log('\nProduction live smoke: OK');
}
