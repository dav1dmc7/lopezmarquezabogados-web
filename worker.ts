/// <reference path="./worker-configuration.d.ts" />

import { buildCustomerContactEmail, buildInternalContactEmail, type ContactEmailData, type ContactEmailMessage } from './src/lib/email';
import { site } from './src/lib/site';
import { verifyTurnstileToken } from './src/lib/turnstile';

const json = (body: Record<string, unknown>, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  },
});
const permanentRedirect = (url: URL, cacheControl: string) => new Response(null, {
  status: 301,
  headers: { Location: url.toString(), 'Cache-Control': cacheControl },
});

const clean = (value: unknown, max: number) => String(value ?? '').trim().slice(0, max);
const validEmail = (value: string) => value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
const MAX_REQUEST_BYTES = 32 * 1024;

class RequestBodyTooLarge extends Error {}

async function readBoundedBody(request: Request): Promise<string> {
  const declaredLength = Number(request.headers.get('Content-Length'));
  if (Number.isFinite(declaredLength) && declaredLength > MAX_REQUEST_BYTES) throw new RequestBodyTooLarge();
  if (!request.body) return '';

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    totalBytes += value.byteLength;
    if (totalBytes > MAX_REQUEST_BYTES) {
      try { await reader.cancel(); } catch {}
      throw new RequestBodyTooLarge();
    }
    chunks.push(value);
  }

  const body = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder('utf-8', { fatal: true }).decode(body);
}



const RESEND_TIMEOUT_MS = 8000;
async function sendViaResend(apiKey: string, message: ContactEmailMessage, recipient: string, replyTo?: string): Promise<void> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), RESEND_TIMEOUT_MS);
  try {
    const payload: Record<string, unknown> = { from: site.emailFrom, to: [recipient], subject: message.subject, html: message.html, text: message.text };
    if (replyTo) payload.reply_to = replyTo;
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST', headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload), signal: controller.signal,
    });
    const result = await response.json().catch(() => ({} as Record<string, unknown>)) as Record<string, unknown>;
    if (!response.ok || typeof result.id !== 'string' || !result.id) {
      const code = typeof result.name === 'string' ? result.name : `http_${response.status}`;
      throw new Error(`resend_${code}`);
    }
  } finally { clearTimeout(timeout); }
}
async function sendViaCloudflare(env: Env, message: ContactEmailMessage, recipient: string, replyTo: string): Promise<void> {
  const result = await env.EMAIL.send({ from: 'web@lopezmarquezabogados.com', to: recipient, replyTo, subject: message.subject, text: message.text, html: message.html });
  if (!result?.messageId) throw new Error('cloudflare_email_missing_id');
}
type DeliveryStatus = 'sent' | 'pending' | 'failed';
type ProviderStatus = 'resend' | 'cloudflare_fallback' | 'mixed' | 'none';
async function sendContactMessages(env: Env, internalMessage: ContactEmailMessage, customerMessage: ContactEmailMessage, customerEmail: string): Promise<{ internal: DeliveryStatus; customer: DeliveryStatus; provider: ProviderStatus }> {
  const apiKey = String((env as Env & { RESEND_API_KEY?: string }).RESEND_API_KEY ?? '').trim();
  if (apiKey) {
    const [internalResult, customerResult] = await Promise.allSettled([
      sendViaResend(apiKey, internalMessage, site.email, customerEmail),
      sendViaResend(apiKey, customerMessage, customerEmail, site.email),
    ]);
    let internal: DeliveryStatus = internalResult.status === 'fulfilled' ? 'sent' : 'failed';
    const customer: DeliveryStatus = customerResult.status === 'fulfilled' ? 'sent' : 'failed';
    let provider: ProviderStatus = 'resend';
    if (internalResult.status === 'rejected') {
      console.warn('Resend internal notification failed; attempting Cloudflare fallback.');
      provider = 'mixed';
      try { await sendViaCloudflare(env, internalMessage, site.email, customerEmail); internal = 'sent'; }
      catch (_) { internal = 'failed'; }
    }
    if (customerResult.status === 'rejected') console.warn('Resend customer confirmation failed; remains pending.');
    return { internal, customer, provider };
  }
  console.warn('RESEND_API_KEY missing; only attempting internal Cloudflare fallback.');
  try { await sendViaCloudflare(env, internalMessage, site.email, customerEmail); return { internal: 'sent', customer: 'pending', provider: 'cloudflare_fallback' }; }
  catch (_) { return { internal: 'failed', customer: 'pending', provider: 'cloudflare_fallback' }; }
}



const ANALYTICS_EVENT_NAMES = new Set([
  'page_view', 'contact_click', 'cta_click', 'form_start', 'form_submit_attempt',
  'form_error', 'contact_success', 'scroll_depth', 'calculator_complete',
  'calculator_error', 'immigration_triage_start', 'immigration_triage_complete',
  'immigration_triage_email_click', 'company_assessment_continue', 'engagement'
]);
const PIPELINE_STAGES = new Set(['new', 'under_review', 'qualified', 'proposal_sent', 'client', 'not_accepted', 'referred', 'spam']);
const ACCESS_JWKS_CACHE = new Map<string, { expiresAt: number; keys: JsonWebKey[] }>();

function decodeBase64Url(value: string): Uint8Array {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized + '='.repeat((4 - normalized.length % 4) % 4);
  const binary = atob(padded);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

function safeUuid(value: unknown): value is string {
  return typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

function pageCategory(path: string): string {
  if (path === '/contacto' || path === '/en/contact' || path === '/ca/contacte' || path.startsWith('/consulta-enviada') || path.startsWith('/en/contact/sent') || path.startsWith('/ca/consulta-rebuda')) return 'contact';
  if (path === '/laboral' || path.startsWith('/laboral/') || path === '/ca/dret-laboral' || path.startsWith('/ca/dret-laboral/')) return 'labor';
  if (path === '/extranjeria' || path.startsWith('/extranjeria/') || path === '/ca/estrangeria' || path.startsWith('/ca/estrangeria/')) return 'immigration';
  if (path === '/empresas' || path.startsWith('/empresas/') || path.startsWith('/en/business') || path === '/ca/empreses' || path.startsWith('/ca/empreses/')) return 'business';
  if (path.startsWith('/en/employment')) return 'labor';
  if (path === '/recursos' || path.startsWith('/recursos/') || path.startsWith('/en/resources') || path === '/ca/recursos' || path.startsWith('/ca/recursos/')) return 'resources';
  if (path.startsWith('/actualidad') || path === '/ca/actualitat-juridica' || path.startsWith('/ca/actualitat/')) return 'news';
  if (path.startsWith('/en/legal-updates')) return 'news';
  return 'other';
}

async function getAccessJwks(teamDomain: string): Promise<JsonWebKey[]> {
  const cached = ACCESS_JWKS_CACHE.get(teamDomain);
  if (cached && cached.expiresAt > Date.now()) return cached.keys;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch(`https://${teamDomain}/cdn-cgi/access/certs`, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!response.ok) throw new Error('access_jwks_unavailable');
    const payload = await response.json() as { keys?: JsonWebKey[] };
    if (!Array.isArray(payload.keys) || payload.keys.length === 0) throw new Error('access_jwks_invalid');
    ACCESS_JWKS_CACHE.set(teamDomain, { keys: payload.keys, expiresAt: Date.now() + 60 * 60 * 1000 });
    return payload.keys;
  } finally {
    clearTimeout(timeout);
  }
}

async function verifyCloudflareAccess(request: Request, env: Env): Promise<{ ok: true; email: string } | { ok: false }> {
  const settings = env as Env & { CF_ACCESS_TEAM_DOMAIN?: string; CF_ACCESS_AUD?: string; ACCESS_ALLOWED_EMAILS?: string };
  const teamDomain = String(settings.CF_ACCESS_TEAM_DOMAIN ?? '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/$/, '');
  const audience = String(settings.CF_ACCESS_AUD ?? '').trim();
  const allowedEmails = String(settings.ACCESS_ALLOWED_EMAILS ?? '').split(',').map((item) => item.trim().toLowerCase()).filter(Boolean);
  const token = request.headers.get('Cf-Access-Jwt-Assertion') ?? '';
  if (!teamDomain || !audience || allowedEmails.length === 0 || !token) return { ok: false };
  if (!/^[a-z0-9.-]+\.cloudflareaccess\.com$/.test(teamDomain)) return { ok: false };

  try {
    const segments = token.split('.');
    if (segments.length !== 3) return { ok: false };
    const header = JSON.parse(new TextDecoder().decode(decodeBase64Url(segments[0]))) as { alg?: string; kid?: string };
    const claims = JSON.parse(new TextDecoder().decode(decodeBase64Url(segments[1]))) as {
      iss?: string; aud?: string | string[]; exp?: number; nbf?: number; email?: string;
    };
    if (header.alg !== 'RS256' || !header.kid) return { ok: false };
    if (claims.iss !== `https://${teamDomain}`) return { ok: false };
    const tokenAudiences = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
    if (!tokenAudiences.includes(audience)) return { ok: false };
    const now = Math.floor(Date.now() / 1000);
    if (typeof claims.exp !== 'number' || claims.exp <= now || (typeof claims.nbf === 'number' && claims.nbf > now + 30)) return { ok: false };
    const email = String(claims.email ?? '').trim().toLowerCase();
    if (!email || !allowedEmails.includes(email)) return { ok: false };

    const jwks = await getAccessJwks(teamDomain);
    const jwk = jwks.find((candidate) => (candidate as JsonWebKey & { kid?: string }).kid === header.kid);
    if (!jwk) return { ok: false };
    const publicKey = await crypto.subtle.importKey('jwk', jwk, {
      name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256'
    }, false, ['verify']);
    // Copy the JWT signature into a definite ArrayBuffer for the Web Crypto API.
    const signature = decodeBase64Url(segments[2]);
    const signatureBuffer = new ArrayBuffer(signature.byteLength);
    new Uint8Array(signatureBuffer).set(signature);
    const signatureValid = await crypto.subtle.verify(
      'RSASSA-PKCS1-v1_5', publicKey, signatureBuffer,
      new TextEncoder().encode(`${segments[0]}.${segments[1]}`)
    );
    return signatureValid ? { ok: true, email } : { ok: false };
  } catch {
    return { ok: false };
  }
}

async function saveAnalyticsEvent(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'POST') return json({ ok: false, error: 'method_not_allowed' }, 405);
  const origin = request.headers.get('Origin');
  const url = new URL(request.url);
  if (origin !== url.origin) return json({ ok: false, error: 'origin_not_allowed' }, 403);
  const consent = (request.headers.get('Cookie') ?? '').split(';').map((part) => part.trim()).includes('lm_consent=analytics');
  if (!consent) return json({ ok: false, error: 'consent_required' }, 403);
  if (!(request.headers.get('Content-Type') ?? '').toLowerCase().startsWith('application/json')) {
    return json({ ok: false, error: 'invalid_content_type' }, 415);
  }
  let body: Record<string, unknown>;
  try {
    const raw = await readBoundedBody(request);
    if (new TextEncoder().encode(raw).byteLength > 4096) return json({ ok: false, error: 'payload_too_large' }, 413);
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return json({ ok: false, error: 'invalid_json' }, 400);
    body = parsed as Record<string, unknown>;
  } catch {
    return json({ ok: false, error: 'invalid_body' }, 400);
  }

  const eventName = clean(body.event_name, 48);
  const visitorId = body.visitor_id;
  const sessionId = body.session_id;
  if (!ANALYTICS_EVENT_NAMES.has(eventName) || !safeUuid(visitorId) || !safeUuid(sessionId)) {
    return json({ ok: false, error: 'invalid_event' }, 422);
  }
  const locale = body.locale === 'en' ? 'en' : body.locale === 'ca' ? 'ca' : body.locale === 'es' ? 'es' : '';
  if (!locale) return json({ ok: false, error: 'invalid_locale' }, 422);
  const rawPath = clean(body.path, 180).split('?')[0].split('#')[0];
  const path = /^\/(?!\/)[A-Za-z0-9/_-]{0,179}$/.test(rawPath) ? rawPath : '';
  if (!path || path.startsWith('/gestion-captacion') || path.startsWith('/api/')) return json({ ok: false, error: 'invalid_path' }, 422);
  const safeChannelValues = new Set(['whatsapp', 'phone', 'email', 'contact_form', 'cta', 'internal', 'external']);
  const channelCandidate = clean(body.channel, 24);
  const channel = safeChannelValues.has(channelCandidate) ? channelCandidate : '';
  const referrerHost = clean(body.referrer_host, 120).toLowerCase();
  const safeHost = /^[a-z0-9.-]{1,120}$/.test(referrerHost) ? referrerHost : '';
  const depth = Number(body.depth);
  const activeSeconds = Number(body.active_seconds);
  const toolNameCandidate = clean(body.tool_name, 40);
  const safeTools = new Set(['indemnity_calculator', 'immigration_triage', 'company_assessment']);
  const toolName = safeTools.has(toolNameCandidate) ? toolNameCandidate : '';
  const areaCandidate = clean(body.contact_area, 40);
  const safeAreas = new Set(['Laboral', 'Extranjería', 'Empresas', 'Otras áreas', 'Employment', 'Immigration', 'Business', 'Other legal matters']);
  const contactArea = safeAreas.has(areaCandidate) ? areaCandidate : '';
  const depthValue = Number.isInteger(depth) && depth >= 0 && depth <= 100 ? depth : null;
  const activeValue = Number.isInteger(activeSeconds) && activeSeconds >= 0 && activeSeconds <= 3600 ? activeSeconds : null;
  const now = new Date().toISOString();

  const rate = await env.lopezmarquez_consultas.prepare(
    "SELECT COUNT(*) AS count FROM analytics_events WHERE session_id = ? AND datetime(created_at) >= datetime('now', '-1 minute')"
  ).bind(sessionId).first<{ count: number }>();
  if (Number(rate?.count ?? 0) >= 60) return json({ ok: false, error: 'rate_limited' }, 429);

  await env.lopezmarquez_consultas.prepare(`INSERT INTO analytics_events
    (id, created_at, visitor_id, session_id, event_name, locale, path, page_category, referrer_host, channel, depth, active_seconds, tool_name, contact_area)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .bind(crypto.randomUUID(), now, visitorId, sessionId, eventName, locale, path, pageCategory(path), safeHost, channel, depthValue, activeValue, toolName, contactArea)
    .run();
  return json({ ok: true }, 202);
}

async function getDashboardData(url: URL, env: Env): Promise<Response> {
  const daysParam = url.searchParams.get('days');
  const days = daysParam === '7' || daysParam === '90' ? Number(daysParam) : 30;
  const modifier = `-${days} days`;
  const db = env.lopezmarquez_consultas;
  const [totalsResult, pageResult, categoryResult, channelResult, referrerResult, dailyResult, pipelineResult, areaResult, enquiryCountResult, leadResult, landingResult, journeyResult] = await Promise.all([
    db.prepare(`SELECT COUNT(DISTINCT visitor_id) AS visitors, COUNT(DISTINCT session_id) AS sessions,
      SUM(CASE WHEN event_name='page_view' THEN 1 ELSE 0 END) AS page_views,
      SUM(CASE WHEN event_name='contact_click' THEN 1 ELSE 0 END) AS contact_clicks,
      COUNT(DISTINCT CASE WHEN event_name='contact_click' THEN session_id END) AS contact_click_sessions,
      SUM(CASE WHEN event_name='cta_click' THEN 1 ELSE 0 END) AS cta_clicks,
      COUNT(DISTINCT CASE WHEN event_name='cta_click' THEN session_id END) AS cta_click_sessions,
      SUM(CASE WHEN event_name='form_start' THEN 1 ELSE 0 END) AS form_starts,
      COUNT(DISTINCT CASE WHEN event_name='form_start' THEN session_id END) AS form_start_sessions,
      SUM(CASE WHEN event_name='form_submit_attempt' THEN 1 ELSE 0 END) AS form_submit_attempts,
      COUNT(DISTINCT CASE WHEN event_name='form_submit_attempt' THEN session_id END) AS form_submit_sessions,
      SUM(CASE WHEN event_name='contact_success' THEN 1 ELSE 0 END) AS contact_successes,
      COUNT(DISTINCT CASE WHEN event_name='contact_success' THEN session_id END) AS contact_success_sessions,
      SUM(CASE WHEN event_name='form_error' THEN 1 ELSE 0 END) AS form_errors,
      COUNT(DISTINCT CASE WHEN event_name='form_error' THEN session_id END) AS form_error_sessions
      FROM analytics_events WHERE datetime(created_at) >= datetime('now', ?)`)
      .bind(modifier).first<Record<string, number>>(),
    db.prepare(`SELECT path, page_category, SUM(CASE WHEN event_name='page_view' THEN 1 ELSE 0 END) AS page_views,
      COUNT(DISTINCT session_id) AS sessions FROM analytics_events WHERE datetime(created_at) >= datetime('now', ?)
      GROUP BY path, page_category ORDER BY page_views DESC LIMIT 12`).bind(modifier).all(),
    db.prepare(`SELECT page_category, COUNT(DISTINCT session_id) AS sessions, SUM(CASE WHEN event_name='page_view' THEN 1 ELSE 0 END) AS page_views
      FROM analytics_events WHERE datetime(created_at) >= datetime('now', ?) GROUP BY page_category ORDER BY sessions DESC`).bind(modifier).all(),
    db.prepare(`SELECT channel, COUNT(*) AS events, COUNT(DISTINCT session_id) AS sessions FROM analytics_events
      WHERE datetime(created_at) >= datetime('now', ?) AND channel <> '' GROUP BY channel ORDER BY events DESC`).bind(modifier).all(),
    db.prepare(`SELECT referrer_host, COUNT(DISTINCT session_id) AS sessions FROM analytics_events
      WHERE datetime(created_at) >= datetime('now', ?) AND referrer_host <> '' GROUP BY referrer_host ORDER BY sessions DESC LIMIT 10`).bind(modifier).all(),
    db.prepare(`SELECT substr(created_at,1,10) AS day, COUNT(DISTINCT visitor_id) AS visitors,
      SUM(CASE WHEN event_name='page_view' THEN 1 ELSE 0 END) AS page_views FROM analytics_events
      WHERE datetime(created_at) >= datetime('now', ?) GROUP BY substr(created_at,1,10) ORDER BY day`).bind(modifier).all(),
    db.prepare(`SELECT p.stage, COUNT(*) AS total FROM consultation_pipeline p
      JOIN consultations c ON c.id=p.consultation_id WHERE datetime(c.created_at) >= datetime('now', ?)
      GROUP BY p.stage ORDER BY total DESC`).bind(modifier).all(),
    db.prepare(`SELECT c.locale, c.area, COUNT(*) AS total FROM consultations c
      WHERE datetime(c.created_at) >= datetime('now', ?) GROUP BY c.locale, c.area ORDER BY total DESC`).bind(modifier).all(),
    db.prepare(`SELECT COUNT(*) AS total FROM consultations WHERE datetime(created_at) >= datetime('now', ?)`).bind(modifier).first<Record<string, number>>(),
    db.prepare(`SELECT c.id, c.created_at, c.locale, c.area, c.name, c.email, c.phone, c.relevant_date, c.message,
      c.source_path, c.first_touch_path, c.status AS delivery_status, c.internal_notification_status, c.customer_confirmation_status,
      COALESCE(p.stage, 'new') AS stage FROM consultations c LEFT JOIN consultation_pipeline p ON p.consultation_id=c.id
      ORDER BY c.created_at DESC LIMIT 25`).all(),
    db.prepare(`WITH ranked AS (
      SELECT path, session_id, ROW_NUMBER() OVER (PARTITION BY session_id ORDER BY created_at ASC, id ASC) AS position
      FROM analytics_events
      WHERE datetime(created_at) >= datetime('now', ?) AND event_name='page_view'
    ) SELECT path, COUNT(*) AS sessions FROM ranked WHERE position=1
      GROUP BY path ORDER BY sessions DESC LIMIT 10`).bind(modifier).all(),
    db.prepare(`WITH ordered AS (
      SELECT path, LEAD(path) OVER (PARTITION BY session_id ORDER BY created_at ASC, id ASC) AS next_path
      FROM analytics_events
      WHERE datetime(created_at) >= datetime('now', ?) AND event_name='page_view'
    ) SELECT path AS from_path, next_path, COUNT(*) AS transitions FROM ordered
      WHERE next_path IS NOT NULL AND next_path <> path
      GROUP BY path, next_path ORDER BY transitions DESC LIMIT 12`).bind(modifier).all()
  ]);
  const rows = <T>(result: unknown): T[] => ((result as { results?: T[] } | null)?.results ?? []);
  return json({ ok: true, days, totals: totalsResult ?? {}, pages: rows<Record<string, unknown>>(pageResult),
    categories: rows<Record<string, unknown>>(categoryResult), channels: rows<Record<string, unknown>>(channelResult),
    referrers: rows<Record<string, unknown>>(referrerResult), enquiry_count: Number(enquiryCountResult?.total ?? 0),
    daily: rows<Record<string, unknown>>(dailyResult), pipeline: rows<Record<string, unknown>>(pipelineResult),
    enquiries_by_area: rows<Record<string, unknown>>(areaResult), landing_pages: rows<Record<string, unknown>>(landingResult), journeys: rows<Record<string, unknown>>(journeyResult), recent_leads: rows<Record<string, unknown>>(leadResult) });
}

async function updateLeadPipeline(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'POST') return json({ ok: false, error: 'method_not_allowed' }, 405);
  if (request.headers.get('Origin') !== new URL(request.url).origin) return json({ ok: false, error: 'origin_not_allowed' }, 403);
  if (!(request.headers.get('Content-Type') ?? '').toLowerCase().startsWith('application/json')) return json({ ok: false, error: 'invalid_content_type' }, 415);
  let input: Record<string, unknown>;
  try { input = JSON.parse(await readBoundedBody(request)) as Record<string, unknown>; }
  catch { return json({ ok: false, error: 'invalid_json' }, 400); }
  const id = clean(input.id, 36);
  const stage = clean(input.stage, 32);
  if (!safeUuid(id) || !PIPELINE_STAGES.has(stage)) return json({ ok: false, error: 'invalid_pipeline_update' }, 422);
  const db = env.lopezmarquez_consultas;
  const exists = await db.prepare('SELECT id FROM consultations WHERE id = ?').bind(id).first<{ id: string }>();
  if (!exists) return json({ ok: false, error: 'lead_not_found' }, 404);
  const now = new Date().toISOString();
  await db.prepare(`INSERT INTO consultation_pipeline (consultation_id, stage, updated_at) VALUES (?, ?, ?)
    ON CONFLICT(consultation_id) DO UPDATE SET stage=excluded.stage, updated_at=excluded.updated_at`).bind(id, stage, now).run();
  await db.prepare('INSERT INTO consultation_stage_history (id, consultation_id, stage, changed_at) VALUES (?, ?, ?, ?)')
    .bind(crypto.randomUUID(), id, stage, now).run();
  return json({ ok: true, stage });
}

async function deleteClosedLead(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'POST') return json({ ok: false, error: 'method_not_allowed' }, 405);
  if (request.headers.get('Origin') !== new URL(request.url).origin) return json({ ok: false, error: 'origin_not_allowed' }, 403);
  if (!(request.headers.get('Content-Type') ?? '').toLowerCase().startsWith('application/json')) return json({ ok: false, error: 'invalid_content_type' }, 415);
  let input: Record<string, unknown>;
  try { input = JSON.parse(await readBoundedBody(request)) as Record<string, unknown>; }
  catch { return json({ ok: false, error: 'invalid_json' }, 400); }
  const reference = clean(input.reference, 11).toUpperCase();
  if (!/^LM-[0-9A-F]{8}$/.test(reference) || clean(input.confirmation, 11).toUpperCase() !== reference) {
    return json({ ok: false, error: 'confirmation_mismatch' }, 422);
  }
  const idPrefix = reference.slice(3);
  const db = env.lopezmarquez_consultas;
  const matches = await db.prepare(`SELECT c.id, COALESCE(p.stage, 'new') AS stage FROM consultations c
    LEFT JOIN consultation_pipeline p ON p.consultation_id=c.id WHERE upper(substr(c.id,1,8)) = ? LIMIT 2`)
    .bind(idPrefix).all<{ id: string; stage: string }>();
  const leads = matches.results ?? [];
  if (leads.length === 0) return json({ ok: false, error: 'lead_not_found' }, 404);
  if (leads.length !== 1) return json({ ok: false, error: 'reference_ambiguous' }, 409);
  const lead = leads[0];
  if (!['not_accepted', 'referred', 'spam'].includes(lead.stage)) return json({ ok: false, error: 'lead_not_closed' }, 409);
  await db.batch([
    db.prepare('DELETE FROM consultation_stage_history WHERE consultation_id = ?').bind(lead.id),
    db.prepare('DELETE FROM consultation_pipeline WHERE consultation_id = ?').bind(lead.id),
    db.prepare('DELETE FROM consultations WHERE id = ?').bind(lead.id)
  ]);
  return json({ ok: true });
}

const AREAS_ES = new Set(['Laboral', 'Extranjería', 'Empresas', 'Otras áreas']);
const AREAS_EN = new Set(['Employment', 'Immigration', 'Business', 'Other legal matters']);

const LEGACY_REDIRECTS = new Map<string, string>([
  ['/index.html', '/'],
  ['/es', '/'], ['/es/index', '/'], ['/es/index.html', '/'],
  ['/es/about', '/sobre-nosotros'], ['/es/about.html', '/sobre-nosotros'],
  ['/es/servicios', '/otras-areas'], ['/es/servicios.html', '/otras-areas'],
  ['/es/laboral', '/laboral'], ['/es/laboral.html', '/laboral'],
  ['/es/extranjeria', '/extranjeria'], ['/es/extranjeria.html', '/extranjeria'],
  ['/es/civil', '/civil'], ['/es/civil.html', '/civil'],
  ['/es/penal', '/penal'], ['/es/penal.html', '/penal'],
  ['/es/administrativo', '/administrativo'], ['/es/administrativo.html', '/administrativo'],
  ['/es/contact', '/contacto'], ['/es/contact.html', '/contacto'],
  ['/es/faqs', '/preguntas-frecuentes'], ['/es/faqs.html', '/preguntas-frecuentes'],
  ['/en/index_en', '/en'], ['/en/index_en.html', '/en'],
  ['/en/index.html', '/en'], ['/en/about.html', '/en/about'],
  ['/en/laboral.html', '/en/employment'], ['/en/civil.html', '/en'],
  ['/en/about_en', '/en/about'], ['/en/about_en.html', '/en/about'],
  ['/en/servicios_en', '/en'], ['/en/servicios_en.html', '/en'],
  ['/en/laboral_en', '/en/employment'], ['/en/laboral_en.html', '/en/employment'],
  ['/en/extranjeria_en', '/en/immigration'], ['/en/extranjeria_en.html', '/en/immigration'],
  ['/en/civil_en', '/en'], ['/en/civil_en.html', '/en'],
  ['/en/penal_en', '/en'], ['/en/penal_en.html', '/en'],
  ['/en/administrativo_en', '/en'], ['/en/administrativo_en.html', '/en'],
  ['/en/contact_en', '/en/contact'], ['/en/contact_en.html', '/en/contact'],
  ['/en/faqs_en', '/en/faqs'], ['/en/faqs_en.html', '/en/faqs']
]);

// Search Console legacy URLs verified on 2026-10-10.
const SEARCH_CONSOLE_LEGACY_REDIRECTS: Array<[string, string]> = [
  ['/en/', '/en'],
  ['/en/index.html', '/en'],
  ['/index_en', '/en'],
  ['/index_en.html', '/en'],
  ['/en/laboral.html', '/en/employment'],
  ['/en/civil.html', '/en'],
  ['/en/about.html', '/en/about'],
];
for (const [legacyPath, destination] of SEARCH_CONSOLE_LEGACY_REDIRECTS) {
  LEGACY_REDIRECTS.set(legacyPath, destination);
}


export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    const canonicalHost = new URL(site.url).hostname;
    if (url.hostname === `www.${canonicalHost}` && (request.method === 'GET' || request.method === 'HEAD')) {
      const canonicalUrl = new URL(`${url.pathname}${url.search}`, site.url);
      return permanentRedirect(canonicalUrl, 'public, max-age=86400');
    }

    const legacyTarget = LEGACY_REDIRECTS.get(url.pathname);
    if (legacyTarget && (request.method === 'GET' || request.method === 'HEAD')) {
      const redirectUrl = new URL(legacyTarget, url);
      return permanentRedirect(redirectUrl, 'public, max-age=604800, immutable');
    }

    if (url.pathname === '/api/analytics') return saveAnalyticsEvent(request, env);

    if (url.pathname.startsWith('/gestion-captacion')) {
      const access = await verifyCloudflareAccess(request, env);
      if (!access.ok) return new Response('Acceso restringido.', {
        status: 401,
        headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' }
      });
      if (url.pathname === '/gestion-captacion/api/dashboard') {
        if (request.method !== 'GET') return json({ ok: false, error: 'method_not_allowed' }, 405);
        return getDashboardData(url, env);
      }
      if (url.pathname === '/gestion-captacion/api/pipeline') return updateLeadPipeline(request, env);
      if (url.pathname === '/gestion-captacion/api/delete-lead') return deleteClosedLead(request, env);
      if (url.pathname.startsWith('/gestion-captacion/api/')) return json({ ok: false, error: 'not_found' }, 404);
      if (request.method !== 'GET' && request.method !== 'HEAD') return json({ ok: false, error: 'method_not_allowed' }, 405);
      const dashboardAsset = await env.ASSETS.fetch(request);
      const dashboardHeaders = new Headers(dashboardAsset.headers);
      dashboardHeaders.set('Cache-Control', 'private, no-store, max-age=0');
      dashboardHeaders.set('X-Robots-Tag', 'noindex, nofollow');
      dashboardHeaders.set('Referrer-Policy', 'same-origin');
      return new Response(dashboardAsset.body, { status: dashboardAsset.status, statusText: dashboardAsset.statusText, headers: dashboardHeaders });
    }

    if (url.pathname === '/api/contact') {
      if (request.method !== 'POST') return json({ ok: false, error: 'method_not_allowed' }, 405);
      const origin = request.headers.get('Origin');
      const referer = request.headers.get('Referer');
      let sameOrigin = origin === url.origin;
      if (!origin && referer) {
        try { sameOrigin = new URL(referer).origin === url.origin; }
        catch { sameOrigin = false; }
      }
      if (!sameOrigin) return json({ ok: false, error: 'origin_not_allowed' }, 403);
      const contentType = request.headers.get('Content-Type') ?? '';
      const mediaType = contentType.split(';', 1)[0].trim().toLowerCase();
      const nativeForm = mediaType === 'application/x-www-form-urlencoded';
      const jsonRequest = mediaType === 'application/json';
      const requestedLocale = referer?.includes('/en/') ? 'en' : referer?.includes('/ca/') ? 'ca' : 'es';
      const nativeFailure = (status: number, error = 'request_failed') => {
        const messages: Record<string, { es: string; en: string; ca: string }> = {
          turnstile_missing: { es: 'Completa la comprobación de seguridad y vuelve a enviar el formulario.', en: 'Complete the security check and submit the form again.', ca: 'Completa la comprovació de seguretat i torna a enviar el formulari.' },
          turnstile_invalid: { es: 'No se ha podido validar la comprobación de seguridad. Complétala de nuevo e inténtalo otra vez.', en: 'The security check could not be verified. Complete it again and retry.', ca: 'No hem pogut validar la comprovació de seguretat. Completa-la de nou i torna-ho a provar.' },
          turnstile_expired: { es: 'La comprobación de seguridad ha caducado o ya se utilizó. Complétala de nuevo.', en: 'The security check expired or was already used. Complete it again.', ca: 'La comprovació de seguretat ha caducat o ja s’ha utilitzat. Completa-la de nou.' },
          turnstile_unavailable: { es: 'La comprobación de seguridad no está disponible ahora. Escríbenos por email o WhatsApp; el formulario no se ha enviado.', en: 'The security check is unavailable right now. Contact us by email or WhatsApp; the form has not been sent.', ca: 'La comprovació de seguretat no està disponible ara mateix. Contacta amb nosaltres per correu electrònic o WhatsApp; el formulari no s’ha enviat.' }
        };
        const message = messages[error]?.[requestedLocale] ?? (requestedLocale === 'en'
          ? 'The message could not be processed. Return to the form and try again.'
          : requestedLocale === 'ca' ? 'No hem pogut processar el missatge. Torna al formulari i prova-ho de nou.'
          : 'No se ha podido procesar el mensaje. Vuelve al formulario e inténtalo de nuevo.');
        const isEn = requestedLocale === 'en';
        const isCa = requestedLocale === 'ca';
        return new Response(
        `<!doctype html><html lang="${requestedLocale}"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${isCa ? 'Consulta no enviada' : isEn ? 'Enquiry not sent' : 'Consulta no enviada'}</title><main><h1>${isCa ? 'No hem pogut enviar la teva consulta' : isEn ? 'We could not send your enquiry' : 'No hemos podido enviar tu consulta'}</h1><p>${message}</p><p><a href="${isCa ? '/ca/contacte' : isEn ? '/en/contact' : '/contacto'}#consulta-form">${isCa ? 'Tornar al formulari de contacte' : isEn ? 'Return to contact form' : 'Volver al formulario de contacto'}</a></p></main></html>`,
        { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex', 'X-Content-Type-Options': 'nosniff' } }
      );
      };
      if (!nativeForm && !jsonRequest) return json({ ok: false, error: 'invalid_content_type' }, 415);

      let bodyText: string;
      try { bodyText = await readBoundedBody(request); }
      catch (error) {
        const status = error instanceof RequestBodyTooLarge ? 413 : 400;
        return nativeForm ? nativeFailure(status) : json({ ok: false, error: status === 413 ? 'payload_too_large' : 'invalid_body' }, status);
      }

      let input: Record<string, unknown>;
      if (jsonRequest) {
        try {
          const parsed: unknown = JSON.parse(bodyText);
          if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return json({ ok: false, error: 'invalid_json' }, 400);
          input = parsed as Record<string, unknown>;
        }
        catch { return json({ ok: false, error: 'invalid_json' }, 400); }
      } else if (nativeForm) {
        const fields = new URLSearchParams(bodyText);
        input = {
          locale: fields.get('locale'), name: fields.get('nombre'), email: fields.get('email'),
          phone: fields.get('telefono'), area: fields.get('area'), relevantDate: fields.get('fecha'),
          message: fields.get('mensaje'), privacy: fields.get('privacy'), website: fields.get('website'),
          sourcePath: fields.get('sourcePath'), firstTouchPath: fields.get('firstTouchPath'), turnstileToken: fields.get('cf-turnstile-response')
        };
      } else {
        return json({ ok: false, error: 'invalid_content_type' }, 415);
      }

      const requestedFormLocale = clean(input.locale, 2);
      const locale = requestedFormLocale === 'en' ? 'en' : requestedFormLocale === 'ca' ? 'ca' : 'es';
      const formError = (error: string, status: number) => nativeForm
        ? nativeFailure(status, error)
        : json({ ok: false, error }, status);

      // Honeypot: acknowledge bots without storing or notifying.
      if (clean(input.website, 120)) return nativeForm
        ? Response.redirect(new URL(locale === 'ca' ? '/ca/consulta-rebuda' : locale === 'en' ? '/en/contact/sent' : '/consulta-enviada', url), 303)
        : json({ ok: true, accepted: true });

      const name = clean(input.name, 120);
      const email = clean(input.email, 254).toLowerCase();
      const phone = clean(input.phone, 25);
      const area = clean(input.area, 60);
      const relevantDate = clean(input.relevantDate, 40);
      const message = clean(input.message, 4000);
      const sourceCandidate = clean(input.sourcePath, 200);
      const contactFallbackPath = locale === 'ca' ? '/ca/contacte' : locale === 'en' ? '/en/contact' : '/contacto';
      const sourcePath = /^\/(?!\/)[A-Za-z0-9/_-]{0,199}$/.test(sourceCandidate)
        ? sourceCandidate
        : contactFallbackPath;
      const firstTouchCandidate = clean(input.firstTouchPath, 200);
      const firstTouchPath = /^\/(?!\/)[A-Za-z0-9/_-]{0,199}$/.test(firstTouchCandidate)
        ? firstTouchCandidate
        : '';
      const consent = input.consent === true || input.privacy === 'on';
      const allowed = locale === 'en' ? AREAS_EN : AREAS_ES;

      if (name.length < 2) return formError('invalid_name', 422);
      if (!validEmail(email)) return formError('invalid_email', 422);
      if (!allowed.has(area)) return formError('invalid_area', 422);
      if (message.length < 20) return formError('invalid_message', 422);
      if (!consent) return formError('consent_required', 422);

      const turnstileEnv = env as Env & { TURNSTILE_SECRET_KEY?: string; TURNSTILE_REQUIRED?: string; TURNSTILE_TEST_MODE?: string };
      const turnstileSecret = String(turnstileEnv.TURNSTILE_SECRET_KEY ?? '').trim();
      const turnstileRequired = String(turnstileEnv.TURNSTILE_REQUIRED ?? '').toLowerCase() === 'true';
      const stagingMode = String((env as Env & { STAGING_MODE?: string }).STAGING_MODE ?? '').toLowerCase() === 'true';
      const turnstileTestMode = String(turnstileEnv.TURNSTILE_TEST_MODE ?? '').toLowerCase() === 'true'
        && (stagingMode || ['localhost', '127.0.0.1'].includes(url.hostname.toLowerCase()));
      const turnstileToken = clean(input.turnstileToken, 2049);
      if (turnstileRequired || turnstileSecret || turnstileToken) {
        if (!turnstileSecret) return formError('turnstile_unavailable', 503);
        const validation = await verifyTurnstileToken({
          token: turnstileToken,
          secret: turnstileSecret,
          hostname: canonicalHost,
          remoteIp: request.headers.get('CF-Connecting-IP') ?? undefined,
          testMode: turnstileTestMode,
        });
        if (validation.ok === false) return formError(validation.error, validation.error === 'turnstile_unavailable' ? 503 : 422);
      }

      const recent = await env.lopezmarquez_consultas
        .prepare("SELECT COUNT(*) AS count FROM consultations WHERE email = ? AND datetime(created_at) >= datetime('now', '-15 minutes')")
        .bind(email)
        .first<{ count: number }>();
      if (Number(recent?.count ?? 0) >= 3) return formError('rate_limited', 429);

      const id = crypto.randomUUID();
      const reference = `LM-${id.slice(0, 8).toUpperCase()}`;
      const now = new Date().toISOString();
      await env.lopezmarquez_consultas
        .prepare(`INSERT INTO consultations
          (id, created_at, locale, area, name, email, phone, relevant_date, message, consent_at, status, source, source_path, first_touch_path)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new', 'website', ?, ?)`)
        .bind(id, now, locale, area, name, email, phone, relevantDate, message, now, sourcePath, firstTouchPath)
        .run();

      try {
        await env.lopezmarquez_consultas.prepare("INSERT INTO consultation_pipeline (consultation_id, stage, updated_at) VALUES (?, 'new', ?)")
          .bind(id, now).run();
        await env.lopezmarquez_consultas.prepare("INSERT INTO consultation_stage_history (id, consultation_id, stage, changed_at) VALUES (?, ?, 'new', ?)")
          .bind(crypto.randomUUID(), id, now).run();
      } catch {
        console.error('Could not initialise consultation pipeline.');
      }

      const emailData: ContactEmailData = { id, reference, locale, name, email, phone, area, relevantDate, message, sourcePath, firstTouchPath };
      const internalMessage = buildInternalContactEmail(emailData);
      const customerMessage = buildCustomerContactEmail(emailData);
      const delivery = stagingMode
        ? { internal: 'pending' as DeliveryStatus, customer: 'pending' as DeliveryStatus, provider: 'none' as ProviderStatus }
        : await sendContactMessages(env, internalMessage, customerMessage, email);
      const aggregateStatus =
        delivery.internal === 'sent' && delivery.customer === 'sent' ? 'notified' :
        delivery.internal === 'sent' ? 'notified_customer_pending' :
        delivery.customer === 'sent' ? 'customer_notified_internal_pending' :
        'stored_pending_notification';

      try {
        await env.lopezmarquez_consultas
          .prepare(`UPDATE consultations
            SET status = ?, internal_notification_status = ?, customer_confirmation_status = ?, notification_provider = ?
            WHERE id = ?`)
          .bind(aggregateStatus, delivery.internal, delivery.customer, delivery.provider, id)
          .run();
      } catch (_) {
        console.error('Could not persist contact email delivery status.');
      }

      const destination = new URL(locale === 'ca' ? '/ca/consulta-rebuda' : locale === 'en' ? '/en/contact/sent' : '/consulta-enviada', url);
      destination.searchParams.set('confirmation', delivery.customer === 'sent' ? 'sent' : 'pending');
      destination.searchParams.set('reference', reference);
      if (nativeForm) return Response.redirect(destination, 303);
      return json({ ok: true, reference, notification: delivery.internal, confirmation: delivery.customer });
    }

    return env.ASSETS.fetch(request);
  },
  async scheduled(_controller: ScheduledController, env: Env): Promise<void> {
    const retention = 90;
    await env.lopezmarquez_consultas.prepare("DELETE FROM analytics_events WHERE datetime(created_at) < datetime('now', ?)").bind(`-${retention} days`).run();
  },
} satisfies ExportedHandler<Env>;
