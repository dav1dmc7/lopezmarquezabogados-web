import { expectedBaseMonths, getIpcTargetMonth, getRegulatoryBaseSpec, parseIsoDate } from './retirement-engine.js';
import { getOfficialIpcFactor, isOfficialIpcDataset } from './retirement-ipc.js';
import { getAnnualMinimumBaseFloor, isOfficialMinimumBaseDataset } from './retirement-gaps.js';

const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;
const toMonthKey = (date) => `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
const asDate = (value) => value instanceof Date ? value : parseIsoDate(String(value || ''));
const finiteOrNull = (value) => value === '' || value === null || value === undefined
  ? null
  : Number.isFinite(Number(value)) ? Number(value) : null;

/**
 * Structural and provenance diagnosis of monthly contribution-base records.
 * It identifies when the engine can show only a conservative annual-floor
 * gap scenario. It does not merge concurrent contributions, validate
 * personal records, or itself calculate a pension.
 */
export function inspectBaseHistory(history, retirementDateInput, referenceDateInput, ipcDataset = null, minimumBaseDataset = null, regime = 'general') {
  const retirementDate = asDate(retirementDateInput);
  const referenceDate = asDate(referenceDateInput);
  if (!retirementDate || !referenceDate || retirementDate <= referenceDate) {
    return {
      status: 'invalid',
      reason: 'Fechas de referencia o jubilación no válidas para revisar el historial.',
      requiredMonths: 0,
      receivedRows: Array.isArray(history) ? history.length : 0,
      invalidMonths: [], duplicateMonths: [], missingMonths: [], missingRecords: [],
      noObligationMonths: [], partialObligationMonths: [], unclassifiedMonths: [],
      zeroBaseMonths: [], missingIpcFactors: [], unverifiedIpcFactors: [],
      projectedMonths: [], outsideWindowMonths: [], integratedBaseMonths: [],
      structurallyComplete: false,
      officialIpcFactorsVerified: false, officialIpcMonths: []
    };
  }

  const rows = Array.isArray(history) ? history : [];
  const spec = getRegulatoryBaseSpec(retirementDate.getUTCFullYear());
  const requiredMonths = expectedBaseMonths(retirementDate, spec.requiredMonths);
  const requiredSet = new Set(requiredMonths);
  const byMonth = new Map();
  const invalidMonths = [];
  const duplicateMonths = [];

  for (const [index, row] of rows.entries()) {
    const month = String(row?.month ?? '').trim();
    if (!MONTH_RE.test(month)) {
      invalidMonths.push({ row: index + 2, value: month || '(vacío)' });
      continue;
    }
    if (byMonth.has(month)) duplicateMonths.push(month);
    else byMonth.set(month, row);
  }

  const missingMonths = requiredMonths.filter((month) => !byMonth.has(month));
  const missingRecords = [];
  const noObligationMonths = [];
  const partialObligationMonths = [];
  const unclassifiedMonths = [];
  const zeroBaseMonths = [];
  const missingIpcFactors = [];
  const unverifiedIpcFactors = [];
  const projectedMonths = [];
  const integratedBaseMonths = [];
  const officialIpcMonths = [];
  const targetMonth = getIpcTargetMonth(retirementDate);
  const hasValidOfficialDataset = isOfficialIpcDataset(ipcDataset);
  const hasValidMinimumBaseDataset = isOfficialMinimumBaseDataset(minimumBaseDataset);
  const referenceMonth = toMonthKey(referenceDate);

  requiredMonths.forEach((month, index) => {
    const row = byMonth.get(month);
    if (!row) return;

    const base = finiteOrNull(row.base);
    const factor = finiteOrNull(row.ipcFactor);
    const integratedBase = finiteOrNull(row.integratedBase);
    const gapType = String(row.gapType || '').trim().toLowerCase();
    const needsIpcFactor = index < requiredMonths.length - 24;

    if (month >= referenceMonth) projectedMonths.push(month);
    if (gapType === 'missing_record') missingRecords.push(month);
    if (gapType === 'no_obligation') noObligationMonths.push(month);
    if (gapType === 'partial_obligation') partialObligationMonths.push(month);
    if (base === null && integratedBase === null && !gapType) unclassifiedMonths.push(month);
    if (base === 0 && !gapType) zeroBaseMonths.push(month);
    if (integratedBase !== null) integratedBaseMonths.push(month);

    if (needsIpcFactor) {
      const official = hasValidOfficialDataset ? getOfficialIpcFactor(ipcDataset, month, targetMonth) : null;
      if (official) officialIpcMonths.push(month);
      else if (factor === null || factor <= 0) missingIpcFactors.push(month);
      else unverifiedIpcFactors.push(month);
    }
  });

  const windowSpecs = {
    reformed: spec.reformed.windowMonths,
    alternative: spec.alternative?.windowMonths || null
  };
  const gapIntegration = {};
  for (const [key, count] of Object.entries(windowSpecs)) {
    if (!count) continue;
    const windowMonths = requiredMonths.slice(-count);
    const gaps = windowMonths.filter((month) => String(byMonth.get(month)?.gapType || '').trim().toLowerCase() === 'no_obligation');
    const missingFloorYears = [...new Set(gaps.map((month) => Number(month.slice(0, 4))).filter((year) => !getAnnualMinimumBaseFloor(minimumBaseDataset, year)))];
    gapIntegration[key] = {
      months: count,
      gapCount: gaps.length,
      supported: regime === 'general' && gaps.length <= 48 && missingFloorYears.length === 0 && hasValidMinimumBaseDataset,
      missingFloorYears,
      gapMonths: gaps
    };
  }
  const gapIntegrationUnsupported = noObligationMonths.length > 0 && Object.values(gapIntegration).some((item) => !item.supported);
  const outsideWindowMonths = [...byMonth.keys()].filter((month) => !requiredSet.has(month)).sort();
  const invalidOrDuplicate = invalidMonths.length > 0 || duplicateMonths.length > 0;
  const missingOrUnresolved = missingMonths.length > 0 || missingRecords.length > 0 ||
    partialObligationMonths.length > 0 || unclassifiedMonths.length > 0 ||
    zeroBaseMonths.length > 0 || missingIpcFactors.length > 0 || gapIntegrationUnsupported;
  const structurallyComplete = !invalidOrDuplicate && !missingOrUnresolved;
  const requiredIpcMonths = Math.max(0, requiredMonths.length - 24);
  const officialIpcFactorsVerified = officialIpcMonths.length === requiredIpcMonths && missingIpcFactors.length === 0 && unverifiedIpcFactors.length === 0;
  const factorProvenance = officialIpcFactorsVerified ? 'official-verified' : officialIpcMonths.length && unverifiedIpcFactors.length ? 'mixed-sources-unverified' : unverifiedIpcFactors.length ? 'user-csv-unverified' : 'official-coverage-incomplete';

  let status = 'provisional';
  if (invalidOrDuplicate) status = 'invalid';
  else if (missingOrUnresolved) status = 'incomplete';

  return {
    status,
    requiredMonths: spec.requiredMonths,
    windowStart: requiredMonths[0] || null,
    windowEnd: requiredMonths.at(-1) || null,
    receivedRows: rows.length,
    uniqueMonths: byMonth.size,
    invalidMonths,
    duplicateMonths: [...new Set(duplicateMonths)].sort(),
    missingMonths,
    missingRecords,
    noObligationMonths,
    partialObligationMonths,
    unclassifiedMonths,
    zeroBaseMonths,
    missingIpcFactors,
    unverifiedIpcFactors,
    projectedMonths,
    outsideWindowMonths,
    integratedBaseMonths,
    gapIntegration,
    gapIntegrationUnsupported,
    minimumBasePrecision: noObligationMonths.length && !gapIntegrationUnsupported ? 'annual-lower-bound' : noObligationMonths.length ? 'unsupported' : 'not-used',
    officialIpcMonths,
    targetMonth,
    structurallyComplete,
    officialIpcFactorsVerified,
    factorProvenance,
    canProduceVerifiedAmount: false,
    notes: [
      officialIpcFactorsVerified ? `Los factores de actualización están cubiertos por la serie oficial ${ipcDataset.metadata.seriesCode} del INE (base ${ipcDataset.metadata.base}), disponible hasta ${ipcDataset.metadata.latestMonth}; esto verifica la fuente IPC, no los datos personales ni el reconocimiento del INSS.` : 'Los meses no cubiertos por la serie oficial del INE dependen de factores manuales del CSV o quedan pendientes; esos factores no se consideran verificados.',
      'Los meses ausentes del archivo no se presumen lagunas legales.',
      noObligationMonths.length && !gapIntegrationUnsupported ? 'Los meses completos sin obligación se admiten solo como escenario conservador con el suelo mínimo anual más bajo de la MCVL; no es una base exacta por mes, grupo o jornada y fuerza un resultado provisional.' : noObligationMonths.length ? 'Las lagunas completas exceden el alcance conservador permitido o falta un valor anual oficial; el motor bloqueará la cuantía.' : 'No se han declarado lagunas completas sin obligación de cotizar.',
      'Las filas coincidentes en un mismo mes no se suman automáticamente: pueden responder a pluriempleo, pluriactividad o duplicados documentales.',
      'Los meses desde el mes de referencia en adelante se tratan como datos futuros o todavía no cerrados.'
    ]
  };
}
