import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = process.cwd();
const errors = [];
const manifestPath = join(root, 'docs/release-approval.json');
const packageSource = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const deployCommand = packageSource.scripts?.deploy ?? '';
const workflowPath = join(root, '.github/workflows/verify.yml');
const workflow = existsSync(workflowPath) ? readFileSync(workflowPath, 'utf8') : '';
const catalanManifest = JSON.parse(readFileSync(join(root, 'src/data/catalanPages.json'), 'utf8'));
let approval;

if (!deployCommand.includes('npm run verify && npm run audit:release-readiness && npm run db:migrate:production && wrangler deploy')) {
  errors.push('Deploy command must run technical verification, release readiness and then Wrangler in that order.');
}
if (!workflow.includes('npm run audit:release-readiness') || !workflow.includes('needs: verify')) {
  errors.push('GitHub Actions must run the release preflight after technical verification.');
}
try { approval = JSON.parse(readFileSync(manifestPath, 'utf8')); }
catch { errors.push('Missing or invalid docs/release-approval.json.'); }

function astroPages(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return astroPages(path);
    return path.endsWith('.astro') ? [path] : [];
  });
}

const pagesRoot = join(root, 'src/pages');
const spanishPages = astroPages(pagesRoot).filter((path) =>
  !path.includes(`${join('src/pages', 'en')}/`) &&
  !path.includes(`${join('src/pages', 'ca')}/`) &&
  !path.endsWith(`${join('src/pages', '404.astro')}`) && !path.endsWith(`${join('src/pages', 'gestion-captacion.astro')}`)
);
const spanishRoutes = new Set(spanishPages.map((path) => {
  const relativePath = relative(pagesRoot, path).replaceAll('\\', '/').replace(/\.astro$/, '');
  const route = `/${relativePath}`.replace(/\/index$/, '');
  return route === '/index' || route === '' ? '/' : route;
}));
const catalanEnabled = process.env.PUBLIC_CATALAN_RELEASE_ENABLED === 'true' || /PUBLIC_CATALAN_RELEASE_ENABLED=true/.test(packageSource.scripts?.build ?? '');
const requiredApprovals = [
  ['operatorAndProfessionalDisclosureReviewed', 'public operator identity and professional disclosures, plus the client identification process'],
  ['privacyAndProcessingReviewed', 'privacy notice, providers, transfers and retention'],
  ['serviceScopeConfirmed', 'actual legal-service scope'],
  ['legalSpanishAndEnglishReviewed', 'Spanish and English legal content'],
  ['contactStagingEndToEndVerified', 'contact flow end-to-end in staging']
];

if (approval?.schemaVersion !== 1) errors.push('Approval manifest schemaVersion must be 1.');
for (const [field, label] of requiredApprovals) {
  if (approval?.[field] !== true) errors.push(`Pending approval: ${label}.`);
  if (typeof approval?.evidence?.[field] !== 'string' || !approval.evidence[field].trim()) errors.push(`Missing review evidence: ${label}.`);
}
if (typeof approval?.reviewerRole !== 'string' || !approval.reviewerRole.trim()) errors.push('Approval manifest needs the reviewer role (no personal name required).');
const reviewDate = approval?.reviewedAt;
const parsedDate = typeof reviewDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(reviewDate) ? new Date(`${reviewDate}T00:00:00Z`) : null;
if (parsedDate === null || Number.isNaN(parsedDate.valueOf()) || parsedDate.toISOString().slice(0, 10) !== reviewDate) errors.push('Approval manifest needs a valid reviewedAt date in YYYY-MM-DD format.');

if (catalanEnabled) {
  for (const [field, label] of [
    ['catalanTranslationReviewed', 'professional Catalan translation review'],
    ['catalanLegalReviewed', 'Catalan legal review']
  ]) {
    if (approval?.[field] !== true) errors.push(`Pending approval: ${label}.`);
    if (typeof approval?.evidence?.[field] !== 'string' || !approval.evidence[field].trim()) errors.push(`Missing review evidence: ${label}.`);
  }
  const approvedRoutes = Array.isArray(approval?.approvedSourceRoutes) ? approval.approvedSourceRoutes : [];
  const approvedRouteSet = new Set(approvedRoutes);
  if (approvedRouteSet.size !== approvedRoutes.length) errors.push('Approval manifest contains duplicate approved source routes.');
  const requiredCaRoutes = catalanManifest.map((page) => page.sourcePath);
  if (approvedRouteSet.size !== requiredCaRoutes.length || requiredCaRoutes.some((route) => !approvedRouteSet.has(route))) {
    errors.push(`Catalan approval coverage is ${approvedRouteSet.size}/${requiredCaRoutes.length} source routes.`);
  }
} else {
  console.log(`Catalan content: ${catalanManifest.length} pages prepared; release gate remains closed pending professional sign-off.`);
}

console.log(`Release approval: ${errors.length ? 'BLOCKED' : 'READY'}`);
console.log(`Spanish routes: ${spanishRoutes.size}; Catalan content records: ${catalanManifest.length}; Catalan release: ${catalanEnabled ? 'enabled' : 'deferred'}`);
for (const error of errors) console.error(`BLOCKER ${error}`);
if (errors.length) process.exit(1);
