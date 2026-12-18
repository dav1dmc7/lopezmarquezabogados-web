# Jubilación Inteligente — Fase 1A: historial contributivo y procedencia de datos

**Fecha:** 17 de diciembre de 2026  
**Ámbito:** diagnóstico local del CSV mensual, cobertura del periodo de cálculo, clasificación de incidencias y trazabilidad de los factores IPC.  
**No es:** una certificación jurídica, una conexión con la TGSS/INSS/INE ni una implementación completa de la integración de lagunas o de la normalización de pluriactividad/pluriempleo.

## 1. Objetivo de esta entrega

Construir una capa previa de control de calidad para que el motor no trate un CSV como si fuera, por sí solo, una vida laboral oficial y completa. El usuario debe poder conocer qué meses están presentes, cuáles faltan, qué registros se repiten y qué datos necesitan contraste antes de interpretar una cuantía.

La capa es determinista y se ejecuta en el navegador. No introduce llamadas de red, no transmite bases, factores IPC, fecha de nacimiento ni el contenido del CSV a un servidor y no modifica las tablas de analítica.

## 2. Diagnóstico mensual

El nuevo módulo `public/retirement-history.js` exporta `inspectBaseHistory(history, retirementDate, referenceDate)` y revisa:

- formato y validez de cada mes (`YYYY-MM`);
- meses duplicados, sin sumarlos;
- meses ausentes de la ventana normativa calculada para el hecho causante;
- meses etiquetados `missing_record`, `no_obligation` y `partial_obligation`;
- bases cero sin clasificación y filas sin base ni explicación;
- meses que necesitan factor IPC y factores que faltan;
- factores aportados en el CSV pero aún no contrastados con una serie oficial versionada;
- meses del periodo de referencia o posteriores, que no se consideran cotización histórica cerrada;
- filas que están fuera de la ventana legal del cálculo;
- importes de integración manual que todavía no han sido validados jurídicamente.

La ventana se deriva de las reglas versionadas activas para el año del hecho causante; no se fija en un número universal de meses. Por ejemplo, el control incluye los 304 meses que requiere el esquema de base reguladora de 2026.

## 3. Tratamiento prudente de los factores IPC

El motor admite factores en el CSV para poder ejecutar una operación matemática, pero esta versión **no contiene una serie oficial INE verificada ni un mecanismo de contraste automático**. Por ello:

- cada factor introducido por el usuario queda registrado como `user-supplied-unverified`;
- el resultado monetario que se obtenga con esos factores se marca expresamente como provisional;
- el estado global no puede ser `calculated` mientras la procedencia oficial no esté verificada;
- la interfaz muestra una advertencia junto a la cuantía, en ES, CA y EN;
- no se inventan factores, no se extrapola una tasa anual de IPC como si fuera un índice mensual y no se presume que un CSV aportado por el usuario sea oficial.

La integración futura de una serie oficial deberá preservar los valores publicados, identificadores de serie, mes de referencia, fecha de descarga/publicación, metodología de cálculo del factor, hash/checksum del conjunto de datos y casos de prueba de regresión. Además, deberá validarse la correspondencia exacta con el artículo 209 LGSS y sus reglas transitorias.

## 4. Clasificación de incidencias

| Situación | Tratamiento de esta fase |
|---|---|
| Mes ausente del CSV | Se informa como falta documental; no se presume una laguna legal. |
| `missing_record` | Requiere consultar la fuente original; no se integra. |
| `no_obligation` | Se distingue de una falta documental; la integración depende de régimen, persona y periodo y no se automatiza. |
| `partial_obligation` | Se identifica; no se calcula la parte integrada. |
| Duplicidad mensual | Se señala; no se suman filas porque pueden ser duplicados o cotizaciones coincidentes. |
| Base cero sin clasificación | Se marca para revisión. |
| Factor IPC ausente | Se impide cerrar la base reguladora. |
| Factor IPC suministrado | Puede alimentar una estimación matemática, pero la cuantía se marca provisional. |
| Mes actual o posterior | Se señala como dato abierto/proyección, no como periodo histórico acreditado. |
| `integrated_base` manual | Se muestra como integración introducida, sin validar regla ni cuantía. |

## 5. Estados del cálculo

- **`calculated`:** reservado para una cuantía cuyo alcance, datos y parámetros esenciales estén verificados por el motor. Esta entrega no dispone de factores IPC oficiales versionados, de modo que no debe alcanzarse para una cuantía que dependa de factores aportados por el usuario.
- **`partial`:** la operación matemática puede producir una estimación, pero hay parámetros o datos pendientes de verificación independiente. La cuantía lleva una advertencia visible.
- **`review`:** no se han confirmado requisitos de acceso o existe una circunstancia que exige revisión antes de concluir.
- **`invalid`:** los datos o la modalidad no permiten ejecutar el cálculo.

La etiqueta de estado no representa una probabilidad estadística de acierto y no se convierte en un porcentaje de confianza.

## 6. Archivos de esta fase

- `public/retirement-history.js`: nuevo diagnóstico mensual.
- `public/retirement-engine.js`: procedencia IPC explícita, cuantía provisional y aviso de periodos abiertos/proyectados.
- `public/retirement-checker.js`: integración del diagnóstico y textos localizados.
- `src/components/RetirementChecker.astro`: panel accesible de incidencias y advertencia junto a una cuantía provisional.
- `scripts/audit-retirement-history.mjs`: pruebas del diagnóstico.
- `scripts/audit-retirement-engine.mjs`: aserciones del estado provisional.
- `scripts/audit-retirement-checker.mjs`: comprobaciones de integración y advertencia visible.

El instalador añade `audit-retirement-history.mjs` a la cadena `npm run audit` sin duplicar la entrada. No modifica la ruta, el mapa lingüístico, los gates de catalán ni las migraciones.

## 7. Fuentes jurídicas y estadísticas para la fase siguiente

1. **LGSS, artículo 209 y texto consolidado:** https://www.boe.es/buscar/act.php?id=BOE-A-2015-11724
2. **Real Decreto-ley 2/2023, de 16 de marzo:** https://www.boe.es/eli/es/rdl/2023/03/16/2/con
3. **INE — Índice de Precios de Consumo (IPC), datos y metodología:** https://www.ine.es/dyngs/INEbase/es/operacion.htm?c=Estadistica_C&cid=1254736176802&idp=1254735976607&menu=ultiDatos

El texto consolidado del BOE es informativo; la validación jurídica final debe comprobar las publicaciones oficiales y las disposiciones vigentes en la fecha del hecho causante. La mera disponibilidad de una serie IPC no demuestra por sí misma que el factor calculado sea correcto para el artículo 209.

## 8. Fuera de alcance explícito

Esta entrega no implementa todavía:

- descarga, firma, almacenamiento ni verificación automática de la serie oficial mensual de IPC;
- integración automática de lagunas generales, DT 41.ª o reglas específicas por régimen/persona;
- consolidación de pluriactividad/pluriempleo o determinación de bases concurrentes;
- validación contra informe de bases de cotización o vida laboral emitido por la TGSS;
- proyección completa de bases futuras por cambios de salario, jornada, empleo o convenio;
- comparación de escenarios, jubilación mixta demorada, jubilación activa, flexible o parcial;
- cálculo de Clases Pasivas, regímenes especiales o coordinación internacional.

No se debe afirmar que la herramienta calcula una pensión exacta ni que sustituye la resolución del INSS.

## 9. Pruebas ejecutadas en entorno aislado

Superadas en un repositorio de ensayo:

- `node --check` de motor, diagnóstico, controlador y auditorías;
- `audit-retirement-engine.mjs`;
- `audit-retirement-checker.mjs`;
- `audit-retirement-registry.mjs`;
- `audit-retirement-history.mjs`;
- `audit-ux.mjs`;
- `audit-360-current.mjs`;
- `audit-content-360.mjs`.

Las pruebas anteriores no sustituyen `npm run verify` en el repositorio local del despacho. Debe ejecutarse después de instalar el paquete.

## 10. Criterio de aceptación de Fase 1A

La fase se considera técnicamente integrada cuando el proyecto local supera `npm run verify`, el panel muestra diagnósticos en ES/CA/EN, una cuantía derivada de factores aportados se identifica como provisional, los datos se procesan en el navegador y la auditoría registra todas estas condiciones. Esto no significa que la base reguladora o los factores IPC estén jurídicamente certificados.
