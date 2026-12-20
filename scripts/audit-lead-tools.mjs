import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('../', import.meta.url).pathname;
const read = (p) => readFileSync(join(root, p), 'utf8');
const errors = [];

const site = read('src/lib/site.ts');
const layout = read('src/layouts/Layout.astro');
const cta = read('src/components/CTA.astro');
const home = read('src/pages/index.astro');
const contact = read('src/pages/contacto.astro');
const empresas = read('src/pages/empresas/index.astro');
const extranjeria = read('src/pages/extranjeria/index.astro');
const about = read('src/pages/sobre-nosotros.astro');

if (!site.includes("emailHref:")) errors.push('site.ts: emailHref missing');
if (!cta.includes('emailHref') || !cta.includes('site.whatsapp')) errors.push('CTA.astro: expected WhatsApp and direct email as secondary contact paths');
if (!empresas.includes('CompanySelfAssessment')) errors.push('empresas/index.astro: CompanySelfAssessment missing');
if (!extranjeria.includes('ExtranjeriaTriage')) errors.push('extranjeria/index.astro: ExtranjeriaTriage missing');
if (!layout.includes('class="nav-cta"')) errors.push('Layout.astro: primary contact path missing from navigation');
if (!layout.includes('href={site.whatsapp}')) errors.push('Layout.astro: WhatsApp alternative missing');
if (!layout.includes('data-track="whatsapp_click"')) errors.push('Layout.astro: WhatsApp tracking missing');
if (layout.includes('class="floating-wa"') || layout.includes('class="floating-contact"')) errors.push('Layout.astro: fixed contact action can obscure mobile content');
if (home.includes('Escribir por WhatsApp')) errors.push('index.astro: WhatsApp still used as primary home CTA');
if (contact.includes('Continuar por WhatsApp')) errors.push('contacto.astro: WhatsApp still used as primary form action');
if (/firma pequeñ?a|nueva web/i.test(home + '\n' + about)) errors.push('positioning: unwanted small-firm/new-website language remains');
if (!read('public/company-self-assessment.js').includes('company_assessment_continue')) errors.push('company-self-assessment.js: continuation analytics hook missing');
if (!read('public/company-self-assessment.js').includes('sessionStorage.setItem')) errors.push('company-self-assessment.js: assessment handoff to contact form missing');
if (read('public/company-self-assessment.js').includes('mailto:')) errors.push('company-self-assessment.js: mailto must not be the primary assessment conversion path');
if (!read('public/extranjeria-triage.js').includes('immigration_triage_email_click')) errors.push('extranjeria-triage.js: analytics hook missing');

console.log(`Lead tools/contact checks: ${errors.length ? 'ERROR' : 'OK'}`);
for (const e of errors) console.error(`ERROR ${e}`);
if (errors.length) process.exit(1);

const enHome = read('src/pages/en/index.astro');
const enImmigration = read('src/pages/en/immigration/index.astro');
const enBusiness = read('src/pages/en/business/index.astro');
if (!enHome.includes('/en/contact')) errors.push('English home: contact route missing');
if (!enImmigration.includes('ExtranjeriaTriage')) errors.push('English immigration: route finder missing');
if (!enBusiness.includes('CompanySelfAssessment')) errors.push('English business: self-assessment missing');
if (layout.includes("{isEnglish ? 'Email us' : 'Email'}")) errors.push('Layout: obsolete floating WhatsApp label remains');

console.log(`English lead checks: ${errors.length ? 'ERROR' : 'OK'}`);
