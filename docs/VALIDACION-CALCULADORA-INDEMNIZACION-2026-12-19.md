# Validación técnica de la calculadora de indemnización

## Fuentes de referencia

- Estatuto de los Trabajadores, artículo 56 y disposición transitoria undécima: https://www.boe.es/buscar/act.php?id=BOE-A-2015-11430
- CGPJ, Guía legal y jurisprudencial de la herramienta de cálculo: https://www.poderjudicial.es/stfls/CGPJ/UTILIDADES/guiaCalculadoraIndemnizaciones.pdf
- CGPJ, nota de actualización de junio de 2020 sobre salario anualizado / 365, también en años bisiestos: https://www.poderjudicial.es/stfls/CGPJ/UTILIDADES/Nota%20actualizaci%C3%B3n%20gu%C3%ADa%20_%20junio-%202020_.pdf

## Cobertura automatizada

La batería `scripts/test-indemnizacion-calculator.mjs` contiene 20 pruebas: parseo estricto de fechas, año bisiesto, divisor salarial de 365, salario anual/mensual/diario, pagas ordinarias iguales de 12 a 16, prorrateo mensual CGPJ en ambos lados del límite de mes, 20 días y máximo de 360 días en el escenario objetivo, 33 días y máximo general de 720 días, doble tramo 45/33 días para contratos anteriores al 12-02-2012, límite excepcional de 1.260 días (42 × 30), frontera exacta de 1.260 días devengados antes del cambio, umbral exacto de 720 días devengados antes de la reforma y rechazo de fechas inválidas.

## Límites

- La herramienta ofrece escenarios económicos orientativos; no califica el despido ni determina que exista derecho a una indemnización concreta.
- El salario anual bruto real es el dato preferente cuando las pagas extraordinarias no son iguales, hay variables o existen conceptos que requieren análisis. La conversión mensual × número de pagas solo representa pagas iguales.
- El motor usa un único salario diario de referencia para todo el periodo; no reconstruye automáticamente cambios salariales históricos, retribución en especie, bonus variables ni periodos con jornada o salario distinto. Esos supuestos requieren determinar profesionalmente el salario regulador antes de tomar el resultado como referencia.
- La batería automatizada no es una certificación jurídica ni sustituye la comparación de un expediente con la herramienta oficial del CGPJ ni la revisión profesional de los conceptos salariales.
- Antes de promocionar la calculadora como una referencia, deben documentarse casos patrón revisados por el despacho y contrastarse con el resultado oficial del CGPJ, incluyendo contratos con más de un tramo salarial, reducciones o ampliaciones de jornada, conceptos variables y pagas desiguales.
