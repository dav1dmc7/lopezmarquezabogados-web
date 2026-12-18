# Fase 1C — Integración conservadora de lagunas de cotización

**Fecha de referencia:** 17 de diciembre de 2026  
**Versión del motor:** 2026-12-17.10  
**Estado:** módulo parcial, deliberadamente limitado; no equivale a una certificación jurídica ni a una cuantía reconocida por el INSS.

## Qué hace

- Distingue `no_obligation` (mes completo sin obligación), `missing_record` (dato documental no disponible), `partial_obligation` (obligación solo durante parte del mes), importe integrado manual y base sin clasificación.
- Para el Régimen General ordinario, permite un **escenario conservador provisional** únicamente cuando hay hasta 48 meses completos declarados sin obligación dentro de cada ventana de fórmula y cada año está cubierto por la referencia anual validada.
- Usa la columna de menor base mensual mínima por año que publica la Guía de la Muestra Continua de Vidas Laborales de la Seguridad Social para el Régimen General (1994–2026). Es un suelo anual orientativo; no es la base exacta del grupo de cotización, jornada, mes ni de la persona.
- Actualiza ese suelo por el factor IPC cuando existe factor oficial INE; si el factor procede del CSV es un dato no verificado y el resultado permanece provisional.
- Si hay más de 48 meses en alguna ventana, mes parcial, registro ausente, integración manual, un régimen distinto, año sin dato o referencia inválida, bloquea la cuantía y explica la razón.
- Mantiene las comparaciones de fórmula separadas: cada ventana normativa cuenta e integra sus propios meses; la fórmula elegida es la más favorable de las comparables y su desglose conserva los meses realmente seleccionados.

## Qué no hace

- No decide la elegibilidad individual para la disposición transitoria 41.ª ni aplica automáticamente sus meses 49–84. Exige una valoración específica de las condiciones personales, del hecho causante y del criterio administrativo/judicial aplicable.
- No aplica la regla general del artículo 209.1.b a RETA. El artículo 322 contempla un régimen propio y condiciones específicas; no está automatizado aquí.
- No integra meses parciales, contratos a tiempo parcial, fijos-discontinuos, sistemas especiales, agricultura, mar, empleados de hogar, convenios especiales ni clases pasivas.
- No completa registros que faltan ni suma bases coincidentes de distintos CCC o regímenes.
- No valida documentalmente vida laboral, bases, grupo, jornada, causa de cese ni datos personales.

## Referencia anual utilizada

La Guía MCVL de septiembre de 2025 publica, para cada año de 1994 a 2026, la menor base mínima mensual de contingencias comunes del Régimen General y la mayor base máxima. La propia guía indica que los mínimos y máximos dependen del régimen, grupo y jornada, y presenta la tabla como orientación. Por eso esta implementación usa el valor inferior solo como suelo conservador y fuerza `status: partial` en la simulación económica.

Fuente principal: [Guía MCVL — Seguridad Social](https://www.seg-social.es/wps/wcm/connect/wss/320b09c6-dc33-42be-b532-08880e618742/MCVLGuia20180725.pdf?MOD=AJPERES), especialmente la descripción de las bases y la tabla del Régimen General, páginas impresas 98–100.  
Fuente jurídica: [LGSS consolidada en el BOE](https://www.boe.es/buscar/act.php?id=BOE-A-2015-11724), artículos 209 y 322 y disposición transitoria 41.ª.  
Resumen INSS: [Cálculo de la pensión de jubilación](https://www.seg-social.es/wps/portal/wss/internet/Trabajadores/PrestacionesPensionesTrabajadores/10963/28393/28396/28475?changeLanguage=es).

## Pruebas

`node scripts/audit-retirement-gaps.mjs` comprueba la integridad del dataset, los límites de 1/48/49 meses, exclusión de RETA y regímenes mixtos, clasificaciones, ventanas alternativas y la condición provisional del resultado. `audit-retirement-history.mjs` comprueba el diagnóstico. Ambas forman parte de `npm run audit` mediante el registro incremental.

## Privacidad y despliegue

La tabla es pública y estática. Se descarga por GET desde el mismo origen, igual que la instantánea IPC. El CSV, las bases personales y las circunstancias individuales permanecen en el navegador. El instalador no realiza commit, push, migraciones, llamadas Cloudflare ni despliegues. El catalán conserva su `noindex` y no se abre ningún gate.
