/**
 * Pure severance-estimation rules shared by browser UI and automated tests.
 * The annualized salary divisor remains 365 days in leap and non-leap years.
 * Service periods use the CGPJ month-completion convention: each partial month
 * counts as a full month. This estimates statutory scenarios; it does not
 * classify a dismissal or determine legal entitlement.
 */
export const TRANSITION_DATE = new Date(Date.UTC(2012, 1, 12));

export function parseIsoDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (!year || !month || !day || Number.isNaN(date.getTime())
    || date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return date;
}

export function serviceMonths(start, end) {
  if (!(start instanceof Date) || !(end instanceof Date) || Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) return 0;
  const wholeMonthDifference = (end.getUTCFullYear() - start.getUTCFullYear()) * 12
    + end.getUTCMonth() - start.getUTCMonth();
  const includesPartialMonth = end.getUTCDate() >= start.getUTCDate() ? 1 : 0;
  return Math.max(1, wholeMonthDifference + includesPartialMonth);
}

export function salaryToDaily(amount, period = 'annual') {
  const value = Number(amount);
  if (!Number.isFinite(value) || value <= 0) throw new RangeError('Salary must be a positive finite number.');
  switch (period) {
    case 'annual': return value / 365;
    case 'monthly12': return (value * 12) / 365;
    case 'monthly13': return (value * 13) / 365;
    case 'monthly14': return (value * 14) / 365;
    case 'monthly15': return (value * 15) / 365;
    case 'monthly16': return (value * 16) / 365;
    case 'daily': return value;
    default: throw new RangeError('Unsupported salary period.');
  }
}

export function localTodayDate(now = new Date()) {
  if (!(now instanceof Date) || Number.isNaN(now.getTime())) throw new TypeError('A valid reference date is required.');
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}

function assertCalculationInput(start, end, dailySalary, referenceDate = localTodayDate()) {
  if (!(start instanceof Date) || !(end instanceof Date) || Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) throw new TypeError('Valid start and end dates are required.');
  if (!(referenceDate instanceof Date) || Number.isNaN(referenceDate.getTime())) throw new TypeError('A valid reference date is required.');
  const today = new Date(Date.UTC(referenceDate.getUTCFullYear(), referenceDate.getUTCMonth(), referenceDate.getUTCDate()));
  const startDay = Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate());
  if (startDay > today.getTime()) throw new RangeError('Employment start date cannot be in the future.');
  if (end < start) throw new RangeError('End date cannot be earlier than start date.');
  if (!Number.isFinite(dailySalary) || dailySalary <= 0) throw new RangeError('Daily salary must be a positive finite number.');
}

export function calculateObjective(start, end, dailySalary, referenceDate = localTodayDate()) {
  assertCalculationInput(start, end, dailySalary, referenceDate);
  const months = serviceMonths(start, end);
  const rawDays = months * (20 / 12);
  const capDays = 360;
  const days = Math.min(rawDays, capDays);
  return { amount: days * dailySalary, days, months, cap: capDays * dailySalary, capDays, scenario: 'objective', legacy: false };
}

export function calculateUnfair(start, end, dailySalary, referenceDate = localTodayDate()) {
  assertCalculationInput(start, end, dailySalary, referenceDate);
  if (start >= TRANSITION_DATE) {
    const months = serviceMonths(start, end);
    const capDays = 720;
    const days = Math.min(months * (33 / 12), capDays);
    return { amount: days * dailySalary, days, months, cap: capDays * dailySalary, capDays, scenario: 'unfair', legacy: false };
  }

  const lastPreTransitionDay = new Date(TRANSITION_DATE.getTime() - 86400000);
  const preEnd = end < TRANSITION_DATE ? end : lastPreTransitionDay;
  const preMonths = serviceMonths(start, preEnd);
  const postMonths = end >= TRANSITION_DATE ? serviceMonths(TRANSITION_DATE, end) : 0;
  const preDays = preMonths * (45 / 12);
  const postDays = postMonths * (33 / 12);
  const rawDays = preDays + postDays;
  const standardCapDays = 720;
  const legacyCapDays = Math.min(preDays, 1260);
  const capDays = preDays > standardCapDays ? legacyCapDays : standardCapDays;
  const days = Math.min(rawDays, capDays);
  return {
    amount: days * dailySalary, days, months: serviceMonths(start, end),
    cap: capDays * dailySalary, capDays, scenario: 'unfair', legacy: true,
    preMonths, postMonths, preDays, postDays
  };
}
