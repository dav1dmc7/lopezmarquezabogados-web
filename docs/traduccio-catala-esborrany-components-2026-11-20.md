# Esborrany de traducció al català — interfície i components compartits

**Estat: esborrany intern. Pendent de traducció professional i revisió jurídica, funcional i de privacitat. No publicar ni activar rutes catalanes.** Aquest inventari completa els textos de pàgina recollits als altres set documents. La traducció de la interfície implica canvis de codi (rutes, formularis, correus, `locale`, dades estructurades i errors); aquest document, per si sol, no implementa ni aprova aquests canvis.

## Navegació, accessibilitat i accions compartides

| Context | Text proposat en català |
|---|---|
| Saltar al contingut | Ves al contingut |
| Inici (etiqueta del logotip) | inici |
| Obrir / tancar menú | Obre el menú / Tanca el menú |
| Navegació principal | Navegació principal |
| Dret laboral | Dret laboral |
| Extranjería | Estrangeria |
| Empreses | Empreses |
| Otras áreas | Altres àrees |
| Recursos | Recursos |
| Actualidad | Actualitat jurídica |
| Despacho | Despatx |
| Inicio (migas de pan) | Inici |
| Migas de pan (nombre accesible) | Fil d'Ariadna |
| Consultar | Fer una consulta |
| Enviar consulta | Enviar una consulta |
| Contact the firm / Contact | Contacta amb el despatx / Contacte |
| Recursos / FAQ / Legal updates | Recursos / Preguntes freqüents / Actualitat jurídica |
| Office / Main services | Despatx / Àrees principals |
| Other contact options | Altres canals de contacte |
| Legal notice / Privacy / Cookies | Avís legal / Privacitat / Galetes |
| WhatsApp the firm / Message us on WhatsApp | Escriu al despatx per WhatsApp |
| Back to contact / Back to home | Tornar a contacte / Tornar a l'inici |
| Breadcrumbs / Current page | Fil d'Ariadna / Pàgina actual |
| Security check / Retry the security check | Verificació de seguretat / Torna a provar la verificació de seguretat |

Cal implementar i provar navegació, selector d'idioma, estat actiu, enllaços equivalents, etiquetes accessibles i nom d'idioma amb `lang="ca"` de manera coherent. No n'hi ha prou de traduir els rètols: totes les rutes CA han de tenir equivalents reals i enllaços `hreflang` recíprocs.

### Hero, fil d'Ariadna i components reutilitzables

- **Migas de pan** → **Fil d'Ariadna**. Categories habituals: **Home → Inici; Derecho Laboral / Employment → Dret laboral; Extranjería / Immigration → Estrangeria; Business → Empreses; Resources → Recursos; Legal updates → Actualitat jurídica; About → El despatx.**
- Etiquetes de pàgines filles: **Temporary sickness leave → Incapacitat temporal; Permanent disability → Incapacitat permanent; Dismissal → Acomiadament; Severance → Indemnització per acomiadament; Salary claims → Reclamació de salaris; Workplace accidents → Accidents laborals; Employment advice → Assessorament laboral; Residency → Residència; Regularisation → Regularització; Spanish nationality → Nacionalitat espanyola; Family reunification → Reagrupament familiar; First hours after dismissal → Primeres hores després d'un acomiadament; Dismissal deadline → Termini per reclamar un acomiadament.** Les pàgines de contingut en català han d'utilitzar el seu títol aprovat en lloc de derivar una etiqueta automàtica.
- **CTA reutilitzada:** «¿Quieres hablar de tu caso?» → «Vols parlar del teu cas?»; «Cuéntanos brevemente qué ha ocurrido, cuándo ha ocurrido y qué necesitas resolver.» → «Explica'ns breument què ha passat, quan ha passat i què necessites resoldre.»; «Enviar consulta» → «Enviar una consulta»; «Otras formas de contacto» → «Altres canals de contacte».
- **Preparació de consulta:** «Antes de contactar» → «Abans de contactar»; «Puedes empezar con muy poco.» → «Pots començar amb ben poca cosa.»; «No necesitas preparar un informe jurídico. Estos datos suelen bastar para orientar la primera conversación.» → «No cal que preparis un informe jurídic. Aquestes dades solen ser suficients per orientar la primera conversa.»; avís: «No enviïs documentació sensible per un canal que el despatx no t'hagi indicat expressament.»
- `SectionIntro` rep l'epígraf, el títol i el text de cada pàgina; s'han de traduir en el document de la ruta corresponent, no amb una traducció genèrica automàtica.
- **Skip link, menú i breadcrumb:** han de mantenir l'ordre de focus, les etiquetes ARIA, `aria-current`, el focus visible i el comportament amb teclat; traduir els noms accessibles a català.

## Contacte i enviament del formulari

### Formulari

- **Contacto / Contact:** Contacte.
- **Cuéntanos qué necesitas resolver:** Explica'ns què necessites resoldre.
- **Indica el área, la fecha relevante y qué ha ocurrido:** Indica l'àrea, la data rellevant i què ha passat.
- **Empezar consulta:** Iniciar la consulta.
- **Consulta online / Explícanos lo esencial:** Consulta en línia / Explica'ns el més important.
- **Privacidad y datos:** Privacitat i dades.
- **Usamos nombre, email, área y mensaje para gestionar la consulta. El teléfono y la fecha son opcionales. No envíes documentos ni datos de identidad, salud o banca:** Fem servir el nom, el correu electrònic, l'àrea i el missatge per gestionar la consulta. El telèfon i la data són opcionals. No enviïs documents ni dades d'identitat, de salut o bancàries.
- **Lee la Política de privacidad antes de enviar la consulta:** Llegeix la política de privacitat abans d'enviar la consulta.
- **Nombre / Tu nombre:** Nom / El teu nom.
- **Email / Tu email:** Correu electrònic / El teu correu electrònic.
- **Teléfono (opcional, solo si prefieres que te contactemos por esta vía):** Telèfon (opcional, només si prefereixes que ens posem en contacte amb tu per aquesta via).
- **Área / Selecciona un área:** Àrea / Selecciona una àrea.
- Àrees actuals del selector: **Laboral / Extranjería / Empresas / Otras áreas** → **Dret laboral / Estrangeria / Empreses / Altres àrees**. Confirmar abans que cada opció correspon a serveis realment prestats.
- **Fecha relevante (opcional, pero recomendable):** Data rellevant (opcional, però recomanable).
- **Por ejemplo, DD/MM/AAAA:** Per exemple, DD/MM/AAAA.
- **¿Qué ha ocurrido y qué necesitas resolver?:** Què ha passat i què necessites resoldre?
- **Cuéntanos los hechos principales, por orden y con tus propias palabras:** Explica'ns els fets principals, per ordre i amb les teves paraules.
- **¿Tienes un plazo próximo? Llámanos para valorar la urgencia. Enviar el formulario no suspende ni interrumpe por sí mismo un plazo legal:** Tens un termini proper? Truca'ns per valorar-ne la urgència. L'enviament del formulari no suspèn ni interromp, per si sol, cap termini legal.
- **Sitio web** (camp invisible antirobatori): Lloc web. Conservar ocultació i exclusió de l'ordre de tabulació; no mostrar-ne l'etiqueta a persones usuàries.
- **He leído la política de privacidad y acepto el tratamiento necesario para responder a mi consulta:** He llegit la política de privacitat i accepto el tractament necessari per respondre la meva consulta. **Revisió jurídica imprescindible:** comprovar la base jurídica i si cal formular-ho com a consentiment o com a informació/sol·licitud precontractual; mantenir la concordança amb el tractament real.
- **Completa la comprobación de seguridad antes de enviar. Si no se carga, reinténtala o escríbenos por email o WhatsApp:** Completa la verificació de seguretat abans d'enviar. Si no es carrega, torna-ho a provar o escriu-nos per correu electrònic o WhatsApp.
- **Enviar consulta / Enviando consulta…:** Enviar consulta / S'està enviant la consulta…
- **El formulario se envía directamente desde la web. No se abre tu aplicación de correo:** El formulari s'envia directament des del web. No s'obre l'aplicació de correu.

### Errors i estat

| Clau funcional | Text proposat |
|---|---|
| `invalid_name` | Escriu el teu nom perquè sapiguem com adreçar-nos a tu. |
| `invalid_email` | Revisa l'adreça de correu electrònic i torna-ho a provar. |
| `invalid_area` | Selecciona l'àrea que s'ajusti millor a la consulta. |
| `invalid_message` | Afegeix una mica més d'informació sobre què ha passat. |
| `consent_required` | Llegeix la informació de privacitat i completa l'acció requerida abans d'enviar. **Revisió jurídica:** ajustar al mecanisme final aprovat. |
| `origin_not_allowed` | No hem pogut verificar el formulari. Torna a carregar la pàgina i prova-ho de nou. |
| `invalid_body` | No hem pogut llegir les dades del formulari. Torna a carregar la pàgina i prova-ho de nou. |
| `invalid_content_type` | No hem pogut processar el formulari. Torna a carregar la pàgina i prova-ho de nou. |
| `payload_too_large` | El missatge és massa llarg. Escurça'l i prova-ho de nou. |
| `rate_limited` | Hem rebut diverses consultes recents des d'aquesta adreça. Si necessites continuar, escriu-nos per correu electrònic o WhatsApp. |
| `turnstile_missing` | Completa la verificació de seguretat abans d'enviar. |
| `turnstile_invalid` | No hem pogut validar la verificació de seguretat. Completa-la de nou i torna-ho a provar. |
| `turnstile_expired` | La verificació de seguretat ha caducat o ja s'ha fet servir. Completa-la de nou. |
| `turnstile_unavailable` | La verificació de seguretat no està disponible ara. La consulta no s'ha enviat. Escriu-nos per correu electrònic o WhatsApp. |
| Error de xarxa o desconegut | Ara no hem pogut enviar la consulta. Torna-ho a provar o escriu-nos per correu electrònic o WhatsApp. |
| Confirmació registrada | El servidor ha confirmat el registre de la consulta. La confirmació per correu electrònic pot estar pendent. |
| Confirmació enviada | Hem enviat una confirmació a l'adreça que has indicat. Si no la veus a la safata d'entrada, revisa també el correu brossa. |
| Confirmació pendent | La consulta està registrada, però el correu de confirmació encara està pendent. El registre de la consulta es manté. |
| Sense confirmació | Aquesta pàgina no confirma cap registre. Si acabes d'enviar el formulari, torna a contacte i comprova si l'enviament s'ha completat. |
| Referència de consulta | Referència de la consulta |

Els codis d'error visibles s'han de traduir tant a `public/site.js` com a `worker.ts`; també la resposta HTML sense JavaScript, els correus, els estats accessibles (`role="status"`, `role="alert"`) i la confirmació. Validar els textos i el comportament amb lector de pantalla i amb el formulari sense JavaScript.

### Informació lateral de contacte

- **¿Prefieres escribir?** Prefereixes escriure?
- **Puedes iniciar la consulta por mensaje, sin necesidad de llamar:** Pots iniciar la consulta amb un missatge, sense haver de trucar.
- **Escribir por WhatsApp →:** Escriure per WhatsApp →.
- **Email directo / El formulario es la vía recomendada:** Correu electrònic directe / El formulari és la via recomanada.
- **También puedes / Llamar al despacho →:** També pots / Trucar al despatx →.
- **Para el primer contacto. No envíes documentos sensibles por WhatsApp salvo que te indiquemos expresamente el canal adecuado:** Per al primer contacte. No enviïs documents sensibles per WhatsApp tret que t'indiquem expressament quin canal és adequat.
- **Qué ocurre después / Primero valoramos la consulta y el siguiente paso:** Què passa després / Primer valorem la consulta i quin pot ser el pas següent.
- **Leemos la información inicial. Situación, área y fechas que pueden ser relevantes:** Llegim la informació inicial: la situació, l'àrea i les dates que poden ser rellevants.
- **Valoramos el encaje y la urgencia:** Valorem si l'assumpte s'ajusta als serveis del despatx i quina urgència pot tenir. **Confirmar que reflecteix el procés real.**
- **Te explicamos el siguiente paso. Si hace falta, te indicamos qué documentación puede ser útil:** T'expliquem quin pot ser el pas següent. Si cal, t'indiquem quina documentació pot ser útil.
- **Acordamos el alcance. Si decides avanzar, explicamos el trabajo propuesto y los honorarios antes de empezar:** Acordem l'abast. Si decideixes continuar, t'expliquem la feina proposada i els honoraris abans de començar.
- Escenaris: **Problema laboral / Extranjería o residencia / Asunto de empresa / Otra cuestión jurídica** → **Assumpte laboral / Estrangeria o residència / Assumpte d'empresa / Una altra qüestió jurídica**.
- **Abrir Google Maps →:** Obre Google Maps →.

## Confirmació i correus

La traducció de correu electrònic s'ha d'incorporar a les plantilles en HTML i text pla de `src/lib/email.ts`; el tipus de llengua, les plantilles de missatge i les rutes de confirmació també han d'acceptar `ca`. No enviar res automàticament des d'eines: els enllaços `mailto:` només obren un esborrany.

### Missatge intern de recepció

- Assumpte: **Nova consulta web · {àrea} · {nom}**.
- Títol: **Nova consulta des del web**. Introducció: **Informació rebuda mitjançant el formulari de contacte.**
- Etiquetes: **Persona interessada; Detalls de la consulta; Àrea; Nom; Correu electrònic; Telèfon; Data rellevant; Referència; Pàgina d'origen; Situació; Respondre a la persona interessada; No indicat.**
- Nota de resposta: **El botó obre un correu adreçat a la persona interessada.**

### Confirmació a la persona

- Etiqueta: **Consulta rebuda**. Salutació: **Hola {nom},**. Títol: **Hem rebut correctament la teva consulta.**
- Text: **Gràcies per contactar amb López Márquez Abogados. Revisarem la informació que ens has facilitat per entendre l'assumpte i la possible urgència.**
- Bloc: **Què passa ara?** 1. **Revisem la informació inicial.** 2. **Ordenem els fets i les dates rellevants.** 3. **Ens posarem en contacte amb tu si necessitem aclarir alguna qüestió o per indicar-te el pas següent.**
- Còpia de dades: **Còpia de la teva consulta; Àrea; Data rellevant; Telèfon; Missatge; Referència.**
- **Desa aquesta referència per si necessites ampliar la informació.**
- **Vols afegir-hi alguna cosa? Pots respondre directament aquest correu per ampliar, corregir o completar la informació que ens has enviat.**
- Avís: **Important: No enviïs el DNI, el NIE, el passaport, dades bancàries, documentació mèdica ni altres documents sensibles fins que el despatx t'indiqui quin canal és adequat.**
- Peu: **Aquest correu s'ha enviat perquè has enviat una consulta a través del web de López Márquez Abogados.**

**Revisió factual:** el contingut actual indica què farà el despatx després de rebre la consulta. Confirmar que cada pas i l'enviament automàtic de confirmació corresponen al procés efectiu. No afegir terminis de resposta, resultats ni garanties.

## Eines interactives

### Calculadora orientativa d'indemnització

- **Herramienta orientativa / Calcula una estimación de indemnización por despido** → **Eina orientativa / Calcula una estimació d'indemnització per acomiadament**.
- **Introduce las fechas y un salario bruto anual de referencia. La herramienta compara dos escenarios económicos; no decide cuál corresponde jurídicamente a tu caso** → **Introdueix les dates i una referència de salari brut anual. L'eina compara dos escenaris econòmics, però no determina quin correspon jurídicament al teu cas.**
- **Completa las fechas y el salario y pulsa calcular para obtener una estimación** → **Completa les dates i el salari i selecciona «Calcula l'estimació» per obtenir-ne una.**
- Camps: **Data d'inici; Data d'acomiadament; Salari brut anual de referència (€); Escenari que vols simular.** Ajuda: **La data d'inici que consti als registres; La data efectiva de l'acomiadament que vols simular; La retribució computable real pot requerir revisar els conceptes salarials, les variables i altres partides.**
- Escenaris: **Extinció per causes objectives · 20 dies/any; Acomiadament declarat improcedent · 33 dies/any.**
- **Calcula l'estimació; Estimació orientativa; Indemnització estimada; Dies d'indemnització; Període de serveis computat; Límit de l'escenari; {n} mes/mesos; {n} dies; Límit: {import}.**
- Errors: **Introdueix les dues dates per calcular l'estimació. / La data d'acomiadament no pot ser anterior a la data d'inici de la relació laboral. / Introdueix una referència vàlida de salari brut anual.**
- **Important:** Aquesta quantitat no inclou la liquidació de parts proporcionals, salaris pendents, vacances, preavís ni altres possibles conceptes. Tampoc determina si l'acomiadament és vàlid.
- **El tram històric es calcula d'acord amb la regla transitòria per a la improcedència; el cas encara necessita una revisió professional.**
- **Base normativa; Consulta l'Estatut dels treballadors al BOE →; Contrasta-ho amb la calculadora del CGPJ →; Pas següent; La xifra no ho és tot; Revisar la meva situació; Preparar un correu electrònic.**
- **L'eina ofereix una estimació d'un escenari econòmic concret. No determina si l'acomiadament és procedent o improcedent, no calcula tots els conceptes de liquidació i no substitueix la revisió professional.**

### Orientador d'estrangeria

- Títol: **Orientador de vies d'estrangeria**. Introducció: **Respon unes quantes preguntes i consulta quina via d'estrangeria val la pena revisar primer. És una orientació inicial basada en les dades que facilites i no substitueix l'estudi de l'expedient.**
- Preguntes: **1. On ets ara? 2. Què necessites resoldre? 3. Tens una autorització o sol·licitud en curs? 4. Quant de temps fa que ets a Espanya, aproximadament? 5. Hi ha una denegació, notificació o data límit que calgui revisar? 6. El teu cas està relacionat amb un familiar espanyol o ciutadà de la UE/EEE/Suïssa? 7. Hi ha un altre vincle familiar que pugui ser rellevant?**
- Respostes de lloc: **A Espanya / Fora d'Espanya / No n'estic segur/a.** Objectiu: **Regularitzar la meva situació / Obtenir, renovar o modificar una autorització de residència / Nacionalitat espanyola / Reagrupament o una qüestió familiar / Una altra qüestió d'estrangeria.**
- Autorització: **Sí, és vigent / Sí, està en tràmit / Ha caducat o no n'estic segur/a / No / No ho sé.** Estada: **Menys de dos anys / Dos anys o més / Soc fora d'Espanya / No n'estic segur/a; prefereixo revisar-ho.**
- Resta de respostes: **Sí / No / No ho sé.**
- Controls: **Pas {n} de {total}; Tria una resposta o selecciona «No ho sé» per continuar; Anterior; Següent; Orienta el meu pas següent.**
- Resultats: **Via orientativa; Revisió inicial del cas; Nacionalitat espanyola; Familiar d'una persona espanyola o de la UE; Qüestió d'estrangeria relacionada amb la família; Residència des de fora d'Espanya; Arrelament i altres vies de regularització; Residència: renovació, modificació o nova autorització; Revisa la informació relacionada; Envia aquesta orientació per correu electrònic; Què hem tingut en compte; On soc; Objectiu; Autorització o sol·licitud; Temps aproximat a Espanya; Notificació o data límit; Vincle familiar espanyol/UE/EEE/Suïssa; Un altre vincle familiar rellevant.**
- Textos de seguretat: **No introdueixis el passaport, el NIE, el número d'expedient ni altres dades identificatives. Aquesta orientació no substitueix la revisió de l'expedient. El botó obre un esborrany de correu; no s'envia res automàticament.**
- Notes d'orientació: **El temps d'estada pot ser rellevant per a algunes vies, però s'ha de comprovar juntament amb la resta de requisits i la normativa vigent. El temps d'estada és només una de les dades que cal revisar en el conjunt de l'expedient.**
- **Hola, he utilitzat l'orientador d'estrangeria de López Márquez Abogados. Voldria revisar la meva situació concreta i saber quina documentació em convé preparar.**

**Revisió jurídica imprescindible:** totes les opcions de ruta generades, especialment els supòsits familiars, les vies de residència, l'arrelament i la indicació de prioritat per notificació/termini. Les etiquetes de la interfície no validen si una persona compleix els requisits legals.

### Autodiagnosi d'empresa

- Títol: **Revisió preventiva**. **Quines decisions laborals de la teva empresa val la pena revisar abans d'actuar?**
- Introducció: **Respon unes quantes preguntes sobre com es gestionen les decisions laborals. La mida de la plantilla aporta context, però no és un llindar legal; el resultat indica en quins punts pot ser útil una revisió.**
- Preguntes: **1. Quantes persones treballen a l'empresa? 2. Amb quina freqüència apareixen decisions laborals delicades? 3. Abans d'actuar, algú revisa els fets i la documentació? 4. On se centra principalment la necessitat actual? 5. La documentació laboral rellevant és fàcil de localitzar? 6. Quin tipus de suport seria més útil?**
- Plantilla: **1–5 / 6–15 / 16–49 / 50 o més.** Freqüència: **De tant en tant / Diverses vegades al mes / Molt sovint.** Revisió: **Sí, habitualment / Depèn del cas / Normalment, no.**
- Necessitat: **Contractació i canvis contractuals / Conflictes i mesures disciplinàries / Acomiadaments i sortides / Prevenció i consultes recurrents.**
- Documentació: **Sí / Només en part / Cal reconstruir-la cas per cas.** Suport: **Assessorament puntual / Canal jurídic recurrent / Una combinació de tots dos.**
- **No introdueixis noms de treballadors, documents d'identitat, nòmines ni dades que els identifiquin. Aquesta orientació inicial només necessita context de l'empresa.**
- Resultat: **Resultat orientatiu; Aquestes són les prioritats que es desprenen de les teves respostes; El nombre de persones treballadores aporta context, però no determina per si sol les obligacions legals. El pas següent és revisar l'activitat, la documentació i la decisió concreta.**
- **Enviar el resum al despatx. El botó obre un esborrany a l'aplicació de correu; no s'envia res automàticament.**
- Prioritats generades: **Definir qui gestiona les decisions i la documentació laboral en un equip petit / Mantenir criteris comuns en els canvis i els registres a mesura que creix l'equip / Aplicar processos laborals coherents a tots els equips / Coordinar decisions i registres entre equips i responsables / Revisió preventiva de decisions laborals delicades / Organització i disponibilitat de documentació laboral / Acomiadaments, sortides i documentació de la decisió / Conflictes i mesures disciplinàries / Contractació, canvis i documentació contractual / Canal jurídic recurrent i prevenció / Revisió dels processos laborals més habituals.**
- Assumpte del correu: **Consulta jurídica laboral per a una empresa**. Cos: **He completat la revisió preventiva laboral per a empreses del web de López Márquez Abogados i voldria comentar aquests punts: {resum}. Plantilla: {resposta}. Freqüència de decisions delicades: {resposta}. Revisió prèvia: {resposta}. Necessitat principal: {resposta}. Documentació: {resposta}. Model de suport: {resposta}. Voldria saber quin pot ser el pas següent.**

## Pendents abans d'activar el català

1. Revisió professional de la qualitat lingüística i de tots els termes jurídics de les 40 pàgines i d'aquest document.
2. Revisió per l'advocat/da de les afirmacions, l'abast dels serveis, els textos de privacitat, el formulari i les eines interactives. No publicar cap dada d'una persona física.
3. Actualitzar el codi només després de l'aprovació: `Layout.astro`, `PageHero.astro`, components, formulari, `site.js`, scripts de les eines, `worker.ts`, plantilles de correu, tipus de llengua, pàgines de confirmació, metadades, JSON-LD, `hreflang`, sitemap i robots.
4. Proves tècniques de cada formulari, estat, missatge d'error, enllaç d'eina, email HTML/text, lector de pantalla, teclat, disseny mòbil i paritat de canonical/`hreflang`. Fer proves d'enviament només en un entorn de prova amb dades fictícies.
5. Registrar aprovador, rol, data, pàgines aprovades i evidència a `docs/release-approval.json`. L'auditoria de preparació per publicar ha de passar sense desactivar ni ometre controls.

## Inventari de fitxers relacionats

- El contingut de les 40 rutes d'origen es reparteix entre els set documents de pàgina llistats al pla d'execució.
- Aquest document conté cadenes de navegació, accessibilitat, contacte, errors, confirmació, emails i eines; no afegeix noves pàgines.
- `docs/traduccio-catala-esborrany-avis-legal-privacitat-contacte-2026-11-20.md` recull l'avís legal, la privacitat, cookies i confirmació. `docs/traduccio-catala-esborrany-legal-contacte-2026-11-20.md` recull les àrees complementàries, la presentació del despatx i les preguntes freqüents. Són grups de rutes diferents, no còpies duplicades.
