import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  expectedBaseMonths,
  getIpcTargetMonth,
  getRegulatoryBaseSpec,
  calculateRegulatoryBase,
  parseIsoDate
} from '../public/retirement-engine.js';
import { inspectBaseHistory } from '../public/retirement-history.js';
import { getOfficialIpcFactor, getOfficialIpcIndex, isOfficialIpcDataset, OFFICIAL_INE_IPC } from '../public/retirement-ipc.js';
import { parseIneSeriesPayload, syncIneIpc } from './sync-ine-ipc.mjs';

const now = new Date();
const currentMonth = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
const [currentYear, currentMonthNumber] = currentMonth.split('-').map(Number);
const latestYear = currentMonthNumber === 1 ? currentYear - 1 : currentYear;
const latestMonthNumber = currentMonthNumber === 1 ? 12 : currentMonthNumber - 1;
const latestMonth = `${latestYear}-${String(latestMonthNumber).padStart(2, '0')}`;

function monthRange(startYear, startMonth, endYear, endMonth) {
  const values = [];
  let y = startYear;
  let m = startMonth;
  while (y < endYear || (y === endYear && m <= endMonth)) {
    values.push(`${y}-${String(m).padStart(2, '0')}`);
    m += 1;
    if (m === 13) { m = 1; y += 1; }
  }
  return values;
}

const months = monthRange(2002, 1, latestYear, latestMonthNumber);
const sourceRows = months.map((month, index) => {
  const [year, monthNumber] = month.split('-').map(Number);
  return {
    Fecha: `${year}-${String(monthNumber).padStart(2, '0')}-01T00:00:00.000+01:00`,
    T3_Periodo: `M${String(monthNumber).padStart(2, '0')}`,
    T3_TipoDato: 'Definitivo',
    Anyo: year,
    Valor: 80 + (index * 0.04)
  };
});
const payload = [{
  COD: OFFICIAL_INE_IPC.seriesCode,
  Nombre: OFFICIAL_INE_IPC.seriesName,
  T3_Unidad: 'Índice',
  Data: sourceRows
}];

const parsed = parseIneSeriesPayload(payload);
assert.equal(parsed.seriesCode, OFFICIAL_INE_IPC.seriesCode);
assert.equal(parsed.base, '2025');
assert.equal(parsed.firstMonth, '2002-01');
assert.equal(parsed.latestMonth, latestMonth);
assert.equal(parsed.observationCount, months.length);

const snapshot = {
  schemaVersion: 1,
  metadata: {
    source: 'INE', seriesCode: OFFICIAL_INE_IPC.seriesCode,
    seriesName: OFFICIAL_INE_IPC.seriesName, base: '2025',
    frequency: 'monthly', unit: 'index',
    retrievedAt: now.toISOString(), firstMonth: parsed.firstMonth,
    latestMonth: parsed.latestMonth, observationCount: parsed.observationCount,
    apiUrl: OFFICIAL_INE_IPC.sourceUrl, metadataUrl: OFFICIAL_INE_IPC.metadataUrl
  },
  observations: parsed.observations,
  observationTypes: parsed.observationTypes
};
assert.equal(isOfficialIpcDataset(snapshot), true);
assert.ok(getOfficialIpcIndex(snapshot, '2002-01') > 0);
assert.equal(getOfficialIpcIndex(snapshot, '2001-12'), null, 'The Base 2025 index series does not invent an index before its official coverage start.');
assert.equal(getOfficialIpcFactor(snapshot, '2023-11', '2023-11')?.factor, 1, 'Same-month CPI update factor must equal one.');
assert.ok(getOfficialIpcFactor(snapshot, '2002-01', '2023-11')?.factor > 0);

const retirementDate = parseIsoDate('2028-12-20');
const referenceDate = parseIsoDate('2028-11-17');
const required = expectedBaseMonths(retirementDate, getRegulatoryBaseSpec(2028).requiredMonths);
const targetMonth = getIpcTargetMonth(retirementDate);
assert.equal(targetMonth, '2026-10');
const history = required.map((month) => ({ month, base: 2500, ipcFactor: null, gapType: '' }));

const historyDiagnostic = inspectBaseHistory(history, retirementDate, referenceDate, snapshot);
assert.equal(historyDiagnostic.structurallyComplete, true);
assert.equal(historyDiagnostic.missingIpcFactors.length, 0);
assert.equal(historyDiagnostic.unverifiedIpcFactors.length, 0);
assert.equal(historyDiagnostic.officialIpcFactorsVerified, true);
assert.equal(historyDiagnostic.officialIpcMonths.length, required.length - 24);

const base = calculateRegulatoryBase(retirementDate, history, snapshot);
assert.equal(base.status, 'complete');
assert.equal(base.factorSourceStatus, 'official-verified');
assert.equal(base.officialIpcFactorsVerified, true);
assert.equal(base.officialIpcMonths.length, required.length - 24);
assert.equal(base.ipcProvenance.seriesCode, OFFICIAL_INE_IPC.seriesCode);
assert.ok(base.amount > 0);
assert.ok(base.reformed.amount > 0);
assert.ok(base.alternative.amount > 0);

const manualHistory = history.map((row) => ({ ...row, ipcFactor: 1.05 }));
const manualBase = calculateRegulatoryBase(retirementDate, manualHistory, null);
assert.equal(manualBase.status, 'complete');
assert.equal(manualBase.factorSourceStatus, 'user-supplied-unverified');
assert.equal(manualBase.officialIpcFactorsVerified, false);

const manualDiagnostic = inspectBaseHistory(manualHistory, retirementDate, referenceDate, null);
assert.equal(manualDiagnostic.unverifiedIpcFactors.length, required.length - 24);
assert.equal(manualDiagnostic.officialIpcFactorsVerified, false);

const missingIpcHistory = history.map((row) => ({ ...row }));
const firstOldMonth = missingIpcHistory[0].month;
const missingIpcBase = calculateRegulatoryBase(retirementDate, missingIpcHistory, null);
assert.equal(missingIpcBase.status, 'incomplete');
assert.ok(missingIpcBase.missingFactors.includes(firstOldMonth));

// The current Base 2025 index series begins in 2002-01. A 2026 event can
// require pre-2002 months, so the engine must block a complete amount rather
// than bridge the old Base 1992 series without a legally/technically validated link.
const earlyRetirementDate = parseIsoDate('2026-01-20');
const earlyReferenceDate = parseIsoDate('2025-12-17');
const earlyRequired = expectedBaseMonths(earlyRetirementDate, getRegulatoryBaseSpec(2026).requiredMonths);
const earlyHistory = earlyRequired.map((month) => ({ month, base: 2500, ipcFactor: null, gapType: '' }));
const earlyDiagnostic = inspectBaseHistory(earlyHistory, earlyRetirementDate, earlyReferenceDate, snapshot);
assert.ok(earlyDiagnostic.missingIpcFactors.length > 0, 'Pre-2002 months must remain without invented official factors.');
const earlyBase = calculateRegulatoryBase(earlyRetirementDate, earlyHistory, snapshot);
assert.equal(earlyBase.status, 'incomplete', 'The monthly amount must be blocked when the official index does not cover required pre-2002 months.');
assert.ok(earlyBase.missingFactors.some((month) => month < OFFICIAL_INE_IPC.availableFrom));

const provisionalSnapshot = structuredClone(snapshot);
provisionalSnapshot.observationTypes['2002-01'] = 'Provisional';
assert.equal(isOfficialIpcDataset(provisionalSnapshot), true, 'A provisional observation is still valid metadata but must not be used as a definitive index.');
assert.equal(getOfficialIpcIndex(provisionalSnapshot, '2002-01'), null);
assert.equal(getOfficialIpcFactor(provisionalSnapshot, '2002-01', '2023-11'), null);

assert.throws(() => parseIneSeriesPayload([{ COD: 'WRONG', Nombre: OFFICIAL_INE_IPC.seriesName, T3_Unidad: 'Índice', Data: sourceRows }]), /no identifica la serie/);
assert.throws(() => parseIneSeriesPayload([{ COD: OFFICIAL_INE_IPC.seriesCode, Nombre: OFFICIAL_INE_IPC.seriesName, T3_Unidad: 'Tasas', Data: sourceRows }]), /unidad/);
const conflictingRows = [...sourceRows, { ...sourceRows[0], Valor: sourceRows[0].Valor + 2 }];
assert.throws(() => parseIneSeriesPayload([{ COD: OFFICIAL_INE_IPC.seriesCode, Nombre: OFFICIAL_INE_IPC.seriesName, T3_Unidad: 'Índice', Data: conflictingRows }]), /contradictorios/);

const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'lma-ine-ipc-audit-'));
try {
  const outputPath = path.join(tempDir, 'ine-ipc-monthly.json');
  const synced = await syncIneIpc({
    fetchImpl: async (url) => {
      assert.equal(url, OFFICIAL_INE_IPC.sourceUrl);
      return { ok: true, json: async () => payload };
    },
    now,
    outputPath
  });
  const written = JSON.parse(await fs.readFile(outputPath, 'utf8'));
  assert.equal(isOfficialIpcDataset(written), true);
  assert.equal(synced.metadata.seriesCode, OFFICIAL_INE_IPC.seriesCode);
  assert.equal(written.metadata.observationCount, months.length);

  await fs.writeFile(outputPath, '{"previousSnapshot":true}\n');
  await assert.rejects(() => syncIneIpc({
    fetchImpl: async () => { throw new Error('simulated network failure'); },
    now,
    outputPath
  }), /simulated network failure/);
  assert.equal(await fs.readFile(outputPath, 'utf8'), '{"previousSnapshot":true}\n',
    'A failed source request must not overwrite an existing CPI snapshot.');
} finally {
  await fs.rm(tempDir, { recursive: true, force: true });
}


const liveSnapshotPath = new URL('../public/data/ine-ipc-monthly.json', import.meta.url);
let liveSnapshotStatus = 'not-synced';
if (existsSync(liveSnapshotPath)) {
  const liveSnapshot = JSON.parse(await fs.readFile(liveSnapshotPath, 'utf8'));
  assert.equal(isOfficialIpcDataset(liveSnapshot), true, 'The checked-in official INE snapshot must pass structural and continuity validation.');
  const minimumDate = parseIsoDate('2026-01-01');
  const minimumTarget = getIpcTargetMonth(minimumDate);
  assert.ok(liveSnapshot.metadata.firstMonth <= OFFICIAL_INE_IPC.availableFrom, 'The official INE snapshot must cover the start of the Base 2025 monthly index series.');
  assert.ok(getOfficialIpcIndex(liveSnapshot, minimumTarget) > 0, 'The official INE snapshot must include the 2026 CPI target month.');
  liveSnapshotStatus = `synced through ${liveSnapshot.metadata.latestMonth}`;
}
console.log(`Retirement IPC audit: OK (INE series identity, 2025 base, monthly continuity, historical coverage, official factor calculation, CSV fallback provenance, provisional-value guard, atomic writer; site snapshot ${liveSnapshotStatus}).`);
