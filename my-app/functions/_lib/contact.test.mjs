import test from 'node:test';
import assert from 'node:assert/strict';
import { handleContact } from './contact.mjs';

test('accepts saved leads with two notifications', async () => {
  const input = new Request('https://elelier.pages.dev/api/contact', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Ana', mail: 'ana@example.com', message: 'Hola', submissionId: 'ba1b535e-df45-4098-9216-d4ea4e78d59c', website: '', turnstileToken: 'qa-token', language: 'es' }) });
  const env = { REACT_APP_CONTACT_PROVIDER: 'google', CONTACT_APPS_SCRIPT_URL: 'https://script.google.com/macros/s/test/exec', CONTACT_SHARED_SECRET: 'secret', TURNSTILE_SECRET_KEY: 'turnstile' };
  const calls = [];
  const response = await handleContact(input, env, async (url, options) => {
    calls.push({ url: String(url), options });
    if (String(url).includes('siteverify')) return Response.json({ success: true });
    return Response.json({ ok: true, stored: true, submissionId: 'ba1b535e-df45-4098-9216-d4ea4e78d59c', internalMailSent: true, autoReplySent: true });
  });
  assert.equal(response.status, 201);
  assert.deepEqual(await response.json(), { ok: true, submissionId: 'ba1b535e-df45-4098-9216-d4ea4e78d59c', notificationStatus: 'sent' });
  assert.equal(calls.length, 2);
  assert.equal(JSON.parse(calls[1].options.body).secret, 'secret');
});

const data = { name: 'Ana Pérez', mail: 'ana@example.com', message: 'Proyecto de automatización', submissionId: 'ba1b535e-df45-4098-9216-d4ea4e78d59c', website: '', turnstileToken: 'qa-token', language: 'es' };
const secrets = { REACT_APP_CONTACT_PROVIDER: 'google', CONTACT_APPS_SCRIPT_URL: 'https://script.google.com/macros/s/test/exec', CONTACT_SHARED_SECRET: 'secret', TURNSTILE_SECRET_KEY: 'turnstile' };
const makeRequest = (payload = data, type = 'application/json') => new Request('https://elelier.pages.dev/api/contact', { method: 'POST', headers: { 'content-type': type }, body: typeof payload === 'string' ? payload : JSON.stringify(payload) });
const accepted = { ok: true, stored: true, submissionId: data.submissionId, internalMailSent: true, autoReplySent: true };
const stub = (upstream = accepted, verify = true) => {
  const calls = [];
  return { calls, fetch: async (url) => { calls.push(String(url)); return Response.json(String(url).includes('siteverify') ? { success: verify } : upstream); } };
};

test('accepts Portuguese locale without changing storage contract', async () => {
  const f = stub();
  const response = await handleContact(makeRequest({ ...data, language: 'pt-br' }), secrets, f.fetch);
  assert.equal(response.status, 201);
  assert.equal(f.calls.length, 2);
});

test('does not expose the Google contact backend until the provider flag is explicitly enabled', async () => {
  for (const provider of [undefined, 'buildship', 'GOOGLE']) {
    const f = stub();
    const env = { ...secrets, REACT_APP_CONTACT_PROVIDER: provider };
    const response = await handleContact(makeRequest(), env, f.fetch);
    assert.equal(response.status, 503);
    assert.deepEqual(await response.json(), { ok: false, error: 'service_unavailable' });
    assert.equal(f.calls.length, 0);
  }
});

test('rejects wrong method, content type, JSON and oversize body without upstream calls', async () => {
  const f = stub();
  assert.equal((await handleContact(new Request('https://elelier.pages.dev/api/contact'), secrets, f.fetch)).status, 405);
  assert.equal((await handleContact(makeRequest(data, 'text/plain'), secrets, f.fetch)).status, 415);
  assert.equal((await handleContact(makeRequest('{'), secrets, f.fetch)).status, 400);
  assert.equal((await handleContact(makeRequest({ ...data, message: 'x'.repeat(5000) }), secrets, f.fetch)).status, 413);
  assert.equal(f.calls.length, 0);
});

test('rejects invalid fields and honeypot before external calls', async () => {
  const f = stub();
  for (const fields of [{ name: ' ' }, { mail: 'invalid' }, { message: '' }, { submissionId: 'bogus' }, { website: 'robot' }]) {
    assert.equal((await handleContact(makeRequest({ ...data, ...fields }), secrets, f.fetch)).status, 400);
  }
  assert.equal(f.calls.length, 0);
});

test('fails closed on missing server secrets and denied Turnstile', async () => {
  const f = stub(accepted, false);
  assert.equal((await handleContact(makeRequest(), { ...secrets, CONTACT_SHARED_SECRET: '' }, f.fetch)).status, 503);
  assert.equal(f.calls.length, 0);
  assert.equal((await handleContact(makeRequest(), secrets, f.fetch)).status, 403);
  assert.equal(f.calls.length, 1);
});

test('uses 202 when Sheets saved the lead but email processing was partial', async () => {
  const f = stub({ ...accepted, autoReplySent: false });
  const result = await handleContact(makeRequest(), secrets, f.fetch);
  assert.equal(result.status, 202);
  assert.deepEqual(await result.json(), { ok: true, submissionId: data.submissionId, notificationStatus: 'partial' });
});

test('upstream error, malformed result and mismatched submission id cannot show success', async () => {
  for (const upstream of [{ ok: false, stored: false }, { ...accepted, submissionId: 'other' }, { ok: true, stored: true }]) {
    const response = await handleContact(makeRequest(), secrets, stub(upstream).fetch);
    assert.equal(response.status, 502);
  }
  const response = await handleContact(makeRequest(), secrets, async (url) => {
    if (String(url).includes('siteverify')) return Response.json({ success: true });
    throw new Error('backend secret error');
  });
  assert.equal(response.status, 502);
  assert.equal(JSON.stringify(await response.json()).includes('backend secret error'), false);
});

// Fase 2 de elelier-core-db#40: señal a Core DB solo para contactos nuevos.
const core = { ...secrets, CORE_SIGNALS_ENABLED: 'true', CORE_DB_URL: 'https://abcdefghijklmnopqrst.supabase.co', CORE_DB_PUBLISHABLE_KEY: 'sb_publishable_test' };
const coreStub = (upstream, coreResponse = () => Response.json({ ok: true, signal_id: 'x' })) => {
  const calls = [];
  return {
    calls,
    fetch: async (url, options) => {
      calls.push({ url: String(url), options });
      if (String(url).includes('siteverify')) return Response.json({ success: true });
      if (String(url).includes('supabase.co')) return coreResponse();
      return Response.json(upstream);
    }
  };
};

test('new contact sends exactly one Core DB signal through waitUntil without changing the receipt', async () => {
  const f = coreStub({ ...accepted, duplicate: false });
  const pending = [];
  const response = await handleContact(makeRequest({ ...data, origin: 'servicios', budget: 'Menos de $15,000 MXN' }), core, f.fetch, (p) => pending.push(p));
  assert.equal(response.status, 201);
  assert.deepEqual(await response.json(), { ok: true, submissionId: data.submissionId, notificationStatus: 'sent' });
  assert.equal(pending.length, 1);
  assert.equal(await pending[0], true);
  const coreCalls = f.calls.filter((c) => c.url.includes('supabase.co'));
  assert.equal(coreCalls.length, 1);
  assert.equal(coreCalls[0].url, 'https://abcdefghijklmnopqrst.supabase.co/rest/v1/rpc/submit_signal');
  assert.equal(coreCalls[0].options.headers.apikey, 'sb_publishable_test');
  assert.equal('authorization' in coreCalls[0].options.headers, false);
  const { payload } = JSON.parse(coreCalls[0].options.body);
  assert.deepEqual(payload, {
    space_key: 'elelier', app_key: 'elelier-web', kind: 'lead', title: 'Nuevo contacto desde Servicios',
    summary: data.message, priority: 'medium', route: '/servicios', action_label: 'Cuéntame tu idea',
    person: { full_name: data.name, email: data.mail, preferred_channel: 'email' },
    data: { submission_id: data.submissionId, origin: 'servicios', language: 'es', budget: 'Menos de $15,000 MXN', sheet: 'contact_v2' }
  });
  const appsScriptBody = JSON.parse(f.calls[1].options.body);
  assert.equal('origin' in appsScriptBody || 'budget' in appsScriptBody, false);
});

test('home contact is labelled as Contacto and partial email still signals', async () => {
  const f = coreStub({ ...accepted, duplicate: false, autoReplySent: false });
  const response = await handleContact(makeRequest({ ...data, origin: 'contacto' }), core, f.fetch);
  assert.equal(response.status, 202);
  const { payload } = JSON.parse(f.calls.find((c) => c.url.includes('supabase.co')).options.body);
  assert.equal(payload.route, '/#contacto');
  assert.equal(payload.data.origin, 'contacto');
  assert.equal('budget' in payload.data, false);
});

test('retries that Apps Script marks duplicate, or receipts without the flag, never signal', async () => {
  for (const upstream of [{ ...accepted, duplicate: true }, accepted]) {
    const f = coreStub(upstream);
    const pending = [];
    const response = await handleContact(makeRequest({ ...data, origin: 'servicios' }), core, f.fetch, (p) => pending.push(p));
    assert.equal(response.status, 201);
    assert.equal(pending.length, 0);
    assert.equal(f.calls.some((c) => c.url.includes('supabase.co')), false);
  }
});

test('Core DB errors or timeouts never change the visitor response', async () => {
  for (const coreResponse of [() => new Response('nope', { status: 400 }), () => { throw new Error('timeout'); }]) {
    const f = coreStub({ ...accepted, duplicate: false }, coreResponse);
    const pending = [];
    const response = await handleContact(makeRequest(data), core, f.fetch, (p) => pending.push(p));
    assert.equal(response.status, 201);
    assert.equal(await pending[0], false);
  }
});

test('signals stay off unless flag, valid Supabase URL and key are all present; bad origin is ignored', async () => {
  for (const env of [secrets, { ...core, CORE_SIGNALS_ENABLED: 'false' }, { ...core, CORE_DB_PUBLISHABLE_KEY: '' }, { ...core, CORE_DB_URL: 'https://evil.example.com' }]) {
    const f = coreStub({ ...accepted, duplicate: false });
    assert.equal((await handleContact(makeRequest(data), env, f.fetch)).status, 201);
    assert.equal(f.calls.some((c) => !c.url.includes('siteverify') && !c.url.includes('script.google')), false);
  }
  const f = coreStub({ ...accepted, duplicate: false });
  assert.equal((await handleContact(makeRequest({ ...data, origin: 'admin', budget: 'x'.repeat(81) }), core, f.fetch)).status, 201);
  const { payload } = JSON.parse(f.calls.find((c) => c.url.includes('supabase.co')).options.body);
  assert.equal(payload.data.origin, 'unknown');
  assert.equal(payload.title, 'Nuevo contacto desde elelier.com');
  assert.equal('route' in payload || 'budget' in payload.data, false);
});

test('legacy anon JWT keys also go as Bearer', async () => {
  const f = coreStub({ ...accepted, duplicate: false });
  await handleContact(makeRequest(data), { ...core, CORE_DB_PUBLISHABLE_KEY: 'eyJhbGciOi.legacy.anon' }, f.fetch);
  const headers = f.calls.find((c) => c.url.includes('supabase.co')).options.headers;
  assert.equal(headers.apikey, 'eyJhbGciOi.legacy.anon');
  assert.equal(headers.authorization, 'Bearer eyJhbGciOi.legacy.anon');
});

test('contact from a project card adds data.project and changes nothing else in the signal', async () => {
  const f = coreStub({ ...accepted, duplicate: false });
  const response = await handleContact(makeRequest({ ...data, origin: 'contacto', project: 'mirancho' }), core, f.fetch);
  assert.equal(response.status, 201);
  assert.deepEqual(await response.json(), { ok: true, submissionId: data.submissionId, notificationStatus: 'sent' });
  const { payload } = JSON.parse(f.calls.find((c) => c.url.includes('supabase.co')).options.body);
  assert.deepEqual(payload, {
    space_key: 'elelier', app_key: 'elelier-web', kind: 'lead', title: 'Nuevo contacto desde Contacto',
    summary: data.message, priority: 'medium', route: '/#contacto', action_label: 'Formulario de contacto',
    person: { full_name: data.name, email: data.mail, preferred_channel: 'email' },
    data: { submission_id: data.submissionId, origin: 'contacto', language: 'es', project: 'mirancho', sheet: 'contact_v2' }
  });
  const appsScriptBody = JSON.parse(f.calls[1].options.body);
  assert.equal('project' in appsScriptBody, false);
});

test('unknown project values are ignored and never block the contact', async () => {
  for (const project of ['admin', 'MiRancho', 42, { x: 1 }, 'x'.repeat(200)]) {
    const f = coreStub({ ...accepted, duplicate: false });
    assert.equal((await handleContact(makeRequest({ ...data, origin: 'contacto', project }), core, f.fetch)).status, 201);
    const { payload } = JSON.parse(f.calls.find((c) => c.url.includes('supabase.co')).options.body);
    assert.equal('project' in payload.data, false);
  }
});
