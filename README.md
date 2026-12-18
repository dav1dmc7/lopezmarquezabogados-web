# López Márquez Abogados — Web 2026

Sitio corporativo de López Márquez Abogados construido con Astro y preparado para Cloudflare Workers.

## Objetivos

- Arquitectura orientada a intención de búsqueda.
- SEO técnico y datos estructurados.
- Accesibilidad y rendimiento.
- Conversión directa a WhatsApp, teléfono y formulario.
- Contenido jurídico revisable con fuentes oficiales.
- Redirecciones de URLs legacy.
- Despliegue reproducible en Cloudflare Workers.

## Desarrollo y verificación

```bash
npm install
npm run verify
npm run dev
```

`npm run verify` ejecuta `astro check`, las auditorías técnicas y el build de producción. Antes de dar una versión por lista para publicar, ejecutar también `npm run audit:release-readiness`; ese control exige las revisiones jurídicas y de privacidad, la confirmación del alcance real de servicios, las traducciones profesionales al catalán y la prueba integral del contacto en staging.

GitHub Actions ejecuta la verificación técnica y el preflight en trabajos separados. El comando local de despliegue es `npm run deploy`: primero completa la verificación, después exige el preflight y solo entonces ejecuta Wrangler.

La configuración de Cloudflare Workers Builds es independiente y no se modifica desde este repositorio. Antes de publicar, verificar que Cloudflare use `npm run deploy` como comando de despliegue; de lo contrario podría existir una ruta de publicación que omita el preflight.

Node: ver `.nvmrc`.

## Producción

El sitio público sirve la versión actual desde Cloudflare. El código anterior se conserva únicamente como copia local en el Mac y en el GitHub personal; no debe seguir publicado en Netlify ni aparecer en Google.

Flujo objetivo:

`GitHub → comprobación técnica y preflight aprobado → Cloudflare Workers Builds → deploy`

No se debe desplegar mientras `npm run audit:release-readiness` indique `BLOCKED`. El estado de la configuración de publicación de Cloudflare no está comprobado.

## Estrategia de negocio

El mapa interno de prácticas rentables está en `docs/strategy/revenue-areas-2026.md`. No debe publicarse como contenido comercial sin validación profesional.


## Captación y staging (diciembre de 2026)

La fase actual mantiene solo español e inglés. El catalán está expresamente aplazado. La rama real de producción es `main`. El entorno separado está definido en `wrangler.staging.jsonc` y utiliza la D1 de staging de la UE, sin copiar datos de clientes y sin enviar correo. Consultar `docs/ANALYTICS-GRATIS-SETUP.md` y `docs/CONTACT-BACKEND-SETUP.md`.

Requiere Node 22.23.4 o superior (`.nvmrc`).
