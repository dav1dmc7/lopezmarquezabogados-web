import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { RETIREMENT_RULE_REGISTRY } from '../public/retirement-rule-registry.js';

const registry = RETIREMENT_RULE_REGISTRY;
assert.equal(registry.jurisdiction, 'ES');
assert.equal(registry.engineRulesVersion, '2026-12-17.10');
assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(registry.reviewedThrough));
assert.ok(registry.records.length >= 15, 'The legal registry must include the main rules and scope limits.');

const ids = registry.records.map((record) => record.id);
assert.equal(new Set(ids).size, ids.length, 'Rule IDs must be unique.');
const allowedStatuses = new Set(['implemented', 'partial', 'blocked', 'not-implemented', 'out-of-scope']);
for (const record of registry.records) {
  assert.ok(record.id && record.title && record.module, 'Every rule needs an ID, title and module.');
  assert.ok(allowedStatuses.has(record.status), `${record.id}: invalid implementation status.`);
  assert.ok(Array.isArray(record.legalBasis) && record.legalBasis.length, `${record.id}: legal basis missing.`);
  assert.ok(Array.isArray(record.sources), `${record.id}: sources must be an array.`);
  assert.ok(Array.isArray(record.limitations) && record.limitations.length, `${record.id}: scope/limitation note required.`);
  for (const source of record.sources) assert.ok(/^https:\/\//.test(source), `${record.id}: source must be HTTPS.`);
  for (const testPath of record.tests) assert.ok(existsSync(testPath), `${record.id}: missing test ${testPath}.`);
  if (record.status === 'implemented') {
    assert.ok(record.tests.length > 0, `${record.id}: an implemented rule must reference tests.`);
  }
  if (record.status === 'not-implemented' || record.status === 'out-of-scope' || record.status === 'blocked') {
    assert.ok(record.limitations.some((x) => /not|no |must|requires|fuera|no se|bloque|not automat/i.test(x)), `${record.id}: blocked/out-of-scope rule must explain the restriction.`);
  }
}

const byId = Object.fromEntries(registry.records.map((record) => [record.id, record]));
assert.equal(byId['contribution-gap-integration'].status, 'partial');
assert.match(byId['contribution-gap-integration'].rulePath, /retirement-gaps\.js/);
assert.ok(byId['contribution-gap-integration'].tests.includes('scripts/audit-retirement-gaps.mjs'));
assert.ok(byId['contribution-gap-integration'].tests.includes('scripts/audit-retirement-history.mjs'));
assert.ok(byId['contribution-gap-integration'].limitations.some((x) => /48 months/.test(x)));
assert.ok(byId['contribution-gap-integration'].limitations.some((x) => /RETA Article 322/.test(x)));
assert.equal(byId['delayed-retirement-lump-sum-and-mixed-options'].status, 'not-implemented');
assert.equal(byId['flexible-retirement'].status, 'not-implemented');
assert.equal(byId['international-career-coordination'].status, 'out-of-scope');
console.log(`Retirement rule registry audit: OK (${registry.records.length} traceable rules; statuses and source/test metadata validated).`);
