# Captación y analítica propia — López Márquez Abogados

## Principios

- La analítica propia solo funciona tras aceptación expresa de la analítica opcional.
- Rechazar o no elegir deja apagado el sistema propio de eventos.
- No se envían nombres, emails, teléfonos, mensajes, datos de expedientes, IP, agente de usuario, query strings ni URLs completas de referencia a la tabla de analítica.
- La tabla `analytics_events` solo contiene identificadores aleatorios, ruta, categoría, idioma, host de referencia, evento y dimensiones limitadas.
- Los eventos se eliminan automáticamente a los 90 días. Esta retención no afecta a consultas ni expedientes.
- Cloudflare Web Analytics permanece como medición técnica agregada; Zaraz queda desactivado y no es necesario para la analítica propia.

## Eventos

`page_view`, `contact_click`, `cta_click`, `form_start`, `form_submit_attempt`, `form_error`, `contact_success`, `scroll_depth`, `calculator_complete`, `calculator_error`, `immigration_triage_start`, `immigration_triage_complete`, `immigration_triage_email_click`, `company_assessment_email_click`, `engagement`.

## Embudo comercial

La tabla `consultation_pipeline` mantiene estados independientes del estado de entrega de correo: `new`, `under_review`, `qualified`, `proposal_sent`, `client`, `not_accepted`, `referred`, `spam`. El historial se guarda en `consultation_stage_history`. No se envían comunicaciones automáticas desde el pipeline.

La eliminación manual solo está permitida para registros cerrados como `not_accepted`, `referred` o `spam`, con confirmación exacta de la referencia. Los registros `client` no se eliminan desde el panel. No hay borrado automático de consultas: el responsable debe fijar el plazo y la regla documental tras revisar sus obligaciones profesionales y legales.

## Acceso privado

Cloudflare Access protege `/gestion-captacion*`. Equipo: `lopezmarquezabogados.cloudflareaccess.com`. Aplicación Self-hosted con política Email OTP solo para `itciardavid@gmail.com`. El Worker verifica JWT, emisor, firma, audiencia y email. Variables públicas no secretas del Worker:

- `CF_ACCESS_TEAM_DOMAIN=lopezmarquezabogados.cloudflareaccess.com`
- `CF_ACCESS_AUD=1fe10cec58fa156058be219331a1de474caca364f712c9f4614eba402f645255`
- `ACCESS_ALLOWED_EMAILS=itciardavid@gmail.com`

## Cloudflare D1 staging

D1 `lopezmarquez-consultas-staging`, ID `f2a4e291-9dc3-4cfa-bb26-91de4b36645f`, jurisdicción UE, vacío. No contiene datos reales ni se vincula al Worker de producción.

Con Node 22.23.4:

```bash
npm ci
npm run db:migrate:staging
npm run build:staging
npm run dev:worker:staging
```

El entorno de staging usa claves públicas y secretas de prueba de Turnstile, `STAGING_MODE=true` y no envía emails reales.


## Prueba de formulario en staging

Después de compilar y desplegar el Worker de staging, ejecutar:

```bash
STAGING_CONTACT_URL=https://NOMBRE-DEL-WORKER.workers.dev/api/contact npm run smoke:staging
```

La prueba usa una dirección ficticia `example.invalid` y la clave/token de prueba de Cloudflare Turnstile. El Worker en `STAGING_MODE=true` no envía correos reales. Por defecto, el script borra la consulta ficticia y su historial al terminar. Para inspeccionarla antes de limpiar: `KEEP_STAGING_TEST=true`.

## Variables y secreto de producción

Antes del despliegue que active Turnstile, guardar el secreto real del widget con `npx wrangler secret put TURNSTILE_SECRET_KEY` (no escribirlo en archivos ni chat). La variable `TURNSTILE_REQUIRED=true` está en `wrangler.jsonc`, para que el servidor exija la validación en el mismo despliegue que sirve el widget. No desplegar el HTML con la clave pública si todavía no se ha guardado el secreto en el Worker.
