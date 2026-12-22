export interface LegalUpdate {
  date: string;
  effectiveDate?: string;
  updatedDate?: string;
  category: 'Laboral' | 'Extranjería' | 'Empresa';
  title: string;
  summary: string;
  impact: string;
  sourceLabel: string;
  sourceUrl: string;
  previousSourceLabel?: string;
  previousSourceUrl?: string;
  additionalSources?: Array<{ label: string; url: string }>;
}

export const legalUpdates: LegalUpdate[] = [
  {
    date: '16/12/2026',
    effectiveDate: '01/01/2027',
    updatedDate: '18/12/2026',
    category: 'Laboral',
    title: 'Revalorización de las pensiones y cambios en Seguridad Social para 2027',
    summary: 'El Real Decreto-ley 46/2026, publicado en el BOE el 16 de diciembre, fija para 2027 una revalorización general del 3,5 % de las pensiones contributivas de la Seguridad Social y de Clases Pasivas, con las excepciones previstas en la norma. También actualiza las pensiones mínimas por modalidad, las no contributivas y distintas reglas de cotización.',
    impact: 'La subida general no permite calcular por sí sola una pensión individual: las cuantías mínimas dependen del tipo de pensión y de las circunstancias aplicables. La norma también introduce referencias para las bases y cuotas de 2027 que conviene revisar por separado.',
    sourceLabel: 'BOE-A-2026-26373 · Real Decreto-ley 46/2026',
    sourceUrl: 'https://www.boe.es/eli/es/rdl/2026/12/15/46'
  },
  {
    date: '02/12/2026',
    updatedDate: '20/12/2026',
    category: 'Extranjería',
    title: 'Catálogo de Ocupaciones de Difícil Cobertura · cuarto trimestre de 2026',
    summary: 'La Resolución de 6 de noviembre de 2026 publica el catálogo del cuarto trimestre. Incluye ocupaciones de deporte profesional, Marina Mercante, carpintería metálica, instalaciones eléctricas y operación de grúas, con ámbitos territoriales que varían según la ocupación.',
    impact: 'La inclusión permite valorar la tramitación de una autorización inicial de residencia temporal y trabajo por cuenta ajena, pero no concede la autorización ni elimina el resto de requisitos. Hay que comprobar el código exacto, el territorio y la fecha de solicitud.',
    sourceLabel: 'BOE-A-2026-25347 · Resolución del catálogo Q4 2026',
    sourceUrl: 'https://www.boe.es/diario_boe/txt.php?id=BOE-A-2026-25347',
    additionalSources: [
      { label: 'Catálogo oficial Q4 2026 (PDF)', url: 'https://www.boe.es/boe/dias/2026/12/02/pdfs/BOE-A-2026-25347.pdf' }
    ]
  },
  {
    date: '18/11/2026',
    effectiveDate: '19/11/2026',
    updatedDate: '20/11/2026',
    category: 'Laboral',
    title: 'Actualización sobre información laboral y transparencia de condiciones',
    summary: 'El Real Decreto-ley 39/2026 modifica, entre otras normas, el Estatuto de los Trabajadores y el Real Decreto 723/2026. Desde el 19 de noviembre, la información sobre los elementos esenciales de la relación laboral debe facilitarse con independencia de la duración del contrato.',
    impact: 'Las empresas pueden necesitar revisar contratos, documentación de incorporación y procedimientos para atender solicitudes de información. La norma incluye disposiciones transitorias para determinadas relaciones de duración inferior a cuatro semanas que ya estaban vigentes.',
    sourceLabel: 'BOE-A-2026-24121 · Real Decreto-ley 39/2026',
    sourceUrl: 'https://www.boe.es/eli/es/rdl/2026/11/17/39',
    previousSourceLabel: 'BOE-A-2026-19200 · Real Decreto 723/2026',
    previousSourceUrl: 'https://www.boe.es/eli/es/rd/2026/09/09/723/con'
  },
  {
    date: '30/09/2026',
    effectiveDate: '01/10/2026',
    category: 'Empresa',
    title: 'Medidas laborales para determinadas empresas beneficiarias de ayudas',
    summary: 'El Real Decreto-ley 25/2026 establece, en su artículo 36, una limitación temporal para determinadas empresas beneficiarias de ayudas directas: hasta el 31 de diciembre de 2026 no podrán realizar determinados despidos por fuerza mayor o por causas económicas, técnicas, organizativas o de producción vinculadas a la situación a la que responde la norma.',
    impact: 'Solo afecta a empresas que estén dentro del supuesto previsto por la norma y a las causas y ayudas contempladas. Antes de adoptar una decisión conviene comprobar si la empresa está incluida y qué condiciones resultan aplicables.',
    sourceLabel: 'BOE-A-2026-20265 · Real Decreto-ley 25/2026',
    sourceUrl: 'https://www.boe.es/buscar/act.php?id=BOE-A-2026-20265'
  },
  {
    date: '22/09/2026',
    updatedDate: '20/11/2026',
    category: 'Extranjería',
    title: 'Sentencias del Tribunal Supremo sobre el Reglamento de Extranjería',
    summary: 'Dos sentencias publicadas en septiembre de 2026 declararon nulos varios preceptos o incisos del Reglamento aprobado por el Real Decreto 1155/2024. Una de ellas anuló íntegramente el artículo 197.2; las resoluciones no anulan el Reglamento completo.',
    impact: 'La sentencia de 8 de julio afecta a fragmentos de varios artículos sobre autorizaciones, vínculos familiares, menores y procedimiento electrónico. Para valorar un expediente hay que comprobar el precepto concreto, el fallo y el texto consolidado vigente.',
    sourceLabel: 'BOE-A-2026-19632 · Sentencia del Tribunal Supremo de 8/07/2026',
    sourceUrl: 'https://www.boe.es/buscar/doc.php?id=BOE-A-2026-19632',
    additionalSources: [
      { label: 'BOE-A-2026-19633 · Sentencia del Tribunal Supremo de 29/07/2026', url: 'https://www.boe.es/buscar/doc.php?id=BOE-A-2026-19633' },
      { label: 'Texto consolidado del Reglamento actualizado a 22/09/2026', url: 'https://www.boe.es/buscar/act.php?id=BOE-A-2024-24099&p=20260922&tn=6' },
      { label: 'BOE-A-2026-8284 · Real Decreto 316/2026', url: 'https://www.boe.es/eli/es/rd/2026/04/14/316' }
    ]
  },
  {
    date: '02/09/2026',
    category: 'Extranjería',
    title: 'Catálogo de Ocupaciones de Difícil Cobertura · tercer trimestre de 2026 (archivo)',
    summary: 'Este registro es un archivo histórico del tercer trimestre de 2026. Para contrataciones actuales debe consultarse el catálogo del cuarto trimestre, publicado en el BOE el 2 de diciembre de 2026. La inclusión de una ocupación permite tramitar la autorización inicial de residencia temporal y trabajo por cuenta ajena en los términos previstos por la normativa vigente.',
    impact: 'Este archivo solo sirve para contextualizar periodos anteriores. Para una solicitud actual hay que comprobar la ocupación, el ámbito territorial y el catálogo vigente en la fecha de solicitud.',
    sourceLabel: 'BOE-A-2026-18504 · Catálogo Q3 2026 (archivo)',
    sourceUrl: 'https://www.boe.es/diario_boe/txt.php?id=BOE-A-2026-18504'
  }
];
