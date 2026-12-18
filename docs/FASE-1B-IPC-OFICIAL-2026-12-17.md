# Fase 1B — IPC oficial del INE, trazabilidad y límites de cobertura

## Objetivo

Incorporar una instantánea versionada de los niveles mensuales del IPC nacional general del INE para actualizar las bases de cotización conforme a la ventana legal configurada por el motor. La fuente oficial se descarga de forma explícita desde un script Node ejecutado por el operador; el navegador solo lee el JSON público del mismo sitio.

## Serie contrastada

- Código INE: `IPC290751`.
- Nombre: Nacional. Índice general. Índice.
- Base: 2025.
- Frecuencia: mensual.
- Unidad: nivel de índice.
- Cobertura verificada en esta versión: desde `2002-01`.
- API: `https://servicios.ine.es/wstempus/js/ES/DATOS_SERIE/IPC290751?nult=1200&tip=AM`.
- Ficha de serie: `https://www.ine.es/consul/serie.do?d=true&nult=5&s=IPC290751`.

El sincronizador valida código, nombre, unidad, continuidad mensual, cobertura inicial, tipo de observación y antigüedad del último dato. Solo se utiliza una observación cuyo tipo indique expresamente que es definitiva. Los datos provisionales o de tipo desconocido no generan factores oficiales.

## Límite histórico que no se debe ocultar

La serie de niveles Base 2025 verificada comienza en enero de 2002. La serie histórica consultada de Base 1992 termina en diciembre de 2001. El INE documenta una renovación metodológica del IPC a partir de enero de 2002.

No se ha incorporado un coeficiente de enlace oficial con precisión suficiente ni una serie de niveles homogénea que permita reconstruir sin reservas los meses anteriores. La serie de variaciones mensuales Base 2025 consultada publica tasas redondeadas a una décima; encadenarlas no equivale a disponer de niveles mensuales exactos y puede acumular error. Por tanto, esta fase no mezcla ambas bases, no encadena variaciones redondeadas para fabricar índices y no inventa meses.

Consecuencia: las fechas de jubilación cuya ventana legal exija actualizar bases anteriores a `2002-01` no obtendrán una cuantía basada exclusivamente en IPC oficial con esta versión. El motor dejará esos factores como faltantes y bloqueará la cuantía completa. Un `ipc_factor` introducido manualmente en el CSV podrá utilizarse como dato aportado por el usuario, pero la cuantía se marcará como provisional/no verificada. La cobertura real depende de la fecha del hecho causante y de la fórmula legal aplicable; no se debe afirmar que todos los ejercicios futuros quedan cubiertos solo por tener una serie desde 2002.

## Fórmula y procedencia

Para las mensualidades que legalmente requieren actualización, el motor obtiene el factor como:

`índice INE del mes inmediatamente anterior al periodo de 24 mensualidades nominales / índice INE del mes de cotización`.

El periodo nominal y el mes objetivo se determinan por la lógica legal del motor y el año del hecho causante. La auditoría incluye el caso de mismo mes (factor 1), observaciones definitivas/provisionales, discontinuidades, meses faltantes, duplicados, contradicciones, cobertura insuficiente y fallo de red. Una descarga fallida no sustituye la instantánea anterior.

La instantánea registra código de serie, base, unidad, frecuencia, URL de API, ficha oficial, fechas de cobertura, fecha de consulta, número de observaciones y tipo de cada dato.

## Privacidad y funcionamiento

- El sincronizador descarga únicamente datos estadísticos públicos agregados del INE.
- Fecha de nacimiento, bases personales, CSV y circunstancias del usuario no se envían al INE.
- La página realiza únicamente una petición GET al archivo público del mismo origen: `/data/ine-ipc-monthly.json`.
- La ausencia de instantánea no provoca una petición al INE desde el navegador.
- No se envían los datos del formulario a servidores ni a analítica.

## Instalar y sincronizar

```bash
cd ~/Downloads
unzip -o lopez-jubilacion-ipc-fase1b-2026-12-17.zip
bash ~/Downloads/lopez-jubilacion-ipc-fase1b-2026-12-17/APLICAR-IPC-OFICIAL.sh \
  ~/Desktop/lopezmarquezabogados-web --verify
```

Después de instalar, desde la raíz del proyecto:

```bash
npm run retirement:sync-ipc
npm run verify
```

El script escribe `public/data/ine-ipc-monthly.json` mediante un fichero temporal y renombrado atómico. Si la fuente devuelve datos incorrectos, incompletos, antiguos o no disponibles, aborta y mantiene la instantánea existente.

## Fuera del alcance de esta fase

No se implementa el enlace de niveles pre-2002; no se automatizan lagunas, bases mínimas históricas, complemento de mínimos, ni topes económicos; tampoco se verifica la vida laboral o las bases ante TGSS/INSS. El IPC oficial valida la serie estadística, no el historial personal ni el derecho a pensión.

## Fuentes

- INE, API Tempus y documentación: `https://www.ine.es/dyngs/INEbase/es/operacion.htm?c=Estadistica_C&cid=1254736176802&idp=1254735976607`.
- INE, serie de niveles IPC290751 (Base 2025): URL de API y ficha indicadas arriba.
- INE, serie histórica IPC2401 (Base 1992), consultada para establecer el final de su cobertura en diciembre de 2001.
- INE, nota metodológica sobre renovación del IPC desde enero de 2002: ficha de la operación estadística.
- LGSS, artículo 209 y disposición transitoria aplicable al año del hecho causante: `https://www.boe.es/buscar/act.php?id=BOE-A-2015-11724`.
