# ESPECIFICACIÓN MAESTRA — LÓPEZ MÁRQUEZ · JUBILACIÓN INTELIGENTE

**Versión:** 1.0  
**Fecha de aprobación del documento:** 17 de diciembre de 2026  
**Producto:** López Márquez Abogados  
**Lema de producto:** Calcula. Compara. Planifica. Decide.  
**Estado:** Especificación rectora de desarrollo; no equivale a aprobación jurídica ni autorización de publicación.

## 1. Visión y objetivo

Construir una herramienta jurídica y matemática de análisis, cálculo y planificación de jubilación en España. No será una calculadora convencional ni un formulario de captación. Debe ayudar a la persona a entender qué modalidades podrían ser relevantes, qué datos determinan el resultado, cómo cambian las alternativas según la fecha y qué extremos requieren comprobación documental o jurídica.

El producto debe demostrar conocimiento mediante cálculos reproducibles, explicaciones comprensibles, fuentes oficiales, límites visibles y ausencia de falsas certezas. La utilidad gratuita no estará condicionada a facilitar el correo o contratar.

## 2. Principios no negociables

1. **Determinismo jurídico y matemático.** Ningún modelo generativo decide si una persona reúne requisitos, selecciona una fórmula o calcula una cuantía.
2. **Reglas temporales.** Cada regla se selecciona atendiendo a la fecha del hecho causante y sus disposiciones transitorias, no solo al año actual.
3. **Trazabilidad.** Cada resultado debe identificar versión del motor, versión del conjunto normativo, norma, artículo/disposición, vigencia, datos usados, hipótesis y limitaciones.
4. **No inventar.** No se inventan bases, índices IPC, mínimos, máximos, periodos cotizados, lagunas ni documentación.
5. **Bloqueo granular.** La falta de datos bloquea el módulo afectado, no necesariamente el informe completo. Una modalidad calculable puede mostrarse aunque otra quede pendiente, siempre que no haya dependencia jurídica entre ambas.
6. **Estados honestos.** Usar `calculable`, `calculable-con-reservas`, `revision-necesaria`, `bloqueado-por-datos` y `fuera-de-alcance`. No generar porcentajes de confianza sin fundamento estadístico validado.
7. **Privacidad por diseño.** Vida laboral, bases, fecha de nacimiento y circunstancias se procesan localmente siempre que sea posible. No se envían a analítica, telemetría ni servidores. Cualquier futura transmisión requiere finalidad, base jurídica, minimización, información y autorización separadas.
8. **Captación ética.** Resultado gratuito sin contacto obligatorio. La revisión profesional es voluntaria, contextual y no alarmista.
9. **Multilingüe real.** Español, catalán e inglés con revisión terminológica y jurídica específica. La ruta catalana sigue noindex y bajo el gate global hasta la aprobación profesional correspondiente.
10. **Reproducibilidad.** Misma entrada, misma versión de reglas y mismas fuentes producen el mismo resultado.

## 3. Arquitectura funcional

El sistema se separará en capas con contratos explícitos:

### 3.1 Captura y validación

- Perfil de la persona y régimen declarado.
- Fecha de nacimiento, fecha de referencia y fecha objetivo.
- Situación de alta/asimilada, empleo y tipo de cese cuando sea relevante.
- Historial de periodos cotizados y bases mensuales.
- Circunstancias especiales estrictamente necesarias para el módulo solicitado.
- Importación local de CSV en formato documentado; posteriormente, adaptadores para informes descargados de fuentes oficiales, sin enviar los archivos fuera del navegador.

Cada dato deberá distinguir `declarado`, `aportado-documentalmente`, `verificado-externamente` y `proyectado`. Una proyección futura nunca se presentará como cotización acreditada.

### 3.2 Normalización del historial

Normalizar meses y periodos sin borrar el dato original. Detectar duplicados, solapamientos, huecos, meses sin obligación de cotizar, obligación parcial, bases no válidas, topes, cambios de régimen y periodos coincidentes. Distinguir siempre un registro ausente de un mes sin obligación de cotizar: son hechos distintos.

### 3.3 Parámetros oficiales

Crear conjuntos anuales/versionados para bases mínimas y máximas, pensión máxima, cuantías mínimas por situación, índices IPC, topes y demás magnitudes económicas. Cada valor tendrá fuente, publicación, fecha de vigencia, unidad, reglas de redondeo y prueba. No rellenar ejercicios futuros por extrapolación.

### 3.4 Registro de reglas jurídicas

El registro maestro debe contener como mínimo:

- ID estable y descripción de la regla.
- Jurisdicción, régimen y modalidad afectada.
- Norma, artículo, disposición y enlace a publicación oficial.
- Fecha de aprobación/publicación, entrada en vigor y fin de vigencia si existe.
- Fecha del hecho causante para la que es aplicable.
- Estado de implementación: implementada, parcial, bloqueada, no implementada o fuera de alcance.
- Datos de entrada, parámetros y módulos de cálculo afectados.
- Pruebas que la cubren y casos frontera.
- Limitaciones conocidas, responsable y fecha de revisión profesional.

`public/retirement-rule-registry.js` inicia este registro de trazabilidad. Es metadato de control; no reemplaza `retirement-rules.js` ni contiene una certificación profesional.

### 3.5 Motor de cálculo

Módulos independientes:

1. edad legal y fecha ordinaria;
2. carencia general y específica;
3. anticipada voluntaria;
4. anticipada involuntaria;
5. base reguladora y fórmulas alternativas;
6. IPC y periodos computables;
7. integración de lagunas;
8. porcentaje por cotización;
9. coeficientes reductores;
10. incentivos por demora (porcentaje, pago único y mixta);
11. topes y límites;
12. complementos;
13. compatibilidad trabajo-pensión;
14. comparación de escenarios.

Los módulos deben devolver resultados estructurados con estado, razones, referencias normativas, parámetros, desglose matemático y advertencias; no devolver solo una cifra.

### 3.6 Diagnóstico y explicación

El motor podrá señalar anomalías de datos y cuestiones jurídicas. Debe distinguir `anomalía-de-formato`, `inconsistencia-de-fechas`, `posible-periodo-no-incluido` y `cuestión-jurídica-a-revisar`. Una anomalía no equivale por sí sola a una infracción ni a un derecho reconocido.

### 3.7 Escenarios

Comparar varias fechas y modalidades con el mismo historial y reglas coherentes. Para cada alternativa: acceso, fecha, base, porcentaje, reducción/incentivo, pensión mensual/anual si está completamente calculable, hipótesis y límites. La comparación acumulada debe explicitar horizonte temporal, inflación y tratamiento fiscal si se incorpora; no presentar una cifra acumulada sin esas hipótesis.

### 3.8 Informe

Informe imprimible y descargable con:

- resumen y estado de cada módulo;
- datos suministrados y origen declarado;
- periodos y bases considerados, excluidos o pendientes;
- fórmula seleccionada y comparación con alternativas;
- IPC aplicado y procedencia;
- porcentaje, coeficientes, topes e incentivos;
- explicaciones comprensibles y operaciones reproducibles;
- normativa y versión del motor;
- advertencias, hipótesis, exclusiones y documentación pendiente.

El informe no será una resolución del INSS ni un dictamen jurídico del despacho. Debe poder regenerarse exactamente con el mismo conjunto de datos y versiones.

## 4. Cobertura funcional objetivo

| Dominio | Funcionalidad objetivo | Condición de entrada en producción |
|---|---|---|
| Ordinaria | Edad, carencia, fecha y cuantía contributiva | Reglas generales, transiciones y datos completos probados |
| Anticipada voluntaria | Acceso, mínimo económico y coeficientes mensuales | Art. 208, parámetros anuales y límites personales comprobados |
| Anticipada involuntaria | Causas legales, evidencias, carencia y coeficientes | Art. 207 y pruebas documentales/causa por causa |
| Demorada | Porcentaje, pago único y opción mixta | Art. 210 y RD 371/2023 actualizado por RD 416/2026 |
| Lagunas | Reglas generales y excepciones personales/por régimen | Clasificación completa y reglas de integración implementadas |
| Complementos | Mínimos y brecha de género | Requisitos personales, rentas, residencia, concurrencias y valores anuales |
| Activa/flexible/parcial | Compatibilidades y cotización | Reglas vigentes y exclusiones implementadas por separado |
| Discapacidad/penosidad | Anticipación y coeficientes específicos | Normativa y pruebas específicas por supuesto |
| Regímenes | General, RETA, agrario, mar, hogar, clases pasivas y otros | Módulos individuales, sin reutilizar fórmulas sin validación |
| Internacional | UE/EEE/Suiza y convenios bilaterales | Agregación, prorrata y derechos por país comprobados |

## 5. Experiencia de usuario

La herramienta será progresiva, con preguntas condicionales para no pedir información innecesaria. Permitirá guardar localmente y borrar la sesión. Los campos sensibles deben indicar por qué se solicitan. Los errores se explicarán en el idioma seleccionado.

El usuario verá primero una orientación de acceso; después, solo cuando sea defendible, la estimación económica. El resultado estará desglosado y no forzará una consulta. La llamada a la acción invitará a revisar documentación o resolver una cuestión concreta, sin condicionar el acceso al informe.

## 6. Idiomas, búsqueda y publicación

- ES: `/laboral/simulador-jubilacion`.
- EN: `/en/employment/retirement-checker`.
- CA: `/ca/dret-laboral/simulador-jubilacio`.

Las rutas deben conservar canonical, hreflang, mapas recíprocos, metadatos y datos estructurados coherentes. La ruta catalana puede construirse y probarse en staging con noindex; no se retirará el gate ni se incorporará a index/sitemap hasta revisión lingüística/jurídica y autorización de lanzamiento.

## 7. Seguridad y privacidad

- No subir bases ni identificadores a endpoints de analítica o captación.
- No guardar automáticamente los archivos ni datos personales en localStorage sin diseño y consentimiento explícito; preferir memoria de sesión y descarga voluntaria.
- No incorporar contenido de CSV a errores, logs, URLs, parámetros de analítica ni eventos.
- Realizar prueba de red real en navegador/staging y revisión de scripts de terceros.
- Descargar/eliminar datos debe funcionar sin servidor.
- El formulario de consulta será independiente del cálculo y describirá qué datos mínimos debe enviar la persona; evitar solicitar documentación sensible innecesaria en el primer contacto.

## 8. Roadmap y entregables

### Fase 0 — Gobierno y trazabilidad (entrega inicial)

- Esta especificación maestra.
- Matriz jurídica con estado real de implementación.
- Registro inicial de 19 reglas y auditoría del registro.
- Mejoras de auditorías para reconocer la CTA localizada del componente de resultados.

### Fase 1 — Núcleo contributivo verificable

- Modelo canónico del historial mensual y origen/proveniencia de cada dato.
- Motor de base reguladora por ejercicio y comparación de fórmulas.
- IPC versionado y oficial, con controles de cobertura.
- Integración de lagunas por régimen y condición personal, incluida la DT 41 únicamente dentro de su ámbito legal.
- Porcentaje, topes, mínimos y pruebas del requisito económico de anticipada voluntaria.
- Pruebas de referencia independientes y documentación de redondeos.

### Fase 2 — Planificación y escenarios

- Comparador simultáneo ordinaria/anticipada/demorada.
- Fecha ordinaria verificable y comparación mensual/anual.
- Incentivos de demora: porcentaje, pago único y modalidad mixta conforme a vigencia.
- Comparación económica acumulada con hipótesis declaradas.

### Fase 3 — Compatibilidades y casos especiales

- Activa, flexible y parcial en módulos independientes.
- Discapacidad y actividades con coeficientes.
- Regímenes y carreras mixtas, con coordinación de periodos.

### Fase 4 — Diagnóstico documental e informe

- Análisis local de documentos/CSV y anomalías.
- Informe estructurado y PDF descargable.
- Reproducibilidad con versión de motor y parámetros.

### Fase 5 — UX, idiomas y captación ética

- Revisión profesional de textos ES/CA/EN.
- Accesibilidad WCAG, móvil y usabilidad.
- CTA contextual y voluntaria; resultado gratuito sin registro.
- SEO técnico y descubribilidad para buscadores y sistemas de IA, sin contenido inflado ni afirmaciones de precisión no acreditadas.

## 9. Criterio de aceptación y release gate

No se publicará una modalidad por el mero hecho de compilar. Cada módulo debe cumplir todos los puntos aplicables:

1. norma y vigencia revisadas;
2. datos requeridos definidos;
3. algoritmo y redondeos documentados;
4. casos de referencia calculados independientemente;
5. pruebas unitarias, integración, límites y regresión;
6. estado y limitaciones mostrados;
7. auditoría de privacidad y prueba de red;
8. interfaz ES/CA/EN validada cuando se anuncie disponible;
9. QA de accesibilidad y móvil;
10. aprobación jurídica profesional del despacho;
11. build, staging y pruebas controladas;
12. autorización explícita de publicación.

Las pruebas deben cubrir un conjunto amplio de casos parametrizados; objetivo inicial: al menos 250 escenarios automatizados entre datos normales, límites, transiciones, cambios de régimen y combinaciones especiales antes de considerar maduro el núcleo contributivo. El número no sustituye la calidad de los vectores ni su revisión independiente.

## 10. Autoridad de la especificación

Esta versión gobierna las decisiones futuras del simulador. Cualquier cambio de alcance, fórmula o mensaje visible debe actualizar esta especificación, la matriz jurídica, el registro de reglas y los tests. Ningún parche debe rebajar un control, eliminar un gate o convertir una regla parcial en implementada sin evidencias.
