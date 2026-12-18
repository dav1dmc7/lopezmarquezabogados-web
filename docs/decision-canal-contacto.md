# Decisión de contacto

El formulario web es la vía recomendada para iniciar una consulta. Envía al Worker los datos mínimos que aparecen en el formulario; el Worker valida y guarda la consulta en D1 y trata de notificar al despacho por el binding de correo configurado. La dirección visible de contacto sigue siendo `lopezmarquezabogados@gmail.com`.

Teléfono y WhatsApp están disponibles como alternativas. El email puede abrirse directamente desde los enlaces del sitio. Ninguna llamada a la acción debe sugerir que se envíen documentos sensibles por WhatsApp o email: el primer contacto sirve para conocer los hechos y las fechas, y el despacho debe indicar un canal adecuado si luego hacen falta documentos.

El remitente técnico de las notificaciones es `web@lopezmarquezabogados.com`, con la dirección facilitada por la persona como `Reply-To`. Deben comprobarse SPF, DKIM, DMARC, entrega y rebotes en DNS/proveedor; no se debe confundir ese remitente de sistema con una dirección pública de atención al cliente.

## Datos, conflictos y encargo

La consulta inicial no incluye una revisión automatizada de conflictos. Antes de aceptar el asunto, el despacho debe recopilar la información necesaria sobre las partes y realizar la comprobación profesional correspondiente. No pedir esos detalles ni documentación sensible en el formulario público.

Las consultas quedan en D1 y las notificaciones en el buzón. El repositorio no implementa borrado automático ni establece un plazo de conservación; esa política y su ejecución deben ser confirmadas por el responsable del tratamiento.

El contacto web no acepta automáticamente un encargo. El despacho confirma si puede atender el asunto y explica alcance y honorarios antes de iniciar el trabajo.


## Analítica y seguimiento comercial

La analítica propia solo se ejecuta tras consentimiento opcional. Los eventos no contienen datos de contacto ni contenido de consulta; se eliminan automáticamente a los 90 días. La retención del registro de consultas es independiente y no tiene borrado automático configurado.

El pipeline comercial permite revisión humana, cualificación, propuesta, contratación, no aceptación, derivación y spam. El panel está restringido a la única identidad del despacho mediante Cloudflare Access Email OTP y una segunda validación JWT en el Worker.
