import { RETIREMENT_RULES } from './retirement-rules.js';
import { getOfficialIpcFactor, isOfficialIpcDataset } from './retirement-ipc.js';
import { getAnnualMinimumBaseFloor, isOfficialMinimumBaseDataset } from './retirement-gaps.js';

const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;
const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
const numeric = (value) => Number.isFinite(Number(value)) ? Number(value) : null;

export function parseIsoDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ''))) return null;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day ? date : null;
}

export function isoDate(date) {
  return date.toISOString().slice(0, 10);
}

export function addMonthsUtc(date, months) {
  const targetMonth = date.getUTCMonth() + months;
  const first = new Date(Date.UTC(date.getUTCFullYear(), targetMonth, 1));
  const lastDay = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  first.setUTCDate(Math.min(date.getUTCDate(), lastDay));
  return first;
}

export function addAgeUtc(birthDate, months) {
  return addMonthsUtc(birthDate, months);
}

export function wholeMonthsBetween(start, end) {
  if (end < start) return -wholeMonthsBetween(end, start);
  let months = (end.getUTCFullYear() - start.getUTCFullYear()) * 12 + end.getUTCMonth() - start.getUTCMonth();
  if (end.getUTCDate() < start.getUTCDate()) months -= 1;
  return Math.max(0, months);
}

export function monthsIncludingFractionsBetween(start, end) {
  if (end <= start) return 0;
  const whole = wholeMonthsBetween(start, end);
  return addMonthsUtc(start, whole).getTime() === end.getTime() ? whole : whole + 1;
}

export function getOrdinaryAgeRule(year, contributionMonths) {
  const schedule = year <= 2026 ? RETIREMENT_RULES.ordinaryAge[2026] : year === 2027 ? RETIREMENT_RULES.ordinaryAge[2027] : RETIREMENT_RULES.ordinaryAge.from2028;
  const thresholdMet = contributionMonths >= schedule.contributionThresholdMonths;
  return {
    year,
    contributionThresholdMonths: schedule.contributionThresholdMonths,
    ageMonths: thresholdMet ? schedule.ageMonthsWhenThresholdMet : schedule.otherwiseAgeMonths,
    ageLabel: thresholdMet ? '65 años' : `${Math.floor(schedule.otherwiseAgeMonths / 12)} años y ${schedule.otherwiseAgeMonths % 12} meses`,
    thresholdMet
  };
}

export function getLegalAgeForEarlyRetirement(birthDate, targetDate, contributionMonthsAtTarget) {
  const age65Date = addAgeUtc(birthDate, 65 * 12);
  const before65 = targetDate < age65Date;
  // Articles 207.2 and 208.2 LGSS: solely to determine the statutory age
  // for early retirement, project contributions from the event date to age 65.
  // Once the person is already 65 or older, use the actual contribution period
  // at the event date; do not invent a retrospective age-65 contribution record.
  const monthsForThreshold = before65
    ? contributionMonthsAtTarget + wholeMonthsBetween(targetDate, age65Date)
    : contributionMonthsAtTarget;
  const testYear = Math.max(2026, before65 ? age65Date.getUTCFullYear() : targetDate.getUTCFullYear());
  const rule = getOrdinaryAgeRule(testYear, monthsForThreshold);
  return {
    ...rule,
    legalDate: addAgeUtc(birthDate, rule.ageMonths),
    contributionMonthsForAgeTest: monthsForThreshold,
    projectionUsedForLegalAge: before65,
    contributionReference: before65 ? 'projected-to-age-65-under-articles-207-208' : 'actual-at-early-retirement-event'
  };
}

export function pensionPercentage(contributionMonths, year) {
  if (contributionMonths < 180) return 0;
  const extra = contributionMonths - 180;
  const schedule = year <= 2026 ? RETIREMENT_RULES.pensionPercentage[2026] : RETIREMENT_RULES.pensionPercentage.from2027;
  const first = Math.min(extra, schedule.firstMonths);
  const later = Math.min(Math.max(0, extra - schedule.firstMonths), schedule.laterMaximumMonths);
  const percentage = Math.min(100, schedule.baseRate + first * schedule.firstRate + later * schedule.laterRate);
  return round2(percentage);
}

export function delayedIncreasePercent(monthsDelayed) {
  if (monthsDelayed <= 0) return 0;
  const fullYears = Math.floor(monthsDelayed / 12);
  const remainingMonths = monthsDelayed % 12;
  return fullYears * RETIREMENT_RULES.delayedRetirement.annualIncreaseRate +
    (fullYears >= 2 && remainingMonths > RETIREMENT_RULES.delayedRetirement.partialYearIncreaseAfterSecondFullYearMonths - 1
      ? RETIREMENT_RULES.delayedRetirement.partialYearIncrease : 0);
}

export function contributionBand(contributionMonths) {
  const [first, second, third] = RETIREMENT_RULES.earlyRetirementBands;
  if (contributionMonths < first) return 0;
  if (contributionMonths < second) return 1;
  if (contributionMonths < third) return 2;
  return 3;
}

export function earlyRetirementReduction(route, monthsAhead, contributionMonths, subsidyThreeMonths = false) {
  const effectiveRoute = route === 'voluntary' && subsidyThreeMonths ? 'involuntary' : route;
  const table = effectiveRoute === 'involuntary' ? RETIREMENT_RULES.involuntaryCoefficients : RETIREMENT_RULES.voluntaryCoefficients;
  const maxMonths = effectiveRoute === 'involuntary' ? 48 : 24;
  if (!Number.isInteger(monthsAhead) || monthsAhead < 1 || monthsAhead > maxMonths) {
    return { valid: false, route: effectiveRoute, percent: null, band: contributionBand(contributionMonths) };
  }
  const row = table[monthsAhead];
  if (!row) return { valid: false, route: effectiveRoute, percent: null, band: contributionBand(contributionMonths) };
  const band = contributionBand(contributionMonths);
  return { valid: true, route: effectiveRoute, percent: row[band], band, monthsAhead };
}

export function getRegulatoryBaseSpec(year) {
  if (!Number.isInteger(year) || year < 2026) throw new RangeError('Este motor de base reguladora está versionado para hechos causantes desde 2026.');
  const schedule = RETIREMENT_RULES.regulatoryBase;
  const reformed = schedule.reformed[year] || (year >= schedule.reformedOnlyFromYear ? schedule.reformed[2044] : null);
  if (!reformed) throw new RangeError('No hay una regla de base reguladora configurada para este ejercicio.');

  let alternative = null;
  if (year >= schedule.alternative.through2040.firstYear && year <= schedule.alternative.through2040.lastYear) {
    alternative = { ...schedule.alternative.through2040 };
  } else if (schedule.alternative[year]) {
    alternative = { ...schedule.alternative[year] };
  }
  if (alternative) {
    alternative.label = `${alternative.months} bases consecutivas ÷ ${alternative.divisor}`;
  }
  const requiredMonths = Math.max(reformed.windowMonths, alternative?.windowMonths || 0);
  return {
    year,
    requiredMonths,
    reformed: { ...reformed, label: `${reformed.selectedMonths} bases de mayor importe entre ${reformed.windowMonths} meses ÷ ${reformed.divisor}` },
    alternative,
    compare: Boolean(alternative)
  };
}

export function expectedBaseMonths(retirementDate, count) {
  const eventMonth = new Date(Date.UTC(retirementDate.getUTCFullYear(), retirementDate.getUTCMonth(), 1));
  const lastIncluded = addMonthsUtc(eventMonth, -2);
  const firstIncluded = addMonthsUtc(lastIncluded, -(count - 1));
  const months = [];
  for (let i = 0; i < count; i += 1) months.push(isoDate(addMonthsUtc(firstIncluded, i)).slice(0, 7));
  return months;
}

/** Month immediately before the final 24 months taken at nominal value. */
export function getIpcTargetMonth(retirementDate) {
  if (!(retirementDate instanceof Date) || Number.isNaN(retirementDate.getTime())) return null;
  const eventMonth = new Date(Date.UTC(retirementDate.getUTCFullYear(), retirementDate.getUTCMonth(), 1));
  return isoDate(addMonthsUtc(eventMonth, -26)).slice(0, 7);
}

function normalizeBaseHistory(history) {
  if (!Array.isArray(history)) return [];
  return history.map((row) => ({
    month: String(row.month || '').trim(),
    base: row.base === '' || row.base === null || row.base === undefined ? null : numeric(row.base),
    ipcFactor: row.ipcFactor === '' || row.ipcFactor === null || row.ipcFactor === undefined ? null : numeric(row.ipcFactor),
    integratedBase: row.integratedBase === '' || row.integratedBase === null || row.integratedBase === undefined ? null : numeric(row.integratedBase),
    gapType: String(row.gapType || '').trim().toLowerCase()
  }));
}

export function calculateRegulatoryBase(retirementDate, history, ipcDataset = null, options = {}) {
  const spec = getRegulatoryBaseSpec(retirementDate.getUTCFullYear());
  const rows = normalizeBaseHistory(history);
  const byMonth = new Map();
  for (const row of rows) {
    if (!MONTH_RE.test(row.month)) return { status: 'invalid', reason: `Mes no válido: ${row.month || '(vacío)'}.` };
    if (byMonth.has(row.month)) return { status: 'invalid', reason: `Mes duplicado: ${row.month}.` };
    byMonth.set(row.month, row);
  }
  const requiredMonths = expectedBaseMonths(retirementDate, spec.requiredMonths);
  const missingMonths = requiredMonths.filter((month) => !byMonth.has(month));
  if (missingMonths.length) {
    return { status: 'incomplete', reason: `Faltan ${missingMonths.length} meses del periodo legal de cálculo.`, missingMonths, spec };
  }

  const regime = options.regime || 'general';
  const minimumBaseDataset = options.minimumBaseDataset || null;
  const validMinimumBaseDataset = isOfficialMinimumBaseDataset(minimumBaseDataset);
  const validIpcDataset = isOfficialIpcDataset(ipcDataset);
  const targetMonth = getIpcTargetMonth(retirementDate);
  const officialIpcMonths = [];
  const userIpcMonths = [];
  const missingFactors = [];
  const unresolved = [];
  const unclassifiedIntegratedMonths = [];
  const classifiedNoObligationMonths = [];
  const allGapMonths = [];
  const manualIntegratedMonths = [];
  const missingRecords = [];
  const partialObligationMonths = [];

  const allowedGapTypes = ['', 'no_obligation', 'missing_record', 'partial_obligation'];
  for (const month of requiredMonths) {
    const row = byMonth.get(month);
    if (!allowedGapTypes.includes(row.gapType)) return { status: 'invalid', reason: `Clasificación de laguna no válida en ${month}: ${row.gapType}.` };
    if (row.gapType === 'no_obligation' && row.base !== null) {
      return { status: 'invalid', reason: `El mes ${month} está marcado sin obligación de cotizar pero también contiene una base ordinaria.` };
    }
    if (row.gapType === 'missing_record') {
      missingRecords.push(month);
      if (row.base !== null || row.integratedBase !== null) return { status: 'invalid', reason: `El mes ${month} está marcado como registro no disponible y no puede contener una base.` };
    }
    if (row.gapType === 'partial_obligation') partialObligationMonths.push(month);
    if (row.gapType === 'no_obligation') {
      classifiedNoObligationMonths.push(month);
      allGapMonths.push(month);
      if (row.integratedBase !== null) manualIntegratedMonths.push(month);
    }
    if (row.integratedBase !== null) unclassifiedIntegratedMonths.push(month);
    if (row.gapType === '' && row.base === null && row.integratedBase === null) unresolved.push(month);
  }

  if (missingRecords.length) {
    return { status: 'incomplete', spec, missingRecords, reason: `${missingRecords.length} meses están marcados como registros no disponibles. No se presume que fueran lagunas legales y no se calcula una cuantía.` };
  }
  if (unresolved.length) {
    return { status: 'incomplete', spec, unclassifiedRecords: unresolved, reason: `${unresolved.length} meses sin base no están clasificados como periodo sin obligación de cotizar. La ausencia de una fila o base no se presume como laguna legal.` };
  }
  if (partialObligationMonths.length) {
    return { status: 'incomplete', spec, partialObligationMonths, reason: `${partialObligationMonths.length} meses tienen obligación de cotizar solo durante una parte del mes. Su integración requiere conocer días, jornada, grupo y base efectiva; no se aproxima con una mensualidad completa.` };
  }
  if (unclassifiedIntegratedMonths.length || manualIntegratedMonths.length) {
    return { status: 'incomplete', spec, unclassifiedIntegratedMonths, manualIntegratedMonths, reason: 'Se han introducido bases integradas manualmente. El motor no valida la regla, el mínimo de cotización ni la elegibilidad de la persona y bloquea la cuantía.' };
  }
  if (allGapMonths.length && regime !== 'general') {
    return {
      status: 'incomplete', spec, classifiedNoObligationMonths,
      reason: 'Hay meses sin obligación de cotizar en un régimen distinto del Régimen General. RETA tiene una regla específica de hasta seis meses tras la extinción de la prestación por cese de actividad (artículo 322 LGSS); otros regímenes también tienen reglas propias. No se aplica la regla general del artículo 209.1.b.'
    };
  }

  const calculateWindow = (windowMonths, kind) => {
    const months = requiredMonths.slice(-windowMonths);
    const gapMonths = months.filter((month) => byMonth.get(month).gapType === 'no_obligation');
    if (gapMonths.length > 48) {
      return {
        status: 'blocked', months, gapMonths,
        reason: `El periodo ${kind} contiene ${gapMonths.length} meses declarados sin obligación de cotizar. No se automatizan los meses 49 y siguientes: deben revisarse la integración general, la disposición transitoria 41.ª y la interpretación administrativa aplicable al hecho causante.`
      };
    }

    const prepared = [];
    const integrationDetails = [];
    const windowMissingFactors = [];
    const windowOfficialIpcMonths = [];
    const windowUserIpcMonths = [];
    let gapOrdinal = 0;

    for (let index = 0; index < months.length; index += 1) {
      const month = months[index];
      const row = byMonth.get(month);
      let nominalBase = row.base;
      let integrated = false;
      let integrationPrecision = 'none';
      let minimumFloor = null;
      if (row.gapType === 'no_obligation') {
        gapOrdinal += 1;
        const year = Number(month.slice(0, 4));
        minimumFloor = getAnnualMinimumBaseFloor(minimumBaseDataset, year);
        if (!validMinimumBaseDataset || !minimumFloor) {
          return {
            status: 'blocked', months, gapMonths, integrationDetails,
            reason: `No existe una base mínima anual oficial de referencia validada para ${year}. No se inventa ni extrapola el importe de integración.`
          };
        }
        // Article 209.1.b general first 48 months: 100% of the applicable RG minimum.
        // The annual lowest-floor reference is deliberately conservative, not group/month exact.
        nominalBase = minimumFloor.amount;
        integrated = true;
        integrationPrecision = 'annual-lower-bound';
        integrationDetails.push({ month, ordinal: gapOrdinal, percentage: 100, base: minimumFloor.amount, year, precision: integrationPrecision });
      }
      if (nominalBase === null || nominalBase === undefined || !Number.isFinite(nominalBase) || nominalBase < 0) {
        return { status: 'blocked', months, gapMonths, integrationDetails, reason: `La base del mes ${month} no es válida para el cálculo.` };
      }

      const monthsFromEnd = months.length - 1 - index;
      const isNominalPeriod = monthsFromEnd < 24;
      let factor = 1;
      let factorSource = 'nominal';
      if (!isNominalPeriod) {
        const official = validIpcDataset ? getOfficialIpcFactor(ipcDataset, month, targetMonth) : null;
        if (official) {
          factor = official.factor;
          factorSource = 'INE';
          windowOfficialIpcMonths.push(month);
          officialIpcMonths.push(month);
        } else if (row.ipcFactor !== null && row.ipcFactor > 0) {
          factor = row.ipcFactor;
          factorSource = 'user-supplied-unverified';
          windowUserIpcMonths.push(month);
          userIpcMonths.push(month);
        } else {
          windowMissingFactors.push(month);
          missingFactors.push(month);
          continue;
        }
      }
      prepared.push({
        month, nominalBase, factor, adjustedBase: nominalBase * factor,
        isNominalPeriod, factorSource, integrated, integrationPrecision
      });
    }

    if (windowMissingFactors.length) {
      return { status: 'blocked', months, gapMonths, integrationDetails, missingFactors: windowMissingFactors,
        reason: `${windowMissingFactors.length} factores IPC faltan en la ventana ${kind}; no se puede comparar la fórmula.` };
    }
    return {
      status: 'ready', months, gapMonths, prepared, integrationDetails,
      officialIpcMonths: windowOfficialIpcMonths, userIpcMonths: windowUserIpcMonths
    };
  };

  const reformedWindow = calculateWindow(spec.reformed.windowMonths, 'reformada');
  if (reformedWindow.status !== 'ready') return { ...reformedWindow, status: 'incomplete', spec, classifiedNoObligationMonths };
  const alternativeWindow = spec.alternative ? calculateWindow(spec.alternative.windowMonths, 'alternativa') : null;
  if (alternativeWindow && alternativeWindow.status !== 'ready') {
    return { ...alternativeWindow, status: 'incomplete', spec, classifiedNoObligationMonths, reformedGapCount: reformedWindow.gapMonths.length };
  }

  const reformRowsAll = reformedWindow.prepared;
  const selectedRows = [...reformRowsAll].sort((a, b) => b.adjustedBase - a.adjustedBase).slice(0, spec.reformed.selectedMonths);
  const reformedSum = selectedRows.reduce((sum, row) => sum + row.adjustedBase, 0);
  const reformed = {
    amount: reformedSum / spec.reformed.divisor,
    sum: reformedSum,
    months: spec.reformed.selectedMonths,
    windowMonths: spec.reformed.windowMonths,
    divisor: spec.reformed.divisor,
    label: spec.reformed.label,
    selectedMonths: selectedRows.map((row) => row.month).sort(),
    gapCount: reformedWindow.gapMonths.length,
    integrationDetails: reformedWindow.integrationDetails,
    selectedGapMonths: selectedRows.filter((row) => row.integrated).map((row) => row.month).sort()
  };
  let alternative = null;
  if (spec.alternative && alternativeWindow) {
    const sum = alternativeWindow.prepared.reduce((total, row) => total + row.adjustedBase, 0);
    alternative = {
      amount: sum / spec.alternative.divisor,
      sum,
      months: spec.alternative.months,
      windowMonths: spec.alternative.windowMonths,
      divisor: spec.alternative.divisor,
      label: spec.alternative.label,
      selectedMonths: alternativeWindow.prepared.map((row) => row.month),
      gapCount: alternativeWindow.gapMonths.length,
      integrationDetails: alternativeWindow.integrationDetails,
      selectedGapMonths: alternativeWindow.prepared.filter((row) => row.integrated).map((row) => row.month).sort()
    };
  }
  const chosen = alternative && alternative.amount > reformed.amount
    ? { ...alternative, formula: 'alternative' }
    : { ...reformed, formula: 'reformed' };
  const uniqueOfficialIpcMonths = [...new Set(officialIpcMonths)].sort();
  const uniqueUserIpcMonths = [...new Set(userIpcMonths)].sort();
  const uniqueMissingFactors = [...new Set(missingFactors)].sort();
  const olderMonthsCount = requiredMonths.length - 24;
  const factorSourceStatus = uniqueOfficialIpcMonths.length === olderMonthsCount
    ? 'official-verified'
    : uniqueOfficialIpcMonths.length > 0 && uniqueUserIpcMonths.length > 0
      ? 'mixed-sources-unverified'
      : uniqueUserIpcMonths.length > 0
        ? 'user-supplied-unverified'
        : 'missing-or-unverified';
  const ipcProvenance = validIpcDataset ? {
    source: 'INE',
    seriesCode: ipcDataset.metadata.seriesCode,
    seriesName: ipcDataset.metadata.seriesName,
    base: String(ipcDataset.metadata.base),
    retrievedAt: ipcDataset.metadata.retrievedAt,
    latestMonth: ipcDataset.metadata.latestMonth,
    targetMonth
  } : null;
  const minimumBaseProvenance = chosen.integrationDetails.length ? {
    source: minimumBaseDataset.metadata.source,
    precision: minimumBaseDataset.metadata.precision,
    firstYear: minimumBaseDataset.metadata.firstYear,
    lastYear: minimumBaseDataset.metadata.lastYear,
    description: minimumBaseDataset.metadata.description,
    sources: minimumBaseDataset.metadata.sources,
    appliedMonths: chosen.integrationDetails.length,
    months: chosen.integrationDetails
  } : null;
  return {
    status: 'complete',
    spec,
    alternative,
    reformed,
    chosen,
    amount: round2(chosen.amount),
    amountBeforeRounding: chosen.amount,
    monthsProcessed: chosen.windowMonths,
    ipcAdjustedMonths: chosen.windowMonths - 24,
    nominalMonths: 24,
    integratedMonths: chosen.integrationDetails.length,
    classifiedNoObligationMonths,
    allWindowGapCounts: { reformed: reformed.gapCount, alternative: alternative?.gapCount ?? null },
    integrationPrecision: chosen.integrationDetails.length ? 'annual-lower-bound' : 'not-used',
    integrationDetails: chosen.integrationDetails,
    minimumBaseProvenance,
    unclassifiedIntegratedMonths,
    sourceMonths: chosen.selectedMonths,
    ipcProvenance,
    targetMonth,
    officialIpcMonths: uniqueOfficialIpcMonths,
    userIpcMonths: uniqueUserIpcMonths,
    missingFactors: uniqueMissingFactors,
    factorSourceStatus,
    officialIpcFactorsVerified: factorSourceStatus === 'official-verified'
  };
}

function parseCsvLine(line, delimiter) {
  const cells = [];
  let current = '';
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (char === '"') {
      if (quoted && line[i + 1] === '"') { current += '"'; i += 1; }
      else quoted = !quoted;
    } else if (char === delimiter && !quoted) {
      cells.push(current.trim()); current = '';
    } else current += char;
  }
  cells.push(current.trim());
  return cells;
}

function parseLocaleNumber(value) {
  const text = String(value ?? '').trim().replace(/[€\s]/g, '');
  if (!text) return null;
  const normalized = text.includes(',') && text.lastIndexOf(',') > text.lastIndexOf('.')
    ? text.replace(/\./g, '').replace(',', '.')
    : text.replace(/,/g, '');
  const number = Number(normalized);
  return Number.isFinite(number) ? number : null;
}

export function parseBaseCsv(text) {
  const lines = String(text || '').replace(/^\uFEFF/, '').split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  if (lines.length < 2) throw new Error('El CSV no contiene cabecera y registros.');
  const firstLine = lines[0];
  const commaCount = (firstLine.match(/,/g) || []).length;
  const semicolonCount = (firstLine.match(/;/g) || []).length;
  const delimiter = semicolonCount > commaCount ? ';' : ',';
  const headers = parseCsvLine(firstLine, delimiter).map((value) => value.toLowerCase().replace(/\s+/g, '_'));
  const monthIndex = headers.indexOf('month') >= 0 ? headers.indexOf('month') : headers.indexOf('mes');
  const indexOfAny = (...names) => names.map((name) => headers.indexOf(name)).find((index) => index >= 0) ?? -1;
  const baseIndex = indexOfAny('base', 'base_cotizacion', 'contribution_base', 'base_cotitzacio');
  const factorIndex = indexOfAny('ipc_factor', 'factor_ipc', 'cpi_factor');
  const integratedIndex = indexOfAny('integrated_base', 'base_integrada');
  const gapTypeIndex = indexOfAny('gap_type', 'tipo_laguna', 'tipo_mes', 'tipus_llacuna');
  if (monthIndex < 0 || (baseIndex < 0 && integratedIndex < 0)) {
    throw new Error('La cabecera debe incluir month, base y, cuando proceda, ipc_factor e integrated_base.');
  }
  return lines.slice(1).map((line, index) => {
    const cells = parseCsvLine(line, delimiter);
    const baseText = baseIndex >= 0 ? cells[baseIndex] : '';
    const factorText = factorIndex >= 0 ? cells[factorIndex] : '';
    const integratedText = integratedIndex >= 0 ? cells[integratedIndex] : '';
    const gapType = gapTypeIndex >= 0 ? String(cells[gapTypeIndex] || '').trim().toLowerCase() : '';
    const base = parseLocaleNumber(baseText);
    const factor = parseLocaleNumber(factorText);
    const integratedBase = parseLocaleNumber(integratedText);
    if (baseText && base === null) throw new Error(`Base no numérica en la línea ${index + 2}.`);
    if (factorText && factor === null) throw new Error(`Factor IPC no numérico en la línea ${index + 2}.`);
    if (integratedText && integratedBase === null) throw new Error(`Base integrada no numérica en la línea ${index + 2}.`);
    if (base !== null && base < 0) throw new Error(`Base negativa en la línea ${index + 2}.`);
    if (factor !== null && factor <= 0) throw new Error(`Factor IPC no positivo en la línea ${index + 2}.`);
    if (integratedBase !== null && integratedBase < 0) throw new Error(`Base integrada negativa en la línea ${index + 2}.`);
    if (!['', 'no_obligation', 'missing_record', 'partial_obligation'].includes(gapType)) throw new Error(`Tipo de laguna no válido en la línea ${index + 2}.`);
    return {
      month: cells[monthIndex] || '',
      base: baseText ? base : null,
      ipcFactor: factorText ? factor : null,
      integratedBase: integratedText ? integratedBase : null,
      gapType
    };
  });
}

export function createBaseCsvTemplate(retirementDate, locale = 'es') {
  const spec = getRegulatoryBaseSpec(retirementDate.getUTCFullYear());
  const months = expectedBaseMonths(retirementDate, spec.requiredMonths);
  const headers = locale === 'ca'
    ? 'mes,base_cotitzacio,factor_ipc,tipus_llacuna,base_integrada'
    : locale === 'en'
      ? 'month,contribution_base,cpi_factor,gap_type,integrated_base'
      : 'mes,base_cotizacion,factor_ipc,tipo_laguna,base_integrada';
  const lines = [headers];
  for (const month of months) lines.push(`${month},,,,`);
  return lines.join('\r\n');
}

export function calculateRetirement(input) {
  const birthDate = parseIsoDate(input.birthDate);
  const referenceDate = parseIsoDate(input.referenceDate);
  const retirementDate = parseIsoDate(input.retirementDate);
  const issues = [];
  const warnings = [];
  if (!birthDate || !referenceDate || !retirementDate) return { status: 'invalid', issues: ['Introduce fechas válidas de nacimiento, referencia y jubilación.'] };
  if (retirementDate < referenceDate) issues.push('La fecha de jubilación no puede ser anterior a la fecha de referencia de cotización.');
  if (birthDate >= retirementDate) issues.push('La fecha de nacimiento debe ser anterior a la fecha de jubilación.');
  const years = Number(input.contributionYears);
  const months = Number(input.contributionMonths);
  const militaryServiceMonths = Number(input.militaryServiceMonths || 0);
  if (!Number.isInteger(years) || years < 0 || !Number.isInteger(months) || months < 0 || months > 11) issues.push('Introduce años completos y entre 0 y 11 meses cotizados.');
  if (!Number.isInteger(militaryServiceMonths) || militaryServiceMonths < 0 || militaryServiceMonths > RETIREMENT_RULES.qualifyingPeriods.militaryServiceCreditMaxMonths) issues.push('El servicio militar, social sustitutorio o social femenino obligatorio no puede superar 12 meses en esta simulación.');
  if (issues.length) return { status: 'invalid', issues };

  const initialContributionMonths = years * 12 + months;
  const projectionMonths = input.continueContributing ? wholeMonthsBetween(referenceDate, retirementDate) : 0;
  const contributionMonths = initialContributionMonths + projectionMonths;
  const age65Date = addAgeUtc(birthDate, 65 * 12);
  if (input.continueContributing && projectionMonths > 0) {
    warnings.push('La simulación proyecta cotización continua entre la fecha de referencia y la jubilación prevista. No contempla interrupciones, cambios de jornada ni variaciones futuras de bases; ajusta el resultado si tu trayectoria prevista no es continua.');
  }
  const earlyAccessMilitaryMonths = (input.mode === 'voluntary' || input.mode === 'involuntary') ? militaryServiceMonths : 0;
  const contributionMonthsForEarlyAccess = contributionMonths + earlyAccessMilitaryMonths;
  const ageMonths = wholeMonthsBetween(birthDate, retirementDate);
  const ordinaryRule = getOrdinaryAgeRule(retirementDate.getUTCFullYear(), contributionMonths);
  let ordinaryDate = addAgeUtc(birthDate, ordinaryRule.ageMonths);
  const legalEarlyAge = getLegalAgeForEarlyRetirement(birthDate, retirementDate, contributionMonths);
  const monthsAhead = monthsIncludingFractionsBetween(retirementDate, legalEarlyAge.legalDate);
  const mode = input.mode || 'ordinary';
  const regime = input.regime || 'general';

  if (input.hasSpecialRule) warnings.push('Has indicado circunstancias especiales (discapacidad, mutualismo, actividad con coeficientes, legislación anterior a 2013 u otra). El motor general no aplica esas reglas específicas.');
  if (regime !== 'general') warnings.push('La trayectoria incluye un régimen distinto del Régimen General o varios regímenes. El resultado económico necesita coordinación específica de regímenes.');
  if (input.international) warnings.push('Las cotizaciones de otros países requieren coordinación internacional y no se suman automáticamente como cotización española.');
  if (!input.recentTwoYears) warnings.push('No se ha confirmado el requisito de carencia específica de dos años dentro del periodo legal de quince años.');

  let access = { eligible: false, label: '', reasons: [] };
  let reduction = null;
  let delayedPercent = 0;
  let monthsDelayed = 0;
  let coefficientRoute = null;
  let minPensionCheck = null;
  let base = null;
  let pension = null;

  if (mode === 'ordinary') {
    if (ageMonths < ordinaryRule.ageMonths) access.reasons.push('Todavía no se ha alcanzado la edad ordinaria general calculada para la fecha indicada.');
    if (contributionMonths < 180) access.reasons.push('No se alcanzan los 15 años de cotización general exigidos.');
    if (!input.recentTwoYears) access.reasons.push('La carencia específica de dos años dentro de los últimos quince no está confirmada.');
    access.eligible = access.reasons.length === 0;
    access.label = access.eligible ? 'Compatible con los requisitos generales introducidos' : 'No se acreditan todos los requisitos generales introducidos';
  } else if (mode === 'delayed') {
    const ordinaryQualificationDate = parseIsoDate(input.ordinaryQualificationDate);
    const ordinaryQualificationDateValid = Boolean(ordinaryQualificationDate && ordinaryQualificationDate <= retirementDate && ordinaryQualificationDate >= age65Date);
    if (!ordinaryQualificationDate) access.reasons.push('Para analizar la jubilación demorada, indica la fecha en que reuniste por primera vez la edad legal y el periodo de cotización exigidos, según tu documentación o simulación oficial.');
    else if (!ordinaryQualificationDateValid) access.reasons.push('La fecha acreditada de cumplimiento de los requisitos ordinarios debe estar entre el 65.º cumpleaños y la fecha prevista de jubilación; revisa los supuestos especiales.');
    else {
      ordinaryDate = ordinaryQualificationDate;
      warnings.push('La fecha en que se reunieron los requisitos ordinarios se ha introducido manualmente. El motor no la contrasta con la resolución o el expediente de la Seguridad Social.');
    }
    if (retirementDate <= ordinaryDate) access.reasons.push('La fecha indicada no es posterior a la fecha en que reuniste los requisitos de jubilación ordinaria.');
    if (contributionMonths < 180) access.reasons.push('No se alcanzan los 15 años de cotización general exigidos.');
    if (!input.recentTwoYears) access.reasons.push('La carencia específica de dos años dentro del periodo legal de quince no está confirmada.');
    if (!input.minimumAtOrdinaryAge) access.reasons.push('No se ha confirmado que al alcanzar la edad ordinaria ya se reuniera el periodo mínimo de cotización exigido para causar la pensión.');
    access.eligible = access.reasons.length === 0;
    monthsDelayed = ordinaryQualificationDateValid
      ? monthsIncludingFractionsBetween(ordinaryQualificationDate, retirementDate) : 0;
    delayedPercent = input.minimumAtOrdinaryAge && ordinaryQualificationDateValid ? delayedIncreasePercent(monthsDelayed) : 0;
    access.label = access.eligible ? 'Demora potencialmente aplicable; debe comprobarse documentalmente el periodo cotizado y la fecha ordinaria' : 'No se acreditan los requisitos generales de jubilación demorada';
  } else if (mode === 'voluntary' || mode === 'involuntary') {
    const maximumAdvance = mode === 'voluntary' ? 24 : 48;
    const minimumContribution = mode === 'voluntary' ? 420 : 396;
    if (ageMonths >= legalEarlyAge.ageMonths) access.reasons.push('La fecha indicada no está antes de la edad ordinaria legal de referencia.');
    if (monthsAhead < 1 || monthsAhead > maximumAdvance) access.reasons.push(`La anticipación calculada supera el máximo general de ${maximumAdvance} meses o no existe anticipación.`);
    if (contributionMonthsForEarlyAccess < minimumContribution) access.reasons.push(`Se requieren al menos ${Math.floor(minimumContribution / 12)} años de cotización efectiva para esta modalidad. El periodo de servicio obligatorio computable, si existe, solo se suma para este requisito y con el límite legal de un año.`);
    if (!input.recentTwoYears) access.reasons.push('No se ha confirmado la carencia específica de dos años dentro del periodo legal de quince.');
    if (mode === 'involuntary') {
      warnings.push('La inscripción como demandante, la causa de extinción y la documentación se basan en respuestas declaradas; el motor no verifica certificados, justificantes bancarios ni demandas judiciales.');
      if (!input.jobseekerSixMonths) access.reasons.push('No se ha confirmado la inscripción como demandante de empleo durante seis meses inmediatamente anteriores a la solicitud.');
      const cause = RETIREMENT_RULES.involuntaryCauses[input.qualifyingCauseType];
      if (!cause) access.reasons.push('No se ha seleccionado una de las causas legales tasadas del artículo 207 LGSS.');
      else if (cause.requiresEvidence && !input.causeProof) access.reasons.push('Para la causa seleccionada, falta confirmar el cobro de la indemnización o la presentación de demanda judicial, según exige el artículo 207 LGSS.');
    }
    const subsidyTable = mode === 'voluntary' && input.subsidyThreeMonths;
    coefficientRoute = subsidyTable ? 'involuntary' : mode;
    reduction = earlyRetirementReduction(mode, monthsAhead, contributionMonths, subsidyTable);
    if (!reduction.valid) access.reasons.push('No se ha podido determinar un coeficiente reductor válido para los meses de anticipación y el periodo cotizado introducidos. El cálculo requiere revisión.');
    access.eligible = access.reasons.length === 0;
    access.label = access.eligible ? 'Compatible de forma preliminar; sujeto a prueba documental y comprobaciones adicionales' : 'No se acreditan todos los requisitos de acceso introducidos';
    if (mode === 'voluntary') {
      const minTable = RETIREMENT_RULES.annualAmounts[retirementDate.getUTCFullYear()]?.minimumAt65Monthly;
      const familyKey = input.familyStatus || 'single';
      const minimum = minTable?.[familyKey];
      minPensionCheck = minimum ? { minimum, status: null } : { minimum: null, status: 'not-configured' };
      if (!minimum) {
        const reason = 'No hay una cuantía mínima de referencia cargada para este ejercicio y situación familiar; no puede confirmarse el requisito económico de la jubilación anticipada voluntaria.';
        access.reasons.push(reason);
        access.eligible = false;
        access.label = 'No se puede confirmar el acceso sin la cuantía mínima oficial del ejercicio y situación familiar';
        warnings.push(reason);
      }
      else warnings.push('La comprobación del mínimo para jubilación anticipada voluntaria es solo económica y preliminar; deben revisarse los requisitos familiares y el hecho causante.');
    }
  } else {
    return { status: 'invalid', issues: ['Modalidad de jubilación no reconocida.'] };
  }

  if (input.historyDiagnostic?.projectedMonths?.length) {
    warnings.push(`El historial incluye ${input.historyDiagnostic.projectedMonths.length} meses desde el mes de referencia en adelante. Se tratan como datos actuales no cerrados o proyecciones, no como cotizaciones históricas acreditadas.`);
  }

  if (input.baseHistory && input.baseHistory.length) {
    try {
      base = calculateRegulatoryBase(retirementDate, input.baseHistory, input.ipcDataset, { minimumBaseDataset: input.minimumBaseDataset, regime });
      if (base.status === 'complete') {
        if (base.integrationPrecision === 'annual-lower-bound') {
          warnings.push('La integración de lagunas utiliza la menor base mínima anual del Régimen General publicada en la guía MCVL de la Seguridad Social. Es un suelo orientativo, no la base mínima exacta del grupo, jornada y mes correspondiente; la cuantía se muestra solo como escenario conservador provisional.');
        }
        if (base.factorSourceStatus !== 'official-verified') {
          warnings.push('No hay cobertura completa de la serie oficial versionada del INE para todos los meses que requieren actualización. Los factores manuales del CSV se utilizan solo como datos no verificados; la cuantía es provisional y no equivale a un cálculo validado por el INSS.');
        } else {
          warnings.push(`La actualización de las bases anteriores a los últimos 24 meses utiliza la serie oficial ${base.ipcProvenance.seriesCode} del INE, base ${base.ipcProvenance.base}, con datos disponibles hasta ${base.ipcProvenance.latestMonth}. El INE publica la serie estadística; la simulación no es una resolución del INSS.`);
        }
        if (!input.recentBaseIncreasesReviewed) {
          warnings.push('No se ha confirmado la revisión de posibles incrementos de bases de los últimos 24 meses conforme al artículo 209.2 a 209.4 LGSS. La cuantía queda bloqueada hasta revisar este punto.');
        }
      }
      if (base.status !== 'complete') warnings.push(`No se puede cerrar la base reguladora: ${base.reason}`);
    } catch (error) {
      base = { status: 'invalid', reason: error instanceof Error ? error.message : 'Error en el cálculo de las bases.' };
      warnings.push(`No se puede cerrar la base reguladora: ${base.reason}`);
    }
  } else {
    base = { status: 'not-provided', reason: 'No se ha importado el historial mensual de bases de cotización.' };
  }

  const economicallySupported = regime === 'general' && !input.hasSpecialRule && !input.international;
  const accessForAmount = access.eligible;
  let pensionUnavailableReason = null;
  const annualAmounts = RETIREMENT_RULES.annualAmounts[retirementDate.getUTCFullYear()] || null;
  const statutoryMax = annualAmounts?.maxMonthly ?? null;

  if (base.status === 'complete' && economicallySupported && accessForAmount && statutoryMax && input.recentBaseIncreasesReviewed) {
    const basePercent = pensionPercentage(contributionMonths, retirementDate.getUTCFullYear());
    const finalPercent = Math.min(200, basePercent + delayedPercent);
    const beforeReduction = base.amount * finalPercent / 100;
    let amountAfterReduction = beforeReduction;
    let reductionPercent = 0;
    let capDescription = `Tope máximo de ${statutoryMax.toFixed(2)} €/mes aplicado como referencia`;
    let delayedAdditionalPerPayment = 0;

    if ((mode === 'voluntary' || mode === 'involuntary') && reduction?.valid && access.eligible) {
      reductionPercent = reduction.percent;
      const usesArticle207Coefficient = mode === 'involuntary' || (mode === 'voluntary' && input.subsidyThreeMonths);
      if (usesArticle207Coefficient) {
        // Articles 207.2, 208.3 and 210.4: apply the age coefficient to the pension first,
        // then impose the maximum-pension ceiling reduced by 0.50% per quarter or fraction.
        amountAfterReduction = beforeReduction * (1 - reductionPercent / 100);
        const cappedQuarters = Math.ceil(monthsAhead / 3);
        const adjustedMaximum = statutoryMax * (1 - 0.005 * cappedQuarters);
        amountAfterReduction = Math.min(amountAfterReduction, adjustedMaximum);
        capDescription = `Tope de anticipada no imputable/subsidio ajustado un 0,50 % por trimestre o fracción: ${round2(adjustedMaximum)} €/mes`;
      } else {
        // Article 210.3: for ordinary voluntary early retirement, apply the age coefficient
        // to the initial amount, but to the statutory maximum first where that amount is exceeded.
        const reductionBase = Math.min(beforeReduction, statutoryMax);
        amountAfterReduction = reductionBase * (1 - reductionPercent / 100);
        amountAfterReduction = Math.min(amountAfterReduction, statutoryMax);
      }
    } else if (mode === 'ordinary') {
      amountAfterReduction = Math.min(beforeReduction, statutoryMax);
    } else if (mode === 'delayed') {
      amountAfterReduction = Math.min(beforeReduction, statutoryMax);
      if (beforeReduction > statutoryMax && delayedPercent > 0 && base.amount > 0) {
        const percentageUsedUnderCap = Math.max(0, Math.min(delayedPercent, ((statutoryMax / base.amount) * 100) - basePercent));
        const percentageNotUsed = Math.max(0, delayedPercent - percentageUsedUnderCap);
        delayedAdditionalPerPayment = Math.ceil(statutoryMax * percentageNotUsed / 100);
        if (delayedAdditionalPerPayment > 0) {
          capDescription += `; complemento estimado no absorbido por el tope: ${delayedAdditionalPerPayment} € por paga (14 pagas), antes de límites adicionales`;
          warnings.push('El complemento por demora no absorbido por el tope se expresa por paga y no incorpora el límite anual de la base máxima de cotización ni posibles pensiones concurrentes. Requiere comprobación individual.');
        }
      }
    }

    const amountMonthly = round2(amountAfterReduction);
    const amountAnnual14 = round2(amountMonthly * 14);
    if (minPensionCheck?.minimum) minPensionCheck.status = amountMonthly > minPensionCheck.minimum ? 'above' : 'not-above';
    pension = {
      regulatoryBase: base.amount,
      basePercentage: basePercent,
      delayedIncreasePercent: delayedPercent,
      finalPercentage: round2(finalPercent),
      amountBeforeReduction: round2(beforeReduction),
      reductionPercent,
      amountMonthly,
      amountAnnual14,
      statutoryMaximumMonthly: statutoryMax,
      capDescription,
      delayedAdditionalPerPayment,
      minPensionCheck,
      amountIsBeforeCap: false
    };
  }

  if (base.status === 'complete' && economicallySupported && accessForAmount && !statutoryMax) {
    pensionUnavailableReason = `No hay una cuantía máxima legal de pensión configurada para ${retirementDate.getUTCFullYear()}. El motor no extrapola el límite de 2027 a ejercicios posteriores.`;
    warnings.push(pensionUnavailableReason);
  }
  if (base.status === 'complete' && economicallySupported && accessForAmount && statutoryMax && !input.recentBaseIncreasesReviewed) {
    pensionUnavailableReason = 'No se muestra una cuantía mensual hasta confirmar la revisión de los incrementos de bases de los últimos 24 meses conforme al artículo 209.2 a 209.4 LGSS.';
  }

  if (regime !== 'general' || input.hasSpecialRule || input.international) {
    warnings.push('No se muestra una cuantía: el expediente sale del ámbito de cálculo validado (Régimen General ordinario sin reglas especiales ni coordinación internacional).');
  }
  if ((mode === 'voluntary' || mode === 'involuntary') && !access.eligible) {
    warnings.push('No se muestra una cuantía de jubilación anticipada porque no se han acreditado todos los requisitos de acceso introducidos. Esto no equivale por sí solo a una denegación administrativa.');
  }
  if ((mode === 'ordinary' || mode === 'delayed') && !access.eligible) {
    warnings.push('No se muestra una cuantía reconocible porque falta confirmar el acceso a la modalidad seleccionada.');
  }
  if (mode === 'voluntary' && minPensionCheck?.status === 'not-above') {
    access.eligible = false;
    access.label = 'No se cumple el requisito económico de acceso según la estimación introducida';
    access.reasons.push('La estimación no supera la pensión mínima de referencia del ejercicio y situación familiar seleccionados.');
    pension = null;
    pensionUnavailableReason = 'La estimación no supera la pensión mínima aplicable a la situación familiar seleccionada; no se cumple el requisito económico de esta modalidad.';
  }
  if (!pension && !pensionUnavailableReason) {
    if (!economicallySupported) pensionUnavailableReason = 'El expediente está fuera del ámbito económico validado por esta versión del motor.';
    else if (!access.eligible) pensionUnavailableReason = 'No se muestra cuantía porque no se han confirmado todos los requisitos generales de acceso.';
    else if (base.status !== 'complete') pensionUnavailableReason = base.reason || 'El historial de bases no está completo.';
  }

  const hasOfficialIpcFactors = base?.factorSourceStatus === 'official-verified' && base?.officialIpcFactorsVerified === true;
  const hasProjectedBases = Boolean(input.historyDiagnostic?.projectedMonths?.length);
  if (pension) {
    // Even with official CPI factors, personal contribution bases and declared circumstances are not verified against TGSS/INSS records.
    // The numeric calculation may be complete, but the result remains an orientation rather than a verified pension entitlement.
    pension.provisional = true;
    pension.factorSourceStatus = base?.factorSourceStatus || 'unverified';
    pension.ipcProvenance = base?.ipcProvenance || null;
    pension.minimumBaseProvenance = base?.minimumBaseProvenance || null;
    pension.integrationPrecision = base?.integrationPrecision || 'not-used';
    pension.projectionBased = hasProjectedBases || projectionMonths > 0;
  }
  const fullySourcedAmount = pension && base.status === 'complete' && economicallySupported && hasOfficialIpcFactors && base.integrationPrecision !== 'annual-lower-bound' && !hasProjectedBases && projectionMonths === 0;
  const status = !access.eligible ? 'review' : fullySourcedAmount ? 'calculated' : 'partial';
  return {
    status,
    rulesVersion: RETIREMENT_RULES.version,
    mode,
    regime,
    ageMonths,
    contributionMonths,
    initialContributionMonths,
    militaryServiceMonths,
    contributionMonthsForEarlyAccess,
    projectionMonths,
    ordinaryRule,
    ordinaryDate: isoDate(ordinaryDate),
    legalEarlyAge: { ...legalEarlyAge, legalDate: isoDate(legalEarlyAge.legalDate) },
    monthsAhead,
    coefficientRoute,
    reduction,
    delayedPercent,
    monthsDelayed,
    access,
    minPensionCheck,
    base,
    pension,
    pensionUnavailableReason,
    warnings,
    sources: RETIREMENT_RULES.sources
  };
}
