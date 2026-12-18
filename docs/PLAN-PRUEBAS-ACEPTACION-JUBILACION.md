# PLAN DE PRUEBAS Y ACEPTACIÓN — JUBILACIÓN INTELIGENTE

**Versión:** 1.0 · **Fecha:** 17/12/2026  
**Objetivo:** definir las evidencias mínimas para habilitar cada módulo. Los tests existentes son una primera batería; este documento no afirma que la cobertura objetivo ya esté alcanzada.

## 1. Tipos de pruebas obligatorios

1. Unitarias de funciones matemáticas y reglas individuales.
2. Pruebas de tabla para cada parámetro anual y cada fila/columna de coeficientes.
3. Frontera: un mes/día por debajo, exactamente en el umbral y un mes/día por encima.
4. Integración: normalización del historial → elegibilidad → base → porcentaje → coeficiente → límites.
5. Regresión normativa: un mismo caso con fecha de hecho causante en dos ejercicios debe aplicar las reglas distintas correspondientes.
6. Golden cases: cálculo esperado preparado por una segunda implementación independiente o revisión matemática documentada.
7. Propiedad/invariantes: no producir pensión con base o parámetros incompletos; no permitir reducción sin coeficiente; no contar un mismo mes dos veces; no superar máximos aplicables.
8. Negativas: CSV mal formado, huecos, duplicados, factores IPC no positivos, régimen desconocido, causas no admitidas y datos incompatibles.
9. Privacidad: captura de red en navegador; ningún dato personal/económico en requests, beacons, analytics, URL, consola o logs.
10. Accesibilidad y UX: teclado, lector de pantalla, foco, errores y formularios en ES/CA/EN.

## 2. Catálogo mínimo de escenarios jurídicos

### Edad y carencia

- Cada cambio anual del umbral de edad ordinaria.
- Cotización justo por debajo, exactamente en y justo por encima del umbral.
- Carencia general de 15 años y carencia específica de 2 dentro del periodo legal.
- Fecha de nacimiento en fin de mes y febrero/año bisiesto.
- Proyección futura identificada como hipótesis, nunca como periodo acreditado.

### Anticipada voluntaria

- 24 meses de anticipación y un día/mes por encima del límite.
- 35 años exactos y un mes por debajo.
- Cada banda de cotización (38 años y 6 meses, 41 años y 6 meses, 44 años) con pruebas a ambos lados.
- Tabla de coeficientes: todos los meses contemplados.
- Pensión resultante por debajo, igual y por encima del mínimo exigible.
- Falta de parámetro del año o situación familiar: bloquear conclusión económica.

### Anticipada involuntaria

- 48 meses y un mes por encima del límite.
- 33 años exactos y un mes por debajo.
- Seis meses completos de inscripción y un día/mes menos.
- Cada causa legal individualmente.
- Reglas de prueba de indemnización/demanda vinculadas solo a las causas legalmente pertinentes.
- Causa desconocida, evidencia no confirmada o información contradictoria.

### Base reguladora y transición

- Ejercicios representativos 2026, 2027, 2028, 2030, 2035, 2036, 2037, 2040, 2041, 2042, 2043 y 2044.
- Para cada transición: ventana, número de bases seleccionadas, divisor y fórmula alternativa aplicable.
- Casos donde gana fórmula reformada y casos donde gana la alternativa.
- Meses dentro de los últimos 24 meses nominales frente a meses anteriores con IPC.
- Factores IPC ausentes, cero, negativos, duplicados o de periodo incorrecto.
- Bases máximas/mínimas y variación anormal de bases en últimos 24 meses, con bloqueo o aviso según regla.

### Historial, lagunas y concurrencia

- Mes sin obligación de cotizar, mes sin registro y obligación parcial como entradas diferentes.
- Mes duplicado o dos empleos coincidentes: no duplicar periodos y aplicar el límite según el régimen.
- Cambio de régimen, pluriactividad y periodos simultáneos.
- DT 41: caso incluido en su ámbito, caso excluido y caso con dato insuficiente; no inferir por sexo/hijos exclusivamente.
- Lagunas fuera del alcance validado: calcular módulos independientes no afectados y bloquear cuantía dependiente.

### Demorada y compatibilidades

- 12, 24, 30 y 31 meses de demora para el porcentaje actualmente soportado.
- Fecha de primera reunión de requisitos ordinarios ausente/no acreditada.
- Pago único y modalidad mixta RD 416/2026: hasta su implementación, deben aparecer como no disponibles/revisión necesaria, nunca inferirse del porcentaje.
- Flexible: supuestos por cuenta ajena y propia; umbrales de jornada 33% y 80% y valores inmediatamente exteriores; exclusiones.
- Activa y parcial: tests negativos de que no se publican resultados hasta su módulo jurídico independiente.

### Privacidad y reportes

- CSV solo local; sin fetch/XHR/beacon con bases o identificadores.
- Borrado de sesión y reinicio completo.
- Impresión/PDF: idioma correcto, sin datos de debug ni variables internas.
- Informe reproducible con versiones, reglas, parámetros, fecha y advertencias.
- Mismo input/versiones → mismo hash/datos calculados; cambio de versión → versión mostrada.

## 3. Cobertura cuantitativa objetivo

Antes de considerar maduro el núcleo contributivo:

- al menos 250 fixtures parametrizados entre escenarios positivos, negativos y fronteras;
- todos los tramos/meses de las tablas de coeficientes cubiertos;
- todas las fórmulas/años de transición cubiertos;
- golden cases revisados por persona distinta de quien implementó la fórmula;
- cada bug corregido se añade como regresión permanente.

El recuento no sustituye la calidad: cada fixture debe indicar fuente, supuesto, resultado esperado, tolerancia, revisión y motivo jurídico.

## 4. Datos de una fixture

Cada caso de referencia deberá contener:

- `caseId`, versión, fecha del hecho causante y régimen;
- datos de entrada sintéticos y anonimizados;
- fuente legal y artículo/disposición;
- estado de los datos (declarados, aportados, verificados o proyectados);
- resultado esperado por submódulo;
- cálculo paso a paso y tolerancia de redondeo;
- autor/revisor y fecha de aprobación;
- limitaciones conocidas.

No se utilizarán datos reales de clientes para construir fixtures sin base jurídica, minimización y anonimización adecuadas.

## 5. Gate por módulo

Un módulo pasa a `implemented` solo cuando dispone de regla versionada, fuente primaria, pruebas suficientes, resultados independientes, control de privacidad y aprobación jurídica profesional. Mientras falte cualquier punto, conserva `partial`, `blocked`, `not-implemented` o `out-of-scope`.

## 6. Release gate final

La publicación exige `npm run verify` limpio, pruebas de módulo, control de salida HTML, prueba real de red/privacidad en staging, revisión en móvil/teclado/lector de pantalla, revisión lingüística y jurídica de cada idioma publicado, revisión profesional del cálculo, evidencia de staging y autorización explícita. Una compilación correcta no constituye aprobación jurídica ni de producto.
