import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  calculateRegulatoryBase,
  calculateRetirement,
  expectedBaseMonths,
  getRegulatoryBaseSpec,
  parseIsoDate
} from '../public/retirement-engine.js';
import { inspectBaseHistory } from '../public/retirement-history.js';
import {
  OFFICIAL_MINIMUM_BASES,
  getAnnualMinimumBaseFloor,
  isOfficialMinimumBaseDataset
} from '../public/retirement-gaps.js';

const dataset = JSON.parse(readFileSync(new URL('../public/data/ss-minimum-bases-annual-floor.json', import.meta.url), 'utf8'));
assert.equal(isOfficialMinimumBaseDataset(dataset), true, 'The shipped annual minimum-base reference must validate.');
assert.equal(getAnnualMinimumBaseFloor(dataset, 2000)?.amount, 495.65);
assert.equal(getAnnualMinimumBaseFloor(dataset, 2025)?.amount, 1381.20);
assert.equal(getAnnualMinimumBaseFloor(dataset, 2026)?.amount, 1424.40);
assert.equal(getAnnualMinimumBaseFloor(dataset, 2027), null, 'No future value may be extrapolated.');
const corrupted = structuredClone(dataset);
corrupted.annualMinimumFloors[2000] += 1;
assert.equal(isOfficialMinimumBaseDataset(corrupted), false, 'Modified annual values must fail validation.');

const retirementDate = parseIsoDate('2026-12-20');
const referenceDate = parseIsoDate('2026-11-17');
const spec = getRegulatoryBaseSpec(2026);
const months = expectedBaseMonths(retirementDate, spec.requiredMonths);
assert.equal(months.length, 304);
assert.equal(months[0], '2001-07');
assert.equal(months.at(-1), '2026-10');

const makeHistory = () => months.map((month) => ({ month, base: 3500, ipcFactor: 1 }));
const markGaps = (count, history = makeHistory()) => {
  for (let index = 0; index < count; index += 1) {
    history[index] = { month: months[index], base: null, ipcFactor: 1, gapType: 'no_obligation' };
  }
  return history;
};

// One and 48 full, classified General Regime gaps are eligible only for a provisional annual-floor scenario.
for (const count of [1, 48]) {
  const history = markGaps(count);
  const result = calculateRegulatoryBase(retirementDate, history, null, { minimumBaseDataset: dataset, regime: 'general' });
  assert.equal(result.status, 'complete', `${count} complete General Regime gaps should be calculable as a conservative scenario.`);
  assert.equal(result.integrationPrecision, 'annual-lower-bound');
  assert.equal(result.integratedMonths, result.allWindowGapCounts[result.chosen.formula]);
  assert.ok(result.minimumBaseProvenance?.months.length === result.integratedMonths);
  assert.ok(result.amount > 0);
  assert.equal(result.allWindowGapCounts.reformed, count);
  assert.equal(result.allWindowGapCounts.alternative, Math.max(0, count - 4), 'The shorter legacy window excludes the four oldest months.');
}

// A 49th gap in the 304-month reformed window blocks the comparison, even though the alternative window is shorter.
const fortyNine = calculateRegulatoryBase(retirementDate, markGaps(49), null, { minimumBaseDataset: dataset, regime: 'general' });
assert.equal(fortyNine.status, 'incomplete');
assert.match(fortyNine.reason, /49 meses/);

// No annual official reference, corrupted reference, or future year: never invent or extrapolate a floor.
const noReference = calculateRegulatoryBase(retirementDate, markGaps(1), null, { minimumBaseDataset: null, regime: 'general' });
assert.equal(noReference.status, 'incomplete');
assert.match(noReference.reason, /No existe una base mínima anual oficial/);
const corruptedReference = calculateRegulatoryBase(retirementDate, markGaps(1), null, { minimumBaseDataset: corrupted, regime: 'general' });
assert.equal(corruptedReference.status, 'incomplete');

// Distinct legal/documentary situations must not be mistaken for a full no-obligation month.
for (const [gapType, row, expected] of [
  ['missing_record', { base: null, integratedBase: null }, /registros no disponibles/],
  ['partial_obligation', { base: 1200 }, /obligación de cotizar solo durante una parte/],
  ['', { base: null }, /no están clasificados/],
  ['no_obligation', { base: null, integratedBase: 900 }, /bases integradas manualmente/]
]) {
  const history = makeHistory();
  history[0] = { month: months[0], ipcFactor: 1, gapType, ...row };
  const result = calculateRegulatoryBase(retirementDate, history, null, { minimumBaseDataset: dataset, regime: 'general' });
  assert.equal(result.status, 'incomplete', `${gapType || 'unclassified'} must not be silently integrated.`);
  assert.match(result.reason, expected);
}

// RETA and mixed/other regimes have separate rules; Article 209.1.b is not applied to them.
for (const regime of ['reta', 'mixed', 'classes', 'other']) {
  const result = calculateRegulatoryBase(retirementDate, markGaps(1), null, { minimumBaseDataset: dataset, regime });
  assert.equal(result.status, 'incomplete');
  assert.match(result.reason, /artículo 322 LGSS/);
}

// The diagnostic must report conservative support, but never claim a fully verified entitlement.
const supportedDiagnostic = inspectBaseHistory(markGaps(48), retirementDate, referenceDate, null, dataset, 'general');
assert.equal(supportedDiagnostic.gapIntegrationUnsupported, false);
assert.equal(supportedDiagnostic.minimumBasePrecision, 'annual-lower-bound');
assert.equal(supportedDiagnostic.structurallyComplete, true);
assert.equal(supportedDiagnostic.canProduceVerifiedAmount, false);
const blockedDiagnostic = inspectBaseHistory(markGaps(49), retirementDate, referenceDate, null, dataset, 'general');
assert.equal(blockedDiagnostic.gapIntegrationUnsupported, true);
assert.equal(blockedDiagnostic.status, 'incomplete');
const retaDiagnostic = inspectBaseHistory(markGaps(1), retirementDate, referenceDate, null, dataset, 'reta');
assert.equal(retaDiagnostic.gapIntegrationUnsupported, true);
const missingFloorDiagnostic = inspectBaseHistory(markGaps(1), retirementDate, referenceDate, null, null, 'general');
assert.equal(missingFloorDiagnostic.gapIntegrationUnsupported, true);

// End-to-end result: a lower-bound gap scenario is always labelled provisional/partial.
const endToEnd = calculateRetirement({
  birthDate: '1958-01-01',
  referenceDate: '2026-11-17',
  retirementDate: '2026-12-20',
  contributionYears: 40,
  contributionMonths: 0,
  mode: 'ordinary',
  regime: 'general',
  continueContributing: false,
  recentTwoYears: true,
  recentBaseIncreasesReviewed: true,
  baseHistory: markGaps(1),
  minimumBaseDataset: dataset
});
assert.ok(endToEnd.pension, 'The bounded General Regime scenario should produce a provisional estimate when all other gates pass.');
assert.equal(endToEnd.status, 'partial');
assert.equal(endToEnd.pension.provisional, true);
assert.equal(endToEnd.pension.integrationPrecision, 'annual-lower-bound');
assert.ok(endToEnd.warnings.some((warning) => /suelo orientativo/.test(warning)));

console.log('Retirement gaps audit: OK (official annual-floor integrity, 1/48/49-month boundaries, formula windows, regime guards, gap classifications, provenance and provisional amount).');
