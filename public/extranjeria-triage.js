(() => {
  const form = document.querySelector('#extranjeria-triage-form');
  const result = document.querySelector('#extranjeria-triage-result');
  if (!(form instanceof HTMLFormElement) || !(result instanceof HTMLElement)) return;
  const locale = form.dataset.locale || 'es';
  const en = locale === 'en';
  const ca = locale === 'ca';
  const get = (name) => form.querySelector(`input[name="${name}"]:checked`)?.value || '';
  const fieldsets = Array.from(form.querySelectorAll('fieldset'));
  const controls = form.querySelector('[data-triage-controls]');
  const progress = form.querySelector('[data-triage-progress]');
  const stepError = form.querySelector('[data-triage-error]');
  const previous = form.querySelector('[data-triage-back]');
  const next = form.querySelector('[data-triage-next]');
  const submitButton = form.querySelector('[data-triage-submit]');
  let currentStep = 0;
  let started = false;
  if (fieldsets.length && controls && progress && stepError && previous && next && submitButton) {
    controls.hidden = false;
    submitButton.hidden = true;
    const updateStep = (moveFocus = false) => {
      fieldsets.forEach((fieldset, index) => { fieldset.hidden = index !== currentStep; });
      progress.textContent = ca ? `Pas ${currentStep + 1} de ${fieldsets.length}` : en ? `Step ${currentStep + 1} of ${fieldsets.length}` : `Paso ${currentStep + 1} de ${fieldsets.length}`;
      previous.disabled = currentStep === 0;
      next.hidden = currentStep === fieldsets.length - 1;
      submitButton.hidden = currentStep !== fieldsets.length - 1;
      if (moveFocus) fieldsets[currentStep].querySelector('input')?.focus();
    };
    next.addEventListener('click', () => {
      if (!fieldsets[currentStep].querySelector('input[type="radio"]:checked')) {
        stepError.textContent = ca ? 'Tria una resposta o selecciona «No ho sé» per continuar.' : en ? 'Choose an answer or select “Not sure” to continue.' : 'Elige una respuesta o marca «No lo sé» para continuar.';
        stepError.hidden = false;
        fieldsets[currentStep].querySelector('input')?.focus();
        return;
      }
      stepError.hidden = true;
      currentStep = Math.min(currentStep + 1, fieldsets.length - 1);
      updateStep(true);
    });
    previous.addEventListener('click', () => {
      stepError.hidden = true;
      currentStep = Math.max(0, currentStep - 1);
      updateStep(true);
    });
    form.addEventListener('change', () => { stepError.hidden = true; });
    updateStep();
  }
  form.addEventListener('change', () => {
    if (started) return;
    started = true;
    window.dispatchEvent(new CustomEvent('lm:track', { detail: { name: 'immigration_triage_start' } }));
  });
  const option = (title, text, href) => ({ title, text, href });
  const t = {
    route: ca ? 'Via orientativa' : en ? 'Suggested route' : 'Ruta orientativa',
    view: ca ? 'Veure informació relacionada' : en ? 'View related information' : 'Ver información relacionada',
    email: ca ? 'Enviar aquesta orientació per correu electrònic' : en ? 'Send this direction by email' : 'Enviar esta orientación por email',
    disclaimer: ca ? 'Aquesta orientació no substitueix l’estudi del teu expedient. El botó de correu obre un esborrany; no s’envia res automàticament.' : en ? 'This direction does not replace a review of your file. The email opens a draft; nothing is sent automatically.' : 'La orientación no sustituye el estudio del expediente. El email abre un borrador; no se envía nada automáticamente.',
    hello: ca ? 'Bon dia,' : en ? 'Hello,' : 'Hola,',
    intro: ca ? 'He fet servir l’orientador d’estrangeria de López Márquez Abogados.' : en ? 'I used the López Márquez Abogados immigration route finder.' : 'He utilizado el orientador de Extranjería de López Márquez Abogados.',
    routeLabel: ca ? 'Via orientativa indicada' : en ? 'Suggested route shown' : 'Ruta orientativa mostrada',
    basisTitle: ca ? 'Què hem tingut en compte' : en ? 'What this direction considered' : 'Qué hemos tenido en cuenta',
    where: ca ? 'On em trobo' : en ? 'Where I am' : 'Dónde estoy',
    goal: ca ? 'Objectiu' : en ? 'Goal' : 'Objetivo',
    permit: ca ? 'Autorització o sol·licitud' : en ? 'Permit or application' : 'Autorización o solicitud',
    stay: ca ? 'Temps aproximat a Espanya' : en ? 'Time in Spain' : 'Tiempo aproximado en España',
    deadline: ca ? 'Notificació o data límit' : en ? 'Notification or deadline' : 'Notificación o fecha límite',
    euFamily: ca ? 'Vincle familiar amb Espanya/UE/EEE/Suïssa' : en ? 'Spanish/EU/EEA/Swiss family connection' : 'Vínculo familiar español/UE/EEE/Suiza',
    otherFamily: ca ? 'Un altre vincle familiar rellevant' : en ? 'Other relevant family connection' : 'Otro vínculo familiar relevante',
    answers: {
      ubicacion: ca ? { espana: 'A Espanya', fuera: 'Fora d’Espanya', 'no-se': 'No ho tinc clar' } : en ? { espana: 'In Spain', fuera: 'Outside Spain', 'no-se': 'Not sure' } : { espana: 'En España', fuera: 'Fuera de España', 'no-se': 'No lo tengo claro' },
      objetivo: ca ? { regularizar: 'Regularitzar la meva situació', residencia: 'Obtenir, renovar o modificar una autorització de residència', nacionalidad: 'Nacionalitat espanyola', familia: 'Qüestió familiar', otro: 'Una altra qüestió' } : en ? { regularizar: 'Regularise my situation', residencia: 'Obtain, renew or modify residence', nacionalidad: 'Spanish nationality', familia: 'Family-related matter', otro: 'Another matter' } : { regularizar: 'Regularizar mi situación', residencia: 'Obtener, renovar o modificar residencia', nacionalidad: 'Nacionalidad española', familia: 'Situación familiar', otro: 'Otra situación' },
      autorizacion: ca ? { actual: 'Autorització vigent', tramite: 'Sol·licitud en tràmit', caducada: 'Caducada o amb dubtes', no: 'Sense autorització ni sol·licitud en curs', ns: 'No ho sé' } : en ? { actual: 'Permit is valid', tramite: 'Application is pending', caducada: 'Expired or uncertain', no: 'No current permit or application', ns: 'Not sure' } : { actual: 'Autorización vigente', tramite: 'Solicitud en trámite', caducada: 'Caducada o con dudas', no: 'Sin autorización o solicitud en curso', ns: 'No lo sé' },
      estancia: ca ? { menos2: 'Menys de 2 anys', '2omas': '2 anys o més', fuera: 'Fora d’Espanya', ns: 'No ho sé' } : en ? { menos2: 'Less than 2 years', '2omas': '2 years or more', fuera: 'Outside Spain', ns: 'Not sure' } : { menos2: 'Menos de 2 años', '2omas': '2 años o más', fuera: 'Fuera de España', ns: 'No lo sé' },
      urgencia: ca ? { si: 'Sí', no: 'No', ns: 'No ho sé' } : en ? { si: 'Yes', no: 'No', ns: 'Not sure' } : { si: 'Sí', no: 'No', ns: 'No lo sé' },
      familiar_eu: ca ? { si: 'Sí', no: 'No', ns: 'No ho sé' } : en ? { si: 'Yes', no: 'No', ns: 'Not sure' } : { si: 'Sí', no: 'No', ns: 'No lo sé' },
      familia: ca ? { si: 'Sí', no: 'No', ns: 'No ho sé' } : en ? { si: 'Yes', no: 'No', ns: 'Not sure' } : { si: 'Sí', no: 'No', ns: 'No lo sé' }
    },
    close: ca ? 'Voldria revisar la meva situació concreta i saber quina documentació em convé preparar.' : en ? 'I would like to review my specific situation and know which documents I should prepare.' : 'Quisiera revisar mi situación concreta y saber qué documentación conviene preparar.'
  };

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!form.checkValidity()) { form.reportValidity(); return; }
    const data = {
      ubicacion: get('ubicacion'), objetivo: get('objetivo'), autorizacion: get('autorizacion'),
      estancia: get('estancia'), urgencia: get('urgencia'), familia: get('familia'), familiar_eu: get('familiar_eu')
    };

    let route = option(
      ca ? 'Revisió inicial del cas' : en ? 'Initial case review' : 'Revisión inicial del caso',
      ca ? 'Ordenar els fets, la documentació i l’objectiu abans de triar un procediment.' : en ? 'Order the facts, documents and objective before choosing a procedure.' : 'Ordenar hechos, documentación y objetivo antes de elegir procedimiento.',
      ca ? '/ca/contacte' : en ? '/en/contact' : '/contacto'
    );
    if (data.urgencia === 'si' || data.autorizacion === 'caducada') {
      route = option(ca ? 'Revisió prioritària' : en ? 'Priority review' : 'Revisión prioritaria', ca ? 'Hi ha una notificació, una data o una qüestió administrativa que convé comprovar abans d’actuar.' : en ? 'A notification, date or administrative issue needs to be checked before you act.' : 'Hay una notificación, fecha o situación administrativa que merece comprobarse antes de actuar.', ca ? '/ca/contacte' : en ? '/en/contact' : '/contacto');
    } else if (data.objetivo === 'nacionalidad') {
      route = option(ca ? 'Nacionalitat espanyola' : en ? 'Spanish nationality' : 'Nacionalidad española', ca ? 'Revisar el termini de residència aplicable, la documentació i la teva situació actual.' : en ? 'Review the applicable residence period, documents and your current situation.' : 'Revisar plazo aplicable, documentación y situación de residencia.', ca ? '/ca/estrangeria/nacionalitat-espanyola' : en ? '/en/immigration/spanish-nationality' : '/extranjeria/nacionalidad-espanola');
    } else if (data.familiar_eu === 'si') {
      route = option(ca ? 'Familiar d’una persona espanyola o ciutadana de la UE' : en ? 'Family member of a Spanish or EU citizen' : 'Familiar de persona española o de la UE', ca ? 'Cal comprovar el vincle, la situació de la persona de referència i la via d’autorització que pugui correspondre.' : en ? 'Check the relationship, the reference person\'s status and the immigration route that may apply.' : 'Conviene comprobar el vínculo, la situación de la persona de referencia y la vía de autorización que corresponda.', ca ? '/ca/estrangeria/residencia' : en ? '/en/immigration/residency' : '/extranjeria/residencia');
    } else if (data.objetivo === 'familia' || data.familia === 'si') {
      route = option(ca ? 'Estrangeria i família' : en ? 'Family-related immigration' : 'Situación familiar', ca ? 'Revisar el vincle familiar, la situació de la persona de referència i la via aplicable.' : en ? 'Review the family relationship, the reference person\'s status and the relevant route.' : 'Revisar el vínculo, la situación de la persona de referencia y la vía que corresponda.', ca ? '/ca/estrangeria/reagrupament-familiar' : en ? '/en/immigration/family-reunification' : '/extranjeria/reagrupacion-familiar');
    } else if (data.ubicacion === 'fuera' && data.objetivo !== 'regularizar') {
      route = option(ca ? 'Residència des de fora d’Espanya' : en ? 'Residence from outside Spain' : 'Residencia desde fuera de España', ca ? 'Revisar l’autorització concreta i la documentació necessària abans d’iniciar l’expedient.' : en ? 'Review the specific authorisation and documents before starting the file.' : 'Revisar la autorización concreta y la documentación necesaria antes de iniciar el expediente.', ca ? '/ca/estrangeria/residencia' : en ? '/en/immigration/residency' : '/extranjeria/residencia');
    } else if (data.ubicacion === 'espana' && (data.objetivo === 'regularizar' || data.autorizacion === 'no')) {
      route = option(ca ? 'Arrelament i altres vies de regularització' : en ? 'Regularisation and arraigo' : 'Arraigo y otras vías de regularización', ca ? 'Revisar la situació personal, el temps de permanència i els requisits de la via que pugui encaixar.' : en ? 'Review your situation, time in Spain and the requirements of the route that may fit.' : 'Revisar la situación personal, el tiempo de permanencia y los requisitos de la vía que pueda encajar.', ca ? '/ca/estrangeria/arrelament' : en ? '/en/immigration/regularisation' : '/extranjeria/arraigo');
    } else if (data.objetivo === 'residencia') {
      route = option(ca ? 'Residència: renovació, modificació o autorització nova' : en ? 'Residence: renewal, modification or new permit' : 'Residencia: renovación, modificación o nueva autorización', ca ? 'Primer cal identificar quina autorització tens o quina via vols sol·licitar.' : en ? 'First identify which permit exists or which route you want to apply for.' : 'Primero hay que identificar qué autorización existe o se pretende solicitar.', ca ? '/ca/estrangeria/residencia' : en ? '/en/immigration/residency' : '/extranjeria/residencia');
    }

    const basis = [
      [t.where, t.answers.ubicacion[data.ubicacion]],
      [t.goal, t.answers.objetivo[data.objetivo]],
      [t.permit, t.answers.autorizacion[data.autorizacion]],
      [t.stay, t.answers.estancia[data.estancia]],
      [t.deadline, t.answers.urgencia[data.urgencia]],
      [t.euFamily, t.answers.familiar_eu[data.familiar_eu]],
      [t.otherFamily, t.answers.familia[data.familia]]
    ].filter(([, answer]) => answer);

    const note = data.estancia === '2omas'
      ? (ca ? 'El temps de permanència a Espanya pot ser rellevant en algunes vies, però s’ha de comprovar amb la resta de requisits i la normativa vigent.' : en ? 'Time spent in Spain may be relevant for some routes, but it must be checked together with the other requirements and current rules.' : 'La antigüedad de permanencia puede ser relevante en algunas vías, pero debe comprobarse junto con el resto de requisitos y la normativa vigente.')
      : (ca ? 'El temps de permanència a Espanya és només una de les dades que cal comprovar amb la resta de l’expedient.' : en ? 'Time spent in Spain is only one of the facts to check alongside the rest of the file.' : 'La antigüedad de permanencia es solo uno de los datos que conviene comprobar junto con el resto del expediente.');

    result.hidden = false;
    result.innerHTML = `
      <span class="eyebrow">${t.route}</span>
      <h3>${route.title}</h3>
      <p>${route.text}</p>
      <h4>${t.basisTitle}</h4>
      <ul>${basis.map(([label, answer]) => `<li><strong>${label}:</strong> ${answer}</li>`).join('')}</ul>
      <p class="small">${note}</p>
      <div class="hero-actions compact">
        <a class="btn btn-dark" href="${route.href}">${t.view}</a>
        <button type="button" class="btn btn-outline" id="extranjeria-triage-email">${t.email}</button>
      </div>
      <p class="small">${t.disclaimer}</p>
    `;

    result.setAttribute('tabindex', '-1');
    result.focus();
    window.dispatchEvent(new CustomEvent('lm:track', { detail: { name: 'immigration_triage_complete', route: route.href } }));
    result.querySelector('#extranjeria-triage-email')?.addEventListener('click', () => {
      const email = form.dataset.email;
      if (!email) return;
      const body = [
        t.hello, '', t.intro,
        `${t.routeLabel}: ${route.title}`, '',
        `${t.where}: ${data.ubicacion}`,
        `${t.goal}: ${data.objetivo}`,
        `${t.permit}: ${data.autorizacion}`,
        `${t.stay}: ${data.estancia}`,
        `${t.deadline}: ${data.urgencia}`,
        `${t.euFamily}: ${data.familiar_eu}`,
        `${t.otherFamily}: ${data.familia}`,
        '', t.close
      ].join('\n');
      window.dispatchEvent(new CustomEvent('lm:track', { detail: { name: 'immigration_triage_email_click' } }));
      window.location.href = `mailto:${email}?subject=${encodeURIComponent(ca ? 'Consulta d’estrangeria' : en ? 'Immigration enquiry' : 'Consulta de Extranjería')}&body=${encodeURIComponent(body)}`;
    });
  });
})();
