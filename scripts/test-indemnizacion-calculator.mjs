import test from 'node:test';
import assert from 'node:assert/strict';
import { parseIsoDate, serviceMonths, salaryToDaily, calculateObjective, calculateUnfair, localTodayDate } from '../public/indemnizacion-calculation.mjs';

const date = (value) => { const parsed = parseIsoDate(value); assert.ok(parsed, `Expected valid ISO date: ${value}`); return parsed; };

test('strict ISO date parser rejects impossible dates and accepts leap-day dates', () => {
  assert.equal(parseIsoDate('2025-02-29'), null);
  assert.equal(parseIsoDate('2024-02-29')?.toISOString(), '2024-02-29T00:00:00.000Z');
  assert.equal(parseIsoDate('29/02/2024'), null);
});

test('salary conversion supports annual, monthly 12–16-pay and daily gross inputs', () => {
  assert.equal(salaryToDaily(36500, 'annual'), 100);
  assert.equal(salaryToDaily(3000, 'monthly12'), 36000 / 365);
  assert.equal(salaryToDaily(3000, 'monthly13'), 39000 / 365);
  assert.equal(salaryToDaily(3000, 'monthly14'), 42000 / 365);
  assert.equal(salaryToDaily(3000, 'monthly15'), 45000 / 365);
  assert.equal(salaryToDaily(3000, 'monthly16'), 48000 / 365);
  assert.equal(salaryToDaily(125, 'daily'), 125);
  assert.throws(() => salaryToDaily(0, 'annual'), RangeError);
  assert.throws(() => salaryToDaily(1000, 'unknown'), RangeError);
});

test('annual salary divisor remains 365 even where the service period includes leap day', () => {
  assert.equal(salaryToDaily(36500, 'annual'), 100);
  const result = calculateObjective(date('2024-01-01'), date('2024-12-01'), 100);
  assert.equal(result.months, 12);
  assert.ok(Math.abs(result.days - 20) < 1e-10);
  assert.ok(Math.abs(result.amount - 2000) < 1e-8);
});

test('CGPJ month rounding counts partial months using calendar-month boundaries', () => {
  assert.equal(serviceMonths(date('2024-01-01'), date('2024-02-02')), 2);
  assert.equal(serviceMonths(date('2024-01-01'), date('2024-03-04')), 3);
  assert.equal(serviceMonths(date('2024-01-01'), date('2024-04-01')), 4);
  assert.equal(serviceMonths(date('2024-01-01'), date('2024-01-01')), 1);
  assert.equal(serviceMonths(date('2024-02-02'), date('2024-02-01')), 0);
});

test('objective dismissal uses 20 days per year and a 360-day cap', () => {
  const result = calculateObjective(date('2000-01-01'), date('2017-12-01'), 10);
  assert.equal(result.months, 216);
  assert.equal(result.days, 360);
  assert.equal(result.amount, 3600);
  assert.equal(result.capDays, 360);
});

test('unfair dismissal after 12 February 2012 uses 33 days and a 720-day cap', () => {
  const result = calculateUnfair(date('2012-02-12'), date('2040-01-01'), 10);
  assert.equal(result.days, 720);
  assert.equal(result.capDays, 720);
  assert.equal(result.amount, 7200);
  assert.equal(result.legacy, false);
});

test('pre-2012 unfair dismissal separates 45-day and 33-day periods', () => {
  const result = calculateUnfair(date('2011-02-11'), date('2013-02-12'), 12);
  assert.equal(result.preMonths, 13);
  assert.equal(result.postMonths, 13);
  assert.equal(result.preDays, 48.75);
  assert.equal(result.postDays, 35.75);
  assert.equal(result.days, 84.5);
  assert.equal(result.legacy, true);
});

test('transitional pre-2012 cap preserves more than 720 pre-transition days, up to 1260', () => {
  const cappedAtLegacy = calculateUnfair(date('1980-01-01'), date('2024-01-01'), 1);
  assert.ok(cappedAtLegacy.preDays > 720);
  assert.equal(cappedAtLegacy.days, 1260);
  assert.equal(cappedAtLegacy.capDays, 1260);
});


test('transition date applies both autonomous periods on 11 and 12 February 2012', () => {
  const result = calculateUnfair(date('2012-02-11'), date('2012-02-12'), 100);
  assert.equal(result.preMonths, 1);
  assert.equal(result.postMonths, 1);
  assert.equal(result.preDays, 3.75);
  assert.equal(result.postDays, 2.75);
  assert.equal(result.days, 6.5);
  assert.equal(result.capDays, 720);
});

test('transitional total remains capped at 720 when pre-transition accrual was below 720', () => {
  const result = calculateUnfair(date('2000-01-01'), date('2030-01-01'), 1);
  assert.ok(result.preDays < 720);
  assert.ok(result.preDays + result.postDays > 720);
  assert.equal(result.days, 720);
  assert.equal(result.capDays, 720);
});

test('transitional cap preserves the amount accrued before the reform when it exceeds 720 but not 1260', () => {
  const result = calculateUnfair(date('1995-01-01'), date('2030-01-01'), 1);
  assert.ok(result.preDays > 720 && result.preDays < 1260);
  assert.equal(result.days, result.preDays);
  assert.equal(result.capDays, result.preDays);
});

test('invalid date order is rejected by calculation functions', () => {
  assert.throws(() => calculateObjective(date('2025-03-01'), date('2025-02-01'), 100), RangeError);
});

test('42 monthly payments are capped at 1,260 salary days under the CGPJ conversion', () => {
  const result = calculateUnfair(date('1980-01-01'), date('2024-01-01'), 100);
  assert.ok(result.preDays > 1260);
  assert.equal(42 * 30, 1260);
  assert.equal(result.capDays, 1260);
  assert.equal(result.days, 1260);
  assert.equal(result.amount, 126000);
});


test('pre-transition accrual equal to exactly 42 monthly payments produces 1,260 days', () => {
  const result = calculateUnfair(date('1984-02-12'), date('2012-02-11'), 100);
  assert.equal(result.preMonths, 336);
  assert.equal(result.preDays, 1260);
  assert.equal(result.capDays, 1260);
  assert.equal(result.days, 1260);
  assert.equal(result.amount, 126000);
});

test('the exceptional transitional cap only rises above 720 days when the pre-2012 tranche already exceeds 720', () => {
  const exactly720 = calculateUnfair(date('1996-02-12'), date('2040-01-01'), 100);
  assert.equal(exactly720.preDays, 720);
  assert.equal(exactly720.capDays, 720);
  assert.equal(exactly720.days, 720);

  const justAbove720 = calculateUnfair(date('1996-02-11'), date('2040-01-01'), 100);
  assert.equal(justAbove720.preDays, 723.75);
  assert.equal(justAbove720.capDays, 723.75);
  assert.equal(justAbove720.days, 723.75);
});

test('the transitional cap never exceeds the amount accrued before 12 February 2012', () => {
  const result = calculateUnfair(date('1990-01-01'), date('2024-01-01'), 100);
  assert.ok(result.preDays > 720 && result.preDays < 1260);
  assert.equal(result.capDays, result.preDays);
  assert.equal(result.days, result.preDays);
});

test('annual gross input supports unequal extra payments and variable remuneration without multiplying one month', () => {
  const actualAnnualGross = 43750;
  assert.equal(salaryToDaily(actualAnnualGross, 'annual'), actualAnnualGross / 365);
  assert.notEqual(salaryToDaily(3000, 'monthly14'), actualAnnualGross / 365);
});

test('monthly input with 14 equal payments prorates gross annual salary over 365 days', () => {
  assert.equal(salaryToDaily(1000, 'monthly14'), 14000 / 365);
});

test('CGPJ partial-month rule applies at both sides of the month boundary', () => {
  assert.equal(serviceMonths(date('2025-01-31'), date('2025-02-01')), 1);
  assert.equal(serviceMonths(date('2025-01-01'), date('2025-01-31')), 1);
  assert.equal(serviceMonths(date('2025-01-15'), date('2025-02-14')), 1);
  assert.equal(serviceMonths(date('2025-01-15'), date('2025-02-15')), 2);
});

test('ordinary objective termination cap equals 12 statutory monthly payments at 30 days each', () => {
  const result = calculateObjective(date('2000-01-01'), date('2020-01-01'), 125);
  assert.equal(12 * 30, 360);
  assert.equal(result.capDays, 360);
  assert.equal(result.days, 360);
  assert.equal(result.amount, 45000);
});


test('future employment start dates are rejected by both calculation scenarios', () => {
  const today = localTodayDate();
  const futureStart = new Date(today.getTime() + 86400000);
  const futureEnd = new Date(today.getTime() + 45 * 86400000);
  assert.throws(() => calculateObjective(futureStart, futureEnd, 100, today), /Employment start date cannot be in the future/);
  assert.throws(() => calculateUnfair(futureStart, futureEnd, 100, today), /Employment start date cannot be in the future/);
  assert.throws(() => calculateObjective(futureStart, futureEnd, 100), /Employment start date cannot be in the future/);
  assert.doesNotThrow(() => calculateObjective(today, futureEnd, 100, today));
});

test('future termination dates are valid planned scenarios when the start date is not future', () => {
  const today = localTodayDate();
  const futureEnd = new Date(today.getTime() + 45 * 86400000);
  const result = calculateObjective(date('2020-01-01'), futureEnd, 100, today);
  assert.equal(result.scenario, 'objective');
  assert.ok(result.months > 0);
  assert.ok(result.amount > 0);
});

test('termination on the start date is accepted under the partial-month convention', () => {
  const today = localTodayDate();
  const result = calculateObjective(today, today, 100, today);
  assert.equal(result.months, 1);
  assert.ok(result.amount > 0);
});

test('today and future termination dates are accepted, while a termination before start is rejected', () => {
  const today = localTodayDate();
  const historicalStart = new Date(Date.UTC(today.getUTCFullYear() - 6, today.getUTCMonth(), Math.min(today.getUTCDate(), 28)));
  const futureEnd = new Date(today.getTime() + 365 * 86400000);
  assert.doesNotThrow(() => calculateObjective(historicalStart, today, 100, today));
  assert.doesNotThrow(() => calculateUnfair(historicalStart, futureEnd, 100, today));
  assert.throws(() => calculateObjective(date('2020-01-02'), date('2020-01-01'), 100, today), /End date cannot be earlier/);
});

test('year boundary and leap-day dates are parsed and calculated consistently', () => {
  const today = localTodayDate();
  const year = today.getUTCFullYear();
  const decemberStart = new Date(Date.UTC(year - 1, 11, 1));
  const januaryEnd = new Date(Date.UTC(year, 0, 1));
  assert.equal(serviceMonths(decemberStart, januaryEnd), 2);
  assert.equal(parseIsoDate('2024-02-29')?.toISOString(), '2024-02-29T00:00:00.000Z');
  assert.equal(parseIsoDate('2025-02-29'), null);
  const leapYear = [year - 1, year - 2, year - 3, year - 4].find((candidate) => candidate % 4 === 0 && (candidate % 100 !== 0 || candidate % 400 === 0));
  const leapStart = date(`${leapYear}-02-29`);
  const leapEnd = new Date(Date.UTC(leapYear + 2, 1, 28));
  const leapResult = calculateObjective(leapStart, leapEnd, 100, today);
  assert.ok(leapResult.months > 0);
});
