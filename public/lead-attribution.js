(() => {
  const FIRST_TOUCH_KEY = 'lma_first_touch_v1';
  const COMPANY_HANDOFF_KEY = 'lma_company_assessment_v1';
  const SESSION_WINDOW_MS = 30 * 60 * 1000;
  const allowedPath = (value) => typeof value === 'string'
    && /^\/(?!\/)[A-Za-z0-9/_-]{0,179}$/.test(value)
    && !value.startsWith('/api/')
    && !value.startsWith('/gestion-captacion');
  const currentPath = allowedPath(window.location.pathname) ? window.location.pathname : '/';
  const safeReferrerPath = () => {
    try {
      if (!document.referrer) return '';
      const referrer = new URL(document.referrer);
      if (referrer.origin !== window.location.origin) return '';
      return allowedPath(referrer.pathname) ? referrer.pathname : '';
    } catch (_) { return ''; }
  };

  const hasAnalyticsConsent = () => document.cookie.split(';').some((part) => part.trim() === 'lm_consent=analytics');
  const captureFirstTouch = (consented) => {
    if (!consented) {
      try { sessionStorage.removeItem(FIRST_TOUCH_KEY); } catch (_) { /* Storage may be unavailable. */ }
      return '';
    }
    let path = currentPath;
    try {
      const now = Date.now();
      const existing = JSON.parse(sessionStorage.getItem(FIRST_TOUCH_KEY) || 'null');
      if (existing && allowedPath(existing.path) && Number.isFinite(existing.lastSeenAt)
        && now - existing.lastSeenAt >= 0 && now - existing.lastSeenAt <= SESSION_WINDOW_MS) {
        path = existing.path;
      }
      sessionStorage.setItem(FIRST_TOUCH_KEY, JSON.stringify({ path, lastSeenAt: now }));
    } catch (_) {
      // Optional attribution is unavailable; keep the form usable with the current path only.
    }
    return path;
  };
  let firstTouchPath = captureFirstTouch(hasAnalyticsConsent());

  const form = document.querySelector('#consulta-form');
  const sourceInput = form?.querySelector('input[name="sourcePath"]');
  const firstInput = form?.querySelector('input[name="firstTouchPath"]');
  window.addEventListener('lm:analytics-consent-change', (event) => {
    const consented = event instanceof CustomEvent && event.detail?.accepted === true && hasAnalyticsConsent();
    firstTouchPath = captureFirstTouch(consented);
    if (firstInput instanceof HTMLInputElement) firstInput.value = firstTouchPath;
  });
  if (!(form instanceof HTMLFormElement)) return;
  const params = new URLSearchParams(window.location.search);
  const requestedSourcePath = params.get('origen') || '';
  const safeRequestedSourcePath = allowedPath(requestedSourcePath) ? requestedSourcePath : '';
  const referrerPath = safeReferrerPath();
  if (sourceInput instanceof HTMLInputElement) sourceInput.value = safeRequestedSourcePath || referrerPath || currentPath;
  if (firstInput instanceof HTMLInputElement) firstInput.value = firstTouchPath;

  const locale = form.dataset.locale || 'es';
  const area = form.querySelector('select[name="area"]');
  const message = form.querySelector('textarea[name="mensaje"]');
  const statusTarget = form.querySelector('.lm-submit-row');
  if (!(message instanceof HTMLTextAreaElement)) return;

  const copy = (es, en, ca) => locale === 'ca' ? ca : locale === 'en' ? en : es;
  const labels = {
    plantilla: { '1-5': '1–5', '6-15': '6–15', '16-49': '16–49', '50+': copy('50 o más', '50 or more', '50 o més') },
    frecuencia: {
      ocasional: copy('Ocasionalmente', 'Occasionally', 'De manera ocasional'),
      mensual: copy('Varias veces al mes', 'Several times a month', 'Diverses vegades al mes'),
      frecuente: copy('Con mucha frecuencia', 'Very frequently', 'Molt sovint')
    },
    revision: {
      si: copy('Sí, de forma habitual', 'Yes, routinely', 'Sí, habitualment'),
      'a veces': copy('Depende del caso', 'It depends on the case', 'Depèn del cas'),
      no: copy('Normalmente no', 'Usually not', 'Normalment no')
    },
    necesidad: {
      contratacion: copy('Contratación y cambios', 'Hiring and contract changes', 'Contractació i modificacions'),
      disciplina: copy('Conflictos y medidas disciplinarias', 'Conflicts and disciplinary measures', 'Conflictes i mesures disciplinàries'),
      extinciones: copy('Despidos y salidas', 'Dismissals and departures', 'Acomiadaments i sortides'),
      prevencion: copy('Prevención y consultas recurrentes', 'Prevention and recurring advice', 'Prevenció i consultes recurrents')
    },
    documentacion: {
      si: copy('Sí, localizada y accesible', 'Yes, organised and accessible', 'Sí, localitzada i accessible'),
      parcial: copy('Solo parcialmente', 'Only partly', 'Només parcialment'),
      no: copy('Hay que reconstruirla caso por caso', 'It must be reconstructed case by case', 'Cal reconstruir-la cas per cas')
    },
    modelo: {
      puntual: copy('Consultas puntuales', 'Ad-hoc advice', 'Consultes puntuals'),
      continuado: copy('Canal jurídico recurrente', 'Recurring legal support', 'Canal jurídic recurrent'),
      ambos: copy('Combinación de ambos', 'A combination of both', 'Una combinació de tots dos')
    }
  };
  const answerKeys = ['plantilla', 'frecuencia', 'revision', 'necesidad', 'documentacion', 'modelo'];
  const validAnswer = (key, value) => Boolean(labels[key] && Object.prototype.hasOwnProperty.call(labels[key], value));

  try {
    const raw = sessionStorage.getItem(COMPANY_HANDOFF_KEY);
    if (!raw) return;
    const handoff = JSON.parse(raw);
    const valid = handoff && handoff.version === 1 && handoff.locale === locale
      && Number.isFinite(handoff.createdAt) && Date.now() - handoff.createdAt >= 0
      && Date.now() - handoff.createdAt <= SESSION_WINDOW_MS
      && handoff.answers && answerKeys.every((key) => validAnswer(key, handoff.answers[key]));
    if (!valid) { sessionStorage.removeItem(COMPANY_HANDOFF_KEY); return; }

    const data = handoff.answers;
    const priority = [];
    if (data.revision !== 'si') priority.push(copy('Revisión previa de decisiones sensibles', 'Prior review of sensitive employment decisions', 'Revisió prèvia de decisions sensibles'));
    if (data.documentacion !== 'si') priority.push(copy('Orden y disponibilidad de la documentación laboral', 'Organisation and availability of employment records', 'Ordre i disponibilitat de la documentació laboral'));
    priority.push(labels.necesidad[data.necesidad]);
    if (data.frecuencia !== 'ocasional' || data.modelo !== 'puntual' || data.necesidad === 'prevencion') priority.push(copy('Valorar un canal jurídico recurrente', 'Consider whether recurring legal support would help', 'Valorar un canal jurídic recurrent'));

    const summary = [
      copy('Resumen de la autoevaluación laboral empresarial (orientativo; no es un diagnóstico jurídico):', 'Company employment self-assessment summary (indicative; not a legal diagnosis):', 'Resum de l’autoavaluació laboral empresarial (orientatiu; no és un diagnòstic jurídic):'),
      `${copy('Plantilla', 'Workforce', 'Plantilla')}: ${labels.plantilla[data.plantilla]}`,
      `${copy('Frecuencia de decisiones sensibles', 'Frequency of sensitive decisions', 'Freqüència de decisions sensibles')}: ${labels.frecuencia[data.frecuencia]}`,
      `${copy('Revisión previa', 'Prior review', 'Revisió prèvia')}: ${labels.revision[data.revision]}`,
      `${copy('Necesidad principal', 'Main need', 'Necessitat principal')}: ${labels.necesidad[data.necesidad]}`,
      `${copy('Documentación', 'Documentation', 'Documentació')}: ${labels.documentacion[data.documentacion]}`,
      `${copy('Modelo de apoyo', 'Preferred support model', 'Model de suport')}: ${labels.modelo[data.modelo]}`,
      '',
      copy('Prioridades a comentar:', 'Priorities to discuss:', 'Prioritats a comentar:'),
      ...priority.slice(0, 4).map((item, index) => `${index + 1}. ${item}`),
      '',
      copy('Quisiera valorar el alcance adecuado del asesoramiento y el siguiente paso.', 'I would like to discuss the appropriate scope of advice and the next step.', 'Voldria valorar l’abast adequat de l’assessorament i el pas següent.')
    ].join('\n');

    const businessArea = locale === 'en' ? 'Business' : 'Empresas';
    if (area instanceof HTMLSelectElement && [...area.options].some((option) => option.value === businessArea)) area.value = businessArea;
    if (!message.value.trim()) message.value = summary;
    else message.value = `${message.value.trim()}\n\n${summary}`.slice(0, 4000);
    message.dispatchEvent(new Event('input', { bubbles: true }));

    const notice = document.createElement('p');
    notice.className = 'small company-assessment-handoff-note';
    notice.id = 'company-assessment-handoff-note';
    notice.setAttribute('role', 'status');
    notice.textContent = copy('Hemos incorporado el resumen de la autoevaluación. Revísalo y edítalo antes de enviar el formulario. No se ha enviado nada todavía.', 'The assessment summary has been added. Review and edit it before submitting the form. Nothing has been sent yet.', 'Hem incorporat el resum de l’autoavaluació. Revisa’l i edita’l abans d’enviar el formulari. Encara no s’ha enviat res.');
    message.insertAdjacentElement('afterend', notice);
    const describedBy = (message.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean);
    describedBy.push(notice.id);
    message.setAttribute('aria-describedby', [...new Set(describedBy)].join(' '));
    sessionStorage.removeItem(COMPANY_HANDOFF_KEY);
    message.focus({ preventScroll: true });
  } catch (_) {
    // A blocked or malformed handoff must never prevent an ordinary enquiry.
  }
})();
