/**
 * Versioned Spanish retirement rules for the general contributory system.
 * Snapshot checked on 2026-12-17. Update this data only with a documented legal review.
 */
export const RETIREMENT_RULES = Object.freeze({
  version: '2026-12-17.10',
  checkedAt: '2026-12-17',
  jurisdiction: 'ES',
  scope: 'Régimen General; mathematical modules may be reused elsewhere only after regime-specific validation',
  sources: {
    lgss: 'https://www.boe.es/buscar/act.php?id=BOE-A-2015-11724',
    socialSecurityAge: 'https://www.seg-social.es/wps/portal/wss/internet/Trabajadores/PrestacionesPensionesTrabajadores/10963/28393/28396/28472/177422',
    socialSecurityAmount: 'https://www.seg-social.es/wps/portal/wss/internet/Trabajadores/PrestacionesPensionesTrabajadores/10963/28393/28396/28475?changeLanguage=es',
    revaluation2026: 'https://www.boe.es/eli/es/rdl/2026/02/03/3',
    revaluation2027: 'https://www.boe.es/eli/es/rdl/2026/12/15/46',
    delayedAndFlexible2026: 'https://www.boe.es/eli/es/rd/2026/05/27/416',
    regulatoryBaseTransition: 'https://www.boe.es/eli/es/rdl/2023/03/16/2/con/20230317'
  },
  ordinaryAge: {
    2026: { contributionThresholdMonths: 459, ageMonthsWhenThresholdMet: 780, otherwiseAgeMonths: 802 },
    2027: { contributionThresholdMonths: 462, ageMonthsWhenThresholdMet: 780, otherwiseAgeMonths: 804 },
    from2028: { contributionThresholdMonths: 462, ageMonthsWhenThresholdMet: 780, otherwiseAgeMonths: 804 }
  },
  qualifyingPeriods: {
    generalMinimumMonths: 180,
    recentMonths: 24,
    referenceWindowMonths: 180,
    voluntaryEarlyMinimumMonths: 420,
    involuntaryEarlyMinimumMonths: 396,
    voluntaryMaxAdvanceMonths: 24,
    involuntaryMaxAdvanceMonths: 48,
    jobseekerMinimumMonths: 6,
    militaryServiceCreditMaxMonths: 12
  },
  involuntaryCauses: {
    collectiveDismissal: { requiresEvidence: true },
    objectiveDismissal: { requiresEvidence: true },
    judicialTermination: { requiresEvidence: false },
    employerDeathRetirementOrIncapacity: { requiresEvidence: false },
    forceMajeure: { requiresEvidence: false },
    workerTermination: { requiresEvidence: true },
    genderOrSexualViolence: { requiresEvidence: false }
  },
  pensionPercentage: {
    2026: { firstMonths: 49, firstRate: 0.21, laterRate: 0.19, laterMaximumMonths: 209, baseRate: 50 },
    from2027: { firstMonths: 248, firstRate: 0.19, laterRate: 0.18, laterMaximumMonths: 16, baseRate: 50 }
  },
  regulatoryBase: {
    reformed: {
      2026: { windowMonths: 304, selectedMonths: 302, divisor: 352.33 },
      2027: { windowMonths: 308, selectedMonths: 304, divisor: 354.67 },
      2028: { windowMonths: 312, selectedMonths: 306, divisor: 357.00 },
      2029: { windowMonths: 316, selectedMonths: 308, divisor: 359.33 },
      2030: { windowMonths: 320, selectedMonths: 310, divisor: 361.67 },
      2031: { windowMonths: 324, selectedMonths: 312, divisor: 364.00 },
      2032: { windowMonths: 328, selectedMonths: 314, divisor: 366.33 },
      2033: { windowMonths: 332, selectedMonths: 316, divisor: 368.67 },
      2034: { windowMonths: 336, selectedMonths: 318, divisor: 371.00 },
      2035: { windowMonths: 340, selectedMonths: 320, divisor: 373.33 },
      2036: { windowMonths: 344, selectedMonths: 322, divisor: 375.67 },
      2037: { windowMonths: 348, selectedMonths: 324, divisor: 378.00 },
      2038: { windowMonths: 348, selectedMonths: 324, divisor: 378.00 },
      2039: { windowMonths: 348, selectedMonths: 324, divisor: 378.00 },
      2040: { windowMonths: 348, selectedMonths: 324, divisor: 378.00 },
      2041: { windowMonths: 348, selectedMonths: 324, divisor: 378.00 },
      2042: { windowMonths: 348, selectedMonths: 324, divisor: 378.00 },
      2043: { windowMonths: 348, selectedMonths: 324, divisor: 378.00 },
      2044: { windowMonths: 348, selectedMonths: 324, divisor: 378.00 }
    },
    reformedOnlyFromYear: 2037,
    alternative: {
      through2040: { firstYear: 2026, lastYear: 2040, windowMonths: 300, months: 300, divisor: 350, kind: 'legacy-consecutive' },
      2041: { windowMonths: 306, months: 306, divisor: 357, kind: 'transitional-consecutive' },
      2042: { windowMonths: 312, months: 312, divisor: 364, kind: 'transitional-consecutive' },
      2043: { windowMonths: 318, months: 318, divisor: 371, kind: 'transitional-consecutive' }
    }
  },
  earlyRetirementBands: [462, 498, 534],
  involuntaryCoefficients: {
    // Columns: <38y6m, 38y6m–<41y6m, 41y6m–<44y6m, >=44y6m. Percentages by month of advance.
    48:[30,28,26,24],47:[29.38,27.42,25.46,23.5],46:[28.75,26.83,24.92,23],45:[28.13,26.25,24.38,22.5],44:[27.5,25.67,23.83,22],43:[26.88,25.08,23.29,21.5],42:[26.25,24.5,22.75,21],41:[25.63,23.92,22.21,20.5],40:[25,23.33,21.67,20],39:[24.38,22.75,21.13,19.5],38:[23.75,22.17,20.58,19],37:[23.13,21.58,20.04,18.5],36:[22.5,21,19.5,18],35:[21.88,20.42,18.96,17.5],34:[21.25,19.83,18.42,17],33:[20.63,19.25,17.88,16.5],32:[20,18.67,17.33,16],31:[19.38,18.08,16.79,15.5],30:[18.75,17.5,16.25,15],29:[18.13,16.92,15.71,14.5],28:[17.5,16.33,15.17,14],27:[16.88,15.75,14.63,13.5],26:[16.25,15.17,14.08,13],25:[15.63,14.58,13.54,12.5],24:[15,14,13,12],23:[14.38,13.42,12.46,11.5],22:[13.75,12.83,11.92,11],21:[12.57,12,11.38,10],20:[11,10.5,10,9.2],19:[9.78,9.33,8.89,8.4],18:[8.8,8.4,8,7.6],17:[8,7.64,7.27,6.91],16:[7.33,7,6.67,6.33],15:[6.77,6.46,6.15,5.85],14:[6.29,6,5.71,5.43],13:[5.87,5.6,5.33,5.07],12:[5.5,5.25,5,4.75],11:[5.18,4.94,4.71,4.47],10:[4.89,4.67,4.44,4.22],9:[4.63,4.42,4.21,4],8:[4.4,4.2,4,3.8],7:[4.19,4,3.81,3.62],6:[3.75,3.5,3.25,3],5:[3.13,2.92,2.71,2.5],4:[2.5,2.33,2.17,2],3:[1.88,1.75,1.63,1.5],2:[1.25,1.17,1.08,1],1:[0.63,0.58,0.54,0.5]
  },
  voluntaryCoefficients: {
    // Columns are the same contribution bands. Article 208 LGSS.
    24:[21,19,17,13],23:[17.6,16.5,15,12],22:[14.67,14,13.33,11],21:[12.57,12,11.43,10],20:[11,10.5,10,9.2],19:[9.78,9.33,8.89,8.4],18:[8.8,8.4,8,7.6],17:[8,7.64,7.27,6.91],16:[7.33,7,6.67,6.33],15:[6.77,6.46,6.15,5.85],14:[6.29,6,5.71,5.43],13:[5.87,5.6,5.33,5.07],12:[5.5,5.25,5,4.75],11:[5.18,4.94,4.71,4.47],10:[4.89,4.67,4.44,4.22],9:[4.63,4.42,4.21,4],8:[4.4,4.2,4,3.8],7:[4.19,4,3.81,3.62],6:[4,3.82,3.64,3.45],5:[3.83,3.65,3.48,3.3],4:[3.67,3.5,3.33,3.17],3:[3.52,3.36,3.2,3.04],2:[3.38,3.23,3.08,2.92],1:[3.26,3.11,2.96,2.81]
  },
  annualAmounts: {
    2026: {
      maxMonthly: 3359.60,
      maxAnnual: 47034.40,
      minimumAt65Monthly: { dependentSpouse: 1256.60, single: 936.20, nonDependentSpouse: 888.70 },
      minimumAt65Annual: { dependentSpouse: 17592.40, single: 13106.80, nonDependentSpouse: 12441.80 },
      genderGapComplementMonthlyPerChild: 36.90
    },
    2027: {
      maxMonthly: 3481.00,
      maxAnnual: 48734.00,
      minimumAt65Monthly: { dependentSpouse: 1434.90, single: 1019.00, nonDependentSpouse: 967.30 },
      minimumAt65Annual: { dependentSpouse: 20088.60, single: 14266.00, nonDependentSpouse: 13542.20 },
      genderGapComplementMonthlyPerChild: 38.20
    }
  },
  delayedRetirement: {
    annualIncreaseRate: 4,
    partialYearIncreaseAfterSecondFullYearMonths: 7,
    partialYearIncrease: 2
  },
  notes: [
    'For causative events from 2026 through 2040, compare the graduated reformed formula with the prior 300-month/350 formula and select the more favourable. In 2041, 2042 and 2043 compare against 306/357, 312/364 and 318/371 respectively; from 2044 there is no alternative comparison.',
    'The official regulatory-base formula requires CPI updating for bases older than the final 24 months.',
    'Months absent from the CSV are missing records, not automatically contribution gaps. In the ordinary General Regime only, up to 48 explicitly classified full no-obligation months per formula window may be simulated at 100% using the lowest annual minimum-base floor published by the Social Security MCVL. This is a conservative lower-bound reference, not the exact minimum for the worker contribution group, working time and month; any resulting amount remains provisional.',
    'No-obligation months 49 onward are blocked pending individual review of Article 209.1.b, transitional provision 41, the applicable personal scope and current administrative interpretation. The engine does not infer sex, child-related conditions or entitlement and does not apply the 50%, 80% or 100% bands to later months.',
    'RETA has a separate rule under LGSS Article 322 for up to six months following the end of cessation-of-activity benefit. It is not calculated here. Partial-obligation months, missing records, manual integrated bases, non-General regimes and special systems block the amount.',
    'Minimum-pension supplements and the gender-gap supplement are not automatically added to the simulated pension.',
    'The 2027 annual pension amounts are taken from Royal Decree-law 46/2026, published 16 December 2026; later amendments must be checked.',
    'The mixed deferred-retirement incentive was amended by Royal Decree 416/2026, effective 28 August 2026. This engine calculates only the percentage option; lump-sum and mixed options remain outside scope and must not be inferred from its result.'
  ]
});
