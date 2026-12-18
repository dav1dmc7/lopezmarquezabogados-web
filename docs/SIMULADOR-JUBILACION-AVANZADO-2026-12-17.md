# Simulador avanzado de jubilación — versión de reglas 2026-12-17.8

## Objetivo y límites

El motor es determinista: no utiliza una IA para decidir requisitos o porcentajes. La interfaz ES/EN/CA llama a un módulo JavaScript independiente y las reglas se almacenan en `public/retirement-rules.js` con versión y fuentes. Los datos del formulario y el CSV se procesan en el navegador; el módulo no envía datos personales, bases ni resultados a los servidores ni a analítica.

La cobertura económica de esta versión se limita al cálculo contributivo ordinario del Régimen General, sin coordinación de regímenes, supuestos especiales ni carreras internacionales. El sistema puede mostrar una orientación de acceso con los datos aportados, pero no confirma un derecho administrativo. La cuantía solo aparece cuando existe un historial mensual completo y se han aportado los factores de actualización necesarios. Se advierte, además, que el motor no determina por sí solo si ciertos incrementos de bases de los dos últimos años deben excluirse conforme al artículo 209.2 a 209.4 LGSS. No se muestran importes si faltan requisitos de acceso, si la anticipada voluntaria no supera el mínimo aplicable configurado o si el caso se encuentra fuera del ámbito validado. Cuando se dispone de una base completa, el motor compara la estimación de la anticipada voluntaria (después de su coeficiente reductor y topes) con la cuantía mínima de referencia configurada para la situación familiar; si no la supera, marca el acceso como no compatible y bloquea la cuantía.

## Reglas parametrizadas

- Edad ordinaria: tabla de 2026, 2027 y régimen estable desde 2027, con sus umbrales de cotización.
- Carencia general: 15 años y carencia específica de 2 años dentro de la ventana legal de 15 años.
- Jubilación anticipada voluntaria: anticipación máxima general de 24 meses, cotización mínima efectiva de 35 años, coeficientes del artículo 208 LGSS y comprobación del mínimo familiar a los 65 años para 2026 y 2027. El servicio militar obligatorio, prestación social sustitutoria o servicio social femenino obligatorio puede computarse hasta 12 meses solo para alcanzar el periodo mínimo de acceso; no altera el porcentaje ni el tramo de coeficientes.
- Jubilación anticipada involuntaria: anticipación máxima general de 48 meses, cotización mínima efectiva de 33 años, seis meses como demandante, selección de una de las siete causas legales del artículo 207, documentación de indemnización/demanda para las causas 1, 2 y 6, y coeficientes del artículo 207 LGSS. El servicio obligatorio puede computarse hasta 12 meses solo para alcanzar el mínimo de acceso.
- Subsidio por desempleo: cuando se confirma su percepción durante al menos tres meses, se utiliza la tabla de coeficientes del artículo 207 sin alterar los requisitos propios del artículo 208.
- Porcentaje por cotización: escala transitoria aplicable en 2026 y escala desde 2027, con límite general del 100 %.
- Demora: complemento porcentual de 4 % por año completo y, a partir de dos años completos, 2 % adicional cuando el periodo restante supera seis meses y es inferior a un año. El motor exige confirmar que el periodo mínimo de cotización ya se reunía al alcanzar la edad ordinaria y solicita la fecha concreta en que se cumplieron por primera vez edad y cotización. Esa fecha es aportada por la persona y se muestra en el informe; no se contrasta automáticamente con el expediente de la Seguridad Social. Si el tope absorbe parte del porcentaje adicional, informa de un importe complementario orientativo por paga (14 pagas); queda sujeto al límite anual de la base máxima de cotización y a las reglas de concurrencia de pensiones. No implementa las opciones de pago único ni la modalidad mixta.
- Base reguladora: el motor compara la fórmula reformada transitoria aplicable en el año del hecho causante con la alternativa prevista en la DT 4.ª.7 LGSS, y selecciona la más favorable. Entre 2026 y 2040 compara la fórmula progresiva de cada ejercicio (por ejemplo, en 2026: 302 bases de mayor importe entre 304 meses, divididas entre 352,33) con la fórmula anterior de 300 bases consecutivas entre 350. En 2041, 2042 y 2043 compara además las alternativas legales de 306/357, 312/364 y 318/371, respectivamente. Desde 2044 ya no existe esa comparación adicional. La fórmula reformada llega a su configuración íntegra en 2037, pero la alternativa legal de cálculo sigue operando durante los años previstos expresamente por la DT 4.ª.7.
- Importes máximos y mínimos de 2026 y 2027: las cifras de 2027 proceden del Real Decreto-ley 46/2026 y tienen efectos económicos desde 1 de enero de 2027.

## Entrada de bases y factores IPC

El fichero CSV utiliza las columnas:

`month,base,ipc_factor,integrated_base`

- `month`: mes en formato `YYYY-MM`.
- `base`: base mensual oficial de cotización, en euros.
- `ipc_factor`: multiplicador de actualización por IPC para meses anteriores a los últimos 24 meses del periodo legal. Para los últimos 24 meses el motor usa factor 1.
- `integrated_base`: campo reservado para identificar que alguien ha aportado un importe de integración. Esta versión no valida ni utiliza importes integrados para calcular una pensión: si detecta una laguna, un mes parcial o una base integrada, bloquea el cálculo económico y solicita revisión profesional.

La plantilla se genera en navegador para la fecha de jubilación elegida. El motor comprueba meses ausentes, duplicados, importes negativos, factores pendientes, clasificación de meses y cobertura del periodo. Un mes sin registro no se presume como un mes sin obligación de cotizar. Si faltan datos o se detectan lagunas, meses parciales o bases integradas, no calcula la cuantía. Si se marca la continuidad futura de cotización, el motor añade una advertencia visible porque se trata de una hipótesis y no conoce interrupciones o cambios futuros de bases.

**Limitación deliberada:** el motor no incorpora todavía una serie oficial INE de índices IPC para autogenerar los factores. No se deben pedir al usuario que estime esos factores a ojo. El INE implantó una nueva base del IPC en enero de 2026 y cambió identificadores/tablas; antes de automatizar factores hay que documentar y probar el enlace entre series históricas, no concatenar tasas redondeadas. Hasta que exista esa serie versionada y revisada, la cuantía requiere un CSV preparado con factores verificados. Fuente de datos y metadatos: https://www.ine.es/dyngs/INEbase/es/operacion.htm?c=Estadistica_C&cid=1254736176802&idp=1254735976607.

## Supuestos y exclusiones explícitas

No se calcula: complemento a mínimos; complemento para la reducción de la brecha de género; jubilación activa, parcial o flexible; pago único o modalidad mixta por demora; Clases Pasivas; reglas de mutualistas o normativa anterior a 2013; coeficientes por discapacidad o actividad; reglas específicas del RETA; coordinación de pluriactividad/plurirégimen; totalización internacional; particularidades complejas de tiempo parcial o lagunas. Estos casos generan advertencias y no muestran cuantía.

Cada envío calcula un escenario por separado; todavía no presenta una tabla comparativa simultánea de varias fechas. Para comparar, hay que repetir el cálculo y guardar o imprimir cada informe. Los importes, cuando se desbloquean, son brutos y se presentan en 14 pagas como referencia. No se calcula neto fiscal ni retención IRPF. La cuantía máxima se aplica como límite mensual de referencia; para años posteriores a 2027 no se inventan importes si no están configurados y, por tanto, no se muestra pensión mensual en esos ejercicios hasta actualizar la tabla legal anual. En anticipada involuntaria y en voluntaria con subsidio de al menos tres meses, el límite se aplica tras los coeficientes y se reduce un 0,50 % por trimestre o fracción; en la voluntaria ordinaria se aplica el tratamiento del art. 210.3.

## Pruebas automáticas

Ejecutar:

```bash
node scripts/audit-retirement-checker.mjs
node scripts/audit-retirement-engine.mjs
```

La auditoría cubre umbrales 2026/2027, porcentajes por cotización, coeficientes anticipados, incentivo de demora con y sin confirmación de carencia al alcanzar la edad ordinaria, servicio obligatorio (hasta 12 meses) solo para el mínimo de acceso de las modalidades anticipadas voluntaria e involuntaria, causas tasadas del art. 207, límites máximos, fórmulas de base, CSV, periodos incompletos y controles para no mostrar cuantías sin acceso o fuera de ámbito.

## Fuentes jurídicas / oficiales

- LGSS, texto consolidado: https://www.boe.es/buscar/act.php?id=BOE-A-2015-11724
- Art. 205 y disposición transitoria 7.ª (edad ordinaria): misma LGSS consolidada.
- Art. 207 (anticipada involuntaria): misma LGSS consolidada.
- Art. 208 (anticipada voluntaria): misma LGSS consolidada.
- Art. 209 y disposición transitoria 40.ª (base reguladora y transición): misma LGSS consolidada.
- Art. 210 (porcentaje, demora y límites): misma LGSS consolidada.
- Seguridad Social, cuantía y base reguladora: https://www.seg-social.es/wps/portal/wss/internet/Trabajadores/PrestacionesPensionesTrabajadores/10963/28393/28396/28475?changeLanguage=es
- Seguridad Social, edad y requisitos: https://www.seg-social.es/wps/portal/wss/internet/Trabajadores/PrestacionesPensionesTrabajadores/10963/28393/28396/28472/177422
- RDL 46/2026 (cuantías y límites 2027): https://www.boe.es/eli/es/rdl/2026/12/15/46
- INE, IPC: https://www.ine.es/dyngs/INEbase/es/operacion.htm?c=Estadistica_C&cid=1254736176802&idp=1254735976607

## Estado de publicación

- Español e inglés: rutas incluidas en `localizedPathMap` e `indexableRoutes`.
- Catalán: ruta y mapa preparados, pero la página incluye `noindex={true}` y sigue cerrada a indexación hasta superar la revisión profesional y el gate global de publicación catalana.
- Instalación: no hace commit, push, migraciones, cambios en Cloudflare ni despliegue.


## Experiencia multilingüe y reglas de demora

Los formularios, resultados, advertencias y requisitos habituales se presentan en español, catalán e inglés. La demora porcentual aplica el 4 % por año completo y, solo desde dos años completos, el 2 % cuando el periodo adicional supera seis meses y no alcanza un año. Si el tope máximo absorbe parte del porcentaje adicional, se informa del complemento orientativo por paga, sujeto a los límites adicionales legales; no se implementan todavía las alternativas de pago único o mixta.



## Ajustes de integración avanzada (2026-12-17)

- La anticipada voluntaria bloquea el acceso cuando la estimación calculada no supera la pensión mínima de referencia configurada y devuelve el motivo en el informe estructurado.
- El motor bloquea el cálculo si no encuentra un coeficiente reductor válido para la anticipación y el tramo cotizado; no permite continuar sin reducción.
- Las páginas ES/CA/EN indican que se calcula un escenario por envío y que los informes pueden guardarse para una comparación manual.

## Cambios de la versión 2026-12-17.5

- Se exige confirmar que la persona ya reunía el periodo mínimo de cotización al alcanzar la edad ordinaria antes de aplicar el incentivo por demora.
- El complemento por porcentaje de demora no absorbido por el tope se expresa como importe estimado por paga, con advertencia sobre el límite anual de base máxima y pensiones concurrentes.
- Se corrigen y prueban los mensajes de traducción de advertencias en catalán e inglés.
- Se añaden pruebas de regresión para demora con y sin confirmación de carencia.
- [AFIRMACIÓN SUPERSEDIDA POR LA REVISIÓN 2026-12-17.8] En la revisión inicial se concluyó erróneamente que no procedía comparar la fórmula histórica de 300 meses. El contraste posterior con la DT 4.ª.7 LGSS, el BOE y la guía oficial de Seguridad Social confirmó que entre 2026 y 2040 debe compararse la fórmula transitoria vigente del año con la alternativa de 300 meses/350; en 2041–2043 rigen alternativas 306/357, 312/364 y 318/371.
- Se añade una advertencia expresa de revisión de incrementos de bases de los dos últimos años conforme al artículo 209.2 a 209.4 LGSS.
- Se advierte cuando el cálculo proyecta cotización futura continua, ya que es una hipótesis y no una cotización acreditada.
- Se mantiene el bloqueo de importes cuando no hay factores IPC verificados o bases mensuales completas.

## Controles adicionales antes de mostrar una cuantía

- La persona debe confirmar que ha revisado los posibles incrementos de bases de los últimos 24 meses conforme al artículo 209.2 a 209.4 LGSS. Sin esa confirmación, el motor no muestra una cuantía mensual.
- Los factores IPC y los importes de integración de lagunas se toman del CSV aportado. El motor comprueba formato, cobertura y valores positivos, pero no los contrasta automáticamente con registros oficiales.
- En jubilación demorada, el motor mantiene el caso en revisión si no se confirma que el periodo mínimo exigido ya se reunía al alcanzar la edad ordinaria.


## Cambios de la versión 2026-12-17.6

- Se elimina la petición general de las cotizaciones exactas que existían al cumplir 65 años: el umbral de edad ordinaria se evalúa con el periodo cotizado aplicable cuando se causa la pensión.
- Para la jubilación anticipada se conserva la ficción legal de cotización hasta la edad ordinaria exclusivamente a efectos de determinar esa edad, conforme a los artículos 207.2 y 208.2 LGSS; el servicio militar computable para el mínimo de anticipada no se añade al porcentaje ni al tramo de coeficientes.
- Para la jubilación demorada se exige una fecha de cumplimiento de los requisitos ordinarios indicada con apoyo en la vida laboral o en una simulación oficial. Sin esa fecha o sin la confirmación de carencia al alcanzar la edad ordinaria, no se aplica el incentivo. La fecha manual se marca expresamente como no verificada por el motor.
- Se incorpora la fecha ordinaria usada en el informe descargable/imprimible y pruebas de regresión para evitar aplicar un incentivo por demora sin fecha válida.


## Cambios de la versión 2026-12-17.7

- Se añade una prueba específica de regresión para confirmar que el servicio militar obligatorio, la prestación social sustitutoria o el servicio social femenino obligatorio puede computarse hasta 12 meses para el mínimo de 33 años de la jubilación anticipada involuntaria, al igual que para el mínimo de 35 años de la voluntaria. En ambas modalidades no aumenta el periodo real usado para calcular el porcentaje de pensión ni el tramo del coeficiente reductor.
- Se normaliza la cadena de auditoría del proyecto para conservar los controles existentes y ejecutar una sola vez, en orden estable, las dos nuevas auditorías del simulador.


## Revisión normativa y de control 2026-12-17.8

- Corrección de la base reguladora: entre 2026 y 2040 se comparan la fórmula transitoria reformada y la alternativa anterior de 300 bases / 350, eligiendo la más favorable. En 2041 se compara además 306/357; en 2042, 312/364; en 2043, 318/371; desde 2044 desaparece esa comparación alternativa. Fundamento: DT 4.ª.7 y DT 40.ª LGSS en la redacción del RDL 2/2023.
- Las lagunas se clasifican en el CSV: `no_obligation`, `missing_record` o `partial_obligation`. Un mes sin registro no se presume como un mes sin obligación. La herramienta sigue exigiendo que el importe legal integrado sea aportado y revisado; no lo calcula automáticamente.
- Se documenta la DT 41.ª LGSS: mientras se cumpla la condición legal de brecha de género, pueden integrarse los meses 49–60 al 100% y 61–84 al 80% de la base mínima para las personas incluidas en su ámbito (mujeres trabajadoras por cuenta ajena y determinados hombres que cumplen las condiciones del art. 60). No se automatiza: necesita confirmar ámbito personal, régimen y presupuesto legal.
- Se incorpora la fuente del RD 416/2026 (vigente desde el 28-08-2026). La opción porcentual de demora sigue calculándose con la LGSS; el pago único y la nueva opción mixta quedan expresamente fuera del motor y no se simulan.
- En jubilación anticipada voluntaria, si no existe cuantía mínima de referencia configurada para el ejercicio y situación familiar, se bloquean la conclusión de acceso y la cuantía. No se presenta como elegible un caso cuyo requisito económico no puede comprobarse.
- La prueba de jubilación anticipada involuntaria recuerda que la inscripción como demandante y las pruebas de la causa/indemnización son declaraciones del usuario, no una verificación documental del motor.
- La ruta catalana del simulador permanece como página independiente noindex y no forma parte del mapa catalán aprobado ni de alternates/sitemap hasta la revisión formal. Las auditorías aceptan exclusivamente esta excepción explícita y noindex.

Fuentes oficiales adicionales:
- LGSS, DT 4.ª.7, DT 40.ª y DT 41.ª: https://www.boe.es/buscar/act.php?id=BOE-A-2015-11724
- RDL 2/2023, reforma de las reglas transitorias: https://www.boe.es/eli/es/rdl/2023/03/16/2/con/20230317
- RD 416/2026, opción mixta de demora y jubilación flexible: https://www.boe.es/eli/es/rd/2026/05/27/416
- RDL 46/2026, topes y cuantías mínimas de 2027: https://www.boe.es/eli/es/rdl/2026/12/15/46


### Bloqueo de cuantía en meses con lagunas o cotización parcial

Esta versión distingue `no_obligation`, `missing_record` y `partial_obligation`, pero no integra automáticamente lagunas ni permite que una cifra manual introducida en `integrated_base` determine la pensión. Si existe cualquier mes con laguna, integración o cotización parcial, el cálculo de la base reguladora y la cuantía queda bloqueado. La razón es doble: la integración depende del régimen y de circunstancias personales y, en los años de comparación transitoria, puede afectar de forma distinta a cada fórmula. La herramienta conserva la orientación de acceso, explica el bloqueo y deriva el cálculo económico a revisión profesional.
