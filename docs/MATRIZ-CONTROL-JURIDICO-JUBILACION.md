# MATRIZ DE CONTROL JURÍDICO — JUBILACIÓN INTELIGENTE

**Corte de revisión documental:** 17/12/2026  
**Motor existente:** `RETIREMENT_RULES` versión `2026-12-17.8`  
**Ámbito actual:** Régimen General contributivo y escenarios expresamente parametrizados.  
**Aviso:** matriz de control de desarrollo; no es dictamen ni certificación jurídica.

## 1. Estado de módulos según el código revisado

| Módulo | Estado | Qué hace el código actual | Lo que no debe afirmarse |
|---|---|---|---|
| Edad ordinaria | Implementado con alcance general | Umbrales 2026 y 2027+, meses de edad | No cubre todas las edades especiales ni toda legislación anterior |
| Anticipada voluntaria | Parcial | Carencia, anticipación, tabla y control mínimo configurado | No autentica bases, situación familiar ni documentación |
| Anticipada involuntaria | Parcial | Causas tasadas, meses, inscripción declarada y tabla de coeficientes | No verifica carta de despido, indemnización, demanda ni inscripción |
| Servicio militar/sustitutoria/servicio social | Implementado para acceso | Máximo legal como crédito para carencia de anticipada | No aumenta porcentaje ni tramo de coeficientes |
| Porcentaje por cotización | Implementado en regla general | Tabla de 2026 y desde 2027 | No sustituye reglas de regímenes o periodos especiales |
| Base reguladora | Parcial | Fórmula transitoria por año y comparación de alternativa | No certifica bases ni factores IPC aportados |
| IPC | Parcial | Multiplica por factores declarados en CSV | No descarga ni verifica oficialmente la serie IPC |
| Lagunas | Bloqueado para cuantía | Diferencia `no_obligation`, `missing_record`, `partial_obligation`; bloquea importe | No integra automáticamente lagunas |
| Demora porcentual | Parcial | Porcentaje por años completos y fracción aplicable según regla configurada | No calcula pago único ni modalidad mixta |
| Topes y mínimos | Parcial | Valores configurados para 2026 y 2027 | No completa años futuros ni todos los complementos y rentas |
| Mínimo económico anticipada voluntaria | Parcial | Requiere parámetro de referencia para ejercicio/situación | No resuelve todos los requisitos individuales si falta dato oficial |
| Activa, flexible y parcial | No implementado | Se declara fuera de alcance | No mostrar orientación de elegibilidad como si estuviese calculada |
| Complementos a mínimos / brecha de género | No implementado | No se suman automáticamente | Un parámetro anual no equivale a un módulo de derecho |
| Regímenes especiales, RETA, internacional, Clases Pasivas | Fuera de alcance de cuantía | Detecta/advierte supuestos especiales | No dar una pensión completa basada en el módulo general |
| Informe | Parcial | Informe estructurado en pantalla e imprimir/guardar desde navegador | No llamarlo todavía PDF jurídico detallado independiente |
| Comparador multi-escenario | No implementado | Un escenario por envío; guardar informes para comparar manualmente | No afirmar comparación automática acumulada |
| Privacidad | Implementación local prevista y auditada en código | Datos/CSV tratados por la lógica de navegador | Hace falta prueba real de red/terceros en staging |

## 2. Reglas y puntos normativos críticos

### Edad ordinaria

La edad depende del año del hecho causante y de los meses cotizados conforme al calendario transitorio de la LGSS. El motor contiene para 2026 el umbral de 38 años y 3 meses y para 2027 en adelante 38 años y 6 meses. Debe existir una prueba de frontera inmediatamente por debajo y justo en el umbral de cada año.

### Anticipada involuntaria — LGSS art. 207

Controlar por separado edad máxima de anticipación, carencia, inscripción como demandante durante el periodo legal y causas de extinción. Las exigencias de acreditación de indemnización o demanda judicial no se aplican indiscriminadamente a todas las causas: deben vincularse a los supuestos concretos del artículo. La herramienta solo recibe declaraciones; el informe debe indicar que no se ha autenticado la prueba.

### Anticipada voluntaria — LGSS art. 208

Controlar edad máxima de anticipación, carencia y que la pensión resultante supere la cuantía mínima que corresponda a la persona según su situación familiar a la edad legal de referencia. Sin el parámetro anual oficial y la información necesaria, bloquear la conclusión económica; no asumir que el requisito está cumplido.

### Base reguladora — LGSS art. 209, DT 40 y DT 4.ª.7

El calendario debe ser sensible al hecho causante:

- 2026–2040: comparar la fórmula transitoria reformada aplicable al ejercicio con la alternativa anterior de 300 bases / 350 y seleccionar la más favorable.
- 2041: alternativa 306 / 357.
- 2042: alternativa 312 / 364.
- 2043: alternativa 318 / 371.
- Desde 2044: ya no se aplica esa comparación alternativa; se utiliza la fórmula reformada.
- La fórmula reformada progresa entre 2026 y 2037; desde 2037 alcanza 324 bases seleccionadas dentro de 348 meses, con divisor 378.
- Los últimos 24 meses se consideran nominalmente; las bases anteriores requieren la actualización legal por IPC.

No introducir una única fórmula universal para todos los ejercicios. Cada calendario debe tener pruebas que acrediten bases seleccionadas, ventana, divisor, fórmula alternativa y ganador.

### Lagunas — LGSS art. 209 y DT 41

La regla general del Régimen General y sus excepciones deben ser módulos diferenciados. La DT 41 no es una mejora universal para cualquier persona: su aplicación depende de su ámbito personal, régimen y presupuesto legal relativo a la brecha de género; comprende a las mujeres incluidas en la norma y puede extenderse a hombres que cumplan las condiciones específicas del art. 60. La regla de meses 49–60 al 100 % y 61–84 al 80 % solo se aplicará cuando el motor pueda comprobar todos esos presupuestos. No inferir el derecho por sexo o número de hijos aislado.

Un mes ausente de CSV no puede tratarse como laguna. Se debe distinguir: falta de registro, ausencia de obligación, obligación parcial y periodo cuya integración se ha documentado. La versión actual bloquea la cuantía cuando existe cualquiera de estas situaciones; mantener el bloqueo hasta que cada método de integración esté validado por régimen y fórmula comparada.

### Porcentaje y demora — LGSS art. 210

El porcentaje ordinario es temporal: debe seguir la escala vigente para el hecho causante. La opción de demora porcentual es solo una de las alternativas. No debe inferirse que un resultado calculado con incremento porcentual también representa la opción de pago único o mixta.

### RD 416/2026 — incentivos y jubilación flexible

El RD 416/2026 entra en vigor el 28/08/2026 y modifica el régimen de opción mixta de demora y la jubilación flexible. Son reglas independientes. Antes de programarlas hay que transcribir y probar sus condiciones exactas, fecha del hecho causante, bandas de demora, combinación de porcentaje y pago único, ámbito personal y exclusiones.

En jubilación flexible debe comprobarse la nueva estructura de jornada parcial (33 %–80 %) y las condiciones particulares para trabajo por cuenta propia, incluidas las exigencias temporales y las reglas de compatibilidad. No modelar el porcentaje compatible como simple regla lineal sin incorporar las excepciones legales.

### Parámetros 2027 — RDL 46/2026

El motor contiene importes de 2027 publicados el 16/12/2026, pero los parámetros anuales deben estar completos, revisados y versionados antes de producir cantidades para una modalidad. No extrapolar 2027 a 2028 ni a años posteriores. La tabla de máximos/mínimos no sustituye un cálculo de complementos ni la comprobación de ingresos, residencia, concurrencia de pensiones y demás condiciones.

## 3. Fuentes primarias que gobiernan la revisión

1. **LGSS, Real Decreto Legislativo 8/2015**, texto consolidado: https://www.boe.es/buscar/act.php?id=BOE-A-2015-11724
2. **Real Decreto-ley 2/2023**, reforma y disposiciones transitorias de la base reguladora: https://www.boe.es/eli/es/rdl/2023/03/16/2/con/20230317
3. **Real Decreto 416/2026**, modificación de incentivos de demora y jubilación flexible: https://www.boe.es/eli/es/rd/2026/05/27/416
4. **Real Decreto-ley 46/2026**, revalorización y parámetros 2027: https://www.boe.es/eli/es/rdl/2026/12/15/46
5. **Seguridad Social — edad y requisitos:** https://www.seg-social.es/wps/portal/wss/internet/Trabajadores/PrestacionesPensionesTrabajadores/10963/28393/28396/28472/177422
6. **Seguridad Social — cuantía y base reguladora:** https://www.seg-social.es/wps/portal/wss/internet/Trabajadores/PrestacionesPensionesTrabajadores/10963/28393/28396/28475?changeLanguage=es
7. **Comisión Europea — coordinación de pensiones:** https://employment-social-affairs.ec.europa.eu/policies-and-activities/moving-working-europe/eu-social-security-coordination/what-are-your-rights/pensions_en

El texto consolidado del BOE facilita consulta, pero cada revisión jurídica debe comprobar las publicaciones oficiales originales y modificaciones con entrada en vigor relevante.

## 4. Prohibiciones de producto mientras sigan los estados actuales

- No presentar la cuantía como oficial, garantizada o equivalente a una resolución del INSS.
- No integrar lagunas de forma genérica ni aceptar importes manuales sin trazabilidad.
- No mostrar cálculo económico si faltan bases, IPC, parámetros anuales o revisión del incremento de bases recientes cuando sea exigible.
- No mostrar como elegible una anticipada voluntaria si no se ha comprobado el requisito económico.
- No aplicar reglas de 2026 o 2027 a hechos causantes futuros sin revisar vigencia.
- No presentar un módulo parcial/fuera de alcance como si el sistema lo resolviera.
- No afirmar que los documentos aportados están verificados si el sistema solo recoge una casilla de confirmación.
