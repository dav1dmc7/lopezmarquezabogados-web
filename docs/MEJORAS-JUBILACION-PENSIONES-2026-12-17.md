# Ampliación de jubilación y pensiones — 17 de diciembre de 2026

## Alcance incorporado

Se añade una línea de servicio de jubilación y pensiones dentro de Derecho Laboral y Seguridad Social, en español e inglés mediante páginas Astro y en catalán mediante el manifiesto de contenido localizado.

### Nuevas rutas

| Idioma | Página general | Jubilación anticipada | Reclamación de pensión |
|---|---|---|---|
| Español | `/laboral/jubilacion-pensiones` | `/laboral/jubilacion-anticipada` | `/laboral/reclamacion-pension` |
| Catalán | `/ca/dret-laboral/jubilacio-pensions` | `/ca/dret-laboral/jubilacio-anticipada` | `/ca/dret-laboral/reclamacions-pensions` |
| Inglés | `/en/employment/retirement-pensions` | `/en/employment/early-retirement` | `/en/employment/pension-claims` |

## Contenido jurídico contrastado

- Edad ordinaria y periodo mínimo de cotización, con referencias a 2026 y 2027.
- Base reguladora: para 2026 se explica la comparación entre el método previo de 300 bases dividido entre 350 y la fórmula transitoria que toma las 302 bases de mayor importe dentro de 304 meses y las divide entre 352,33, aplicando la más favorable conforme a la LGSS.
- Jubilación anticipada voluntaria: hasta dos años antes, 35 años de cotización efectiva y al menos dos dentro de los quince años inmediatamente anteriores (con las precisiones legales aplicables).
- Jubilación anticipada por cese no imputable a la voluntad de la persona trabajadora: hasta cuatro años antes, 33 años de cotización efectiva, al menos dos dentro de los quince años relevantes, inscripción como demandante durante seis meses y causa de extinción legalmente prevista.
- Modalidades demorada, activa, parcial y flexible.
- Coordinación de derechos de pensión por trabajos en varios países y fuentes europeas.
- Reclamación previa frente a resoluciones de prestaciones: la página advierte de comprobar el pie de recursos y la notificación concreta antes de calcular el plazo.

## Integración técnica

- Enlaces desde los hubs de Derecho Laboral español e inglés y desde el hub catalán.
- Breadcrumbs para páginas españolas e inglesas.
- Correspondencias de idioma en `localizedPathMap` y `catalanPathMap`.
- Las seis rutas españolas e inglesas se incorporan a `indexableRoutes` y por tanto al sitemap cuando se construye el sitio.
- Se actualizan las auditorías de cobertura catalana a 43 rutas y se amplían las comprobaciones de intención y requisitos de jubilación.

## Publicación catalana

Las 43 rutas catalanas están presentes en el manifiesto y cubiertas por auditorías. **No se ha abierto el flag `PUBLIC_CATALAN_RELEASE_ENABLED` ni se han alterado las aprobaciones del manifiesto `docs/release-approval.json`.** La versión catalana permanece `noindex` hasta que exista la validación profesional formal que exige el propio mecanismo de lanzamiento.

## Fuentes oficiales incluidas en las páginas

- Seguridad Social: edad y requisitos de jubilación.
- Seguridad Social: cuantía y base reguladora.
- Seguridad Social: jubilación anticipada voluntaria e involuntaria.
- BOE: texto consolidado de la Ley General de la Seguridad Social.
- BOE: Ley reguladora de la jurisdicción social.
- Comisión Europea: coordinación de pensiones entre países.

## Comprobaciones

Ejecutadas en el entorno de revisión:

- JSON del manifiesto catalán válido.
- `node --check` de scripts de auditoría modificados.
- Auditorías de calidad, lanzamiento, internacionalización, intención, UX, contenido 360, accesibilidad, analítica y catalán: 0 errores y 0 advertencias.
- Cobertura catalana: 43/43; correspondencia de rutas: 43/43.

No se pudo repetir `npm run verify` completo en el entorno de revisión porque el ZIP no incluye `node_modules` ni el archivo generado `worker-configuration.d.ts`, el entorno disponible utiliza Node 22.16.0 y el proyecto exige Node >=22.23.4, y no había conectividad para instalar esa versión/dependencias. La última verificación integral realizada por el usuario antes de esta ampliación había pasado con Node 22.23.4. Debe repetirse `npm run verify` en el Mac con la versión de Node del proyecto antes de integrar o desplegar estos cambios.

No se ha realizado ningún despliegue, migración ni acceso a D1.
