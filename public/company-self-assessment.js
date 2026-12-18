(() => {
  const form = document.querySelector('#empresa-autodiagnostico');
  const result = document.querySelector('#empresa-autodiagnostico-resultado');
  if (!(form instanceof HTMLFormElement) || !(result instanceof HTMLElement)) return;
  const locale = form.dataset.locale || 'es';
  const en = locale === 'en';
  const ca = locale === 'ca';
  const get = (name) => form.querySelector(`input[name="${name}"]:checked`)?.value || '';
  const mailto = (email, subject, body) => { window.location.href = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`; };

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!form.checkValidity()) { form.reportValidity(); return; }
    const data = { plantilla: get('plantilla'), frecuencia: get('frecuencia'), revision: get('revision'), necesidad: get('necesidad'), documentacion: get('documentacion'), modelo: get('modelo') };
    const priorities = [];
    if (data.revision !== 'si') priorities.push(ca ? 'revisió preventiva de decisions laborals delicades' : en ? 'preventive review of sensitive employment decisions' : 'revisión preventiva de decisiones laborales sensibles');
    if (data.documentacion !== 'si') priorities.push(ca ? 'organització i disponibilitat de la documentació laboral' : en ? 'organisation and availability of employment documentation' : 'orden y disponibilidad de documentación laboral');
    if (data.necesidad === 'extinciones') priorities.push(ca ? 'acomiadaments, sortides i documentació de les decisions' : en ? 'dismissals, departures and decision documentation' : 'despidos, salidas y documentación de la decisión');
    if (data.necesidad === 'disciplina') priorities.push(ca ? 'conflictes i mesures disciplinàries' : en ? 'conflicts and disciplinary measures' : 'conflictos y medidas disciplinarias');
    if (data.necesidad === 'contratacion') priorities.push(ca ? 'contractació, modificacions i documentació contractual' : en ? 'hiring, changes and contract documentation' : 'contratación, cambios y documentación contractual');
    if (data.necesidad === 'prevencion' || data.modelo !== 'puntual' || data.frecuencia !== 'ocasional') priorities.push(ca ? 'un canal jurídic recurrent i prevenció' : en ? 'a recurring legal channel and prevention' : 'canal jurídico recurrente y prevención');
    if (!priorities.length) priorities.push(ca ? 'revisió dels processos laborals més habituals' : en ? 'review of the employment processes that recur most often' : 'revisión de los procesos laborales que más se repiten');
    const workforcePriority = {
      '1-5': ca ? 'definir qui gestiona les decisions i la documentació laboral en un equip petit' : en ? 'clear ownership for employment decisions and records in a small team' : 'definir quién gestiona las decisiones y la documentación laboral en un equipo pequeño',
      '6-15': ca ? 'mantenir un criteri comú per als canvis i la documentació laboral a mesura que creix l’equip' : en ? 'consistent handling of employment changes and records as the team grows' : 'mantener un criterio común para cambios y documentos laborales a medida que crece el equipo',
      '16-49': ca ? 'aplicar criteris laborals coherents entre els diferents equips' : en ? 'consistent employment processes across the company’s teams' : 'aplicar criterios laborales coherentes entre los distintos equipos',
      '50+': ca ? 'coordinar les decisions i la documentació laboral entre equips i responsables' : en ? 'coordination of employment decisions and records across teams and managers' : 'coordinar decisiones y documentación laboral entre equipos y responsables'
    }[data.plantilla];
    if (workforcePriority) priorities.unshift(workforcePriority);

    const title = ca ? 'Aquestes són les prioritats que suggereixen les teves respostes' : en ? 'These are the priorities suggested by your answers' : 'Estas son las prioridades que aparecen en tus respuestas';
    const next = ca ? 'La dimensió de la plantilla aporta context, però no és un llindar legal. El pas següent és revisar l’activitat de l’empresa, els documents i la decisió concreta.' : en ? 'The workforce size is context, not a legal threshold. The next step is to look at the company activity, documents and the decision on the table.' : 'El tamaño de la plantilla aporta contexto, pero no determina por sí solo las obligaciones legales. El siguiente paso es revisar la actividad, los documentos y la decisión concreta.';
    const emailLabel = ca ? 'Enviar el resum al despatx per correu electrònic' : en ? 'Email the summary to the firm' : 'Enviar resumen al despacho';
    const note = ca ? 'El botó obre un esborrany a la teva aplicació de correu. No s’envia res automàticament.' : en ? 'The button opens a draft in your email app. Nothing is sent automatically.' : 'El botón abre tu aplicación de correo con un borrador. No se envía nada automáticamente.';

    result.hidden = false;
    result.innerHTML = `<span class="eyebrow">${ca ? 'Resultat orientatiu' : en ? 'Suggested result' : 'Resultado orientativo'}</span><h3>${title}</h3><ul>${priorities.map((item) => `<li>${item}</li>`).join('')}</ul><p>${next}</p><button type="button" class="btn btn-dark" id="empresa-autodiagnostico-email">${emailLabel}</button><p class="small">${note}</p>`;

    result.querySelector('#empresa-autodiagnostico-email')?.addEventListener('click', () => {
      const email = form.dataset.email;
      if (!email) return;
      const body = [
        ca ? 'Bon dia,' : en ? 'Hello,' : 'Hola,', '',
        ca ? 'He completat la revisió preventiva laboral per a empreses del web de López Márquez Abogados i voldria comentar aquests punts:' : en ? 'I completed the preventive employment review for companies on the López Márquez Abogados website and would like to discuss these points:' : 'He completado la revisión preventiva para empresas de López Márquez Abogados y me gustaría revisar estos puntos:',
        ...priorities.map((item) => `- ${item}`), '',
        `${ca ? 'Plantilla' : en ? 'Workforce' : 'Plantilla'}: ${data.plantilla}`,
        `${ca ? 'Freqüència de decisions delicades' : en ? 'Frequency of sensitive decisions' : 'Frecuencia de decisiones sensibles'}: ${data.frecuencia}`,
        `${ca ? 'Revisió prèvia' : en ? 'Prior review' : 'Revisión previa'}: ${data.revision}`,
        `${ca ? 'Necessitat principal' : en ? 'Main need' : 'Necesidad principal'}: ${data.necesidad}`,
        `${ca ? 'Documentació' : en ? 'Documentation' : 'Documentación'}: ${data.documentacion}`,
        `${ca ? 'Model de suport preferit' : en ? 'Preferred model' : 'Modelo buscado'}: ${data.modelo}`,
        '', ca ? 'Voldria saber quin és el pas següent més adequat.' : en ? 'I would like to know the appropriate next step.' : 'Quedo pendiente de indicaciones sobre el siguiente paso.'
      ].join('\n');
      window.dispatchEvent(new CustomEvent('lm:track', { detail: { name: 'company_assessment_email_click' } }));
      mailto(email, ca ? 'Consulta jurídica laboral per a una empresa' : en ? 'Employment legal enquiry for a company' : 'Consulta jurídica laboral para empresa', body);
    });
  });
})();
