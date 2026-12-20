(() => {
  const form = document.querySelector('#empresa-autodiagnostico');
  const result = document.querySelector('#empresa-autodiagnostico-resultado');
  if (!(form instanceof HTMLFormElement) || !(result instanceof HTMLElement)) return;

  const locale = form.dataset.locale || 'es';
  const en = locale === 'en';
  const ca = locale === 'ca';
  const contactPath = ca ? '/ca/contacte#consulta-form' : en ? '/en/contact#consulta-form' : '/contacto#consulta-form';
  const handoffKey = 'lma_company_assessment_v1';
  const get = (name) => form.querySelector(`input[name="${name}"]:checked`)?.value || '';
  const text = (value) => String(value ?? '');
  const copy = (es, english, catalan) => ca ? catalan : en ? english : es;

  const labels = {
    plantilla: { '1-5': '1–5', '6-15': '6–15', '16-49': '16–49', '50+': '50 o más' },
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

  const priorityItems = (data) => {
    const items = [];
    if (data.revision !== 'si') items.push({
      title: copy('Revisión previa de decisiones sensibles', 'Prior review of sensitive employment decisions', 'Revisió prèvia de decisions sensibles'),
      reason: copy('Has indicado que los hechos y documentos no siempre se revisan antes de actuar.', 'You indicated that facts and documents are not always reviewed before action is taken.', 'Has indicat que els fets i els documents no sempre es revisen abans d’actuar.'),
      docs: copy('Puede ser útil reunir los criterios internos y los documentos que acompañan las decisiones.', 'It may help to gather internal criteria and the documents supporting decisions.', 'Pot ser útil reunir els criteris interns i els documents que acompanyen les decisions.')
    });
    if (data.documentacion !== 'si') items.push({
      title: copy('Orden y disponibilidad de la documentación laboral', 'Organisation and availability of employment records', 'Ordre i disponibilitat de la documentació laboral'),
      reason: copy('Has indicado que parte de la documentación no está fácilmente localizada.', 'You indicated that some employment records are not easy to locate.', 'Has indicat que una part de la documentació no està fàcilment localitzada.'),
      docs: copy('Conviene identificar dónde se conservan contratos, anexos, comunicaciones y políticas internas.', 'Identify where contracts, amendments, communications and internal policies are kept.', 'Convé identificar on es conserven contractes, annexos, comunicacions i polítiques internes.')
    });
    const needs = {
      contratacion: copy('Contratación, cambios y documentación contractual', 'Hiring, changes and contract documentation', 'Contractació, canvis i documentació contractual'),
      disciplina: copy('Conflictos y medidas disciplinarias', 'Conflicts and disciplinary measures', 'Conflictes i mesures disciplinàries'),
      extinciones: copy('Despidos, salidas y documentación de la decisión', 'Dismissals, departures and decision records', 'Acomiadaments, sortides i documentació de la decisió'),
      prevencion: copy('Prevención y consultas laborales recurrentes', 'Prevention and recurring employment advice', 'Prevenció i consultes laborals recurrents')
    };
    if (needs[data.necesidad]) items.push({
      title: needs[data.necesidad],
      reason: copy('Es el ámbito que has señalado como necesidad principal en este momento.', 'This is the area you identified as the main need at the moment.', 'És l’àmbit que has assenyalat com a necessitat principal en aquest moment.'),
      docs: copy('Prepara una descripción breve de la situación y los documentos generales relacionados, sin incluir datos personales de trabajadores.', 'Prepare a short description of the situation and relevant general documents, without including employees’ personal data.', 'Prepara una descripció breu de la situació i els documents generals relacionats, sense incloure dades personals de treballadors.')
    });
    if (data.frecuencia !== 'ocasional' || data.modelo !== 'puntual' || data.necesidad === 'prevencion') items.push({
      title: copy('Valorar un canal jurídico recurrente', 'Consider whether recurring legal support would help', 'Valorar un canal jurídic recurrent'),
      reason: copy('La frecuencia de consultas o el modelo de apoyo que prefieres puede justificar estudiar una relación continuada.', 'The frequency of enquiries or the type of support you prefer may justify considering an ongoing arrangement.', 'La freqüència de consultes o el model de suport que prefereixes pot justificar estudiar una relació continuada.'),
      docs: copy('Anota los tipos de consulta que se repiten y quiénes necesitarían contactar con el despacho.', 'List recurring enquiry types and the people who would need to contact the firm.', 'Anota els tipus de consulta que es repeteixen i qui necessitaria contactar amb el despatx.')
    });
    if (!items.length) items.push({
      title: copy('Mantener criterios y documentación coherentes', 'Maintain consistent processes and records', 'Mantenir criteris i documentació coherents'),
      reason: copy('Tus respuestas no señalan una incidencia concreta; la revisión puede servir para comprobar que los procedimientos siguen siendo adecuados.', 'Your answers do not point to a specific issue; a review may help check that current processes remain appropriate.', 'Les teves respostes no assenyalen una incidència concreta; la revisió pot servir per comprovar que els procediments continuen sent adequats.'),
      docs: copy('Ten a mano una descripción de la organización y de los procesos laborales más habituales.', 'Have a short description of the organisation and its most common employment processes ready.', 'Tingues a mà una descripció de l’organització i dels processos laborals més habituals.')
    });
    return items.slice(0, 4);
  };

  const make = (tag, className, value) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (value) node.textContent = value;
    return node;
  };

  const formatHandoff = (data, items) => [
    copy('He completado la autoevaluación laboral para empresas. Este resumen es orientativo y no constituye un diagnóstico jurídico.', 'I completed the company employment self-assessment. This summary is indicative and is not a legal diagnosis.', 'He completat l’autoavaluació laboral per a empreses. Aquest resum és orientatiu i no constitueix un diagnòstic jurídic.'),
    '',
    `${copy('Plantilla', 'Workforce', 'Plantilla')}: ${labels.plantilla[data.plantilla]}`,
    `${copy('Frecuencia de decisiones sensibles', 'Frequency of sensitive decisions', 'Freqüència de decisions sensibles')}: ${labels.frecuencia[data.frecuencia]}`,
    `${copy('Revisión previa', 'Prior review', 'Revisió prèvia')}: ${labels.revision[data.revision]}`,
    `${copy('Necesidad principal', 'Main need', 'Necessitat principal')}: ${labels.necesidad[data.necesidad]}`,
    `${copy('Documentación', 'Documentation', 'Documentació')}: ${labels.documentacion[data.documentacion]}`,
    `${copy('Modelo de apoyo', 'Preferred support model', 'Model de suport')}: ${labels.modelo[data.modelo]}`,
    '',
    copy('Prioridades que sugieren las respuestas:', 'Priorities suggested by the answers:', 'Prioritats que suggereixen les respostes:'),
    ...items.map((item, index) => `${index + 1}. ${item.title}`),
    '',
    copy('Me gustaría valorar el siguiente paso y el alcance adecuado del asesoramiento.', 'I would like to discuss the appropriate next step and scope of advice.', 'M’agradaria valorar el pas següent i l’abast adequat de l’assessorament.')
  ].join('\n');

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!form.checkValidity()) { form.reportValidity(); return; }
    const data = {
      plantilla: get('plantilla'), frecuencia: get('frecuencia'), revision: get('revision'),
      necesidad: get('necesidad'), documentacion: get('documentacion'), modelo: get('modelo')
    };
    const priorities = priorityItems(data);
    const summary = formatHandoff(data, priorities);

    result.replaceChildren();
    result.append(make('span', 'eyebrow', copy('Resultado orientativo', 'Indicative result', 'Resultat orientatiu')));
    result.append(make('h3', '', copy('Prioridades que aparecen en tus respuestas', 'Priorities suggested by your answers', 'Prioritats que apareixen a les teves respostes')));
    const list = make('ol', 'company-assessment-priorities');
    for (const item of priorities) {
      const li = make('li');
      li.append(make('strong', '', item.title));
      li.append(make('p', 'small', item.reason));
      li.append(make('p', 'small', `${copy('Qué conviene preparar', 'What may be useful to prepare', 'Què convé preparar')}: ${item.docs}`));
      list.append(li);
    }
    result.append(list);

    const support = data.modelo === 'puntual' && data.frecuencia === 'ocasional'
      ? copy('Por tus respuestas, puede tener sentido empezar por una consulta puntual sobre la decisión concreta.', 'Based on your answers, it may make sense to start with an ad-hoc consultation about the specific decision.', 'Per les teves respostes, pot tenir sentit començar per una consulta puntual sobre la decisió concreta.')
      : data.modelo === 'continuado' || data.frecuencia !== 'ocasional'
        ? copy('Por tus respuestas, merece la pena estudiar si un canal jurídico recurrente encaja con la frecuencia y el tipo de consultas de tu empresa.', 'Based on your answers, it is worth considering whether ongoing legal support fits the frequency and type of your company’s enquiries.', 'Per les teves respostes, val la pena estudiar si un canal jurídic recurrent encaixa amb la freqüència i el tipus de consultes de la teva empresa.')
        : copy('Podemos valorar si resulta más adecuado un encargo puntual, un apoyo recurrente o una combinación de ambos.', 'We can assess whether an ad-hoc engagement, ongoing support or a combination is more appropriate.', 'Podem valorar si és més adequat un encàrrec puntual, un suport recurrent o una combinació de tots dos.');
    result.append(make('p', '', support));
    result.append(make('p', 'small', copy('La autoevaluación no revisa contratos, nóminas ni expedientes, y no determina si existe un incumplimiento. El tamaño de la plantilla aporta contexto, pero no es un umbral legal.', 'The assessment does not review contracts, payslips or case files and does not determine whether a breach exists. Workforce size provides context but is not a legal threshold.', 'L’autoavaluació no revisa contractes, nòmines ni expedients, i no determina si hi ha un incompliment. La dimensió de la plantilla aporta context, però no és un llindar legal.')));

    const continueButton = make('button', 'btn btn-dark', copy('Continuar al formulario con este resumen', 'Continue to the form with this summary', 'Continuar al formulari amb aquest resum'));
    continueButton.type = 'button';
    continueButton.addEventListener('click', () => {
      const handoff = { version: 1, locale, createdAt: Date.now(), answers: data };
      try {
        sessionStorage.setItem(handoffKey, JSON.stringify(handoff));
        window.dispatchEvent(new CustomEvent('lm:track', { detail: { name: 'company_assessment_continue' } }));
        window.location.assign(contactPath);
      } catch (_) {
        const fallback = make('textarea', 'company-assessment-copy-summary');
        fallback.readOnly = true;
        fallback.rows = 10;
        fallback.value = summary;
        result.append(make('p', 'small', copy('El navegador no ha permitido transferir el resumen automáticamente. Cópialo y pégalo en el formulario de contacto.', 'Your browser did not allow automatic transfer. Copy this summary and paste it into the contact form.', 'El navegador no ha permès transferir el resum automàticament. Copia’l i enganxa’l al formulari de contacte.')));
        result.append(fallback);
        window.location.hash = 'autodiagnostico-empresa';
      }
    });
    result.append(continueButton);
    result.hidden = false;
    result.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });
})();
