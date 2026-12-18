# Captación, analítica y panel privado — operación

## Alcance de esta entrega

Esta fase publica únicamente los idiomas español e inglés. La versión catalana permanece aplazada y sus borradores internos no se incorporan al sitemap ni a las rutas públicas.

La medición propia solo empieza después de que la persona acepte la analítica opcional. Rechazarla no afecta a la navegación, al formulario ni a las herramientas jurídicas.

## Qué se mide

- Visitantes y sesiones con consentimiento.
- Páginas vistas, páginas de entrada, categorías de contenido y recorridos entre páginas dentro de una misma sesión.
- Hostname de referencia (no URL completa ni parámetros).
- Clics en teléfono, WhatsApp, email y CTA.
- Inicio de formulario, intentos de envío, errores y confirmaciones observadas.
- Uso de calculadora, orientador de extranjería y autoevaluación de empresas.
- Consultas recibidas en D1, separadas por especialidad e idioma.
- Estado comercial manual: nueva, en revisión, cualificada, propuesta enviada, cliente, no aceptada, derivada o spam.

Las métricas web son parciales porque dependen del consentimiento. El recuento de consultas de D1 procede del formulario y no depende del consentimiento de analítica.

## Qué no se envía a la analítica

El esquema `analytics_events` no tiene columnas para nombre, email, teléfono, texto del mensaje, documentos, dirección IP, user-agent, URL de referencia completa ni cadena de consulta. Los identificadores de visitante y sesión son aleatorios y se generan solo después del consentimiento. Las rutas se normalizan y se excluyen el panel privado y las API.

Los datos identificativos de las consultas permanecen en la tabla `consultations` de D1. Solo se muestran en el panel privado tras la verificación de Cloudflare Access y la validación adicional del JWT dentro del Worker.

## Consentimiento y conservación

- La cookie `lm_consent` recuerda la decisión durante 180 días.
- El identificador de visitante se renueva como máximo cada 90 días; la sesión se renueva tras 30 minutos de inactividad.
- El Worker elimina automáticamente eventos analíticos con más de 90 días, mediante cron diario.
- No existe borrado automático de consultas ni de clientes.
- La eliminación manual desde el panel solo se permite para consultas cerradas como no aceptadas, derivadas o spam, con confirmación exacta de su referencia.
- Las consultas contratadas no pueden eliminarse desde este control.

El plazo máximo de conservación de consultas no aceptadas, así como la política de archivo de clientes y expedientes, debe decidirlo y aprobarlo el responsable del tratamiento. No se ha inventado un plazo ni se ha automatizado el borrado de consultas.

## Panel privado

URL: `/gestion-captacion`

Cloudflare Access limita la aplicación a `itciardavid@gmail.com` mediante One-time PIN. El Worker comprueba además la firma RS256 del JWT, el emisor, la audiencia, la expiración y el email autorizado. Los cambios de pipeline exigen POST same-origin. El panel no se incluye en el sitemap, está marcado `noindex` y `robots.txt` lo excluye.

La sesión de Cloudflare Access dura 24 horas. Si el panel devuelve acceso restringido, vuelve a iniciar sesión desde la página protegida.

## D1 y despliegue de staging

La base de staging es `lopezmarquez-consultas-staging`, con jurisdicción UE y sin datos reales. La migración `0004_analytics_and_pipeline.sql` crea las tablas de analítica y pipeline y da de alta las consultas existentes como `new` cuando se ejecute en producción. La migración `0005_allow_catalan_analytics_locale.sql` amplía el esquema de analítica para aceptar `es`, `en` y `ca`, conservando los eventos ya guardados y recreando sus cinco índices. Debe aplicarse primero en staging. No ejecutar en producción hasta comprobar el estado de la migración 0004 y autorizar expresamente la actualización del esquema.

En staging, `STAGING_MODE=true` suprime todos los emails y Turnstile usa las claves oficiales de prueba. El smoke test genera identidades de prueba `@example.invalid`, valida los tres formularios y escribe un evento analítico catalán con consentimiento; después elimina las consultas sintéticas, su pipeline/historial y el evento de analítica. No debe apuntarse nunca al Worker de producción.

```bash
# Node exacto indicado por .nvmrc
nvm install 22.23.4
nvm use 22.23.4

npm ci
npm run verify
npm run db:migrate:staging
npm run build:staging
npm run deploy:staging
```

Una vez desplegado, sustituye la URL por la URL `*.workers.dev` devuelta por Wrangler:

```bash
STAGING_CONTACT_URL="https://NOMBRE-STAGING.ACCOUNT.workers.dev/api/contact" npm run smoke:staging
```

El smoke test no envía emails reales. Comprueba el token de prueba, el alta en D1, el estado `pending` de email y elimina la consulta sintética, su historial y su pipeline. `KEEP_STAGING_TEST=true` solo debe usarse cuando quieras inspeccionar manualmente el registro ficticio.

## Turnstile en producción

El widget Managed `LMA Contact Form` está creado para los hostnames apex y www. La clave pública ya se integra en el componente. Antes de desplegar producción, configura el secreto real directamente en Wrangler, sin incluirlo en Git ni en el chat:

```bash
npx wrangler secret put TURNSTILE_SECRET_KEY
```

Pega la clave secreta en el prompt privado de Terminal. El Worker tiene `TURNSTILE_REQUIRED=true`; por tanto, no publiques el nuevo frontend sin que el secreto esté cargado. La verificación de Siteverify se hace en servidor y comprueba hostname y acción `contact`.

## Liberación a producción

`npm run deploy` ejecuta, por este orden:

1. `npm run verify` (Astro Check, TypeScript, auditorías y build).
2. `npm run audit:release-readiness`.
3. Migración de producción D1.
4. `wrangler deploy`.

La auditoría seguirá bloqueando el despliegue hasta documentar y aprobar: identidad y datos profesionales públicos del operador y proceso de identificación de cliente; responsable, proveedores, transferencias y conservación; alcance real de servicios; revisión jurídica del contenido español e inglés; prueba de formulario completa en staging; rol del revisor y fecha. No se deben marcar estos campos como aprobados sin evidencia real.

La producción permanece en `main`. No existe una rama Git remota llamada `production`; “Production” es el entorno de Cloudflare, no un nombre de rama.
