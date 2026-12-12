function json(payload, status) {
  return Response.json(payload, { status, headers: { 'cache-control': 'no-store' } });
}

const MAX_BODY_BYTES = 4096;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function readBoundedBody(request) {
  const contentLength = Number(request.headers.get('content-length'));
  if (contentLength > MAX_BODY_BYTES) return { tooLarge: true };

  const reader = request.body?.getReader();
  if (!reader) return { value: '' };
  const chunks = [];
  let length = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    length += value.byteLength;
    if (length > MAX_BODY_BYTES) {
      await reader.cancel().catch(() => {});
      return { tooLarge: true };
    }
    chunks.push(value);
  }
  const buffer = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    buffer.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return { value: new TextDecoder().decode(buffer) };
}

function cleanPayload(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  if (typeof input.name !== 'string' || typeof input.mail !== 'string' || typeof input.message !== 'string') return null;
  const name = input.name.trim();
  const mail = input.mail.trim();
  const message = input.message.trim();
  if (!name || name.length > 255 || !mail || mail.length > 255 || !message || message.length > 500) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) return null;
  if (typeof input.submissionId !== 'string' || !UUID.test(input.submissionId)) return null;
  if (input.website !== '' || typeof input.turnstileToken !== 'string' || !input.turnstileToken || input.turnstileToken.length > 2048) return null;
  if (!['es', 'en', 'pt-br'].includes(input.language)) return null;
  return { name, mail, message, submissionId: input.submissionId, language: input.language };
}

// Datos solo para la señal de Core DB. Son opcionales y nunca invalidan el contacto.
const ORIGINS = {
  servicios: { route: '/servicios', actionLabel: 'Cuéntame tu idea' },
  contacto: { route: '/#contacto', actionLabel: 'Formulario de contacto' }
};

// Proyecto de la tarjeta de Casos reales desde la que se abrió el contacto (#103). Lista cerrada:
// cualquier otro valor se ignora en silencio.
export const PROJECTS = ['mirancho', 'seva', 'monterreyrespira', 'spacepeople', 'arqidia', 'oneclictrip'];

function signalContext(input) {
  const origin = Object.hasOwn(ORIGINS, input.origin) ? input.origin : null;
  const budget = typeof input.budget === 'string' && input.budget.trim() && input.budget.trim().length <= 80 ? input.budget.trim() : null;
  const project = PROJECTS.includes(input.project) ? input.project : null;
  return { origin, budget, project };
}

// Fase 2 de elelier-core-db#40: una señal por contacto nuevo. Solo se llama cuando Apps Script
// confirmó duplicate:false, así un reintento con el mismo submissionId no la repite.
export const CORE_SPACE_KEY = 'elelier';
export const CORE_APP_KEY = 'elelier-web';
const CORE_DB_URL = /^https:\/\/[a-z0-9]{20}\.supabase\.co$/;

export function coreSignalsConfigured(env) {
  return env?.CORE_SIGNALS_ENABLED === 'true' && CORE_DB_URL.test(env?.CORE_DB_URL || '') && Boolean(env?.CORE_DB_PUBLISHABLE_KEY);
}

export function buildCoreSignal(payload, context) {
  const where = ORIGINS[context.origin];
  const label = context.origin === 'servicios' ? 'Servicios' : context.origin === 'contacto' ? 'Contacto' : 'elelier.com';
  return {
    space_key: CORE_SPACE_KEY,
    app_key: CORE_APP_KEY,
    kind: 'lead',
    title: `Nuevo contacto desde ${label}`,
    summary: payload.message,
    priority: 'medium',
    ...(where ? { route: where.route, action_label: where.actionLabel } : {}),
    person: { full_name: payload.name, email: payload.mail, preferred_channel: 'email' },
    data: {
      submission_id: payload.submissionId,
      origin: context.origin || 'unknown',
      language: payload.language,
      ...(context.budget ? { budget: context.budget } : {}),
      ...(context.project ? { project: context.project } : {}),
      sheet: 'contact_v2'
    }
  };
}

// Las llaves nuevas (sb_publishable_…) van solo en apikey: en Authorization Supabase las rechaza
// como «Invalid JWT». La anon legacy (JWT) sí necesita el Bearer.
function coreHeaders(key) {
  const headers = { 'content-type': 'application/json', apikey: key };
  if (!key.startsWith('sb_')) headers.authorization = `Bearer ${key}`;
  return headers;
}

// Nunca lanza: si Core DB falla, el contacto ya quedó guardado y notificado.
export async function sendCoreSignal(env, signal, fetchImpl = fetch) {
  try {
    const response = await fetchImpl(`${env.CORE_DB_URL}/rest/v1/rpc/submit_signal`, {
      method: 'POST',
      headers: coreHeaders(env.CORE_DB_PUBLISHABLE_KEY),
      body: JSON.stringify({ payload: signal }),
      signal: AbortSignal.timeout(5000)
    });
    if (!response.ok) {
      console.warn('core_signal_failed', { status: response.status, submissionId: signal.data.submission_id });
      return false;
    }
    return true;
  } catch (error) {
    console.warn('core_signal_failed', { status: 0, reason: error?.name || 'error', submissionId: signal.data.submission_id });
    return false;
  }
}

export async function handleContact(request, env, fetchImpl = fetch, waitUntil = null) {
  if (request.method !== 'POST') return json({ ok: false, error: 'method_not_allowed' }, 405);
  if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) {
    return json({ ok: false, error: 'unsupported_media_type' }, 415);
  }
  if (env?.REACT_APP_CONTACT_PROVIDER !== 'google') {
    return json({ ok: false, error: 'service_unavailable' }, 503);
  }
  if (!env?.CONTACT_APPS_SCRIPT_URL || !env?.CONTACT_SHARED_SECRET || !env?.TURNSTILE_SECRET_KEY) {
    return json({ ok: false, error: 'service_unavailable' }, 503);
  }
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec$/.test(env.CONTACT_APPS_SCRIPT_URL)) {
    return json({ ok: false, error: 'service_unavailable' }, 503);
  }

  const bounded = await readBoundedBody(request);
  if (bounded.tooLarge) return json({ ok: false, error: 'payload_too_large' }, 413);
  let input;
  try {
    input = JSON.parse(bounded.value);
  } catch {
    return json({ ok: false, error: 'invalid_json' }, 400);
  }
  const payload = cleanPayload(input);
  if (!payload) return json({ ok: false, error: 'invalid_contact' }, 400);

  try {
    const turnstile = await fetchImpl('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: new URLSearchParams({ secret: env.TURNSTILE_SECRET_KEY, response: input.turnstileToken }),
      signal: AbortSignal.timeout(8000)
    });
    const verification = await turnstile.json();
    if (!turnstile.ok || verification.success !== true) return json({ ok: false, error: 'captcha_failed' }, 403);
  } catch {
    return json({ ok: false, error: 'verification_unavailable' }, 503);
  }

  try {
    const response = await fetchImpl(env.CONTACT_APPS_SCRIPT_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ...payload, secret: env.CONTACT_SHARED_SECRET, source: 'elelier.com' }),
      signal: AbortSignal.timeout(20000)
    });
    if (!response.ok) return json({ ok: false, error: 'backend_failure' }, 502);
    const result = await response.json();
    if (!result || result.ok !== true || result.stored !== true || result.submissionId !== payload.submissionId || typeof result.internalMailSent !== 'boolean' || typeof result.autoReplySent !== 'boolean') {
      return json({ ok: false, error: 'backend_failure' }, 502);
    }
    const notificationStatus = result.internalMailSent && result.autoReplySent ? 'sent' : 'partial';
    if (result.duplicate === false && coreSignalsConfigured(env)) {
      const pending = sendCoreSignal(env, buildCoreSignal(payload, signalContext(input)), fetchImpl);
      if (typeof waitUntil === 'function') waitUntil(pending);
      else await pending;
    }
    return json({ ok: true, submissionId: payload.submissionId, notificationStatus }, notificationStatus === 'sent' ? 201 : 202);
  } catch {
    return json({ ok: false, error: 'backend_failure' }, 502);
  }
}
