#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { expectedBaseMonths, getIpcTargetMonth, getRegulatoryBaseSpec, parseIsoDate } from '../public/retirement-engine.js';
import { OFFICIAL_INE_IPC, isOfficialIpcDataset } from '../public/retirement-ipc.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUTPUT = path.join(ROOT, 'public', 'data', 'ine-ipc-monthly.json');
const API_URL = OFFICIAL_INE_IPC.sourceUrl;
const MONTH_RE = /^(\d{4})-(0[1-9]|1[0-2])$/;
const MIN_OFFICIAL_SERIES_START = OFFICIAL_INE_IPC.availableFrom;

function monthOrdinal(value) {
  const match = MONTH_RE.exec(String(value || ''));
  return match ? Number(match[1]) * 12 + Number(match[2]) - 1 : null;
}

function monthNameToNumber(value) {
  const key = String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const names = {
    enero: 1, january: 1, gener: 1,
    febrero: 2, february: 2, febrer: 2,
    marzo: 3, march: 3, marc: 3,
    abril: 4, april: 4, abril2: 4,
    mayo: 5, may: 5, maig: 5,
    junio: 6, june: 6, juny: 6,
    julio: 7, july: 7, juliol: 7,
    agosto: 8, august: 8, agost: 8,
    septiembre: 9, september: 9, setembre: 9,
    octubre: 10, october: 10,
    noviembre: 11, november: 11, novembre: 11,
    diciembre: 12, december: 12, desembre: 12
  };
  return names[key] || null;
}

function observationMonth(row) {
  const period = row?.T3_Periodo ?? row?.T3_Period ?? row?.Periodo ?? row?.periodo ?? row?.Period;
  const text = String(period ?? '').trim();
  let match = /^(\d{4})\s*M\s*(0?[1-9]|1[0-2])$/i.exec(text);
  if (match) return `${match[1]}-${String(Number(match[2])).padStart(2, '0')}`;
  match = /^(\d{4})[-/]([0-9]{1,2})$/.exec(text);
  if (match && Number(match[2]) >= 1 && Number(match[2]) <= 12) return `${match[1]}-${String(Number(match[2])).padStart(2, '0')}`;

  const year = Number(row?.Anyo ?? row?.Anio ?? row?.Year ?? row?.year);
  const monthOnly = /^M(0?[1-9]|1[0-2])$/i.exec(text);
  if (Number.isInteger(year) && monthOnly) return `${year}-${String(Number(monthOnly[1])).padStart(2, '0')}`;
  const periodField = row?.FK_Periodo ?? row?.Periodo ?? row?.Period;
  const periodCode = periodField && typeof periodField === 'object'
    ? (periodField.Codigo ?? periodField.CodigoOficial ?? periodField.Nombre ?? periodField.Name ?? periodField.Id)
    : periodField;
  const numericMonth = Number(periodCode);
  const namedMonth = monthNameToNumber(periodCode);
  const month = Number.isInteger(numericMonth) && numericMonth >= 1 && numericMonth <= 12 ? numericMonth : namedMonth;
  if (Number.isInteger(year) && year >= 1900 && year <= 2200 && month) return `${year}-${String(month).padStart(2, '0')}`;

  const dateText = String(row?.Fecha ?? row?.Date ?? '').trim();
  match = /^(\d{4})-(0[1-9]|1[0-2])/.exec(dateText);
  if (match) return `${match[1]}-${match[2]}`;
  throw new Error(`No se puede identificar el mes de una observación INE: ${JSON.stringify(row).slice(0, 240)}`);
}

function parseIndex(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  const text = String(value ?? '').trim();
  if (!text) return null;
  const normalized = text.includes(',') ? text.replace(/\./g, '').replace(',', '.') : text;
  const number = Number(normalized);
  return Number.isFinite(number) ? number : null;
}

function normalizeName(value) {
  return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

export function parseIneSeriesPayload(payload, { now = new Date() } = {}) {
  const candidates = Array.isArray(payload) ? payload : [payload];
  const series = candidates.find((item) => item && typeof item === 'object' &&
    String(item.COD ?? item.Cod ?? item.Codigo ?? '') === OFFICIAL_INE_IPC.seriesCode &&
    Array.isArray(item.Data ?? item.data));
  if (!series) throw new Error(`La respuesta del INE no identifica la serie ${OFFICIAL_INE_IPC.seriesCode} con observaciones Data.`);

  const name = String(series.Nombre ?? series.NombreSerie ?? series.Name ?? '');
  const normalizedName = normalizeName(name);
  if (!normalizedName.includes('nacional') || !normalizedName.includes('indice general') || !normalizedName.includes('indice general. indice')) {
    throw new Error(`Nombre de serie inesperado para ${OFFICIAL_INE_IPC.seriesCode}: ${name || '(vacío)'}`);
  }
  const unit = String(series.T3_Unidad ?? series.Unidad ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
  if (unit !== 'indice') throw new Error(`La unidad de ${OFFICIAL_INE_IPC.seriesCode} no es el nivel de índice esperado: ${series.T3_Unidad ?? series.Unidad ?? '(vacía)'}.`);

  const rows = series.Data ?? series.data;
  const observations = {};
  const observationTypes = {};
  for (const row of rows) {
    const month = observationMonth(row);
    const value = parseIndex(row.Valor ?? row.Value ?? row.valor);
    if (value === null || value <= 0) throw new Error(`Valor IPC no positivo o no numérico en ${month}.`);
    if (Object.hasOwn(observations, month)) {
      if (Math.abs(observations[month] - value) > 0.0000001) throw new Error(`El INE devuelve valores contradictorios para ${month}.`);
      continue;
    }
    observations[month] = value;
    const typeValue = row.TipoDato?.Nombre ?? row.TipoDato?.NombreTipoDato ?? row.T3_TipoDato?.Nombre ?? row.T3_TipoDato?.NombreTipoDato ?? row.TipoDato ?? row.T3_TipoDato ?? '';
    observationTypes[month] = typeof typeValue === 'string' ? typeValue.trim() : String(typeValue || '').trim();
    if (!observationTypes[month]) throw new Error(`El INE no identifica el tipo de dato de ${month}; no se tratará como definitivo por defecto.`);
  }

  const months = Object.keys(observations).sort();
  if (months.length < 240) throw new Error(`Cobertura insuficiente: solo se recibieron ${months.length} observaciones mensuales.`);
  for (let i = 1; i < months.length; i += 1) {
    if (monthOrdinal(months[i]) !== monthOrdinal(months[i - 1]) + 1) {
      throw new Error(`La serie mensual del INE presenta un salto entre ${months[i - 1]} y ${months[i]}; no se publicará una instantánea incompleta.`);
    }
  }

  const currentMonth = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
  const latestMonth = months.at(-1);
  const monthLag = monthOrdinal(currentMonth) - monthOrdinal(latestMonth);
  if (monthLag < 0) throw new Error(`La última observación (${latestMonth}) es posterior al mes actual (${currentMonth}).`);
  if (monthLag > 3) throw new Error(`La serie parece desactualizada: último mes ${latestMonth}; mes actual ${currentMonth}. No se sustituirá la instantánea existente.`);

  const minimumRetirementDate = parseIsoDate('2026-01-01');
  const minimumTargetMonth = getIpcTargetMonth(minimumRetirementDate);
  if (months[0] !== MIN_OFFICIAL_SERIES_START || !Object.hasOwn(observations, minimumTargetMonth)) {
    throw new Error(`Cobertura oficial inesperada: la serie debe cubrir desde ${MIN_OFFICIAL_SERIES_START} y contener el índice objetivo ${minimumTargetMonth}; comienza en ${months[0]}.`);
  }

  return {
    source: OFFICIAL_INE_IPC.source,
    seriesCode: OFFICIAL_INE_IPC.seriesCode,
    seriesName: name,
    base: OFFICIAL_INE_IPC.base,
    frequency: OFFICIAL_INE_IPC.frequency,
    unit: OFFICIAL_INE_IPC.unit,
    firstMonth: months[0],
    latestMonth,
    observations,
    observationTypes,
    observationCount: months.length
  };
}

async function fetchInePayload() {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);
  try {
    const response = await fetch(API_URL, {
      headers: { accept: 'application/json' },
      signal: controller.signal
    });
    if (!response.ok) throw new Error(`El INE respondió HTTP ${response.status}.`);
    const contentType = response.headers.get('content-type') || '';
    if (!contentType.toLowerCase().includes('json')) throw new Error(`Respuesta del INE no JSON (${contentType || 'Content-Type ausente'}).`);
    const body = await response.text();
    if (body.length > 20 * 1024 * 1024) throw new Error('La respuesta del INE supera el límite de tamaño de seguridad (20 MB).');
    try { return JSON.parse(body); }
    catch { throw new Error('La respuesta del INE no contiene JSON válido.'); }
  } finally {
    clearTimeout(timeout);
  }
}

export async function syncIneIpc({ fetchImpl = fetch, now = new Date(), outputPath = OUTPUT } = {}) {
  // Allow dependency injection for tests; all production calls use the fixed
  // official series URL and do not accept user-supplied URLs.
  const payload = await (fetchImpl === fetch ? fetchInePayload() : (async () => {
    const response = await fetchImpl(API_URL, { headers: { accept: 'application/json' } });
    if (!response.ok) throw new Error(`El INE respondió HTTP ${response.status}.`);
    return typeof response.json === 'function' ? response.json() : response;
  })());
  const parsed = parseIneSeriesPayload(payload, { now });
  // Re-check the publication lag against the supplied clock for deterministic tests.
  const currentMonth = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
  const lag = monthOrdinal(currentMonth) - monthOrdinal(parsed.latestMonth);
  if (lag < 0 || lag > 3) throw new Error(`La serie no está actualizada para la fecha de comprobación (${currentMonth}); último mes: ${parsed.latestMonth}.`);

  const dataset = {
    schemaVersion: 1,
    metadata: {
      source: parsed.source,
      seriesCode: parsed.seriesCode,
      seriesName: parsed.seriesName,
      base: parsed.base,
      frequency: parsed.frequency,
      unit: parsed.unit,
      retrievedAt: now.toISOString(),
      firstMonth: parsed.firstMonth,
      latestMonth: parsed.latestMonth,
      observationCount: parsed.observationCount,
      apiUrl: API_URL,
      metadataUrl: OFFICIAL_INE_IPC.metadataUrl,
      latestDataType: parsed.observationTypes[parsed.latestMonth] || 'not-specified-by-api'
    },
    observations: parsed.observations,
    observationTypes: parsed.observationTypes
  };
  if (!isOfficialIpcDataset(dataset)) throw new Error('La instantánea construida no supera la validación estructural de serie oficial del INE.');

  const tempPath = `${outputPath}.tmp-${process.pid}`;
  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  try {
    await fs.writeFile(tempPath, `${JSON.stringify(dataset, null, 2)}\n`, { flag: 'wx' });
    await fs.rename(tempPath, outputPath);
  } catch (error) {
    await fs.rm(tempPath, { force: true }).catch(() => {});
    throw error;
  }
  return { outputPath, metadata: dataset.metadata };
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirectRun) {
  try {
    const result = await syncIneIpc();
    console.log('Instantánea IPC oficial del INE actualizada correctamente.');
    console.log(`Serie: ${result.metadata.seriesCode} · ${result.metadata.seriesName}`);
    console.log(`Base: ${result.metadata.base} · Cobertura oficial disponible: ${result.metadata.firstMonth} a ${result.metadata.latestMonth}`);
    console.log('La serie de índices Base 2025 empieza en 2002-01. Si una ventana legal exige meses anteriores, el motor no calculará una cuantía completa con esta serie; no se ha enlazado aún una serie pre-2002 de metodología anterior.');
    console.log(`Observaciones: ${result.metadata.observationCount} · Consultado: ${result.metadata.retrievedAt}`);
    console.log(`Archivo: ${result.outputPath}`);
    console.log('Solo se han descargado índices públicos agregados del INE; no se ha transmitido ningún historial personal.');
  } catch (error) {
    console.error(`ERROR: ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  }
}
