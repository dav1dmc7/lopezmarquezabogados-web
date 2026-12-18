import assert from 'node:assert/strict';
import {
  getOrdinaryAgeRule,
  getLegalAgeForEarlyRetirement,
  pensionPercentage,
  earlyRetirementReduction,
  delayedIncreasePercent,
  getRegulatoryBaseSpec,
  expectedBaseMonths,
  calculateRegulatoryBase,
  calculateRetirement,
  createBaseCsvTemplate,
  parseBaseCsv,
  parseIsoDate
} from '../public/retirement-engine.js';

const rule2026 = getOrdinaryAgeRule(2026, 459);
assert.equal(rule2026.ageMonths, 780, '2026: 38y3m -> 65 years');
assert.equal(getOrdinaryAgeRule(2026, 458).ageMonths, 802, '2026: below threshold -> 66y10m');
assert.equal(getOrdinaryAgeRule(2027, 462).ageMonths, 780, '2027: 38y6m -> 65 years');
assert.equal(getOrdinaryAgeRule(2027, 461).ageMonths, 804, '2027: below threshold -> 67 years');
assert.equal(getOrdinaryAgeRule(2028, 462).ageMonths, 780, '2028+: 38y6m -> 65 years');
assert.equal(getOrdinaryAgeRule(2028, 461).ageMonths, 804, '2028+: below threshold -> 67 years');

assert.equal(pensionPercentage(180, 2026), 50);
assert.equal(pensionPercentage(229, 2026), 60.29);
assert.equal(pensionPercentage(444, 2027), 100);
assert.equal(earlyRetirementReduction('voluntary', 24, 419).percent, 21);
assert.equal(earlyRetirementReduction('voluntary', 24, 462).percent, 19);
assert.equal(earlyRetirementReduction('involuntary', 48, 534).percent, 24);
assert.equal(earlyRetirementReduction('voluntary', 0, 420).valid, false,
  'There must be no reduction result for zero months of early retirement.');
assert.equal(delayedIncreasePercent(12), 4);
assert.equal(delayedIncreasePercent(19), 4, 'No partial 2% before the second complete year');
assert.equal(delayedIncreasePercent(30), 8, 'No 2% for exactly six remaining months');
assert.equal(delayedIncreasePercent(31), 10, '2% after more than six months beyond two complete years');

const ageTestAfter65 = getLegalAgeForEarlyRetirement(parseIsoDate('1961-01-01'), parseIsoDate('2027-01-01'), 462);
assert.equal(ageTestAfter65.ageMonths, 780, 'For an early-retirement event after age 65, the actual contribution period at the event date is used; no retrospective age-65 record is requested.');
assert.equal(ageTestAfter65.contributionMonthsForAgeTest, 462);
const ageTestBefore65 = getLegalAgeForEarlyRetirement(parseIsoDate('1962-01-01'), parseIsoDate('2026-12-01'), 420);
assert.equal(ageTestBefore65.contributionMonthsForAgeTest, 421, 'For early retirement before age 65, completed future contribution months to age 65 are projected only for the statutory-age test.');

const delayedWithoutHistoricalQualification = calculateRetirement({
  birthDate: '1961-01-01', referenceDate: '2026-12-17', retirementDate: '2028-08-01',
  contributionYears: 40, contributionMonths: 0, mode: 'delayed', regime: 'general',
  continueContributing: false, recentTwoYears: true, minimumAtOrdinaryAge: false,
  ordinaryQualificationDate: '2026-01-01', baseHistory: []
});
assert.equal(delayedWithoutHistoricalQualification.access.eligible, false,
  'Deferred retirement must remain in review when the minimum contribution period at ordinary age is not confirmed.');
assert.equal(delayedWithoutHistoricalQualification.pension, null);
const delayedMissingQualificationDate = calculateRetirement({
  birthDate: '1961-01-01', referenceDate: '2026-12-17', retirementDate: '2028-08-01',
  contributionYears: 40, contributionMonths: 0, mode: 'delayed', regime: 'general',
  continueContributing: false, recentTwoYears: true, minimumAtOrdinaryAge: true, baseHistory: []
});
assert.equal(delayedMissingQualificationDate.access.eligible, false, 'Deferred-retirement incentive is blocked when the date of first meeting ordinary requirements is not substantiated.');
assert.equal(delayedMissingQualificationDate.delayedPercent, 0);
assert.ok(delayedWithoutHistoricalQualification.access.reasons.some((reason) => /no se ha confirmado que al alcanzar la edad ordinaria/i.test(reason)));

const delayedWithHistoricalQualification = calculateRetirement({
  birthDate: '1961-01-01', referenceDate: '2026-12-17', retirementDate: '2028-08-01',
  contributionYears: 40, contributionMonths: 0, mode: 'delayed', regime: 'general',
  continueContributing: false, recentTwoYears: true, minimumAtOrdinaryAge: true,
  ordinaryQualificationDate: '2026-01-01', baseHistory: []
});
assert.equal(delayedWithHistoricalQualification.access.eligible, true);
assert.equal(delayedWithHistoricalQualification.monthsDelayed, 31);
assert.equal(delayedWithHistoricalQualification.delayedPercent, 10,
  'The deferred-retirement incentive applies 4% for each complete year plus 2% after more than six months beyond year two.');

const spec2026 = getRegulatoryBaseSpec(2026);
assert.equal(spec2026.requiredMonths, 304);
assert.equal(spec2026.reformed.selectedMonths, 302);
assert.equal(spec2026.reformed.divisor, 352.33);
const spec2027 = getRegulatoryBaseSpec(2027);
assert.equal(spec2027.requiredMonths, 308);
assert.equal(spec2027.reformed.selectedMonths, 304);
assert.equal(spec2027.reformed.divisor, 354.67);
assert.equal(spec2026.compare, true, 'The transitional 2026 calculation must compare the reformed and prior formulas.');
assert.equal(spec2026.alternative.months, 300);
assert.equal(spec2026.alternative.divisor, 350);
assert.equal(spec2027.alternative.months, 300);
assert.equal(getRegulatoryBaseSpec(2040).alternative.months, 300);
assert.equal(getRegulatoryBaseSpec(2041).alternative.months, 306);
assert.equal(getRegulatoryBaseSpec(2041).alternative.divisor, 357);
assert.equal(getRegulatoryBaseSpec(2042).alternative.months, 312);
assert.equal(getRegulatoryBaseSpec(2042).alternative.divisor, 364);
assert.equal(getRegulatoryBaseSpec(2043).alternative.months, 318);
assert.equal(getRegulatoryBaseSpec(2043).alternative.divisor, 371);
assert.equal(getRegulatoryBaseSpec(2044).alternative, null);
assert.equal(getRegulatoryBaseSpec(2041).requiredMonths, 348);
assert.equal(getRegulatoryBaseSpec(2041).reformed.selectedMonths, 324);

const date2026 = parseIsoDate('2026-12-20');
assert.ok(date2026);
const months = expectedBaseMonths(date2026, 304);
assert.equal(months.length, 304);
assert.equal(months.at(-1), '2026-10');
const history = months.map((month) => ({ month, base: 3500, ipcFactor: 1 }));
const baseResult = calculateRegulatoryBase(date2026, history);
assert.equal(baseResult.status, 'complete');
assert.equal(baseResult.chosen.formula, 'reformed', 'With equal monthly bases, the configured 302/352.33 formula is fractionally more favourable.');
assert.ok(baseResult.alternative, '2026 comparison formula must be computed.');
assert.equal(baseResult.alternative.months, 300);
assert.ok(Math.abs(baseResult.reformed.amount - (302 * 3500 / 352.33)) < 0.01);
assert.ok(Math.abs(baseResult.alternative.amount - (300 * 3500 / 350)) < 0.01);
assert.ok(Math.abs(baseResult.amount - (302 * 3500 / 352.33)) < 0.01);
const alternativeFavouredHistory = months.map((month, index) => ({
  month, base: index < 2 ? 0 : index < 4 ? 1000 : 3500, ipcFactor: 1
}));
const alternativeFavouredResult = calculateRegulatoryBase(date2026, alternativeFavouredHistory);
assert.equal(alternativeFavouredResult.status, 'complete');
assert.equal(alternativeFavouredResult.chosen.formula, 'alternative', 'The 300/350 formula must be selected when it produces the higher result.');
assert.ok(alternativeFavouredResult.alternative.amount > alternativeFavouredResult.reformed.amount);
const missingRecordRows = months.map((month) => ({ month, base: 3500, ipcFactor: 1 }));
missingRecordRows[0] = { month: months[0], base: null, ipcFactor: null, gapType: 'missing_record' };
assert.equal(calculateRegulatoryBase(date2026, missingRecordRows).status, 'incomplete', 'A missing record must not be silently treated as a legal contribution gap.');
const noObligationRows = months.map((month) => ({ month, base: 3500, ipcFactor: 1 }));
noObligationRows[0] = { month: months[0], base: null, ipcFactor: 1, gapType: 'no_obligation', integratedBase: 900 };
const integratedGapResult = calculateRegulatoryBase(date2026, noObligationRows);
assert.equal(integratedGapResult.status, 'incomplete', 'A gap must be identified but not used for a pension amount until its legal integration is calculated and validated.');
assert.ok(/bases integradas manualmente/i.test(integratedGapResult.reason));
assert.deepEqual(integratedGapResult.manualIntegratedMonths, [months[0]], 'Manually entered integration must be named and blocked.');
const unclassifiedIntegratedRows = months.map((month) => ({ month, base: 3500, ipcFactor: 1 }));
unclassifiedIntegratedRows[0] = { month: months[0], base: null, ipcFactor: 1, integratedBase: 900 };
assert.equal(calculateRegulatoryBase(date2026, unclassifiedIntegratedRows).status, 'incomplete', 'An integrated base without an explicit gap classification must be blocked.');
const partialMonthRows = months.map((month) => ({ month, base: 3500, ipcFactor: 1 }));
partialMonthRows[0] = { month: months[0], base: 600, ipcFactor: 1, gapType: 'partial_obligation' };
assert.equal(calculateRegulatoryBase(date2026, partialMonthRows).status, 'incomplete', 'A partially contributed month must not be used without its missing portion being assessed.');
const unclassifiedGapRows = months.map((month) => ({ month, base: 3500, ipcFactor: 1 }));
unclassifiedGapRows[0] = { month: months[0], base: null, ipcFactor: null };
assert.equal(calculateRegulatoryBase(date2026, unclassifiedGapRows).status, 'incomplete', 'An empty base without gap classification must be blocked.');
assert.equal(calculateRegulatoryBase(date2026, history.slice(1)).status, 'incomplete');
assert.throws(() => parseBaseCsv('month,base\n2026-10,abc'), /no numérica/i);
assert.throws(() => parseBaseCsv('month,base\n2026-10,-1'), /negativa/i);
assert.throws(() => parseBaseCsv('month,base,ipc_factor\n2026-10,1000,0'), /no positivo/i);
assert.equal(parseBaseCsv(createBaseCsvTemplate(date2026)).length, 304);
const typedGapCsv = 'month,base,ipc_factor,gap_type,integrated_base\n2001-01,,,no_obligation,900\n2001-02,,,missing_record,';
const parsedTypedGaps = parseBaseCsv(typedGapCsv);
assert.equal(parsedTypedGaps[0].gapType, 'no_obligation');
assert.equal(parsedTypedGaps[0].integratedBase, 900);
assert.equal(parsedTypedGaps[1].gapType, 'missing_record');

const ineligibleEarly = calculateRetirement({
  birthDate: '1967-02-01', referenceDate: '2026-12-17', retirementDate: '2027-01-01',
  contributionYears: 20, contributionMonths: 0, mode: 'voluntary', regime: 'general',
  continueContributing: true, recentTwoYears: true, familyStatus: 'single', baseHistory: history
});
assert.equal(ineligibleEarly.status, 'review');
assert.equal(ineligibleEarly.pension, null, 'No amount may be shown when early-retirement access is not met.');

const supportedOrdinary = calculateRetirement({
  birthDate: '1958-01-01', referenceDate: '2026-12-17', retirementDate: '2026-12-20',
  contributionYears: 40, contributionMonths: 0, mode: 'ordinary', regime: 'general',
  continueContributing: false, recentTwoYears: true, recentBaseIncreasesReviewed: true, baseHistory: history
});
assert.equal(supportedOrdinary.status, 'partial', 'A computed amount based on user-supplied, unverified CPI factors must not be labelled as a verified calculation.');
assert.equal(supportedOrdinary.pension.provisional, true);
assert.equal(supportedOrdinary.base.factorSourceStatus, 'user-supplied-unverified');
assert.equal(supportedOrdinary.base.officialIpcFactorsVerified, false);
assert.ok(supportedOrdinary.warnings.some((warning) => /serie oficial versionada del INE/i.test(warning)));
assert.equal(supportedOrdinary.pension.amountMonthly, 3000.03, 'The estimate uses the formula result below the 2026 maximum cap.');

const lowVoluntaryHistory = expectedBaseMonths(parseIsoDate('2027-01-01'), 308).map((month) => ({ month, base: 1000, ipcFactor: 1 }));
const voluntaryBelowMinimum = calculateRetirement({
  birthDate: '1962-01-01', referenceDate: '2026-12-01', retirementDate: '2027-01-01',
  contributionYears: 35, contributionMonths: 0, mode: 'voluntary', regime: 'general',
  continueContributing: true, recentTwoYears: true, recentBaseIncreasesReviewed: true,
  familyStatus: 'single', baseHistory: lowVoluntaryHistory
});
assert.equal(voluntaryBelowMinimum.access.eligible, false,
  'Voluntary early retirement must be blocked if the estimated pension does not exceed the applicable age-65 minimum.');
assert.equal(voluntaryBelowMinimum.pension, null,
  'No pension amount may be shown when the voluntary early-retirement minimum test fails.');
assert.equal(voluntaryBelowMinimum.minPensionCheck.status, 'not-above');
assert.ok(voluntaryBelowMinimum.access.reasons.some((reason) => /pensión mínima/i.test(reason)));
const unreviewedBaseIncreases = calculateRetirement({
  birthDate: '1958-01-01', referenceDate: '2026-12-17', retirementDate: '2026-12-20',
  contributionYears: 40, contributionMonths: 0, mode: 'ordinary', regime: 'general',
  continueContributing: false, recentTwoYears: true, recentBaseIncreasesReviewed: false, baseHistory: history
});
assert.equal(unreviewedBaseIncreases.pension, null, 'A complete base history is not enough if the special base-increase review has not been confirmed.');
assert.match(unreviewedBaseIncreases.pensionUnavailableReason, /incrementos de bases/i);
const projectedContributions = calculateRetirement({
  birthDate: '1962-01-01', referenceDate: '2026-12-17', retirementDate: '2027-12-17',
  contributionYears: 39, contributionMonths: 0, mode: 'ordinary', regime: 'general',
  continueContributing: true, recentTwoYears: true, baseHistory: []
});
assert.ok(projectedContributions.warnings.some((warning) => /proyecta cotización continua/i.test(warning)),
  'Future contribution projections must be identified as assumptions.');
const projectedBaseDiagnostic = { projectedMonths: ['2027-01', '2027-02'] };
const projectedBaseEstimate = calculateRetirement({
  birthDate: '1959-01-01', referenceDate: '2026-12-17', retirementDate: '2027-12-17',
  contributionYears: 39, contributionMonths: 0, mode: 'ordinary', regime: 'general',
  continueContributing: true, recentTwoYears: true, historyDiagnostic: projectedBaseDiagnostic, baseHistory: []
});
assert.ok(projectedBaseEstimate.warnings.some((warning) => /meses desde el mes de referencia/i.test(warning)),
  'Future or open monthly base records must be identified as assumptions.');

const outsideScope = calculateRetirement({
  birthDate: '1958-01-01', referenceDate: '2026-12-17', retirementDate: '2026-12-20',
  contributionYears: 40, contributionMonths: 0, mode: 'ordinary', regime: 'mixed',
  continueContributing: false, recentTwoYears: true, baseHistory: history
});
assert.equal(outsideScope.pension, null, 'Mixed/multiple regimes must not receive an unsupported amount.');


const futureRetirementDate = parseIsoDate('2028-01-02');
const futureMonths = expectedBaseMonths(futureRetirementDate, 312);
const futureHistory = futureMonths.map((month) => ({ month, base: 3500, ipcFactor: 1.1 }));
const noFutureCap = calculateRetirement({
  birthDate: '1959-01-01', referenceDate: '2026-12-17', retirementDate: '2028-01-02',
  contributionYears: 40, contributionMonths: 0, mode: 'ordinary', regime: 'general',
  continueContributing: true, recentTwoYears: true, baseHistory: futureHistory
});
assert.equal(noFutureCap.base.status, 'complete');
assert.equal(noFutureCap.pension, null, 'Do not extrapolate the 2027 maximum pension ceiling into later years.');
assert.match(noFutureCap.pensionUnavailableReason, /No hay una cuantía máxima legal/i);

const serviceCreditOnlyForAccess = calculateRetirement({
  birthDate: '1962-01-01', referenceDate: '2026-12-17', retirementDate: '2027-01-01',
  contributionYears: 34, contributionMonths: 0, militaryServiceMonths: 12,
  mode: 'voluntary', regime: 'general', continueContributing: false, recentTwoYears: true,
  familyStatus: 'single', baseHistory: []
});
assert.equal(serviceCreditOnlyForAccess.contributionMonthsForEarlyAccess, 420);
assert.equal(serviceCreditOnlyForAccess.contributionMonths, 408, 'Military service must not increase the contribution percentage/bracket.');
assert.equal(serviceCreditOnlyForAccess.access.reasons.some((reason) => /35 años/.test(reason)), false);

const involuntaryServiceCreditOnlyForAccess = calculateRetirement({
  birthDate: '1962-01-01', referenceDate: '2026-12-17', retirementDate: '2027-01-01',
  contributionYears: 32, contributionMonths: 0, militaryServiceMonths: 12,
  mode: 'involuntary', regime: 'general', continueContributing: false, recentTwoYears: true,
  jobseekerSixMonths: true, qualifyingCauseType: 'judicialTermination', causeProof: true,
  baseHistory: []
});
assert.equal(involuntaryServiceCreditOnlyForAccess.contributionMonthsForEarlyAccess, 396,
  'Up to 12 months of compulsory service may count towards the 33-year involuntary early-retirement access minimum.');
assert.equal(involuntaryServiceCreditOnlyForAccess.contributionMonths, 384,
  'Compulsory service must not increase the actual contribution period used for the coefficient tranche or pension percentage.');
assert.equal(involuntaryServiceCreditOnlyForAccess.access.reasons.some((reason) => /33 años/.test(reason)), false);

const missingCauseType = calculateRetirement({
  birthDate: '1963-01-01', referenceDate: '2026-12-17', retirementDate: '2027-01-01',
  contributionYears: 40, contributionMonths: 0, mode: 'involuntary', regime: 'general',
  continueContributing: false, recentTwoYears: true, jobseekerSixMonths: true,
  qualifyingCauseType: '', causeProof: true, baseHistory: []
});
assert.equal(missingCauseType.access.eligible, false);
assert.ok(missingCauseType.access.reasons.some((reason) => /causas legales tasadas/.test(reason)));


const futureEarlyHistory = expectedBaseMonths(parseIsoDate('2028-01-01'), 312).map((month) => ({ month, base: 2000, ipcFactor: 1 }));
const futureEarlyWithoutMinimum = calculateRetirement({
  birthDate: '1963-01-01', referenceDate: '2026-12-17', retirementDate: '2028-01-01',
  contributionYears: 35, contributionMonths: 0, mode: 'voluntary', regime: 'general',
  continueContributing: true, recentTwoYears: true, recentBaseIncreasesReviewed: true,
  familyStatus: 'single', baseHistory: futureEarlyHistory
});
assert.equal(futureEarlyWithoutMinimum.access.eligible, false, 'Voluntary early retirement must not be marked eligible when the age-65 minimum reference is not configured.');
assert.equal(futureEarlyWithoutMinimum.pension, null, 'No pension amount should be displayed where the legal minimum test cannot be checked.');

console.log('Retirement engine audit: OK (age, contribution percentage, early coefficients, deferred-retirement qualification, projection warning, regulatory base, CSV, eligibility and scope guards).');
