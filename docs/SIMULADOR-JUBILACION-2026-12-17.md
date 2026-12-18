# Simulador orientativo de jubilación — 17 de diciembre de 2026

## Alcance de esta primera versión

Se incorpora una herramienta bilingüe (español e inglés) para filtrar de forma preliminar algunos requisitos generales de acceso a la jubilación ordinaria y anticipada en España.

- Edad en la fecha prevista.
- Años y meses cotizados declarados.
- Proyección opcional de cotización continua desde la fecha actual hasta la fecha prevista.
- Jubilación ordinaria: edad ordinaria general y carencia general de 15 años.
- Jubilación anticipada voluntaria: referencia general de hasta 2 años de anticipación y 35 años cotizados.
- Jubilación anticipada involuntaria: referencia general de hasta 4 años, 33 años cotizados, 6 meses de inscripción como demandante y causa legal de cese (estas dos últimas se preguntan, no se verifican).
- Confirmación declarativa de al menos 2 años cotizados dentro del periodo de 15 años.

## Reglas generales codificadas

- 2026: edad ordinaria general de 65 años con al menos 38 años y 3 meses cotizados; en otro caso, 66 años y 10 meses.
- Desde 2027: 65 años con al menos 38 años y 6 meses; en otro caso, 67 años.
- Jubilación anticipada voluntaria: hasta 24 meses antes y 35 años cotizados, sujeto a requisitos legales adicionales.
- Jubilación anticipada involuntaria: hasta 48 meses antes y 33 años cotizados, sujeto a causa legal, inscripción y otros requisitos.

## Límites deliberados

Esta versión NO calcula el importe mensual de la pensión, la base reguladora ni los coeficientes reductores económicos. Tampoco determina el derecho a la prestación. No contempla exhaustivamente regímenes especiales, mutualistas, discapacidad, trabajo a tiempo parcial, pluriactividad, convenios especiales, carreras internacionales, reglas transitorias particulares ni todos los periodos asimilados.

La proyección de cotización es una hipótesis del usuario, no una predicción. El resultado solo indica compatibilidad aparente con algunos requisitos generales.

No se transmiten al servidor la fecha de nacimiento, la fecha prevista ni los años/meses declarados. Los eventos de analítica solo registran modalidad y estado preliminar, sin datos personales ni económicos.

## Rutas

- `/laboral/simulador-jubilacion`
- `/en/employment/retirement-checker`

El componente también se integra en `/laboral/jubilacion-pensiones`.

## Fuentes oficiales revisadas

- Seguridad Social, edad y requisitos: https://www.seg-social.es/wps/portal/wss/internet/Trabajadores/PrestacionesPensionesTrabajadores/10963/28393/28396/28472/177422
- Seguridad Social, cuantía y base reguladora: https://www.seg-social.es/wps/portal/wss/internet/Trabajadores/PrestacionesPensionesTrabajadores/10963/28393/28396/28475?changeLanguage=es
- Seguridad Social, simulador oficial: https://prestaciones.seg-social.es/simulador-servicio/simulador-pension-jubilacion.html
- LGSS, texto consolidado: https://www.boe.es/eli/es/rdlg/2015/10/30/8/con

## Antes de publicar

Ejecutar `npm run verify`, probar los escenarios límite y obtener revisión profesional de los requisitos y textos. La versión no debe anunciarse como calculadora de pensión ni sustituir al simulador oficial del INSS.
