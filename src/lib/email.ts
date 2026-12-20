import { site } from './site';

export type ContactEmailData = {
  id: string; reference: string; locale: 'es' | 'en' | 'ca'; name: string; email: string;
  phone: string; area: string; relevantDate: string; message: string; sourcePath: string; firstTouchPath: string;
};
export type ContactEmailMessage = { subject: string; html: string; text: string };

const C = { ink: '#15261f', cream: '#f7f3eb', paper: '#fffdf8', sand: '#e8dcc8', goldText: '#87622f', line: '#d9d2c7', muted: '#646862', white: '#ffffff' };
const LOGO_URL = `${site.url}/brand/email-logo.png`;
function esc(value: unknown): string {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' })[ch] ?? ch);
}
function safeSubject(value: string): string { return value.replace(/[\r\n]+/g, ' ').trim().slice(0, 120); }
function field(label: string, value: string, last = false): string {
  return `<div style="${last ? '' : `border-bottom:1px solid ${C.line};margin:0 0 15px;padding:0 0 15px;`}"><div style="margin:0 0 5px;font-size:11px;line-height:1.4;font-weight:700;letter-spacing:.7px;text-transform:uppercase;color:${C.muted};">${esc(label)}</div><div style="font-size:15px;line-height:1.6;color:${C.ink};">${value}</div></div>`;
}
function block(title: string, body: string, accent = false): string {
  return `<div style="margin:0 0 21px;padding:20px;background:${accent ? C.sand : C.cream};border:1px solid ${C.line};border-radius:12px;"><div style="margin:0 0 15px;font-size:12px;line-height:1.4;font-weight:700;letter-spacing:.8px;text-transform:uppercase;color:${C.goldText};">${esc(title)}</div>${body}</div>`;
}
function layout(lang: 'es' | 'en' | 'ca', content: string, preheader: string): string {
  const footer = lang === 'ca' ? 'Aquest correu s’ha enviat perquè has enviat una consulta a través del web de López Márquez Abogados.' : lang === 'es' ? 'Este correo se ha enviado porque has enviado una consulta a través de la web de López Márquez Abogados.' : 'This email was sent because you submitted an enquiry through the López Márquez Abogados website.';
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="x-apple-disable-message-reformatting"><meta name="format-detection" content="telephone=no,date=no,address=no,email=no"><title>${esc(site.name)}</title></head><body style="margin:0;padding:0;background:${C.cream};font-family:Arial,Helvetica,sans-serif;color:${C.ink};-webkit-text-size-adjust:100%;"><div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;visibility:hidden;">${esc(preheader)}</div><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;background:${C.cream};"><tr><td align="center" style="padding:25px 12px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:660px;background:${C.paper};"><tr><td align="center" style="padding:27px 24px 24px;background:${C.ink};"><a href="${esc(site.url)}" target="_blank" style="display:inline-block;text-decoration:none;"><img src="${esc(LOGO_URL)}" width="270" alt="${esc(site.name)}" style="display:block;width:270px;max-width:100%;height:auto;border:0;"></a><div style="margin-top:9px;font-family:Georgia,Times New Roman,serif;font-size:11px;letter-spacing:2px;color:${C.sand};">${lang === 'ca' ? 'BARCELONA · ESPANYA' : 'BARCELONA · ESPAÑA'}</div></td></tr><tr><td style="padding:31px 30px 34px;font-size:15px;line-height:1.7;color:${C.ink};">${content}</td></tr><tr><td align="center" style="padding:23px 24px 26px;background:${C.cream};border-top:1px solid ${C.line};"><div style="font-size:14px;font-weight:700;line-height:1.5;color:${C.ink};">${esc(site.name)}</div><div style="margin-top:4px;font-size:12px;line-height:1.5;color:${C.muted};">${esc(site.address.street)} · ${esc(site.address.postalCode)} ${esc(site.address.locality)}</div><div style="margin-top:7px;font-size:12px;"><a href="${esc(site.url)}" target="_blank" style="color:${C.goldText};text-decoration:none;">lopezmarquezabogados.com</a></div></td></tr></table><div style="max-width:660px;margin:12px auto 0;padding:0 8px;text-align:center;font-size:10px;line-height:1.5;color:${C.muted};">${esc(footer)}</div></td></tr></table></body></html>`;
}
function button(label: string, url: string): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td style="background:${C.ink};border-radius:8px;"><a href="${esc(url)}" target="_blank" style="display:inline-block;padding:13px 20px;color:${C.white};font-size:14px;line-height:1.2;font-weight:700;text-decoration:none;">${esc(label)}</a></td></tr></table>`;
}
function mailto(email: string, subject: string): string { return `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject)}`; }


function localizedArea(area: string, locale: ContactEmailData['locale']): string {
  const labels: Record<string, { es: string; en: string; ca: string }> = {
    'Laboral': { es: 'Laboral', en: 'Employment', ca: 'Dret laboral' },
    'Extranjería': { es: 'Extranjería', en: 'Immigration', ca: 'Estrangeria' },
    'Empresas': { es: 'Empresas', en: 'Business', ca: 'Empreses' },
    'Otras áreas': { es: 'Otras áreas', en: 'Other legal matters', ca: 'Altres àrees' },
    'Employment': { es: 'Laboral', en: 'Employment', ca: 'Dret laboral' },
    'Immigration': { es: 'Extranjería', en: 'Immigration', ca: 'Estrangeria' },
    'Business': { es: 'Empresas', en: 'Business', ca: 'Empreses' },
    'Other legal matters': { es: 'Otras áreas', en: 'Other legal matters', ca: 'Altres àrees' }
  };
  return labels[area]?.[locale] ?? area;
}

export function buildInternalContactEmail(d: ContactEmailData): ContactEmailMessage {
  const es = d.locale === 'es';
  const ca = d.locale === 'ca';
  const areaLabel = localizedArea(d.area, d.locale);
  const l = ca
    ? { title:'Nova consulta des del web', intro:'Informació rebuda a través del formulari de contacte.', person:'Persona interessada', details:'Detalls de la consulta', area:'Àrea', name:'Nom', email:'Correu electrònic', phone:'Telèfon', date:'Data rellevant', ref:'Referència', source:'Pàgina anterior al contacte', firstSource:'Primera pàgina de la sessió', message:'Situació', reply:'Respondre a la persona interessada', none:'No indicat' }
    : es
      ? { title:'Nueva consulta desde la web', intro:'Información recibida a través del formulario de contacto.', person:'Persona interesada', details:'Detalles de la consulta', area:'Área', name:'Nombre', email:'Email', phone:'Teléfono', date:'Fecha relevante', ref:'Referencia', source:'Página anterior al contacto', firstSource:'Primera página de la sesión', message:'Situación', reply:'Responder al cliente', none:'No indicado' }
      : { title:'New website enquiry', intro:'Information received through the website contact form.', person:'Prospective client', details:'Enquiry details', area:'Area', name:'Name', email:'Email', phone:'Phone', date:'Relevant date', ref:'Reference', source:'Page before contact', firstSource:'First page in session', message:'Situation', reply:'Reply to client', none:'Not provided' };
  const msg = esc(d.message).replace(/\n/g, '<br>');
  const html = `<div style="display:inline-block;padding:6px 10px;border-radius:999px;background:${C.sand};color:${C.goldText};font-size:10px;font-weight:700;letter-spacing:1px;text-transform:uppercase;">${ca ? 'Nova consulta' : es ? 'Nueva consulta' : 'New enquiry'}</div><h1 style="margin:16px 0 10px;font-family:Georgia,Times New Roman,serif;font-weight:400;font-size:29px;line-height:1.2;color:${C.ink};">${esc(l.title)}</h1><p style="margin:0 0 22px;color:${C.muted};">${esc(l.intro)}</p>${block(l.person, `${field(l.name, esc(d.name))}${field(l.email, `<a href="mailto:${esc(d.email)}" style="color:${C.goldText};text-decoration:none;">${esc(d.email)}</a>`)}${field(l.phone, esc(d.phone || l.none))}${field(l.ref, `<strong>${esc(d.reference)}</strong>`, true)}`, true)}${block(l.details, `${field(l.area, esc(areaLabel))}${field(l.date, esc(d.relevantDate || l.none))}${field(l.firstSource, esc(d.firstTouchPath || l.none))}${field(l.source, esc(d.sourcePath), true)}`)}${block(l.message, `<div style="font-size:15px;line-height:1.7;color:${C.ink};">${msg}</div>`)}<div style="padding-top:20px;border-top:1px solid ${C.line};">${button(l.reply, mailto(d.email, ca ? `Consulta web · ${areaLabel}` : es ? `Consulta web · ${areaLabel}` : `Website enquiry · ${areaLabel}`))}<p style="font-size:11px;color:${C.muted};">${ca ? 'El botó obre un correu adreçat a la persona interessada.' : es ? 'El botón abre un correo dirigido a la persona interesada.' : 'This button opens an email addressed to the prospective client.'}</p></div>`;
  const text = `${l.title}\n${l.ref}: ${d.reference}\n${l.area}: ${areaLabel}\n${l.name}: ${d.name}\n${l.email}: ${d.email}\n${l.phone}: ${d.phone || l.none}\n${l.date}: ${d.relevantDate || l.none}\n${l.firstSource}: ${d.firstTouchPath || l.none}\n${l.source}: ${d.sourcePath}\n\n${l.message}:\n${d.message}\n`;
  return { subject: safeSubject(ca ? `Nova consulta web · ${areaLabel} · ${d.name}` : es ? `Nueva consulta web · ${areaLabel} · ${d.name}` : `New website enquiry · ${areaLabel} · ${d.name}`), html: layout(d.locale, html, ca ? `Nova consulta de ${d.name}` : es ? `Nueva consulta de ${d.name}` : `New enquiry from ${d.name}`), text };
}

export function buildCustomerContactEmail(d: ContactEmailData): ContactEmailMessage {
  const es = d.locale === 'es';
  const ca = d.locale === 'ca';
  const areaLabel = localizedArea(d.area, d.locale);
  const x = ca
    ? { badge:'Consulta rebuda', greeting:`Hola ${d.name},`, lead:'Hem rebut correctament la teva consulta.', thanks:'Gràcies per contactar amb López Márquez Abogados. Revisarem la informació que ens has facilitat per entendre la qüestió i la possible urgència.', nextTitle:'Què passa ara?', steps:['Revisem la informació inicial.','Ordenem els fets i les dates rellevants.','Ens posarem en contacte amb tu si necessitem aclarir algun punt o explicar-te el pas següent.'], copy:'Còpia de la teva consulta', area:'Àrea', date:'Data rellevant', phone:'Telèfon', message:'Missatge', reference:'Referència', save:'Desa aquesta referència per si necessites ampliar la informació.', add:'Vols afegir alguna cosa més?', addText:'Pots respondre directament a aquest correu per ampliar, corregir o completar la informació que ens has enviat.', caution:'No enviïs DNI, NIE, passaport, dades bancàries, documentació mèdica ni altres documents sensibles fins que el despatx t’indiqui el canal adequat.', sign:'Salutacions,' }
    : es
    ? { badge:'Consulta recibida', greeting:`Hola ${d.name},`, lead:'Hemos recibido correctamente tu consulta.', thanks:'Gracias por contactar con López Márquez Abogados. Revisaremos la información que nos has facilitado para entender el asunto y su posible urgencia.', nextTitle:'¿Qué ocurre ahora?', steps:['Revisamos la información inicial.','Ordenamos los hechos y las fechas relevantes.','Nos ponemos en contacto contigo si necesitamos aclarar algo o para indicarte el siguiente paso.'], copy:'Copia de tu consulta', area:'Área', date:'Fecha relevante', phone:'Teléfono', message:'Mensaje', reference:'Referencia', save:'Guarda esta referencia por si necesitas ampliar la información.', add:'¿Quieres añadir algo más?', addText:'Puedes responder directamente a este correo para ampliar, corregir o completar la información que nos has enviado.', caution:'No envíes DNI, NIE, pasaporte, datos bancarios, documentación médica ni otros documentos sensibles hasta que el despacho te indique el canal adecuado.', sign:'Un saludo,' }
    : { badge:'Enquiry received', greeting:`Hello ${d.name},`, lead:'We have received your enquiry successfully.', thanks:'Thank you for contacting López Márquez Abogados. We will review the information you provided to understand the matter and any potential urgency.', nextTitle:'What happens now?', steps:['We review the initial information.','We organise the facts and relevant dates.','We will contact you if we need clarification or to explain the next step.'], copy:'Copy of your enquiry', area:'Area', date:'Relevant date', phone:'Phone', message:'Message', reference:'Reference', save:'Keep this reference in case you need to add further information.', add:'Need to add anything else?', addText:'You can reply directly to this email to add, correct or complete the information you have sent us.', caution:'Do not send ID documents, passport details, bank details, medical records or other sensitive documents until the firm gives you the appropriate channel.', sign:'Best regards,' };
  const msg = esc(d.message).replace(/\n/g, '<br>');
  const html = `<div style="display:inline-block;padding:6px 10px;border-radius:999px;background:${C.sand};color:${C.goldText};font-size:10px;font-weight:700;letter-spacing:1px;text-transform:uppercase;">${x.badge}</div><h1 style="margin:18px 0 14px;font-family:Georgia,Times New Roman,serif;font-weight:400;font-size:29px;line-height:1.2;color:${C.ink};">${esc(x.greeting)}</h1><p style="font-size:19px;line-height:1.5;font-weight:700;">${esc(x.lead)}</p><p style="margin:0 0 24px;color:${C.muted};">${esc(x.thanks)}</p>${block(x.nextTitle, x.steps.map((v,i)=>`<p style="margin:0 0 ${i===2?0:11}px;"><strong>0${i+1} ·</strong> ${esc(v)}</p>`).join(''))}${block(x.copy, `${field(x.area, esc(areaLabel))}${field(x.date, esc(d.relevantDate || (ca ? 'No indicada' : es ? 'No indicada' : 'Not specified')))}${field(x.phone, esc(d.phone || (ca ? 'No indicat' : es ? 'No indicado' : 'Not provided')))}${field(x.message, msg, true)}`)}<div style="margin:0 0 22px;padding:18px 20px;background:${C.sand};border-radius:10px;"><div style="font-size:11px;font-weight:700;letter-spacing:.7px;text-transform:uppercase;color:${C.goldText};">${x.reference}</div><div style="margin-top:5px;font-size:18px;font-weight:700;color:${C.ink};">${esc(d.reference)}</div><div style="margin-top:5px;font-size:12px;line-height:1.5;color:${C.muted};">${esc(x.save)}</div></div><div style="margin:0 0 22px;padding-top:20px;border-top:1px solid ${C.line};"><h2 style="margin:0 0 8px;font-family:Georgia,Times New Roman,serif;font-size:22px;font-weight:400;">${esc(x.add)}</h2><p style="margin:0;color:${C.muted};">${esc(x.addText)}</p></div><div style="padding:14px 16px;background:${C.cream};border:1px solid ${C.line};border-radius:10px;font-size:12px;line-height:1.6;color:${C.muted};"><strong style="color:${C.ink};">${ca ? 'Important:' : es ? 'Importante:' : 'Important:'}</strong> ${esc(x.caution)}</div><p style="margin:24px 0 0;">${esc(x.sign)}<br><br><strong>${esc(site.name)}</strong></p>`;
  const text = ca
    ? `Hola ${d.name},

Hem rebut correctament la teva consulta.

${x.thanks}

Què passa ara?
1. ${x.steps[0]}
2. ${x.steps[1]}
3. ${x.steps[2]}

Còpia de la teva consulta
Àrea: ${areaLabel}
Data rellevant: ${d.relevantDate || 'No indicada'}
Telèfon: ${d.phone || 'No indicat'}
Missatge:
${d.message}

Referència: ${d.reference}

${x.add}
${x.addText}

${x.caution}

${x.sign}
${site.name}
`
    : es
    ? `Hola ${d.name},\n\nHemos recibido correctamente tu consulta.\n\n${x.thanks}\n\n¿Qué ocurre ahora?\n1. ${x.steps[0]}\n2. ${x.steps[1]}\n3. ${x.steps[2]}\n\nCopia de tu consulta\nÁrea: ${areaLabel}\nFecha relevante: ${d.relevantDate || 'No indicada'}\nTeléfono: ${d.phone || 'No indicado'}\nMensaje:\n${d.message}\n\nReferencia: ${d.reference}\n\n${x.add}\n${x.addText}\n\n${x.caution}\n\n${x.sign}\n${site.name}\n`
    : `Hello ${d.name},\n\nWe have received your enquiry successfully.\n\n${x.thanks}\n\nWhat happens now?\n1. ${x.steps[0]}\n2. ${x.steps[1]}\n3. ${x.steps[2]}\n\nCopy of your enquiry\nArea: ${areaLabel}\nRelevant date: ${d.relevantDate || 'Not specified'}\nPhone: ${d.phone || 'Not provided'}\nMessage:\n${d.message}\n\nReference: ${d.reference}\n\n${x.add}\n${x.addText}\n\n${x.caution}\n\n${x.sign}\n${site.name}\n`;
  return { subject: safeSubject(ca ? 'Hem rebut la teva consulta · López Márquez Abogados' : es ? 'Hemos recibido tu consulta · López Márquez Abogados' : 'We have received your enquiry · López Márquez Abogados'), html: layout(d.locale, html, ca ? 'Hem rebut correctament la teva consulta.' : es ? 'Hemos recibido tu consulta correctamente.' : 'We have received your enquiry successfully.'), text };
}
