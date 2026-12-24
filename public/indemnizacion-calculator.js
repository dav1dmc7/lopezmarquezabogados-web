import { parseIsoDate, salaryToDaily, calculateObjective, calculateUnfair } from './indemnizacion-calculation.mjs';

(() => {
  const form = document.querySelector('#indemnizacion-calculadora');
  const result = document.querySelector('#calculadora-resultado');
  const error = document.querySelector('#calculadora-error');
  const amount = document.querySelector('#calculadora-importe');
  const summary = document.querySelector('#calculadora-resumen');
  const daysOutput = document.querySelector('#calculadora-dias');
  const monthsOutput = document.querySelector('#calculadora-meses');
  const capOutput = document.querySelector('#calculadora-tope');
  const singleResult = document.querySelector('#calculadora-result-single');
  const comparisonResult = document.querySelector('#calculadora-result-compare');
  if (!(form instanceof HTMLFormElement) || !result || !error || !amount || !summary || !daysOutput || !monthsOutput || !capOutput || !singleResult || !comparisonResult) return;

  const locale = form.closest('.calculator-shell')?.dataset.locale || 'es';
  const en = locale === 'en';
  const ca = locale === 'ca';
  const euro = new Intl.NumberFormat(en ? 'en-GB' : ca ? 'ca-ES' : 'es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: 2 });
  const periodSelect = form.querySelector('#calc-periodo');
  const paymentHelp = form.querySelector('#calc-periodo-ayuda');
  const startInput = form.querySelector('#calc-inicio');
  const endInput = form.querySelector('#calc-fin');
  const futureDateNote = form.querySelector('#calc-fin-future-note');
  const futureResultNote = document.querySelector('#calculadora-future-notice');
  const localTodayIso = () => {
    const now = new Date();
    const pad = (value) => String(value).padStart(2, '0');
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  };
  const t = {
    missingDates: ca ? 'Introdueix les dues dates per calcular l’estimació.' : en ? 'Enter both dates to calculate the estimate.' : 'Introduce las dos fechas para realizar la estimación.',
    invalidDates: ca ? 'La data d’extinció no pot ser anterior a la data d’inici de la relació laboral.' : en ? 'The termination date cannot be earlier than the employment start date.' : 'La fecha de extinción no puede ser anterior a la fecha de inicio.',
    futureStart: ca ? 'La data d’inici de la relació laboral no pot ser posterior a avui.' : en ? 'The employment start date cannot be later than today.' : 'La fecha de inicio de la relación laboral no puede ser posterior a hoy.',
    futureDateHint: ca ? 'Data futura: es tracta d’una simulació d’extinció prevista.' : en ? 'Future date: this is a planned-termination simulation.' : 'Fecha futura: se trata de una simulación de extinción prevista.',
    futureLegalNote: ca ? 'Simulació d’extinció prevista. Aquesta estimació aplica el marc normatiu conegut en la data del càlcul i no anticipa canvis legals futurs. Abans de prendre una decisió, caldrà comprovar la normativa vigent en la data efectiva.' : en ? 'Planned-termination simulation. This estimate applies the legal framework known on the calculation date and does not predict future legal changes. Check the rules in force on the actual termination date before relying on it.' : 'Simulación de extinción prevista. Esta estimación aplica el marco normativo conocido en la fecha del cálculo y no anticipa cambios legales futuros. Antes de decidir, habrá que comprobar la normativa vigente en la fecha efectiva.',
    invalidSalary: ca ? 'Introdueix un salari brut positiu i vàlid.' : en ? 'Enter a valid positive gross salary.' : 'Introduce un salario bruto positivo y válido.',
    months: (n) => ca ? `${n} ${n === 1 ? 'mes' : 'mesos'}` : en ? `${n} ${n === 1 ? 'month' : 'months'}` : `${n} ${n === 1 ? 'mes' : 'meses'}`,
    days: (n) => ca ? `${n.toFixed(2).replace('.', ',')} dies` : en ? `${n.toFixed(2)} days` : `${n.toFixed(2).replace('.', ',')} días`,
    cap: (n) => en ? `Cap: ${money(n)}` : ca ? `Límit: ${money(n)}` : money(n),
    legacy: ca ? ' El tram anterior al 12/02/2012 aplica la regla transitòria de 45 dies/any abans del tall i 33 dies/any després, amb els límits específics. Cal revisar professionalment l’expedient.' : en ? ' The period before 12 February 2012 uses the transitional 45/33-day rule and specific caps. The case still requires professional review.' : ' El tramo anterior al 12/02/2012 aplica la regla transitoria de 45 días/año antes del corte y 33 días/año después, con los límites específicos. El expediente requiere revisión profesional.'
  };
  const money = (value) => euro.format(Math.max(0, value));
  const dispatch = (name, details = {}) => { window.dispatchEvent(new CustomEvent('lm:track', { detail: { name, ...details } })); };
  const syncDateConstraints = () => {
    const today = localTodayIso();
    if (startInput instanceof HTMLInputElement) {
      startInput.max = today;
      const futureStart = Boolean(startInput.value) && startInput.value > today;
      if (futureStart) startInput.setAttribute('aria-invalid', 'true');
      else startInput.removeAttribute('aria-invalid');
    }
    if (endInput instanceof HTMLInputElement) {
      if (startInput instanceof HTMLInputElement && startInput.value) endInput.min = startInput.value;
      else endInput.removeAttribute('min');
      if (startInput instanceof HTMLInputElement && endInput.value >= startInput.value) endInput.removeAttribute('aria-invalid');
    }
    const future = endInput instanceof HTMLInputElement && endInput.value && endInput.value > today;
    if (futureDateNote instanceof HTMLElement) {
      futureDateNote.textContent = future ? t.futureDateHint : '';
      futureDateNote.hidden = !future;
    }
  };
  [startInput, endInput].forEach((input) => {
    if (!(input instanceof HTMLInputElement)) return;
    input.addEventListener('input', () => { syncDateConstraints(); result.hidden = true; error.hidden = true; if (futureResultNote instanceof HTMLElement) futureResultNote.hidden = true; });
    input.addEventListener('change', syncDateConstraints);
    input.addEventListener('focus', syncDateConstraints);
    input.addEventListener('pointerdown', syncDateConstraints);
  });
  window.addEventListener('focus', syncDateConstraints);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) syncDateConstraints(); });
  syncDateConstraints();
  const renderPeriodHelp = () => {
    if (!(periodSelect instanceof HTMLSelectElement) || !(paymentHelp instanceof HTMLElement)) return;
    const value = periodSelect.value;
    const annual = ca
      ? 'Introdueix la suma bruta anual real, incloses les pagues extres i els conceptes salarials computables. Si les extres són desiguals o hi ha variables, no multipliquis una mensualitat ordinària.'
      : en
        ? 'Enter actual total annual gross remuneration, including extra payments and salary components that may count. If extra payments differ or variable pay applies, do not multiply one ordinary month.'
        : 'Introduce la suma bruta anual real, incluidas las pagas extraordinarias y los conceptos salariales computables. Si las extras son desiguales o hay variables, no multipliques una mensualidad ordinaria.';
    const daily = ca
      ? 'Introdueix el salari brut diari computable que correspongui al teu cas.'
      : en
        ? 'Enter the applicable gross daily salary.'
        : 'Introduce el salario bruto diario computable que corresponda a tu caso.';
    if (value === 'annual') { paymentHelp.textContent = annual; return; }
    if (value === 'daily') { paymentHelp.textContent = daily; return; }
    const payments = Number(value.replace('monthly', ''));
    if (!Number.isInteger(payments) || payments < 12 || payments > 16) { paymentHelp.textContent = annual; return; }
    paymentHelp.textContent = payments === 12
      ? (ca
        ? 'Introdueix la mensualitat bruta amb les pagues extraordinàries ja prorratejades en 12 pagues.'
        : en
          ? 'Enter the gross monthly amount with extra payments already spread across 12 payments.'
          : 'Introduce la mensualidad bruta con las pagas extraordinarias ya prorrateadas en 12 pagas.')
      : (ca
        ? `Introdueix l’import brut d’una mensualitat ordinària. L’eina el multiplica per ${payments} pagues i el divideix entre 365. Si les extres són diferents o hi ha variables, utilitza el salari brut anual total.`
        : en
          ? `Enter the gross amount of one ordinary monthly payment. The tool multiplies it by ${payments} payments and divides by 365. If extra payments differ or variable pay applies, use total annual gross remuneration.`
          : `Introduce el importe bruto de una mensualidad ordinaria. La herramienta lo multiplica por ${payments} pagas y lo divide entre 365. Si las pagas extra son distintas o hay variables, utiliza la retribución bruta anual total.`);
  };
  periodSelect?.addEventListener('change', renderPeriodHelp);
  renderPeriodHelp();

  form.addEventListener('submit', (event) => {
    event.preventDefault(); error.hidden = true; result.hidden = true;
    if (futureResultNote instanceof HTMLElement) futureResultNote.hidden = true;
    const data = new FormData(form);
    const startValue = String(data.get('inicio') || '');
    const endValue = String(data.get('fin') || '');
    const start = parseIsoDate(startValue);
    const end = parseIsoDate(endValue);
    const todayIso = localTodayIso();
    const salaryValue = Number(String(data.get('salario') || '').replace(',', '.'));
    const salaryPeriod = String(data.get('periodo') || 'annual');
    const selectedScenario = String(data.get('escenario') || 'compare');
    const scenario = selectedScenario === 'objective' || selectedScenario === 'unfair' ? selectedScenario : 'compare';
    if (!start || !end) { error.textContent = t.missingDates; error.hidden = false; dispatch('calculator_error', { reason: 'missing_dates' }); return; }
    if (startValue > todayIso) { error.textContent = t.futureStart; error.hidden = false; startInput?.setAttribute('aria-invalid', 'true'); dispatch('calculator_error', { reason: 'future_start_date' }); return; }
    if (endValue < startValue) { error.textContent = t.invalidDates; error.hidden = false; endInput?.setAttribute('aria-invalid', 'true'); dispatch('calculator_error', { reason: 'invalid_dates' }); return; }
    const futureTermination = endValue > todayIso;
    syncDateConstraints();
    let dailySalary;
    try { dailySalary = salaryToDaily(salaryValue, salaryPeriod); }
    catch (_) { error.textContent = t.invalidSalary; error.hidden = false; dispatch('calculator_error', { reason: 'invalid_salary' }); return; }

    const referenceDate = parseIsoDate(todayIso);
    const objective = calculateObjective(start, end, dailySalary, referenceDate);
    const unfair = calculateUnfair(start, end, dailySalary, referenceDate);
    const selected = scenario === 'objective' ? objective : unfair;
    if (scenario === 'compare') {
      singleResult.hidden = true;
      comparisonResult.hidden = false;
      const fill = (kind, calculation, description) => {
        const amountNode = document.querySelector(`#calculadora-${kind}-importe`);
        const detailNode = document.querySelector(`#calculadora-${kind}-detalle`);
        const capNode = document.querySelector(`#calculadora-${kind}-tope`);
        if (amountNode) amountNode.textContent = money(calculation.amount);
        if (detailNode) detailNode.textContent = `${t.months(calculation.months)} · ${t.days(calculation.days)} · ${description}` + (calculation.legacy ? t.legacy : '');
        if (capNode) capNode.textContent = t.cap(calculation.cap);
      };
      fill('objetivo', objective, ca ? '20 dies/any · màxim 12 mensualitats' : en ? '20 days/year · 12-month cap' : '20 días/año · máximo 12 mensualidades');
      fill('improcedente', unfair, ca ? '33 dies/any; pot aplicar-se el règim transitori' : en ? '33 days/year; transitional rules may apply' : '33 días/año; puede aplicarse el régimen transitorio');
    } else {
      comparisonResult.hidden = true;
      singleResult.hidden = false;
      amount.textContent = money(selected.amount);
      daysOutput.textContent = t.days(selected.days);
      monthsOutput.textContent = t.months(selected.months);
      capOutput.textContent = t.cap(selected.cap);
      const baseSummary = scenario === 'unfair'
        ? (ca ? `${t.months(selected.months)} de servei · estimació de l’escenari d’improcedència amb els límits legals.` : en ? `${t.months(selected.months)} of service · unfair-dismissal scenario estimate subject to statutory caps.` : `${t.months(selected.months)} de servicio · estimación del escenario de improcedencia sujeta a los topes legales.`)
        : (ca ? `${t.months(selected.months)} de servei · 20 dies de salari per any, amb un màxim de 12 mensualitats.` : en ? `${t.months(selected.months)} of service · 20 days of salary per year, capped at 12 monthly payments.` : `${t.months(selected.months)} de servicio · 20 días de salario por año, con un máximo de 12 mensualidades.`);
      summary.textContent = baseSummary + (selected.legacy ? t.legacy : '');
    }
    if (futureResultNote instanceof HTMLElement) {
      futureResultNote.textContent = futureTermination ? t.futureLegalNote : '';
      futureResultNote.hidden = !futureTermination;
    }
    result.hidden = false;
    dispatch('calculator_complete', { scenario, service_months: selected.months, indemnity_days: Number(selected.days.toFixed(2)), planned_termination: futureTermination });
  });
})();
