# Plan de ejecución priorizado — López Márquez Abogados

**Fecha de corte:** 20 de noviembre de 2026  
**Estado:** mejoras preparadas; titular autoriza publicar cambios que no revelen nombres de personas físicas. Aún no se ha desplegado esta iteración.

Este documento amplía `docs/estrategia-web-fase5.md` y el informe automatizado de producción de esta fecha. No sustituye los documentos existentes ni convierte hipótesis de negocio en promesas públicas.

## Resumen

- El checkout está en `main` y coincide con `origin/main` y con el `main` remoto: `4cd1c7b4fe989d8b898ade4d37300a0da6847a15`.
- La web ya tiene una base visual cuidada, rutas de captación para Laboral, Extranjería y Empresas, recursos, herramientas y una experiencia en español e inglés. No hace falta rehacerla desde cero.
- El rastreo público comprobó 65 URL del sitemap y 73 páginas/variantes en 90 solicitudes: 0 fallos de red y 0 hallazgos automáticos. El informe está en `docs/auditoria-live-360-2026-11-20.md` y `.json`.
- Se encontró un error jurídico posterior al último control editorial: el artículo sobre el RD 723/2026 seguía afirmando que la regla general de información se aplicaba a contratos de más de cuatro semanas. El Real Decreto-ley 39/2026 eliminó ese umbral y entró en vigor el 19 de noviembre. La explicación se corrigió localmente en español e inglés, con enlaces oficiales, y requiere visto bueno jurídico antes de publicarse.
- Las páginas públicas de aviso legal y privacidad siguen necesitando datos reales del titular y del tratamiento. El control automático ya no encuentra frases provisionales, pero eso no acredita que la información sea suficiente o correcta.
- La página de contacto pública no muestra el widget de Turnstile en las etiquetas de script inspeccionadas. Se consultaron solo metadatos de secretos: existe el nombre `RESEND_API_KEY`; nunca se leyó su valor. El flujo del Worker usa Resend para los dos emails si la clave está disponible.
- Hay medición de Cloudflare Web Analytics en la respuesta pública. Los eventos propios están protegidos por una señal de consentimiento y requieren configuración manual de Zaraz; el destino y la llegada de eventos no se han confirmado.
- `public/robots.txt` ahora declara expresamente `OAI-SearchBot` y permite el rastreo. Es un cambio local: el `robots.txt` de producción sigue publicando solo `User-agent: *` y `Allow: /`, lo que ya permite el acceso general; aún no se ha desplegado la declaración explícita.
- No hay rutas catalanas públicas porque todavía falta traducción profesional y revisión jurídica para todo el contenido, especialmente las páginas legales. Hay borradores internos para las 40 rutas españolas en [inicio y páginas principales](traduccio-catala-esborrany-prioritari-2026-11-20.md), [rutas laborales](traduccio-catala-esborrany-laboral-2026-11-20.md), [Extranjería y empresas](traduccio-catala-esborrany-estrangeria-empreses-2026-11-20.md), [actualidad jurídica](traduccio-catala-esborrany-actualitat-2026-11-20.md), [recursos](traduccio-catala-esborrany-recursos-2026-11-20.md), [áreas complementarias, despacho y preguntas frecuentes](traduccio-catala-esborrany-legal-contacte-2026-11-20.md) y [aviso legal, privacidad, cookies y confirmación](traduccio-catala-esborrany-avis-legal-privacitat-contacte-2026-11-20.md). También está inventariada y redactada la [interfaz compartida y sus componentes](traduccio-catala-esborrany-components-2026-11-20.md): navegación, accesibilidad, contacto, errores, emails, confirmaciones y herramientas. Falta revisión lingüística profesional y revisión jurídica/factual; los borradores no están aprobados ni forman parte de las rutas del sitio. Se mantiene fuera del sitio cualquier nombre de persona física.

## Cambios implementados en local

1. **Contenido jurídico laboral ES/EN:** corregida la regla de duración para la información sobre condiciones laborales; añadido el efecto desde el 19/11/2026, la disposición transitoria para ciertas relaciones de menos de cuatro semanas y enlaces oficiales. El alcance transitorio queda pendiente de revisión profesional.
2. **Actualidad de Extranjería ES/EN:** incorporado un resumen de las sentencias del Tribunal Supremo publicadas el 22/09/2026, con referencias directas a BOE-A-2026-19632 y BOE-A-2026-19633 y al texto consolidado del Reglamento. Se aclara que se anularon preceptos o incisos concretos, no todo el Reglamento; requiere revisión jurídica antes de publicar.
3. **Índice jurídico:** reorganizado en orden cronológico descendente para destacar primero la novedad del 18/11 y luego las de septiembre; añadidos enlaces a las sentencias y al texto consolidado.
4. **Contacto en escritorio:** la columna del formulario pasa a ser la principal y recibe más anchura que la columna de información auxiliar. En móvil sigue ocupando primero toda la anchura.
5. **Movimiento reducido:** una regla global respeta `prefers-reduced-motion` en animaciones, transiciones y desplazamiento suave; los elementos que aparecen al desplazarse siguen visibles.
6. **Auditoría editorial:** el control de lanzamiento ahora exige la fecha de revisión de noviembre y las referencias oficiales del RDL 39/2026 y de las sentencias de Extranjería.
7. **Auditoría de recursos:** el comprobador local ahora busca referencias también en el código Astro/TypeScript, para no confundir imágenes de emails con archivos sin uso.
8. **Dependencias:** actualizados Astro a 7.4.13 y Wrangler a 4.165.0, junto con dependencias transitivas corregidas, tras detectar seis avisos de seguridad en la auditoría inicial.
9. **CTA móvil:** añadido junto al menú un acceso directo a contacto en español e inglés para anchos de 381–900 px; se oculta en la página de contacto para evitar duplicar la acción y en pantallas de hasta 380 px para proteger el espacio del encabezado.
10. **Limpieza CSS:** eliminadas reglas y bloques de medios vacíos que no producían ningún efecto.
11. **Catalán:** preparados borradores internos para las 40 rutas españolas y para todas las cadenas compartidas de interfaz, contacto, errores, correos y herramientas. El auditor bloquea cualquier futura ruta `/ca` hasta que consten la revisión profesional de traducción y legal, una fecha válida y la aprobación de las 40 páginas fuente. Los borradores no se incluyen en las páginas, el build, el menú, `hreflang` ni el sitemap.
12. **Preflight de publicación:** añadido `npm run audit:release-readiness`. Falla si faltan las aprobaciones legales, privacidad/proveedores, alcance de servicios, revisiones ES/EN/CA, prueba integral del contacto o 40 rutas catalanas revisadas. El manifiesto solo guarda rol revisor, fecha y estados; no requiere nombres personales. No publica ni cambia servicios externos.
13. **CI de publicación:** el flujo de GitHub ahora ejecuta ese preflight después de la verificación técnica. La comprobación de CI quedará en rojo hasta cerrar los bloqueos documentados; esto ayuda a impedir que una versión incompleta se apruebe como lista. No confirma ni cambia la configuración de Cloudflare Workers Builds.
14. **Promesas y credenciales:** sustituido lenguaje que podía sugerir una respuesta rápida o un equipo de varias personas en las páginas inglesas de empleo, despidos y empresas. En español, sustituido “Respuesta clara” y “Atención directa” por descripciones de información y contacto. No se añadieron credenciales ni promesas de resultado.
15. **Comando seguro de despliegue:** añadido `npm run deploy`, que ejecuta primero la verificación técnica, después el preflight de aprobación y solo llama a Wrangler si ambos pasan. Cloudflare debe configurarse para usar ese comando; el estado remoto es desconocido y no se modificó.

La página pública de condiciones laborales todavía muestra la versión anterior porque no se ha desplegado ningún cambio. [Ver la página publicada](https://lopezmarquezabogados.com/actualidad/transparencia-condiciones-trabajo-2026).

## Hallazgos y trabajo pendiente

### P0 — Resolver antes de publicar cambios

| Trabajo | Estado / evidencia | Criterio de cierre |
|---|---|---|
| Confirmar la identidad legal del operador del sitio y la información de la actividad profesional, respetando la restricción de no publicar nombres personales. | Revisión actual de `src/lib/site.ts`, `/aviso-legal`, `/privacidad` y documentos de estrategia: solo aparece la marca «López Márquez Abogados» y el contacto. No encontré denominación jurídica, NIF, datos registrales ni responsable de datos verificados. Las páginas legales responden públicamente aunque tengan `noindex`; eso no elimina el deber de informar. LSSI art. 10 exige que el prestador publique nombre o denominación, domicilio y contacto, datos registrales cuando correspondan e información de la profesión regulada: Colegio, número, título, Estado de expedición, normas profesionales y NIF. RGPD art. 13 exige identidad y contacto del responsable. EGA art. 16 exige comunicar al cliente la identidad del abogado y su Colegio antes del servicio o del cobro; el art. 48 establece la información al cliente y, si opera una sociedad profesional o despacho colectivo, su denominación, forma, registro, régimen jurídico, NIF, sede y contacto. **Interpretación que requiere validación profesional:** las normas distinguen la información pública del prestador de la identificación que se comunica a cada cliente; si la organización que realmente opera el sitio es una entidad identificable, podría ser posible mantener nombres personales fuera de las páginas de marketing. Esto no demuestra que el sitio pueda operar solo con una marca ni evita identificar al abogado ante el cliente cuando corresponda. | Un profesional debe confirmar qué entidad real opera el sitio y qué datos deben figurar públicamente; si existe una sociedad profesional o despacho colectivo inscrito, validar su forma y denominación exactas. Confirmar aparte el proceso para identificar al abogado ante cada cliente antes de prestar servicios. No sustituir identidades reales por una marca no verificada, no inventar datos y no publicar nombres de personas físicas. Revisar legalmente aviso, privacidad y flujo de contratación antes del despliegue. |
| Confirmar el mapa de datos del formulario. | El código guarda en D1 fecha, idioma, área, nombre, email, teléfono, fecha relevante, mensaje, consentimiento, estado y ruta de origen. `wrangler.jsonc` marca D1 como remoto; la consulta de metadatos devolvió `jurisdiction: null`, sin leer registros. La [documentación actual de Cloudflare](https://developers.cloudflare.com/d1/configuration/data-location/) indica que, sin jurisdicción, D1 elige automáticamente la ubicación primaria cerca de donde se creó; `null` no acredita almacenamiento limitado a la UE. Una jurisdicción solo puede fijarse al crear la base; cambiar a `eu` requeriría una base nueva y migración, aún no realizadas. Se confirmó únicamente que existe el nombre del secreto `RESEND_API_KEY` (nunca se leyó su valor); el Worker envía por Resend las notificaciones internas y al cliente cuando la clave está configurada, y dispone de un fallback de Cloudflare Email. [Resend confirma](https://resend.com/security/gdpr) que almacena contenido de mensajes y registros en Estados Unidos, aunque el envío se seleccione en una región europea; su [DPA](https://resend.com/legal/dpa) prevé cláusulas contractuales tipo y su marco de privacidad cita el DPF. La documentación pública indica 30 días de retención activa en planes Free/Pro/Scale, pero el plan y la retención de esta cuenta no se comprobaron. No se encontraron tareas de borrado en el código. Turnstile es opcional; la página pública no mostró su widget. No se consultaron datos de D1, valores de secretos ni historial de consultas; no se envió formulario. Siguen pendientes la identidad legal, confirmación de proveedores activos, transferencias aplicables, plan/retención de Resend, accesos y borrado. | Pendiente de confirmar por el titular: responsable, datos, finalidad, base aplicable, destinatarios/proveedores activos, ubicación y transferencias, accesos, conservación, derechos y canal. Actualizar el aviso ES/EN/CA con los proveedores y transferencias reales tras la revisión legal. Si se requiere localización UE de D1, evaluar una migración planificada y aprobada; no cambiar la base existente sin plan de continuidad. Revisar la casilla de privacidad y el aviso antes de activar cualquier proveedor opcional o Turnstile. |
| Validar el alcance real de los servicios. | Pendiente. El sitio incluye páginas de Derecho Civil, Penal, Administrativo y Penal Laboral, además del núcleo laboral, Seguridad Social, Extranjería y empresas. La página Penal dice que se evalúa la intervención de colaboradores para defensa penal especializada; ese acuerdo y la forma de derivación no están confirmados. El documento interno `docs/strategy/revenue-areas-2026.md` explícitamente describe ideas de negocio, no oferta aprobada, así que no prueba qué servicios están disponibles. | El titular confirma qué áreas presta el despacho, cuáles se derivan y bajo qué relación profesional. Retirar o ajustar las páginas que no correspondan; no añadir áreas por SEO ni afirmar colaboradores sin confirmación. |
| Aprobar las actualizaciones jurídicas ES/EN. | Borrador del RDL 39/2026 y resumen de las sentencias del Tribunal Supremo de 8 y 29 de julio actualizado localmente con fuentes BOE. Falta visto bueno profesional, en particular sobre la regla transitoria laboral y el alcance de las nulidades en Extranjería. | Revisión jurídica de ambos textos y de sus enlaces antes de cualquier publicación. |
| Verificar protección y entrega del formulario en entorno controlado. | La auditoría de producción no detectó el script/widget de Turnstile. No se envió ningún formulario público ni se confirmó almacenamiento o recepción de email. | Probar validación, límites de envío, registro, entrega, fallos y reintentos en entorno de prueba con datos ficticios. No usar D1 ni correo de producción para pruebas. |

### P1 — Mejorar el recorrido y el contenido

| Área | Prioridad de trabajo | Criterio de calidad |
|---|---|---|
| Catalán | Los borradores de contenido cubren 40/40 rutas españolas y el nuevo inventario abarca también la interfaz compartida. Falta revisión lingüística profesional, revisión jurídica/factual y después su implementación completa. | Crear equivalentes revisados; refactorizar navegación, controles accesibles, herramientas, datos estructurados, formularios, email, errores, títulos, metadatos, sitemap y `hreflang` recíproco ES/CA/EN. `/ca`, `/ca/` y `/ca/contacte` responden 404 actualmente. No lanzar páginas parciales. |
| Inicio y navegación | Mantener el acceso por situación y el CTA hacia contacto; ya hay un botón directo en el encabezado móvil (381–900 px). Validar jerarquía, menú móvil y selección de idioma con personas usuarias. | Las rutas principales se encuentran en pocos pasos y el menú funciona con teclado, foco visible y lector de pantalla. |
| Laboral y Seguridad Social | Revisar cada página contra la ley vigente, especialmente despido, salarios, accidentes, incapacidad temporal y permanente. | Cada página separa orientación general de análisis individual, enlaza fuente oficial y tiene fecha de revisión. |
| Extranjería | Mantener el orientador como guía inicial, revisar cada requisito con fuentes vigentes y comprobar el catálogo trimestral antes de usarlo. | Ninguna herramienta declara elegibilidad automática; las páginas indican qué hechos y documentos cambian el análisis. |
| Empresas | Definir con el despacho el alcance de consulta puntual, apoyo recurrente y revisión preventiva. | Explicar inclusiones, límites y cómo se acuerdan trabajo y honorarios; sin precios públicos ni promesas de respuesta. |
| Inglés internacional | Conservar las páginas inglesas ya existentes y revisar sus recorridos de empleo, inmigración, empresas y contacto con consultas reales. | Inglés natural, fuentes oficiales españolas, contexto de Barcelona/España y continuidad de contacto en inglés. |
| Recursos y actualidad | Usar el BOE/SEPE u otra fuente oficial como referencia principal; actualizar cuando cambie una norma y mantener los contenidos trimestrales claramente acotados. | No presentar como vigente una regla sin comprobar su versión, ámbito, entrada en vigor y régimen transitorio. |

Inventario verificable de las **40 rutas españolas** que requieren versión catalana profesional. Es una lista de trabajo, no una aprobación de contenido; el auditor la vuelve a generar desde las rutas del proyecto.

```text
/
/actualidad-juridica
/actualidad/medidas-laborales-ayudas-2026
/actualidad/ocupaciones-dificil-cobertura-t3-2026
/actualidad/reglamento-extranjeria-2026
/actualidad/transparencia-condiciones-trabajo-2026
/administrativo
/aviso-legal
/civil
/consulta-enviada
/contacto
/cookies
/empresas
/empresas/asesoramiento-laboral
/empresas/iguala-laboral
/extranjeria
/extranjeria/arraigo
/extranjeria/nacionalidad-espanola
/extranjeria/reagrupacion-familiar
/extranjeria/residencia
/laboral
/laboral/accidentes-laborales
/laboral/asesoramiento-empresas
/laboral/despidos
/laboral/incapacidad-permanente
/laboral/incapacidad-temporal
/laboral/indemnizacion-despido
/laboral/penal-laboral
/laboral/reclamacion-salarios
/otras-areas
/penal
/preguntas-frecuentes
/privacidad
/recursos
/recursos/arraigo-dos-anos-2026
/recursos/despido-20-dias-habiles
/recursos/incapacidad-permanente-ley-2025
/recursos/nacionalidad-espanola-plazos
/recursos/primeras-horas-despido
/sobre-nosotros
```

### P2 — Medición y calidad continua

- `public/analytics.js` solo envía eventos si `window.__LM_ANALYTICS_CONSENT__ === true`; no encontré código local que otorgue ese consentimiento. El auditor ahora lo señala: los eventos propios están inactivos en el flujo local salvo que exista un gestor de consentimiento externo aprobado. Cloudflare Web Analytics sí aparece en la web pública; la configuración del panel y la llegada de eventos no se confirmaron. Mantener eventos apagados hasta aprobar la política y el mecanismo de consentimiento; nunca enviar textos de consulta, teléfonos, emails, salarios o documentos.
- Con acceso autorizado, revisar Search Console (incluido el informe de rendimiento generativo cuando esté disponible para la propiedad), Bing Webmaster Tools (incluido AI Performance) y Perfil de Empresa de Google para priorizar por impresiones, consultas, citaciones y contactos reales; esos datos no estuvieron disponibles para esta auditoría. No crear perfiles o propiedades con identidad, ubicación, áreas o credenciales no confirmadas.
- Hacer pruebas manuales con teclado, lector de pantalla, zoom y anchuras móviles de 320–430 px. La auditoría de accesibilidad de código pasó, pero no sustituye estas pruebas. En vista previa local comprobé el CTA en 390 px, su ausencia en la página de contacto y que a 320 px no se solapa el logotipo con el menú; pulsarlo llega al formulario sin enviarlo. El encabezado en inglés muestra “Contact” y enlaza a `/en/contact`. En esta repetición intenté abrir la web publicada en el navegador automatizado, pero macOS informó que el equipo estaba bloqueado; no se pudo completar una inspección visual nueva del sitio en producción.
- Medir Core Web Vitals con PageSpeed Insights/CrUX o datos reales después de tener acceso. El control local solo mide archivos: 52.378 bytes de JS, 38.532 de CSS y 202.801 de imágenes; total estático 1.206.197 bytes, sin avisos. La consulta actual a PageSpeed Insights respondió HTTP 429 por cuota diaria; por eso no hay mediciones actuales de LCP, INP ni CLS.
- `public/brand/email-logo.png` aparece en plantillas de email, aunque no lo referencien páginas HTML. No se elimina ni se declara innecesario.
- `public/og-image.svg` no tiene referencias internas actuales. La URL pública responde 200 y se conserva (888 bytes) para evitar romper enlaces externos o guardados; las etiquetas sociales actuales usan `og-image.png`.

## Estado de cumplimiento de las restricciones

- No se añadieron biografías, fotografías personales, credenciales, resultados ni testimonios.
- No se añadieron precios públicos ni promesas de respuesta.
- El único plazo nuevo en el resumen jurídico es el que aparece en la disposición transitoria del RDL 39/2026; está enlazado al BOE y pendiente de revisión del abogado.
- No se añadieron servicios jurídicos nuevos. Las áreas existentes que exceden el núcleo deben ser confirmadas por el despacho.
- No se creó CRM ni automatización de IA.
- No se modificaron DNS, configuración de Cloudflare, valores de secretos, base de datos ni despliegues. Solo se consultaron metadatos de configuración, nombre del secreto `RESEND_API_KEY` y metadatos D1; nunca se leyeron valores de secretos ni registros de consultas.

## Verificación realizada

- `npm run verify` (20/11, repetido tras completar el inventario de interfaz catalana): Astro y TypeScript analizaron 126 archivos sin errores, avisos ni hints. Build de 75 páginas; integridad de 273 bloques JSON-LD sin errores. Las auditorías de contenido, rutas, UX, contacto y accesibilidad no detectaron errores. El auditor confirma borradores catalanes para 40/40 rutas y borrador de cadenas compartidas, pero 0/40 rutas CA activadas. Los avisos esperados son cobertura CA pendiente y analítica propia desactivada hasta aprobar/configurar consentimiento.
- Barrido HTTP directo del sitemap en producción: 65/65 URLs devolvieron 200; cero errores de canonical, título/descripción, idioma, hreflang y reciprocidad, destinos fuera del sitemap, `noindex` en URLs indexables o JSON-LD malformado.
- `npm run audit:production-live`, `npm run audit:seo-live` y `npm run audit:dns-cutover` pasaron en la repetición: las rutas principales, idiomas, sitemap, robots y alias históricos comprobados respondieron 200 o redirigieron al canonical esperado; no se detectaron fallos de rutas, redirecciones ni canonical. La auditoría SEO seleccionada tuvo 0 errores y 0 avisos. El preflight DNS fue solo lectura; no se cambió DNS.
- El rastreo live 360 registró 65 URLs del sitemap, 73 páginas/variantes y 90 solicitudes, con 0 fallos de red ni hallazgos automáticos.
- Las rutas catalanas `/ca`, `/ca/` y `/ca/contacte` siguen en 404. El `robots.txt` público permite rastreo mediante regla global; aún no contiene la declaración OAI explícita que sí existe en el archivo local.
- Preview local: 74/74 páginas de contenido respondieron HTTP 200. En revisión visual anterior, el CTA aparece a 390 px, no duplica contacto, y no se solapa a 320 px; en inglés lleva a `/en/contact`. El menú se probó con teclado. No se envió el formulario.
- `npm audit --audit-level=low`: 0 vulnerabilidades. Auditoría de assets: 91 archivos, 0 avisos; presupuesto de build 1.206.197 bytes, 0 avisos. `og-image.svg` no tiene referencia interna, pero su URL pública responde 200 y se conserva. Auditorías de marca y observabilidad: OK.
- PageSpeed Insights móvil y escritorio respondieron HTTP 429 por límite diario de API; no se obtuvo informe Lighthouse ni mediciones de campo. No hay datos actuales de LCP, INP o CLS.
- `npx wrangler deploy --dry-run` preparó 167 assets y el Worker (32,78 KiB; 9,84 KiB gzip), mostró bindings de Email, D1 y Assets y terminó con `--dry-run: exiting now`; no desplegó ni accedió a registros D1 o valores de secretos.
- `git diff --check`: pasó. No se consultaron registros D1 ni valores de secretos, no se envió ningún formulario, no se abrió el panel de Cloudflare y no se consultaron Search Console o Perfil de Empresa.
- `npm run audit:release-readiness`: bloquea correctamente el lanzamiento actual y enumera 7 aprobaciones pendientes, 7 evidencias de revisión ausentes, falta de rol/fecha de revisión, cobertura aprobada CA 0/40 y ausencia de las 40 rutas catalanas. El comando es un preflight separado: permite que el chequeo técnico y build local sigan pasando mientras impide tratar esta versión como aprobada para producción.
- Reauditoría live completa del 21/11/2026 con `node scripts/audit-live-360.mjs`: sitemap 200, 65/65 URLs del sitemap, 73 páginas examinadas en 90 solicitudes y 0 errores HTTP/de red o hallazgos automáticos. El informe actualizado es [auditoria-live-360-2026-11-21.md](auditoria-live-360-2026-11-21.md) con datos en [JSON](auditoria-live-360-2026-11-21.json). El detector automático no comprueba suficiencia jurídica de identidad del operador, privacidad, servicios ni traducciones; esas materias siguen bloqueadas por el preflight.
- `.github/workflows/verify.yml` ejecuta ahora el preflight como trabajo separado dependiente de la verificación técnica. El flujo real de Cloudflare Workers Builds no se inspeccionó ni modificó; no se debe asumir que una comprobación de GitHub por sí sola pueda detener un despliegue independiente.
- Revisión editorial dirigida de páginas y componentes: no se encontraron coincidencias con afirmaciones explícitas de resultados garantizados, testimonios de clientes, precios de servicios, premios o años de experiencia. Las únicas cifras monetarias aparecen en la calculadora orientativa. El inventario público no contiene fotografías de personal. El escaneo no valida que las áreas jurídicas existentes o la derivación penal correspondan al servicio real; eso sigue pendiente del despacho.
- Revisión de limpieza del árbol (20/11): no aparecieron archivos temporales sueltos. Hay cuatro directorios `.audit360-*backup*` ignorados por Git y excluidos del build; contienen instantáneas de auditoría/código anteriores, algunas no recuperables desde Git, por lo que se conservaron como respaldo. `.astro`, `.wrangler`, `dist`, `node_modules` y `worker-configuration.d.ts` son cachés, dependencias o salidas generadas. La imagen `brand/email-logo.png` se usa en correos; `og-image.svg` se conserva por su respuesta pública HTTP 200.

Antes de esta ejecución, el árbol local tenía un único carácter `:` al final de `scripts/audit-intent.mjs`, que causaba un error de sintaxis. Tras comparar la copia previa con `main`, confirmé que solo añadía ese carácter y eliminé la copia temporal; el archivo queda igual que `main` y no queda ese respaldo temporal.

## Publicación y bloqueos actuales

El titular autorizó expresamente avanzar y publicar, con la condición de no hacer públicos nombres de personas físicas. No se ha hecho commit, push ni despliegue. La autorización está recibida; siguen pendientes datos y controles sustantivos, no otro permiso:

1. Confirmar una denominación jurídica publicable para el operador y responsable del tratamiento, sin nombres de personas físicas, o una vía jurídicamente válida que permita no publicarlos. El sitio actual solo identifica la marca y contacto; no se debe inventar una entidad.
2. Hacer revisar por profesional los textos jurídicos ES/EN modificados y completar la traducción profesional del conjunto catalán antes de activar rutas CA, `hreflang` o sitemap. `scripts/audit-international.mjs` fallará si se añaden rutas CA sin aprobación profesional registrada para las 40 páginas, una fecha válida y las dos confirmaciones de revisión.
3. Validar qué servicios existentes presta realmente el despacho y aprobar el aviso de privacidad con el tratamiento efectivo: Resend, Cloudflare D1/Email y Web Analytics están identificados en configuración/código, pero las condiciones de cuenta, conservación, accesos y configuración de consentimiento no se han confirmado.
4. Repetir la revisión legal y funcional final; después desplegar el conjunto aprobado y comprobar rutas, canonical, `hreflang`, sitemap, robots, formulario y correo. No usar el flujo GitHub actual para publicar con la identidad personal configurada en el historial del repositorio; cualquier método de publicación debe evitar divulgar datos personales y no tocar DNS, secretos ni D1.

El preflight se controla en [docs/release-approval.json](release-approval.json). Los estados permanecen en `false` hasta que se complete cada revisión con evidencia; no cambiarlos para forzar el despliegue.

La web publicada sigue sin estos cambios locales y no ofrece versión catalana. No se puede afirmar que esté todo terminado ni que todas las IA/buscadores vayan a recomendar o posicionar el despacho: se pueden facilitar rastreo, indexación y contenido útil, pero ningún buscador garantiza inclusión, ranking ni recomendaciones.

## Fuentes jurídicas revisadas

- [Real Decreto-ley 39/2026 (BOE-A-2026-24121)](https://www.boe.es/eli/es/rdl/2026/11/17/39): publicado el 18/11/2026, vigente desde el 19/11/2026; modifica, entre otras normas, el artículo 8.5 del Estatuto de los Trabajadores y el artículo 2.2 del RD 723/2026.
- [Real Decreto 723/2026, texto consolidado del BOE](https://www.boe.es/eli/es/rd/2026/09/09/723/con): el BOE recoge la modificación posterior del artículo 2.2 por el RDL 39/2026.
- [Sentencia del Tribunal Supremo de 8/07/2026, BOE-A-2026-19632](https://www.boe.es/buscar/doc.php?id=BOE-A-2026-19632) y [sentencia de 29/07/2026, BOE-A-2026-19633](https://www.boe.es/buscar/doc.php?id=BOE-A-2026-19633): publicadas el 22/09/2026; declaran nulos preceptos o incisos concretos del Reglamento de Extranjería, incluido íntegramente el artículo 197.2.
- [Real Decreto 1155/2024, texto consolidado a 22/09/2026](https://www.boe.es/buscar/act.php?id=BOE-A-2024-24099&p=20260922&tn=6): refleja la reforma del RDL 316/2026 y las sentencias posteriores.

## Fuentes de seguridad de dependencias

- [Aviso de seguridad de Astro](https://github.com/advisories/GHSA-mh32-jxcr-mh9f) y [aviso adicional de Astro](https://github.com/advisories/GHSA-r3h5-4585-7x3w): versiones anteriores a las corregidas estaban afectadas; Astro local actualizado a 7.4.13.
- [Aviso de seguridad de undici](https://github.com/advisories/GHSA-4qv8-2p9j-2685): las versiones vulnerables se resolvieron con Wrangler 4.165.0 y undici 7.30.1.
- [Publicación de Wrangler 4.165.0](https://github.com/cloudflare/workers-sdk/releases/tag/wrangler%404.165.0).


## Guías oficiales actuales para buscadores y rastreadores

- [Google: guía de optimización para funciones generativas de búsqueda](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide): actualizada el 10/07/2026. Recomienda contenido original y útil para personas, estructura clara, acceso rastreable y buen funcionamiento móvil. No exige `llms.txt`, fragmentar el contenido ni marcado especial para IA; la indexación y aparición en resultados no están garantizadas. El sitio no incluye marcado `FAQPage` ni un archivo `llms.txt`, y no conviene añadirlos como supuesto atajo.
- [Google: sitios multilingües](https://developers.google.com/search/docs/specialty/international/managing-multi-regional-sites): usar URL separadas y anotaciones de idioma recíprocas; la indexación no está garantizada.
- [OpenAI: rastreadores](https://developers.openai.com/api/docs/bots): OAI-SearchBot alimenta búsqueda de ChatGPT y puede gestionarse aparte del rastreador de entrenamiento.
- [Bing Webmaster Guidelines](https://www.bing.com/webmasters/help/webmaster-guidelines-30fba23a): sitemaps, enlaces rastreables, contenido claro y exacto, marcado fiel y acceso a Bing Webmaster ayudan al descubrimiento y a la elegibilidad; no garantizan ranking, citación ni tráfico.
- [Google Search Console: informe de rendimiento de IA generativa](https://support.google.com/webmasters/answer/16984139) y [Bing Webmaster Tools: informe de rendimiento de IA](https://www.bing.com/webmasters/help/?topicid=9f8e7d6c): seguimiento para comprobar impresiones/citaciones cuando se tenga acceso verificado a las propiedades. Search Console, Bing Webmaster Tools y Perfil de Empresa no se consultaron en esta auditoría.
- Comprobación del código actual: no aparece `FAQPage`; las preguntas frecuentes se conservan como contenido visible útil, sin prometer un resultado enriquecido que Google retiró en mayo de 2026.
- [LSSI, art. 10](https://www.boe.es/buscar/act.php?id=BOE-A-2002-13758#a10): exige información pública de la identidad/denominación del prestador, domicilio, contacto y los datos registrales, fiscales y profesionales aplicables.
- [Estatuto General de la Abogacía, art. 16](https://www.boe.es/buscar/act.php?id=BOE-A-2021-4568#a1-8) y [art. 48](https://www.boe.es/buscar/act.php?id=BOE-A-2021-4568#a4-10): la identidad del abogado y el Colegio se comunican al cliente antes del servicio o del cobro; si el cliente contrata con sociedad profesional o despacho colectivo, se informa también de la denominación y datos de la organización. La revisión debe distinguir esta comunicación al cliente de los datos que han de aparecer en la web.
- [RGPD, art. 13](https://eur-lex.europa.eu/eli/reg/2016/679/oj#d1e3122-1-1): al recoger datos personales se facilita la identidad y contacto del responsable, además de los demás extremos aplicables al tratamiento.

- [Resend: GDPR y localización](https://resend.com/security/gdpr): Resend declara almacenamiento en Estados Unidos y transferencias mediante SCC/Marco de Privacidad de Datos UE-EE. UU.; la retención depende del plan.
- [Cloudflare D1: ubicación de datos](https://developers.cloudflare.com/d1/configuration/data-location/): jurisdicción nula significa que no se configuró restricción territorial; la réplica de lectura está desactivada para esta base.
