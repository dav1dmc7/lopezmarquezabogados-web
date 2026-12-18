/**
 * Official annual lower-bound minimum-base reference for cautious gap estimates.
 * It is NOT a month/group-specific minimum-base table and must never be shown as exact.
 */
export const OFFICIAL_MINIMUM_BASES = Object.freeze({
  source: 'Seguridad Social / MCVL',
  precision: 'annual-lowest-minimum-floor',
  firstYear: 1994,
  lastYear: 2026,
  sourceUrls: Object.freeze([
    'https://www.seg-social.es/wps/wcm/connect/wss/320b09c6-dc33-42be-b532-08880e618742/MCVLGuia20180725.pdf?MOD=AJPERES',
    'https://www.seg-social.es/wps/portal/wss/internet/Trabajadores/CotizacionRecaudacionTrabajadores/10721/10957/9932/4327?changeLanguage=es'
  ]),
  annualMinimumFloors: Object.freeze({
    1994: 424.80, 1995: 439.58, 1996: 454.91, 1997: 467.17, 1998: 477.08,
    1999: 485.74, 2000: 495.65, 2001: 505.75, 2002: 516.00, 2003: 526.50,
    2004: 537.30, 2005: 598.50, 2006: 631.20, 2007: 665.70, 2008: 699.90,
    2009: 728.10, 2010: 738.90, 2011: 748.20, 2012: 748.20, 2013: 753.00,
    2014: 753.00, 2015: 756.60, 2016: 764.40, 2017: 825.60, 2018: 858.60,
    2019: 1050.00, 2020: 1108.50, 2021: 1125.90, 2022: 1166.70, 2023: 1260.00,
    2024: 1323.00, 2025: 1381.20, 2026: 1424.40
  })
});

export function isOfficialMinimumBaseDataset(dataset) {
  if (!dataset || typeof dataset !== 'object' || dataset.schemaVersion !== 1) return false;
  const metadata = dataset.metadata;
  const floors = dataset.annualMinimumFloors;
  if (!metadata || !floors || typeof floors !== 'object' || Array.isArray(floors)) return false;
  if (metadata.source !== 'Seguridad Social / MCVL' || metadata.precision !== 'annual-lowest-minimum-floor') return false;
  if (metadata.firstYear !== 1994 || metadata.lastYear !== 2026) return false;
  if (metadata.effectiveThrough !== '2026-12-17') return false;
  if (!String(metadata.description || '').includes('1994 through 2026')) return false;
  if (!Array.isArray(metadata.sources) || metadata.sources.length < 1 || !metadata.sources.every((url) => typeof url === 'string' && url.startsWith('https://'))) return false;
  for (let year = 1994; year <= 2026; year += 1) {
    const value = Number(floors[year]);
    const expected = Number(OFFICIAL_MINIMUM_BASES.annualMinimumFloors[year]);
    if (!Number.isFinite(value) || value <= 0 || Math.abs(value - expected) > 0.001) return false;
  }
  return true;
}

export function getAnnualMinimumBaseFloor(dataset, year) {
  if (!isOfficialMinimumBaseDataset(dataset) || !Number.isInteger(year)) return null;
  const value = Number(dataset.annualMinimumFloors[year]);
  if (!Number.isFinite(value) || value <= 0) return null;
  return { year, amount: value, precision: 'annual-lowest-minimum-floor', source: dataset.metadata.source };
}
