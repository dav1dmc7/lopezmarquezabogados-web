import assert from 'node:assert/strict';
import { expectedBaseMonths, getRegulatoryBaseSpec, parseIsoDate, calculateRetirement } from '../public/retirement-engine.js';
import { inspectBaseHistory } from '../public/retirement-history.js';
import { readFileSync } from 'node:fs';
const minimumBaseDataset = JSON.parse(readFileSync(new URL('../public/data/ss-minimum-bases-annual-floor.json', import.meta.url), 'utf8'));

const retirementDate = parseIsoDate('2026-12-20');
const referenceDate = parseIsoDate('2026-11-17');
const months = expectedBaseMonths(retirementDate, getRegulatoryBaseSpec(2026).requiredMonths);
const completeRows = months.map((month) => ({ month, base: 3500, ipcFactor: 1 }));

const complete = inspectBaseHistory(completeRows, retirementDate, referenceDate);
assert.equal(complete.status, 'provisional');
assert.equal(complete.requiredMonths, 304);
assert.equal(complete.uniqueMonths, 304);
assert.equal(complete.missingMonths.length, 0);
assert.equal(complete.unverifiedIpcFactors.length, 280, 'For 2026, the 280 months older than the final 24 need CPI factors.');
assert.equal(complete.officialIpcFactorsVerified, false);
assert.equal(complete.canProduceVerifiedAmount, false);
assert.equal(complete.structurallyComplete, true);

const missingRow = inspectBaseHistory(completeRows.slice(1), retirementDate, referenceDate);
assert.equal(missingRow.status, 'incomplete');
assert.equal(missingRow.missingMonths.length, 1, 'An absent file row must be detected separately from a legal gap.');

const duplicateRows = [...completeRows, { ...completeRows[0] }];
const duplicate = inspectBaseHistory(duplicateRows, retirementDate, referenceDate);
assert.equal(duplicate.status, 'invalid');
assert.deepEqual(duplicate.duplicateMonths, [months[0]]);

const invalidMonthRows = [...completeRows];
invalidMonthRows[0] = { ...invalidMonthRows[0], month: '2026-13' };
const invalidMonth = inspectBaseHistory(invalidMonthRows, retirementDate, referenceDate);
assert.equal(invalidMonth.status, 'invalid');
assert.equal(invalidMonth.invalidMonths.length, 1);

const noObligationRows = completeRows.map((row) => ({ ...row }));
noObligationRows[0] = { month: months[0], base: null, ipcFactor: 1, gapType: 'no_obligation' };
assert.equal(inspectBaseHistory(noObligationRows, retirementDate, referenceDate).noObligationMonths.length, 1);
const boundedGapDiagnostic = inspectBaseHistory(noObligationRows, retirementDate, referenceDate, null, minimumBaseDataset, 'general');
assert.equal(boundedGapDiagnostic.gapIntegrationUnsupported, false);
assert.equal(boundedGapDiagnostic.minimumBasePrecision, 'annual-lower-bound');
assert.equal(boundedGapDiagnostic.canProduceVerifiedAmount, false, 'A conservative floor never counts as a verified amount.');
const retaGapDiagnostic = inspectBaseHistory(noObligationRows, retirementDate, referenceDate, null, minimumBaseDataset, 'reta');
assert.equal(retaGapDiagnostic.gapIntegrationUnsupported, true, 'RETA gaps must not inherit Article 209.1.b General Regime treatment.');

const missingRecordRows = completeRows.map((row) => ({ ...row }));
missingRecordRows[0] = { month: months[0], base: null, ipcFactor: 1, gapType: 'missing_record' };
assert.equal(inspectBaseHistory(missingRecordRows, retirementDate, referenceDate).missingRecords.length, 1);

const partialRows = completeRows.map((row) => ({ ...row }));
partialRows[0] = { month: months[0], base: 1200, ipcFactor: 1, gapType: 'partial_obligation' };
assert.equal(inspectBaseHistory(partialRows, retirementDate, referenceDate).partialObligationMonths.length, 1);

const unclassifiedRows = completeRows.map((row) => ({ ...row }));
unclassifiedRows[0] = { month: months[0], base: null, ipcFactor: 1, gapType: '' };
assert.equal(inspectBaseHistory(unclassifiedRows, retirementDate, referenceDate).unclassifiedMonths.length, 1);

const zeroBaseRows = completeRows.map((row) => ({ ...row }));
zeroBaseRows[0] = { month: months[0], base: 0, ipcFactor: 1, gapType: '' };
assert.equal(inspectBaseHistory(zeroBaseRows, retirementDate, referenceDate).zeroBaseMonths.length, 1);

const missingFactorRows = completeRows.map((row) => ({ ...row }));
missingFactorRows[0] = { ...missingFactorRows[0], ipcFactor: null };
assert.equal(inspectBaseHistory(missingFactorRows, retirementDate, referenceDate).missingIpcFactors.length, 1);

const nominalFactorRows = completeRows.map((row) => ({ ...row }));
nominalFactorRows[nominalFactorRows.length - 1] = { ...nominalFactorRows.at(-1), ipcFactor: null };
assert.equal(inspectBaseHistory(nominalFactorRows, retirementDate, referenceDate).missingIpcFactors.length, 0,
  'The last 24 months are nominal and do not require CPI factors.');

const projected = inspectBaseHistory(completeRows, retirementDate, parseIsoDate('2026-08-15'));
assert.equal(projected.projectedMonths.length, 3, 'Months from the reference month onward are flagged as current/open or projected.');

const outsideRows = [...completeRows, { month: '1990-01', base: 1000, ipcFactor: 1 }];
assert.equal(inspectBaseHistory(outsideRows, retirementDate, referenceDate).outsideWindowMonths.length, 1);

const integratedRows = completeRows.map((row) => ({ ...row }));
integratedRows[0] = { month: months[0], base: null, ipcFactor: 1, integratedBase: 900, gapType: 'no_obligation' };
assert.equal(inspectBaseHistory(integratedRows, retirementDate, referenceDate).integratedBaseMonths.length, 1);

const invalidDates = inspectBaseHistory(completeRows, '2026-12-20', '2027-01-01');
assert.equal(invalidDates.status, 'invalid');

const pensionEstimate = calculateRetirement({
  birthDate: '1958-01-01', referenceDate: '2026-11-17', retirementDate: '2026-12-20',
  contributionYears: 40, contributionMonths: 0, mode: 'ordinary', regime: 'general',
  continueContributing: false, recentTwoYears: true, recentBaseIncreasesReviewed: true,
  baseHistory: completeRows
});
assert.equal(pensionEstimate.status, 'partial');
assert.equal(pensionEstimate.pension.provisional, true);
assert.equal(pensionEstimate.pension.factorSourceStatus, 'user-supplied-unverified');

console.log('Retirement history audit: OK (monthly coverage, duplicates, gap classification, IPC provenance, projections and scope guards).');
