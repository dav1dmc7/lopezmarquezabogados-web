import {
  calculateRetirement,
  parseBaseCsv,
  createBaseCsvTemplate,
  parseIsoDate
} from '/retirement-engine.js';
import { inspectBaseHistory } from '/retirement-history.js';
import { isOfficialIpcDataset } from '/retirement-ipc.js';
import { isOfficialMinimumBaseDataset } from '/retirement-gaps.js';

(() => {
  const form = document.querySelector('#retirement-advanced-form');
  if (!(form instanceof HTMLFormElement)) return;

  const $ = (id) => document.getElementById(id);
  const locale = form.dataset.locale || 'es';
  const copy = {
    es: {
      errorDates: 'Revisa las fechas y los periodos de cotización. La fecha prevista debe ser posterior a la fecha de referencia y a la de nacimiento.',
      fileLoaded: 'Archivo cargado y preparado para simular.',
      errorGeneric: 'No se ha podido calcular el escenario. Revisa los datos introducidos.',
      accessYes: 'Requisitos generales introducidos compatibles; no confirma el reconocimiento por el INSS.',
      accessNo: 'No se han confirmado todos los requisitos generales.',
      ageUnit: 'años', monthUnit: 'meses', contribution: 'años y', contributionMonths: 'meses cotizados',
      mode: { ordinary: 'Jubilación ordinaria', voluntary: 'Jubilación anticipada voluntaria', involuntary: 'Jubilación anticipada por cese involuntario', delayed: 'Jubilación demorada' },
      formula: 'Fórmula seleccionada: ', noBase: 'No hay un historial completo de bases y factores IPC verificados. No se calcula una cuantía mensual.', amountNotShown: 'No se muestra una cuantía mensual en este escenario.', delayedBonus: 'Complemento por demora no absorbido por el tope: ',
      currency: 'es-ES', templateName: 'plantilla-bases-jubilacion.csv', fileLimit: 'El archivo supera el límite de 5 MB.', csvError: 'El CSV no tiene un formato válido: ',
      status: { calculated: 'Cálculo matemático completado con los datos aportados; pendiente de verificación documental', partial: 'Estimación provisional: hay datos o parámetros que requieren verificación independiente', review: 'Revisión necesaria antes de extraer una conclusión' }
    },
    ca: {
      errorDates: 'Revisa les dates i els períodes de cotització. La data prevista ha de ser posterior a la data de referència i a la de naixement.',
      fileLoaded: 'Fitxer carregat i preparat per simular.',
      errorGeneric: 'No s’ha pogut calcular l’escenari. Revisa les dades introduïdes.',
      accessYes: 'Els requisits generals introduïts són compatibles; no confirma el reconeixement per l’INSS.',
      accessNo: 'No s’han confirmat tots els requisits generals.',
      ageUnit: 'anys', monthUnit: 'mesos', contribution: 'anys i', contributionMonths: 'mesos cotitzats',
      mode: { ordinary: 'Jubilació ordinària', voluntary: 'Jubilació anticipada voluntària', involuntary: 'Jubilació anticipada per cessament involuntari', delayed: 'Jubilació demorada' },
      formula: 'Fórmula seleccionada: ', noBase: 'No hi ha un historial complet de bases i factors IPC verificats. No es calcula una quantia mensual.', amountNotShown: 'No es mostra una quantia mensual en aquest escenari.', delayedBonus: 'Complement per demora no absorbit pel topall: ',
      currency: 'ca-ES', templateName: 'plantilla-bases-jubilacio.csv', fileLimit: 'El fitxer supera el límit de 5 MB.', csvError: 'El CSV no té un format vàlid: ',
      status: { calculated: 'Càlcul matemàtic completat amb les dades aportades; pendent de verificació documental', partial: 'Estimació provisional: hi ha dades o paràmetres que requereixen verificació independent', review: 'Cal revisió abans d’extreure una conclusió' }
    },
    en: {
      errorDates: 'Check the dates and contribution periods. The planned date must be after the reference date and date of birth.',
      fileLoaded: 'File loaded and ready for the simulation.',
      errorGeneric: 'The scenario could not be calculated. Please review the information entered.',
      accessYes: 'The information entered is compatible with the general requirements; this does not confirm an INSS award.',
      accessNo: 'Not all general requirements have been confirmed.',
      ageUnit: 'years', monthUnit: 'months', contribution: 'years and', contributionMonths: 'months contributed',
      mode: { ordinary: 'Ordinary retirement', voluntary: 'Voluntary early retirement', involuntary: 'Early retirement after involuntary cessation', delayed: 'Deferred retirement' },
      formula: 'Selected formula: ', noBase: 'There is no complete contribution-base history with verified CPI factors. No monthly amount is calculated.', amountNotShown: 'No monthly pension amount is shown for this scenario.', delayedBonus: 'Deferred-retirement supplement not absorbed by the ceiling: ',
      currency: 'en-GB', templateName: 'retirement-contribution-bases-template.csv', fileLimit: 'The file exceeds the 5 MB limit.', csvError: 'The CSV format is invalid: ',
      status: { calculated: 'Mathematical calculation completed using supplied data; documentary verification pending', partial: 'Provisional estimate: some data or parameters require independent verification', review: 'Review required before drawing a conclusion' }
    }
  }[locale];

  const translateLegalText = (message) => {
    if (locale === 'es' || !message) return message;
    const exact = {
      ca: new Map([
        ['La fecha de jubilación no puede ser anterior a la fecha de referencia de cotización.', 'La data de jubilació no pot ser anterior a la data de referència de cotització.'],
        ['La fecha de nacimiento debe ser anterior a la fecha de jubilación.', 'La data de naixement ha de ser anterior a la data de jubilació.'],
        ['Introduce años completos y entre 0 y 11 meses cotizados.', 'Introdueix anys complets i entre 0 i 11 mesos cotitzats.'],
        ['El servicio militar, social sustitutorio o social femenino obligatorio no puede superar 12 meses en esta simulación.', 'El servei militar obligatori o les prestacions substitutòries no poden superar 12 mesos en aquesta simulació.'],
        ['Has indicado circunstancias especiales (discapacidad, mutualismo, actividad con coeficientes, legislación anterior a 2013 u otra). El motor general no aplica esas reglas específicas.', 'Has indicat circumstàncies especials (discapacitat, mutualisme, activitat amb coeficients o normativa anterior a 2013). El motor general no aplica aquestes regles específiques.'],
        ['La trayectoria incluye un régimen distinto del Régimen General o varios regímenes. El resultado económico necesita coordinación específica de regímenes.', 'La trajectòria inclou un règim diferent del Règim General o diversos règims. El resultat econòmic necessita una coordinació específica.'],
        ['Las cotizaciones de otros países requieren coordinación internacional y no se suman automáticamente como cotización española.', 'Les cotitzacions d’altres països requereixen coordinació internacional i no se sumen automàticament com a cotitzacions espanyoles.'],
        ['No se ha confirmado el requisito de carencia específica de dos años dentro del periodo legal de quince años.', 'No s’ha confirmat el requisit de carència específica de dos anys dins del període legal de quinze anys.'],
        ['Todavía no se ha alcanzado la edad ordinaria general calculada para la fecha indicada.', 'Encara no s’ha assolit l’edat ordinària general calculada per a la data indicada.'],
        ['No se alcanzan los 15 años de cotización general exigidos.', 'No s’assoleixen els 15 anys de cotització general exigits.'],
        ['La carencia específica de dos años dentro de los últimos quince no está confirmada.', 'No s’ha confirmat la carència específica de dos anys dins dels darrers quinze.'],
        ['La fecha indicada no es posterior a la edad ordinaria calculada.', 'La data indicada no és posterior a l’edat ordinària calculada.'],
        ['Para analizar la jubilación demorada, indica la fecha en que reuniste por primera vez la edad legal y el periodo de cotización exigidos, según tu documentación o simulación oficial.', 'Per analitzar la jubilació demorada, indica la data en què vas reunir per primera vegada l’edat legal i el període de cotització exigits, segons la teva documentació o una simulació oficial.'],
        ['La fecha acreditada de cumplimiento de los requisitos ordinarios debe estar entre el 65.º cumpleaños y la fecha prevista de jubilación; revisa los supuestos especiales.', 'La data acreditada de compliment dels requisits ordinaris ha d’estar entre el 65è aniversari i la data prevista de jubilació; revisa els supòsits especials.'],
        ['La carencia específica de dos años dentro del periodo legal de quince no está confirmada.', 'No s’ha confirmat la carència específica de dos anys dins del període legal de quinze.'],
        ['La fecha indicada no está antes de la edad ordinaria legal de referencia.', 'La data indicada no és anterior a l’edat ordinària legal de referència.'],
        ['No se ha confirmado la carencia específica de dos años dentro del periodo legal de quince.', 'No s’ha confirmat la carència específica de dos anys dins del període legal de quinze.'],
        ['No se ha confirmado la inscripción como demandante de empleo durante seis meses inmediatamente anteriores a la solicitud.', 'No s’ha confirmat la inscripció com a demandant d’ocupació durant els sis mesos immediatament anteriors a la sol·licitud.'],
        ['No se ha seleccionado una de las causas legales tasadas del artículo 207 LGSS.', 'No s’ha seleccionat una de les causes legals taxades de l’article 207 LGSS.'],
        ['Para la causa seleccionada, falta confirmar el cobro de la indemnización o la presentación de demanda judicial, según exige el artículo 207 LGSS.', 'Per a la causa seleccionada, falta confirmar el cobrament de la indemnització o la presentació d’una demanda judicial, segons exigeix l’article 207 LGSS.'],
        ['No hay una cuantía mínima de referencia cargada para este ejercicio y situación familiar. No se puede verificar el requisito económico de la jubilación anticipada voluntaria.', 'No hi ha una quantia mínima de referència carregada per a aquest exercici i situació familiar. No es pot verificar el requisit econòmic de la jubilació anticipada voluntària.'],
        ['La comprobación del mínimo para jubilación anticipada voluntaria es solo económica y preliminar; deben revisarse los requisitos familiares y el hecho causante.', 'La comprovació del mínim per a la jubilació anticipada voluntària és només econòmica i preliminar; cal revisar els requisits familiars i el fet causant.'],
        ['La simulación proyecta cotización continua entre la fecha de referencia y la jubilación prevista. No contempla interrupciones, cambios de jornada ni variaciones futuras de bases; ajusta el resultado si tu trayectoria prevista no es continua.', 'La simulació projecta cotització contínua entre la data de referència i la jubilació prevista. No contempla interrupcions, canvis de jornada ni variacions futures de bases; ajusta el resultat si la teva trajectòria prevista no és contínua.'],
        ['No se han comprobado los incrementos de bases de los dos últimos años que podrían quedar excluidos conforme al artículo 209.2 a 209.4 LGSS. Si hubo aumentos salariales extraordinarios o pactados por proximidad a la jubilación, la base debe revisarse.', 'No s’han comprovat els increments de bases dels dos darrers anys que podrien quedar exclosos d’acord amb l’article 209.2 a 209.4 LGSS. Si hi va haver augments salarials extraordinaris o pactats per proximitat a la jubilació, cal revisar la base.'],
        ['No se ha importado el historial mensual de bases de cotización.', 'No s’ha importat l’historial mensual de bases de cotització.'],
        ['No se muestra una cuantía: el expediente sale del ámbito de cálculo validado (Régimen General ordinario sin reglas especiales ni coordinación internacional).', 'No es mostra una quantia: l’expedient queda fora de l’àmbit de càlcul validat (Règim General ordinari sense regles especials ni coordinació internacional).'],
        ['No se muestra una cuantía de jubilación anticipada porque no se han acreditado todos los requisitos de acceso introducidos. Esto no equivale por sí solo a una denegación administrativa.', 'No es mostra una quantia de jubilació anticipada perquè no s’han acreditat tots els requisits d’accés introduïts. Això no equival per si sol a una denegació administrativa.'],
        ['No se muestra una cuantía reconocible porque falta confirmar el acceso a la modalidad seleccionada.', 'No es mostra una quantia reconeixible perquè falta confirmar l’accés a la modalitat seleccionada.'],
        ['La estimación no supera la pensión mínima de referencia del ejercicio y situación familiar seleccionados.', 'L’estimació no supera la pensió mínima de referència de l’exercici i la situació familiar seleccionats.'],
        ['No se ha confirmado que al alcanzar la edad ordinaria ya se reuniera el periodo mínimo de cotización exigido. El incentivo por demora no se incluye en esta simulación.', 'No s’ha confirmat que en assolir l’edat ordinària ja es reunís el període mínim de cotització exigit. L’incentiu per demora no s’inclou en aquesta simulació.'],
        ['La fecha en que se reunieron los requisitos ordinarios se ha introducido manualmente. El motor no la contrasta con la resolución o el expediente de la Seguridad Social.', 'La data en què es van reunir els requisits ordinaris s’ha introduït manualment. El motor no la contrasta amb la resolució o l’expedient de la Seguretat Social.'],
        ['El complemento por demora no absorbido por el tope se expresa por paga y no incorpora el límite anual de la base máxima de cotización ni posibles pensiones concurrentes. Requiere comprobación individual.', 'El complement per demora no absorbit pel topall s’expressa per paga i no incorpora el límit anual de la base màxima de cotització ni possibles pensions concurrents. Requereix comprovació individual.'],
        ['La integración de lagunas utiliza la menor base mínima anual del Régimen General publicada en la guía MCVL de la Seguridad Social. Es un suelo orientativo, no la base mínima exacta del grupo, jornada y mes correspondiente; la cuantía se muestra solo como escenario conservador provisional.', 'La integració de llacunes utilitza la base mínima anual més baixa del Règim General publicada a la guia MCVL de la Seguretat Social. És un sòl orientatiu, no la base mínima exacta del grup, la jornada i el mes corresponents; la quantia només es mostra com a escenari conservador provisional.'],
        ['Hay meses sin obligación de cotizar en un régimen distinto del Régimen General. RETA tiene una regla específica de hasta seis meses tras la extinción de la prestación por cese de actividad (artículo 322 LGSS); otros regímenes también tienen reglas propias. No se aplica la regla general del artículo 209.1.b.', 'Hi ha mesos sense obligació de cotitzar en un règim diferent del Règim General. El RETA té una regla específica de fins a sis mesos després de l’extinció de la prestació per cessament d’activitat (article 322 LGSS); altres règims també tenen regles pròpies. No s’aplica la regla general de l’article 209.1.b.']
      ]),
      en: new Map([
        ['La fecha de jubilación no puede ser anterior a la fecha de referencia de cotización.', 'The retirement date cannot be earlier than the contribution reference date.'],
        ['La fecha de nacimiento debe ser anterior a la fecha de jubilación.', 'The date of birth must be earlier than the retirement date.'],
        ['Introduce años completos y entre 0 y 11 meses cotizados.', 'Enter whole years and between 0 and 11 additional contribution months.'],
        ['El servicio militar, social sustitutorio o social femenino obligatorio no puede superar 12 meses en esta simulación.', 'Compulsory military, substitute social or compulsory women’s social service cannot exceed 12 months in this simulation.'],
        ['Has indicado circunstancias especiales (discapacidad, mutualismo, actividad con coeficientes, legislación anterior a 2013 u otra). El motor general no aplica esas reglas específicas.', 'You have selected special circumstances (disability, mutualist status, reduced-age activity or pre-2013 rules). This general engine does not apply those special rules.'],
        ['La trayectoria incluye un régimen distinto del Régimen General o varios regímenes. El resultado económico necesita coordinación específica de regímenes.', 'Your contribution history includes a regime other than the General Regime or more than one regime. The financial calculation requires regime-specific coordination.'],
        ['Las cotizaciones de otros países requieren coordinación internacional y no se suman automáticamente como cotización española.', 'Contributions in other countries require international coordination and are not automatically added as Spanish contributions.'],
        ['No se ha confirmado el requisito de carencia específica de dos años dentro del periodo legal de quince años.', 'The requirement for two contribution years within the relevant 15-year period has not been confirmed.'],
        ['Todavía no se ha alcanzado la edad ordinaria general calculada para la fecha indicada.', 'The calculated ordinary retirement age has not yet been reached for the selected date.'],
        ['No se alcanzan los 15 años de cotización general exigidos.', 'The required 15 years of general contributions have not been reached.'],
        ['La carencia específica de dos años dentro de los últimos quince no está confirmada.', 'The specific requirement of two contribution years within the last 15 years has not been confirmed.'],
        ['La fecha indicada no es posterior a la edad ordinaria calculada.', 'The selected date is not later than the calculated ordinary retirement age.'],
        ['Para analizar la jubilación demorada, indica la fecha en que reuniste por primera vez la edad legal y el periodo de cotización exigidos, según tu documentación o simulación oficial.', 'To analyse deferred retirement, enter the date on which you first met the statutory age and contribution period, based on your records or an official simulation.'],
        ['La fecha acreditada de cumplimiento de los requisitos ordinarios debe estar entre el 65.º cumpleaños y la fecha prevista de jubilación; revisa los supuestos especiales.', 'The substantiated date on which you met the ordinary-retirement requirements must fall between your 65th birthday and the planned retirement date; review any special cases.'],
        ['La carencia específica de dos años dentro del periodo legal de quince no está confirmada.', 'The specific requirement of two contribution years within the relevant 15-year period has not been confirmed.'],
        ['La fecha indicada no está antes de la edad ordinaria legal de referencia.', 'The selected date is not earlier than the statutory ordinary retirement age.'],
        ['No se ha confirmado la carencia específica de dos años dentro del periodo legal de quince.', 'The specific requirement of two contribution years within the relevant 15-year period has not been confirmed.'],
        ['No se ha confirmado la inscripción como demandante de empleo durante seis meses inmediatamente anteriores a la solicitud.', 'Registration as a jobseeker for the six months immediately before applying has not been confirmed.'],
        ['No se ha seleccionado una de las causas legales tasadas del artículo 207 LGSS.', 'One of the specific statutory grounds listed in Article 207 of the General Social Security Act has not been selected.'],
        ['Para la causa seleccionada, falta confirmar el cobro de la indemnización o la presentación de demanda judicial, según exige el artículo 207 LGSS.', 'For the selected ground, receipt of severance compensation or filing of a court claim, as required by Article 207, has not been confirmed.'],
        ['No hay una cuantía mínima de referencia cargada para este ejercicio y situación familiar. No se puede verificar el requisito económico de la jubilación anticipada voluntaria.', 'No minimum-pension reference amount is configured for this year and family status. The financial access requirement for voluntary early retirement cannot be verified.'],
        ['La comprobación del mínimo para jubilación anticipada voluntaria es solo económica y preliminar; deben revisarse los requisitos familiares y el hecho causante.', 'The minimum-pension check for voluntary early retirement is preliminary and economic only; family requirements and the event date must also be reviewed.'],
        ['La simulación proyecta cotización continua entre la fecha de referencia y la jubilación prevista. No contempla interrupciones, cambios de jornada ni variaciones futuras de bases; ajusta el resultado si tu trayectoria prevista no es continua.', 'The simulation assumes continuous contributions between the reference date and the planned retirement date. It does not account for career breaks, working-hours changes or future contribution-base variations; adjust the result if your expected career is not continuous.'],
        ['Los factores IPC y los importes de integración de lagunas se toman del CSV aportado. El motor valida formato y cobertura, pero no contrasta esos valores con los registros oficiales.', 'CPI factors and gap-integration amounts are taken from the supplied CSV. The engine validates format and coverage but does not check those values against official records.'],
        ['La inscripción como demandante, la causa de extinción y la documentación se basan en respuestas declaradas; el motor no verifica certificados, justificantes bancarios ni demandas judiciales.', 'La inscripció com a demandant, la causa d’extinció i la documentació es basen en respostes declarades; el motor no verifica certificats, justificants bancaris ni demandes judicials.'],
        ['No hay una cuantía mínima de referencia cargada para este ejercicio y situación familiar; no puede confirmarse el requisito económico de la jubilación anticipada voluntaria.', 'No hi ha una quantia mínima de referència carregada per a aquest exercici i situació familiar; no es pot confirmar el requisit econòmic de la jubilació anticipada voluntària.'],
        ['No se ha confirmado la revisión de posibles incrementos de bases de los últimos 24 meses conforme al artículo 209.2 a 209.4 LGSS. La cuantía queda bloqueada hasta revisar este punto.', 'Review of possible contribution-base increases in the last 24 months under Article 209.2–4 LGSS has not been confirmed. The amount is blocked until this point is reviewed.'],
        ['No se muestra una cuantía mensual hasta confirmar la revisión de los incrementos de bases de los últimos 24 meses conforme al artículo 209.2 a 209.4 LGSS.', 'No monthly amount is shown until review of contribution-base increases in the last 24 months under Article 209.2–4 LGSS is confirmed.'],
        ['No se ha importado el historial mensual de bases de cotización.', 'No monthly contribution-base history has been imported.'],
        ['No se muestra una cuantía: el expediente sale del ámbito de cálculo validado (Régimen General ordinario sin reglas especiales ni coordinación internacional).', 'No amount is shown: this case falls outside the validated calculation scope (ordinary General Regime without special rules or international coordination).'],
        ['No se muestra una cuantía de jubilación anticipada porque no se han acreditado todos los requisitos de acceso introducidos. Esto no equivale por sí solo a una denegación administrativa.', 'No early-retirement amount is shown because not all entered access requirements have been confirmed. This does not by itself mean that an application would be refused.'],
        ['No se muestra una cuantía reconocible porque falta confirmar el acceso a la modalidad seleccionada.', 'No pension amount is shown because access to the selected route has not been confirmed.'],
        ['La estimación no supera la pensión mínima de referencia del ejercicio y situación familiar seleccionados.', 'The estimate does not exceed the minimum pension reference for the selected year and family status.'],
        ['No se ha confirmado que al alcanzar la edad ordinaria ya se reuniera el periodo mínimo de cotización exigido para causar la pensión.', 'It has not been confirmed that the minimum contribution period required for entitlement was already met on reaching ordinary retirement age.'],
        ['No se ha confirmado que al alcanzar la edad ordinaria ya se reuniera el periodo mínimo de cotización exigido. El incentivo por demora no se incluye en esta simulación.', 'It has not been confirmed that the minimum contribution period was already met on reaching ordinary retirement age. The deferred-retirement incentive is not included in this simulation.'],
        ['La fecha en que se reunieron los requisitos ordinarios se ha introducido manualmente. El motor no la contrasta con la resolución o el expediente de la Seguridad Social.', 'The date on which the ordinary-retirement requirements were met has been entered manually. The engine does not verify it against a Social Security decision or file.'],
        ['El complemento por demora no absorbido por el tope se expresa por paga y no incorpora el límite anual de la base máxima de cotización ni posibles pensiones concurrentes. Requiere comprobación individual.', 'The deferred-retirement supplement not absorbed by the ceiling is shown per payment and does not include the annual maximum contribution-base ceiling or possible concurrent pensions. Individual review is required.'],
        ['La integración de lagunas utiliza la menor base mínima anual del Régimen General publicada en la guía MCVL de la Seguridad Social. Es un suelo orientativo, no la base mínima exacta del grupo, jornada y mes correspondiente; la cuantía se muestra solo como escenario conservador provisional.', 'Gap integration uses the lowest annual General Regime minimum base published in the Social Security MCVL guide. This is an indicative floor, not the exact minimum for the contribution group, working time and month; the amount is shown only as a provisional conservative scenario.'],
        ['Hay meses sin obligación de cotizar en un régimen distinto del Régimen General. RETA tiene una regla específica de hasta seis meses tras la extinción de la prestación por cese de actividad (artículo 322 LGSS); otros regímenes también tienen reglas propias. No se aplica la regla general del artículo 209.1.b.', 'There are no-obligation months in a regime other than the General Regime. RETA has a specific rule for up to six months after cessation-of-activity benefit ends (Article 322 LGSS); other regimes also have their own rules. The general Article 209.1.b rule is not applied.']
      ])
    };
    const map = exact[locale];
    if (map.has(message)) return map.get(message);
    let match = message.match(/^El periodo (reformada|alternativa) contiene (\d+) meses declarados sin obligación de cotizar\. No se automatizan los meses 49 y siguientes: deben revisarse la integración general, la disposición transitoria 41\.ª y la interpretación administrativa aplicable al hecho causante\.$/);
    if (match) return locale === 'ca' ? `El període ${match[1]} conté ${match[2]} mesos declarats sense obligació de cotitzar. No s’automatitzen els mesos 49 i següents: cal revisar la integració general, la disposició transitòria 41a i la interpretació administrativa aplicable al fet causant.` : `The ${match[1]} window contains ${match[2]} declared months without a contribution obligation. Months 49 onward are not automated: the general integration rule, transitional provision 41 and the applicable administrative interpretation require individual review.`;
    match = message.match(/^No existe una base mínima anual oficial de referencia validada para (\d+)\. No se inventa ni extrapola el importe de integración\.$/);
    if (match) return locale === 'ca' ? `No hi ha una base mínima anual oficial de referència validada per a ${match[1]}. No s’inventa ni s’extrapola l’import d’integració.` : `No validated official annual minimum-base reference exists for ${match[1]}. The integration amount is not invented or extrapolated.`;
    let match2 = message.match(/^Faltan (\d+) meses del periodo legal de cálculo\.$/);
    if (match2) return locale === 'ca' ? `Falten ${match2[1]} mesos del període legal de càlcul.` : `The legal calculation period is missing ${match2[1]} months.`;
    match = message.match(/^La anticipación calculada supera el máximo general de (\d+) meses o no existe anticipación\.$/);
    if (match) return locale === 'ca' ? `L’anticipació calculada supera el màxim general de ${match[1]} mesos o no hi ha anticipació.` : `The calculated advance exceeds the general maximum of ${match[1]} months, or there is no advance.`;
    match = message.match(/^Se requieren al menos (\d+) años de cotización efectiva para esta modalidad\..*$/);
    if (match) return locale === 'ca' ? `Calen almenys ${match[1]} anys de cotització efectiva per a aquesta modalitat. El servei obligatori computable només s’afegeix per a aquest requisit, amb el límit legal d’un any.` : `At least ${match[1]} years of effective contributions are required for this route. Qualifying compulsory service is counted only for this minimum, subject to the one-year statutory limit.`;
    match = message.match(/^No hay una cuantía máxima legal de pensión configurada para (\d+)\..*$/);
    if (match) return locale === 'ca' ? `No hi ha configurat un límit màxim legal de pensió per a ${match[1]}. El motor no extrapola el límit de 2027 a exercicis posteriors.` : `No statutory maximum pension amount is configured for ${match[1]}. The engine does not extrapolate the 2027 ceiling to later years.`;
    match = message.match(/^No se puede cerrar la base reguladora: (.*)$/);
    if (match) return `${locale === 'ca' ? 'No es pot completar la base reguladora: ' : 'The regulatory base cannot be completed: '}${translateLegalText(match[1])}`;
    match = message.match(/^Mes no válido: (.*)\.$/);
    if (match) return locale === 'ca' ? `Mes no vàlid: ${match[1]}.` : `Invalid month: ${match[1]}.`;
    match = message.match(/^Mes duplicado: (.*)\.$/);
    if (match) return locale === 'ca' ? `Mes duplicat: ${match[1]}.` : `Duplicate month: ${match[1]}.`;
    return message;
  };

  const resultPanel = $('rc-result');
  const errorPanel = $('rc-error');
  const fileInput = $('rc-base-file');
  const fileStatus = $('rc-file-status');
  const historyDiagnosticsPanel = $('rc-history-diagnostics');
  const historyDiagnosticsList = $('rc-history-diagnostics-list');
  let latestHistoryDiagnostic = null;
  const modeInput = $('rc-mode');
  const causeInput = $('rc-cause-type');
  let baseHistory = null;
  let officialIpcDataset = null;
  let officialMinimumBaseDataset = null;
  const officialMinimumBaseDatasetPromise = fetch('/data/ss-minimum-bases-annual-floor.json', { cache: 'no-cache' })
    .then((response) => response.ok ? response.json() : null)
    .then((dataset) => isOfficialMinimumBaseDataset(dataset) ? dataset : null)
    .catch(() => null);
  const minimumBaseSourceStatus = $('rc-minimum-base-source-status');
  const ipcSourceStatus = $('rc-ipc-source-status');
  const officialIpcDatasetPromise = fetch('/data/ine-ipc-monthly.json', { cache: 'no-cache' })
    .then((response) => response.ok ? response.json() : null)
    .then((dataset) => isOfficialIpcDataset(dataset) ? dataset : null)
    .catch(() => null);
  const renderIpcSourceStatus = () => {
    if (!ipcSourceStatus) return;
    ipcSourceStatus.textContent = officialIpcDataset
      ? `${locale === 'en' ? 'Official INE CPI snapshot' : locale === 'ca' ? 'Instantània oficial de l’IPC de l’INE' : 'Instantánea oficial del IPC del INE'}: ${officialIpcDataset.metadata.seriesCode} · ${locale === 'en' ? 'base' : 'base'} ${officialIpcDataset.metadata.base} · ${locale === 'en' ? 'coverage' : locale === 'ca' ? 'cobertura' : 'cobertura'} ${officialIpcDataset.metadata.firstMonth}–${officialIpcDataset.metadata.latestMonth} · ${locale === 'en' ? 'retrieved' : locale === 'ca' ? 'consultada' : 'consultada'} ${new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : locale === 'ca' ? 'ca-ES' : 'es-ES').format(new Date(officialIpcDataset.metadata.retrievedAt))}. ${locale === 'en' ? 'This index series begins in January 2002; earlier required months are not reconstructed.' : locale === 'ca' ? 'Aquesta sèrie d’índexs comença el gener de 2002; no es reconstrueixen els mesos anteriors que puguin ser necessaris.' : 'Esta serie de índices comienza en enero de 2002; no se reconstruyen los meses anteriores que puedan ser necesarios.'}`
      : (locale === 'en' ? 'The official INE CPI snapshot is not available in this build. CSV factors, if supplied, remain unverified.' : locale === 'ca' ? 'Aquesta versió no té disponible la instantània oficial de l’IPC de l’INE. Els factors del CSV, si n’hi ha, continuen sense verificar.' : 'Esta versión no tiene disponible la instantánea oficial del IPC del INE. Los factores del CSV, si se aportan, siguen sin verificar.');
  };
  officialIpcDatasetPromise.then((dataset) => {
    officialIpcDataset = dataset;
    renderIpcSourceStatus();
    if (baseHistory) refreshHistoryDiagnostics();
  });
  officialMinimumBaseDatasetPromise.then((dataset) => {
    officialMinimumBaseDataset = dataset;
    if (minimumBaseSourceStatus) minimumBaseSourceStatus.textContent = dataset
      ? `${locale === 'en' ? 'Social Security annual minimum-base reference' : locale === 'ca' ? 'Referència anual de bases mínimes de la Seguretat Social' : 'Referencia anual de bases mínimas de la Seguridad Social'}: 1994–2026 · ${locale === 'en' ? 'annual lower-bound floor only; not group/month exact' : locale === 'ca' ? 'només sòl anual inferior; no és exacte per grup/mes' : 'solo suelo anual inferior; no es exacta por grupo/mes'}.`
      : (locale === 'en' ? 'The official annual minimum-base reference is unavailable; gap integration will be blocked.' : locale === 'ca' ? 'La referència anual oficial de bases mínimes no està disponible; la integració de llacunes quedarà bloquejada.' : 'La referencia anual oficial de bases mínimas no está disponible; la integración de lagunas quedará bloqueada.');
    if (baseHistory) refreshHistoryDiagnostics();
  });

  const today = new Date();
  const todayIso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  $('rc-reference').value = todayIso;
  $('rc-reference').defaultValue = todayIso;
  $('rc-reference').max = todayIso;
  $('rc-birth').max = todayIso;

  const showConditionalFields = () => {
    const mode = modeInput.value;
    $('rc-jobseeker-wrap').hidden = mode !== 'involuntary';
    $('rc-cause-wrap').hidden = mode !== 'involuntary';
    $('rc-military-wrap').hidden = mode !== 'involuntary' && mode !== 'voluntary';
    const requiresEvidence = ['collectiveDismissal', 'objectiveDismissal', 'workerTermination'].includes(causeInput?.value);
    $('rc-cause-proof-wrap').hidden = mode !== 'involuntary' || !requiresEvidence;
    $('rc-subsidy-wrap').hidden = mode !== 'voluntary';
    $('rc-delayed-qualifying-wrap').hidden = mode !== 'delayed';
    $('rc-delayed-date-wrap').hidden = mode !== 'delayed';
    $('rc-family-wrap').hidden = mode !== 'voluntary';
  };
  modeInput.addEventListener('change', showConditionalFields);
  causeInput?.addEventListener('change', showConditionalFields);
  showConditionalFields();

  const formatMoney = (value) => new Intl.NumberFormat(copy.currency, { style: 'currency', currency: 'EUR', maximumFractionDigits: 2 }).format(value);
  const formatMonths = (months) => `${Math.floor(months / 12)} ${copy.ageUnit} ${months % 12} ${copy.monthUnit}`;
  const formatContributions = (months) => `${Math.floor(months / 12)} ${copy.contribution} ${months % 12} ${copy.contributionMonths}`;
  const setText = (id, value) => { const node = $(id); if (node) node.textContent = value; };
  const addList = (target, values) => {
    target.replaceChildren();
    for (const value of values) {
      const li = document.createElement('li');
      li.textContent = value;
      target.append(li);
    }
  };

  const historyMessages = {
    es: {
      window: (d) => `Ventana legal revisada: ${d.requiredMonths} meses (${d.windowStart} a ${d.windowEnd}).`,
      missing: (n) => `Faltan ${n} meses sin fila en el CSV. Un mes ausente del archivo no se presume automáticamente como laguna legal.`,
      duplicate: (n) => `Hay ${n} meses duplicados. Pueden ser duplicados documentales o cotizaciones coincidentes; no se suman automáticamente.`,
      invalid: (n) => `Hay ${n} filas con formato de mes no válido.`,
      missingRecord: (n) => `${n} meses están marcados como registros no disponibles. Hace falta contrastar el documento original.`,
      noObligation: (n) => `${n} meses se declaran sin obligación de cotizar. En lagunas completas del Régimen General, los primeros 48 meses por ventana pueden generar solo un escenario provisional con el suelo anual inferior oficial de la MCVL; no equivale al mínimo exacto del grupo, jornada y mes.`,
      partial: (n) => `${n} meses tienen obligación parcial. Requieren cálculo específico de la parte integrada.`,
      unclassified: (n) => `${n} meses no tienen base ni clasificación suficiente.`,
      zero: (n) => `${n} meses tienen base cero sin clasificación; deben revisarse.`,
      ipcMissing: (n) => `Faltan ${n} factores IPC en meses que requieren actualización.`,
      ipcUnverified: (n) => `${n} factores IPC proceden del CSV y no están contrastados con una serie oficial versionada del INE; cualquier cuantía será provisional.`,
      projected: (n) => `${n} filas corresponden al mes de referencia o a meses posteriores: son datos actuales no cerrados o proyecciones, no cotizaciones históricas acreditadas.`,
      outside: (n) => `${n} filas quedan fuera de la ventana legal usada para este hecho causante y no se incorporan a este cálculo.`,
      integrated: (n) => `${n} filas contienen importes de integración manual. Esta versión no valida si la regla, base mínima o persona beneficiaria son correctas.`,
      official: (n, month) => `${n} factores se obtienen de la serie oficial del INE; último mes publicado: ${month}.`,
      ipcBeforeStart: (n, start) => `${n} meses necesarios son anteriores al inicio de la serie de índices Base 2025 (${start}). La serie Base 1992 termina con la metodología anterior en diciembre de 2001; todavía no se ha validado un enlace matemático oficial entre ambas series, por lo que estos meses no se reconstruyen ni se inventan.` ,
      complete: 'No se detectan incidencias estructurales en la cobertura mensual. Comprueba también la procedencia de los factores IPC.'
    },
    ca: {
      window: (d) => `Finestra legal revisada: ${d.requiredMonths} mesos (${d.windowStart} a ${d.windowEnd}).`,
      missing: (n) => `Falten ${n} mesos sense fila al CSV. Un mes absent del fitxer no es presumeix automàticament com a llacuna legal.`,
      duplicate: (n) => `Hi ha ${n} mesos duplicats. Poden ser duplicats documentals o cotitzacions coincidents; no se sumen automàticament.`,
      invalid: (n) => `Hi ha ${n} files amb un format de mes no vàlid.`,
      missingRecord: (n) => `${n} mesos estan marcats com a registres no disponibles. Cal contrastar el document original.`,
      noObligation: (n) => `${n} mesos es declaren sense obligació de cotitzar. En llacunes completes del Règim General, els primers 48 mesos per finestra poden generar només un escenari provisional amb el sòl anual inferior oficial de la MCVL; no equival al mínim exacte del grup, jornada i mes.`,
      partial: (n) => `${n} mesos tenen obligació parcial. Requereixen un càlcul específic de la part integrada.`,
      unclassified: (n) => `${n} mesos no tenen base ni classificació suficient.`,
      zero: (n) => `${n} mesos tenen base zero sense classificació; cal revisar-los.`,
      ipcMissing: (n) => `Falten ${n} factors IPC en mesos que requereixen actualització.`,
      ipcUnverified: (n) => `${n} factors IPC provenen del CSV i no s'han contrastat amb una sèrie oficial versionada de l'INE; qualsevol quantia serà provisional.`,
      projected: (n) => `${n} files corresponen al mes de referència o a mesos posteriors: són dades actuals no tancades o projeccions, no cotitzacions històriques acreditades.`,
      outside: (n) => `${n} files queden fora de la finestra legal utilitzada per a aquest fet causant i no s'incorporen al càlcul.`,
      integrated: (n) => `${n} files contenen imports d'integració manual. Aquesta versió no valida si la regla, la base mínima o la persona beneficiària són correctes.`,
      official: (n, month) => `${n} factors provenen de la sèrie oficial de l’INE; darrer mes publicat: ${month}.`,
      ipcBeforeStart: (n, start) => `${n} mesos necessaris són anteriors a l’inici de la sèrie d’índexs Base 2025 (${start}). La sèrie Base 1992 acaba amb la metodologia anterior el desembre de 2001; encara no s’ha validat un enllaç matemàtic oficial entre les dues sèries, de manera que aquests mesos no es reconstrueixen ni s’inventen.`,
      complete: 'No es detecten incidències estructurals en la cobertura mensual. Comprova també la procedència dels factors IPC.'
    },
    en: {
      window: (d) => `Legal calculation window reviewed: ${d.requiredMonths} months (${d.windowStart} to ${d.windowEnd}).`,
      missing: (n) => `${n} months have no CSV row. A month missing from the file is not automatically presumed to be a legal contribution gap.`,
      duplicate: (n) => `${n} months are duplicated. They may be duplicate records or overlapping contributions; they are not automatically added together.`,
      invalid: (n) => `${n} rows have an invalid month format.`,
      missingRecord: (n) => `${n} months are marked as unavailable records. The original source document must be checked.`,
      noObligation: (n) => `${n} months are declared as periods with no contribution obligation. Complete General Regime gaps may show only a provisional conservative scenario for the first 48 months per formula window, using the official MCVL annual lower-bound floor; this is not the exact minimum for the group, working time and month.`,
      partial: (n) => `${n} months have a partial contribution obligation and require a specific calculation of the missing portion.`,
      unclassified: (n) => `${n} months have no base and no sufficient classification.`,
      zero: (n) => `${n} months have a zero base without classification and need review.`,
      ipcMissing: (n) => `${n} CPI factors are missing for months that require updating.`,
      ipcUnverified: (n) => `${n} CPI factors were supplied in the CSV and have not been checked against a versioned official INE series; any amount remains provisional.`,
      projected: (n) => `${n} rows are for the reference month or later: these are open current-month data or projections, not verified historical contributions.`,
      outside: (n) => `${n} rows fall outside the legal window used for this causative event and are not included in this calculation.`,
      integrated: (n) => `${n} rows contain manually integrated amounts. This version does not validate the applicable rule, minimum base or beneficiary conditions.`,
      official: (n, month) => `${n} factors use the official INE series; latest published month: ${month}.`,
      ipcBeforeStart: (n, start) => `${n} required months predate the Base 2025 index series (${start}). The Base 1992 series ends under the previous methodology in December 2001; an official mathematical link between the two series has not yet been validated, so those months are not reconstructed or invented.`,
      complete: 'No structural monthly-coverage issue was detected. Also check the CPI-factor provenance.'
    }
  }[locale];

  const refreshHistoryDiagnostics = () => {
    if (!baseHistory || !historyDiagnosticsPanel || !historyDiagnosticsList) { latestHistoryDiagnostic = null; return null; }
    const retirementDate = parseIsoDate($('rc-target').value);
    const referenceDate = parseIsoDate($('rc-reference').value);
    if (!retirementDate || !referenceDate || retirementDate <= referenceDate) {
      historyDiagnosticsPanel.hidden = true;
      latestHistoryDiagnostic = null;
      return null;
    }
    const diagnostic = inspectBaseHistory(baseHistory, retirementDate, referenceDate, officialIpcDataset, officialMinimumBaseDataset, String(value('regime') || 'general'));
    latestHistoryDiagnostic = diagnostic;
    const messages = [historyMessages.window(diagnostic)];
    const add = (count, key, values = null) => {
      if (!count) return;
      let message = historyMessages[key](count);
      if (values?.length) message += ` (${values.slice(0, 6).join(', ')}${values.length > 6 ? ', …' : ''})`;
      messages.push(message);
    };
    add(diagnostic.invalidMonths.length, 'invalid', diagnostic.invalidMonths.map((row) => row.value));
    add(diagnostic.duplicateMonths.length, 'duplicate', diagnostic.duplicateMonths);
    add(diagnostic.missingMonths.length, 'missing', diagnostic.missingMonths);
    add(diagnostic.missingRecords.length, 'missingRecord', diagnostic.missingRecords);
    add(diagnostic.noObligationMonths.length, 'noObligation', diagnostic.noObligationMonths);
    if (diagnostic.gapIntegrationUnsupported) messages.push(locale === 'en' ? 'At least one formula window has more than 48 no-obligation months, a non-General regime, or no official annual minimum-base reference. The monetary result is blocked for individual legal review.' : locale === 'ca' ? 'Almenys una finestra de fórmula conté més de 48 mesos sense obligació, un règim diferent del General o manca la referència oficial anual. La quantia queda bloquejada per a revisió jurídica individual.' : 'Al menos una ventana de fórmula contiene más de 48 meses sin obligación, un régimen distinto del General o falta la referencia oficial anual. La cuantía queda bloqueada para revisión jurídica individual.');
    add(diagnostic.partialObligationMonths.length, 'partial', diagnostic.partialObligationMonths);
    add(diagnostic.unclassifiedMonths.length, 'unclassified', diagnostic.unclassifiedMonths);
    add(diagnostic.zeroBaseMonths.length, 'zero', diagnostic.zeroBaseMonths);
    add(diagnostic.missingIpcFactors.length, 'ipcMissing', diagnostic.missingIpcFactors);
    if (officialIpcDataset?.metadata?.firstMonth) {
      const beforeStart = diagnostic.missingIpcFactors.filter((month) => month < officialIpcDataset.metadata.firstMonth);
      if (beforeStart.length) messages.push(historyMessages.ipcBeforeStart(beforeStart.length, officialIpcDataset.metadata.firstMonth));
    }
    add(diagnostic.unverifiedIpcFactors.length, 'ipcUnverified');
    if (diagnostic.officialIpcMonths?.length) messages.push(historyMessages.official(diagnostic.officialIpcMonths.length, officialIpcDataset?.metadata?.latestMonth || '—'));
    add(diagnostic.projectedMonths.length, 'projected', diagnostic.projectedMonths);
    add(diagnostic.outsideWindowMonths.length, 'outside', diagnostic.outsideWindowMonths);
    add(diagnostic.integratedBaseMonths.length, 'integrated', diagnostic.integratedBaseMonths);
    if (diagnostic.structurallyComplete) messages.push(historyMessages.complete);
    addList(historyDiagnosticsList, messages);
    historyDiagnosticsPanel.hidden = false;
    return diagnostic;
  };

  const clearResult = () => {
    resultPanel.hidden = true;
    errorPanel.hidden = true;
    $('rc-pension').hidden = true;
    $('rc-no-amount').hidden = false;
    $('rc-delayed-bonus').hidden = true;
    $('rc-reasons-wrap').hidden = true;
    $('rc-warnings-wrap').hidden = true;
    const gapProvenanceNode = $('rc-gap-provenance');
    if (gapProvenanceNode) gapProvenanceNode.hidden = true;
    const ipcProvenanceNode = $('rc-ipc-provenance');
    if (ipcProvenanceNode) ipcProvenanceNode.hidden = true;
  };

  $('rc-template').addEventListener('click', () => {
    const date = parseIsoDate($('rc-target').value);
    if (!date) {
      errorPanel.textContent = copy.errorDates;
      errorPanel.hidden = false;
      return;
    }
    try {
      const csv = createBaseCsvTemplate(date);
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = copy.templateName;
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      errorPanel.textContent = error instanceof Error ? error.message : copy.errorGeneric;
      errorPanel.hidden = false;
    }
  });

  fileInput.addEventListener('change', async () => {
    baseHistory = null;
    const file = fileInput.files?.[0];
    if (!file) {
      fileStatus.textContent = locale === 'en' ? 'No file selected.' : locale === 'ca' ? 'No s’ha carregat cap fitxer.' : 'No se ha cargado ningún archivo.';
      historyDiagnosticsPanel.hidden = true;
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      fileStatus.textContent = copy.fileLimit;
      historyDiagnosticsPanel.hidden = true;
      fileInput.value = '';
      return;
    }
    try {
      const text = await file.text();
      baseHistory = parseBaseCsv(text);
      fileStatus.textContent = `${copy.fileLoaded} ${baseHistory.length} ${locale === 'en' ? 'monthly records read.' : locale === 'ca' ? 'registres mensuals llegits.' : 'registros mensuales leídos.'}`;
      refreshHistoryDiagnostics();
    } catch (error) {
      fileStatus.textContent = `${copy.csvError}${error instanceof Error ? error.message : copy.errorGeneric}`;
      baseHistory = null;
      historyDiagnosticsPanel.hidden = true;
      fileInput.value = '';
    }
  });

  $('rc-target').addEventListener('change', refreshHistoryDiagnostics);
  $('rc-reference').addEventListener('change', refreshHistoryDiagnostics);

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    errorPanel.hidden = true;
    const formData = new FormData(form);
    const value = (name) => formData.get(name);
    const checked = (name) => formData.get(name) === 'on';
    const planned = String(value('retirementDate') || '');
    const input = {
      birthDate: String(value('birthDate') || ''),
      referenceDate: String(value('referenceDate') || ''),
      retirementDate: planned,
      contributionYears: Number(value('contributionYears')),
      contributionMonths: Number(value('contributionMonths')),
      militaryServiceMonths: Number(value('militaryServiceMonths') || 0),
      mode: String(value('mode') || 'ordinary'),
      regime: String(value('regime') || 'general'),
      continueContributing: checked('continueContributing'),
      recentTwoYears: checked('recentTwoYears'),
      minimumAtOrdinaryAge: checked('minimumAtOrdinaryAge'),
      ordinaryQualificationDate: String(value('ordinaryQualificationDate') || ''),
      recentBaseIncreasesReviewed: checked('recentBaseIncreasesReviewed'),
      jobseekerSixMonths: checked('jobseekerSixMonths'),
      qualifyingCauseType: String(value('qualifyingCauseType') || ''),
      causeProof: checked('causeProof'),
      subsidyThreeMonths: checked('subsidyThreeMonths'),
      familyStatus: String(value('familyStatus') || 'single'),
      hasSpecialRule: checked('hasSpecialRule'),
      international: checked('international'),
      baseHistory
    };

    const birthDate = parseIsoDate(input.birthDate);
    const referenceDate = parseIsoDate(input.referenceDate);
    const targetDate = parseIsoDate(input.retirementDate);
    if (!birthDate || !referenceDate || !targetDate || targetDate <= referenceDate || targetDate <= birthDate) {
      errorPanel.textContent = copy.errorDates;
      errorPanel.hidden = false;
      return;
    }

    try {
      await Promise.all([officialIpcDatasetPromise, officialMinimumBaseDatasetPromise]);
      const historyDiagnostic = refreshHistoryDiagnostics() || latestHistoryDiagnostic;
      const calculation = calculateRetirement({ ...input, locale, historyDiagnostic, ipcDataset: officialIpcDataset, minimumBaseDataset: officialMinimumBaseDataset });
      if (calculation.status === 'invalid') {
        errorPanel.textContent = (calculation.issues || [copy.errorGeneric]).map(translateLegalText).join(' ');
        errorPanel.hidden = false;
        return;
      }
      renderResult(calculation);
    } catch (error) {
      errorPanel.textContent = error instanceof Error ? error.message : copy.errorGeneric;
      errorPanel.hidden = false;
    }
  });

  function renderResult(calculation) {
    const modeName = copy.mode[calculation.mode] || calculation.mode;
    const statusText = copy.status[calculation.status] || copy.status.partial;
    const ageText = formatMonths(calculation.ageMonths);
    const contributionText = formatContributions(calculation.contributionMonths);
    setText('rc-result-heading', modeName);
    setText('rc-status', statusText);
    setText('rc-age', ageText);
    setText('rc-contributions', contributionText);
    setText('rc-ordinary-age', calculation.ordinaryRule.ageLabel);
    const ordinaryDate = calculation.ordinaryDate ? parseIsoDate(calculation.ordinaryDate) : null;
    setText('rc-ordinary-date', ordinaryDate ? new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : locale === 'ca' ? 'ca-ES' : 'es-ES').format(ordinaryDate) : '—');
    setText('rc-months-ahead', calculation.monthsAhead ? String(calculation.monthsAhead) : '0');
    setText('rc-reduction', calculation.reduction?.valid ? `${calculation.reduction.percent.toFixed(2)} %` : '—');
    setText('rc-percentage', calculation.pension ? `${calculation.pension.finalPercentage.toFixed(2)} %` : '—');

    const accessText = calculation.access.eligible ? copy.accessYes : copy.accessNo;
    setText('rc-result-copy', `${accessText} ${copy.resultDesc}`);
    setText('rc-rules-version', `${copy.rulesVersion}: ${calculation.rulesVersion}`);

    if (calculation.pension) {
      $('rc-pension').hidden = false;
      $('rc-no-amount').hidden = true;
      const provisionalNote = $('rc-provisional-note');
      if (provisionalNote) provisionalNote.hidden = !calculation.pension.provisional;
      setText('rc-base', formatMoney(calculation.pension.regulatoryBase));
      const baseLabel = $('rc-base-label');
      if (baseLabel) baseLabel.textContent = calculation.base?.integrationPrecision === 'annual-lower-bound' ? (locale === 'en' ? 'Regulatory base · conservative floor' : locale === 'ca' ? 'Base reguladora · sòl conservador' : 'Base reguladora · suelo conservador') : (locale === 'en' ? 'Regulatory base' : locale === 'ca' ? 'Base reguladora' : 'Base reguladora');
      const gapProvenanceNode = $('rc-gap-provenance');
      if (gapProvenanceNode) {
        const details = calculation.base?.minimumBaseProvenance;
        gapProvenanceNode.hidden = !details;
        gapProvenanceNode.textContent = details ? (locale === 'en' ? `${details.appliedMonths} gap month(s) integrated using annual lower-bound minimum-base values from the Social Security MCVL guide. This is not a group/month-specific exact base.` : locale === 'ca' ? `${details.appliedMonths} mes(os) de llacuna integrats amb el sòl anual inferior de bases mínimes de la guia MCVL de la Seguretat Social. No és una base exacta per grup i mes.` : `${details.appliedMonths} mes(es) de laguna integrados con el suelo anual inferior de bases mínimas de la guía MCVL de la Seguridad Social. No es una base exacta por grupo y mes.`) : '';
      }
      setText('rc-monthly', formatMoney(calculation.pension.amountMonthly));
      setText('rc-annual', formatMoney(calculation.pension.amountAnnual14));
      setText('rc-formula', `${copy.formula}${calculation.base.chosen.label}. ${locale === 'en' ? 'Rules version' : locale === 'ca' ? 'Versió de les regles' : 'Versión normativa'}: ${calculation.rulesVersion}.`);
      const provenance = calculation.base?.ipcProvenance;
      const provenanceNode = $('rc-ipc-provenance');
      if (provenanceNode) {
        provenanceNode.hidden = false;
        provenanceNode.textContent = provenance
          ? `${locale === 'en' ? 'CPI source' : locale === 'ca' ? 'Font IPC' : 'Fuente IPC'}: ${provenance.seriesCode} · ${locale === 'en' ? 'base' : 'base'} ${provenance.base} · ${locale === 'en' ? 'coverage' : locale === 'ca' ? 'cobertura' : 'cobertura'} ${provenance.firstMonth}–${provenance.latestMonth} · ${locale === 'en' ? 'data through' : locale === 'ca' ? 'dades fins a' : 'datos hasta'} ${provenance.latestMonth} · ${locale === 'en' ? 'retrieved' : locale === 'ca' ? 'consultada' : 'consultada'} ${new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : locale === 'ca' ? 'ca-ES' : 'es-ES').format(new Date(provenance.retrievedAt))} · ${locale === 'en' ? 'official months applied' : locale === 'ca' ? 'mesos oficials aplicats' : 'meses oficiales aplicados'}: ${calculation.base.officialIpcMonths?.length || 0}.`
          : (locale === 'en' ? 'No complete official INE CPI provenance was available for all required months.' : locale === 'ca' ? 'No hi havia una traçabilitat completa de l’IPC oficial de l’INE per a tots els mesos necessaris.' : 'No había trazabilidad completa del IPC oficial del INE para todos los meses necesarios.');
      }
      const delayedBonus = calculation.pension.delayedAdditionalPerPayment || 0;
      $('rc-delayed-bonus').hidden = delayedBonus <= 0;
      if (delayedBonus > 0) setText('rc-delayed-bonus', `${copy.delayedBonus}${formatMoney(delayedBonus)} ${locale === 'en' ? 'per payment (14 payments); subject to the annual maximum contribution-base limit and concurrent-pension rules.' : locale === 'ca' ? 'per paga (14 pagues); subjecte al límit anual de la base màxima de cotització i a les regles de concurrència de pensions.' : 'por paga (14 pagas); sujeto al límite anual de la base máxima de cotización y a las reglas de concurrencia de pensiones.'}`);
    } else {
      $('rc-pension').hidden = true;
      const provenanceNode = $('rc-ipc-provenance');
      if (provenanceNode) provenanceNode.hidden = true;
      const provisionalNote = $('rc-provisional-note');
      if (provisionalNote) provisionalNote.hidden = true;
      const gapProvenanceNode = $('rc-gap-provenance');
      if (gapProvenanceNode) gapProvenanceNode.hidden = true;
      $('rc-no-amount').hidden = false;
      const hasIncompleteBases = calculation.base?.status !== 'complete';
      const prefix = hasIncompleteBases ? copy.noBase : copy.amountNotShown;
      const reason = calculation.pensionUnavailableReason || calculation.base?.reason || '';
      setText('rc-no-amount', `${prefix}${reason ? ` ${translateLegalText(reason)}` : ''}`);
    }

    const reasons = calculation.access.reasons || [];
    $('rc-reasons-wrap').hidden = reasons.length === 0;
    addList($('rc-reasons'), reasons.map(translateLegalText));
    const warnings = calculation.warnings || [];
    $('rc-warnings-wrap').hidden = warnings.length === 0;
    addList($('rc-warnings'), warnings.map(translateLegalText));

    resultPanel.hidden = false;
    resultPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  $('rc-print').addEventListener('click', () => window.print());
  form.addEventListener('reset', () => {
    window.setTimeout(() => {
      baseHistory = null;
      fileInput.value = '';
      fileStatus.textContent = locale === 'en' ? 'No file selected.' : locale === 'ca' ? 'No s’ha carregat cap fitxer.' : 'No se ha cargado ningún archivo.';
      historyDiagnosticsPanel.hidden = true;
      clearResult();
      showConditionalFields();
    }, 0);
  });
})();
