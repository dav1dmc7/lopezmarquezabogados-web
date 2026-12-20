import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const read = (path) => readFileSync(path, 'utf8');
const es = read('src/pages/privacidad.astro');
const en = read('src/pages/en/privacy.astro');
const caJson = JSON.parse(read('src/data/catalanPages.json'));
const layout = read('src/layouts/Layout.astro');
const actuality = read('src/pages/actualidad-juridica.astro');

function findPrivacy(value) {
  if (Array.isArray(value)) {
    for (const item of value) { const found = findPrivacy(item); if (found) return found; }
  } else if (value && typeof value === 'object') {
    if (typeof value.bodyHtml === 'string' && value.description === 'Informació sobre el tractament de dades personals i les consultes enviades a través del web.') return value;
    for (const child of Object.values(value)) { const found = findPrivacy(child); if (found) return found; }
  }
  return null;
}
const caRecord = findPrivacy(caJson);
if (!caRecord) throw new Error('No se encuentra el registro de privacidad CA');
if (caRecord.noindex !== true) throw new Error('La política CA debe conservar noindex=true');
if (!es.includes('noindex={true}') || !en.includes('noindex={true}')) throw new Error('Las políticas ES/EN deben conservar noindex=true');

const forbidden = [
  /Nota de revisi[oó]n\s*:/i,
  /Review note\s*:/i,
  /abans de publicar aquesta pol[ií]tica/i,
  /antes de publicar esta pol[ií]tica/i,
  /before this notice is published as the definitive version/i,
  /Abans de tancar aquesta pol[ií]tica/i,
  /Antes de cerrar esta pol[ií]tica/i,
  /Before this notice is finali[sz]ed/i,
  /plazo m[aá]ximo concreto/i,
  /specific maximum period/i,
  /termini m[aà]xim concret/i,
  /base de datos de staging/i,
  /staging database/i,
  /base de dades de proves/i,
  /automatic deletion of enquiry records has not been enabled/i,
  /no se ha activado un borrado autom[aá]tico de consultas/i,
  /no s’ha activat l’eliminaci[oó] autom[aà]tica de consultes/i,
  /The internal dashboard allows/i,
  /El panel interno permite/i,
  /El panell intern permet/i,
  /Cloudflare Access and restricted to (?:one|a single) authori[sz]ed identity/i,
  /El panel de captación está protegido mediante Cloudflare Access/i,
  /El panell de captació està protegit mitjançant Cloudflare Access/i
];
for (const [name, text] of [['ES', es], ['EN', en], ['CA', caRecord.bodyHtml]]) {
  for (const pattern of forbidden) {
    if (pattern.test(text)) throw new Error(`${name}: contenido interno pendiente detectado (${pattern})`);
  }
}

const requiredNav = [
  '<a href="/laboral/jubilacion-pensiones"',
  '<a href="/en/employment/retirement-pensions"',
  '<a href="/ca/dret-laboral/jubilacio-pensions"'
];
for (const value of requiredNav) if (!layout.includes(value)) throw new Error(`Destino de menú ausente: ${value}`);
if (/<a href="\/(?:laboral\/simulador-jubilacion|en\/employment\/retirement-checker|ca\/dret-laboral\/simulador-jubilacio)"[^>]*>(?:Jubilación|Retirement|Jubilació)<\/a>/.test(layout)) {
  throw new Error('El menú superior todavía conduce al simulador');
}
const reviewDates = actuality.match(/Revisado: 20 de diciembre de 2026/g) ?? [];
if (reviewDates.length !== 1) throw new Error(`Actualidad debe mostrar una fecha de revisión; encontradas: ${reviewDates.length}`);
console.log('Public internal-notes source audit: OK (ES/EN/CA, noindex, menú y fecha de Actualidad).');

if (process.argv.includes('--dist')) {
  function walkHtml(directory) {
    return readdirSync(directory).flatMap((name) => {
      const path = join(directory, name);
      const info = statSync(path);
      if (info.isDirectory()) return walkHtml(path);
      return path.endsWith('.html') ? [path] : [];
    });
  }
  const htmlFiles = walkHtml('dist');
  if (htmlFiles.length === 0) throw new Error('No se han encontrado páginas HTML en dist/');
  const publicMarkers = [
    /Nota de revisi[oó]n\s*:/i,
    /Review note\s*:/i,
    /before this notice is published as the definitive version/i,
    /antes de publicar esta pol[ií]tica como versi[oó]n definitiva/i,
    /abans de publicar aquesta pol[ií]tica com a versi[oó] definitiva/i,
    /Before this notice is finali[sz]ed[^.]*\./i,
    /Antes de cerrar esta pol[ií]tica[^.]*\./i,
    /Abans de tancar aquesta pol[ií]tica[^.]*\./i,
    /specific maximum period/i,
    /plazo m[aá]ximo concreto/i,
    /termini m[aà]xim concret/i,
    /staging database (?:was created|is separate)/i,
    /base de datos de staging/i,
    /base de dades de proves està separada/i,
    /automatic deletion of enquiry records has not been enabled/i,
    /no se ha activado un borrado autom[aá]tico de consultas/i,
    /no s’ha activat l’eliminaci[oó] autom[aà]tica de consultes/i,
    /\b(?:TODO|FIXME|TBD|DRAFT|INTERNAL ONLY)\s*:/i
  ];
  const failures = [];
  for (const file of htmlFiles) {
    const html = read(file);
    const visible = html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;|&#160;/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/\s+/g, ' ');
    for (const pattern of publicMarkers) {
      const match = visible.match(pattern);
      if (match) failures.push(`${relative('dist', file)}: ${match[0]}`);
    }
  }
  for (const file of ['dist/privacidad/index.html', 'dist/en/privacy/index.html', 'dist/ca/privacitat/index.html']) {
    const html = read(file);
    if (!/<meta\b(?=[^>]*\bname=["']robots["'])(?=[^>]*\bcontent=["']noindex,follow["'])[^>]*>/i.test(html)) {
      failures.push(`${file}: falta meta robots noindex,follow`);
    }
  }
  if (failures.length) throw new Error(`Auditoría del HTML generado: ${failures.join(' | ')}`);
  console.log(`Public internal-notes build audit: OK (${htmlFiles.length} HTML files; tres políticas noindex,follow).`);
}
