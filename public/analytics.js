(() => {
  'use strict';
  const CONSENT_COOKIE = 'lm_consent';
  const CONSENT_DAYS = 180;
  const VISITOR_DAYS = 90;
  const ENDPOINT = '/api/analytics';
  const path = () => window.location.pathname.slice(0, 180);
  const cookieValue = () => document.cookie.split(';').map((part) => part.trim()).find((part) => part.startsWith(`${CONSENT_COOKIE}=`))?.split('=')[1] || '';
  const hasConsent = () => cookieValue() === 'analytics';
  const setConsent = (value) => {
    document.cookie = `${CONSENT_COOKIE}=${value}; Max-Age=${CONSENT_DAYS * 86400}; Path=/; SameSite=Lax; Secure`;
    window.__LM_ANALYTICS_CONSENT__ = value === 'analytics';
    window.dispatchEvent(new CustomEvent('lm:analytics-consent-change', { detail: { accepted: value === 'analytics' } }));
    if (value !== 'analytics') {
      try { localStorage.removeItem('lm_visitor'); } catch { /* Storage may be unavailable. */ }
      try { sessionStorage.removeItem('lm_visitor_session'); sessionStorage.removeItem('lm_session'); sessionStorage.removeItem('lma_first_touch_v1'); } catch { /* Storage may be unavailable. */ }
      visitorId = '';
      sessionId = '';
    }
  };
  const uuid = () => {
    if (crypto.randomUUID) return crypto.randomUUID();
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
    return `${hex.slice(0,8)}-${hex.slice(8,12)}-${hex.slice(12,16)}-${hex.slice(16,20)}-${hex.slice(20)}`;
  };
  const readVisitor = () => {
    try {
      const saved = JSON.parse(localStorage.getItem('lm_visitor') || 'null');
      if (saved && typeof saved.id === 'string' && saved.expires > Date.now()) return saved.id;
      const id = uuid();
      localStorage.setItem('lm_visitor', JSON.stringify({ id, expires: Date.now() + VISITOR_DAYS * 86400000 }));
      return id;
    } catch {
      try {
        const fallback = sessionStorage.getItem('lm_visitor_session');
        if (fallback) return fallback;
        const id = uuid();
        sessionStorage.setItem('lm_visitor_session', id);
        return id;
      } catch { return uuid(); }
    }
  };
  const session = () => {
    try {
      const saved = JSON.parse(sessionStorage.getItem('lm_session') || 'null');
      if (saved && typeof saved.id === 'string' && Date.now() - saved.lastSeen < 30 * 60 * 1000) {
        saved.lastSeen = Date.now(); sessionStorage.setItem('lm_session', JSON.stringify(saved)); return saved.id;
      }
      const value = { id: uuid(), lastSeen: Date.now() };
      sessionStorage.setItem('lm_session', JSON.stringify(value)); return value.id;
    } catch { return uuid(); }
  };
  let visitorId = '';
  let sessionId = '';
  let startedAt = Date.now();
  let listenersStarted = false;
  const getIds = () => {
    if (!visitorId) visitorId = readVisitor();
    if (!sessionId) sessionId = session();
    return { visitor_id: visitorId, session_id: sessionId };
  };
  const referrerHost = () => {
    try { return document.referrer ? new URL(document.referrer).hostname : ''; }
    catch { return ''; }
  };
  const safeArea = (value) => {
    const allowed = ['Laboral','Extranjería','Empresas','Otras áreas','Employment','Immigration','Business','Other legal matters'];
    return allowed.includes(value) ? value : '';
  };
  const send = (name, extra = {}) => {
    if (!hasConsent() || path().startsWith('/gestion-captacion')) return;
    const allowed = new Set(['page_view','contact_click','cta_click','form_start','form_submit_attempt','form_error','contact_success','scroll_depth','calculator_complete','calculator_error','immigration_triage_start','immigration_triage_complete','immigration_triage_email_click','company_assessment_continue','engagement']);
    if (!allowed.has(name)) return;
    const payload = {
      ...getIds(), event_name: name, locale: document.documentElement.lang === 'ca' ? 'ca' : document.documentElement.lang === 'en' ? 'en' : 'es',
      path: path(), referrer_host: referrerHost(),
      channel: ['whatsapp','phone','email','contact_form','cta','internal','external'].includes(extra.channel) ? extra.channel : '',
      depth: Number.isInteger(extra.depth) ? Math.min(100, Math.max(0, extra.depth)) : undefined,
      active_seconds: Number.isInteger(extra.active_seconds) ? Math.min(3600, Math.max(0, extra.active_seconds)) : undefined,
      tool_name: ['indemnity_calculator','immigration_triage','company_assessment'].includes(extra.tool_name) ? extra.tool_name : '',
      contact_area: safeArea(extra.contact_area)
    };
    const body = JSON.stringify(payload);
    try {
      const blob = new Blob([body], { type: 'application/json' });
      if (!navigator.sendBeacon || !navigator.sendBeacon(ENDPOINT, blob)) {
        fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, credentials: 'same-origin', keepalive: true }).catch(() => {});
      }
    } catch { /* Measurement must never affect site functionality. */ }
  };
  const showBanner = () => {
    const banner = document.querySelector('#lm-consent-banner');
    if (!(banner instanceof HTMLElement)) return;
    const choice = cookieValue();
    banner.hidden = Boolean(choice);
  };
  const enableEvents = () => {
    if (listenersStarted) return;
    listenersStarted = true;
    send('page_view');
    document.addEventListener('click', (event) => {
      const target = event.target instanceof Element ? event.target.closest('[data-track],a[href]') : null;
      if (!(target instanceof HTMLElement)) return;
      const marker = target.getAttribute('data-track') || '';
      const href = target instanceof HTMLAnchorElement ? target.getAttribute('href') || '' : '';
      if (marker === 'whatsapp_click' || /wa\.me\//i.test(href)) send('contact_click', { channel: 'whatsapp' });
      else if (marker === 'phone_click' || /^tel:/i.test(href)) send('contact_click', { channel: 'phone' });
      else if (marker === 'email_click' || /^mailto:/i.test(href)) send('contact_click', { channel: 'email' });
      else if (/(?:cta|contact|consult)/i.test(marker)) send('cta_click', { channel: 'cta' });
    }, { passive: true });

    const sentDepth = new Set();
    let lastActivity = Date.now();
    ['pointerdown','keydown','scroll','touchstart'].forEach((eventName) => window.addEventListener(eventName, () => { lastActivity = Date.now(); }, { passive: true }));
    window.addEventListener('scroll', () => {
      const total = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const depth = Math.round(window.scrollY / total * 100);
      [25,50,75,90].forEach((mark) => { if (depth >= mark && !sentDepth.has(mark)) { sentDepth.add(mark); send('scroll_depth', { depth: mark }); } });
    }, { passive: true });
    window.addEventListener('lm:track', (event) => {
      if (!(event instanceof CustomEvent) || !event.detail || typeof event.detail !== 'object') return;
      const detail = event.detail;
      const name = String(detail.name || '');
      const area = safeArea(String(detail.contact_area || ''));
      if (name === 'form_start') send('form_start');
      else if (name === 'form_submit_attempt') send('form_submit_attempt');
      else if (name === 'form_error' || name === 'contact_error') send('form_error');
      else if (name === 'contact_success') send('contact_success', { contact_area: area });
      else if (name === 'scroll_depth') send('scroll_depth', { depth: Number(detail.depth_percent) });
      else if (name === 'calculator_complete') send('calculator_complete', { tool_name: 'indemnity_calculator' });
      else if (name === 'calculator_error') send('calculator_error', { tool_name: 'indemnity_calculator' });
      else if (name === 'immigration_triage_start') send('immigration_triage_start', { tool_name: 'immigration_triage' });
      else if (name === 'immigration_triage_complete') send('immigration_triage_complete', { tool_name: 'immigration_triage' });
      else if (name === 'immigration_triage_email_click') send('immigration_triage_email_click', { tool_name: 'immigration_triage' });
      else if (name === 'company_assessment_continue') send('company_assessment_continue', { tool_name: 'company_assessment' });
    });
    window.setInterval(() => {
      if (document.visibilityState === 'visible' && Date.now() - lastActivity < 60_000 && Date.now() - startedAt >= 30_000) {
        send('engagement', { active_seconds: Math.min(60, Math.round((Date.now() - startedAt) / 1000)) });
        startedAt = Date.now();
      }
    }, 30_000);
  };

  const accepted = cookieValue() === 'analytics';
  window.__LM_ANALYTICS_CONSENT__ = accepted;
  showBanner();
  if (accepted) enableEvents();

  document.addEventListener('click', (event) => {
    const target = event.target instanceof Element ? event.target.closest('#lm-consent-accept,#lm-consent-reject,#lm-consent-save,#lm-consent-manage,#lm-consent-settings') : null;
    if (!target) return;
    if (target.id === 'lm-consent-manage') {
      const banner = document.querySelector('#lm-consent-banner');
      const checkbox = document.querySelector('#lm-consent-analytics');
      if (checkbox instanceof HTMLInputElement) checkbox.checked = hasConsent();
      const settings = document.querySelector('#lm-consent-settings-panel');
      if (settings instanceof HTMLElement) settings.hidden = false;
      if (banner instanceof HTMLElement) { banner.hidden = false; banner.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
    } else if (target.id === 'lm-consent-settings') {
      const settings = document.querySelector('#lm-consent-settings-panel');
      if (settings instanceof HTMLElement) settings.hidden = !settings.hidden;
    } else {
      const checkbox = document.querySelector('#lm-consent-analytics');
      const allow = target.id === 'lm-consent-accept' || (target.id === 'lm-consent-save' && checkbox instanceof HTMLInputElement && checkbox.checked);
      setConsent(allow ? 'analytics' : 'rejected');
      const banner = document.querySelector('#lm-consent-banner');
      if (banner instanceof HTMLElement) banner.hidden = true;
      if (allow && !accepted) enableEvents();
    }
  });
})();
