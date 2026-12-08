// QA sin red ni correos: sigue un envío sintético de «Cuéntame tu idea» (/servicios) por el código real
// handleContact (Pages Function) -> Code.gs (Apps Script) con simuladores de Sheets/MailApp. Uso: node my-app/scripts/qa-trace-servicios-contact.mjs
import fs from 'node:fs'; import vm from 'node:vm'; import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const { handleContact } = await import(path.join(ROOT, 'functions/_lib/contact.mjs'));
const HEADERS = ['submission_id','created_at_utc','name','email','message','internal_mail_status','autoreply_status','source'];
const rows = [], sent = [], appsScriptCalls = [];
const sheet = { appendRow(r){rows.push([...r]);}, getDataRange(){return {getValues(){return rows.map(r=>[...r]);}};}, getSheetId(){return 27;}, getRange(r,c){return {setValue(v){rows[r-1][c-1]=v;}};} };
const ctx = {
  SpreadsheetApp:{openById(){return {getSheetByName(){return rows.length?sheet:null;}, insertSheet(){return sheet;}};}, flush(){}},
  PropertiesService:{getScriptProperties(){return {getProperty(k){return {CONTACT_API_SHARED_SECRET:'qa-secret',CONTACT_SPREADSHEET_ID:'qa-doc',CONTACT_NOTIFY_EMAIL:'owner@qa.invalid'}[k];}};}},
  MailApp:{sendEmail(o){sent.push({to:o.to,subject:o.subject,replyTo:o.replyTo});}},
  LockService:{getScriptLock(){return {waitLock(){},releaseLock(){}};}},
  ContentService:{MimeType:{JSON:'json'},createTextOutput(v){return {getContent(){return v;},setMimeType(){return this;}};}}
};
vm.runInNewContext(fs.readFileSync(path.join(ROOT,'google-apps-script/Code.gs'),'utf8'), ctx);
const env = { REACT_APP_CONTACT_PROVIDER:'google', CONTACT_APPS_SCRIPT_URL:'https://script.google.com/macros/s/QA/exec', CONTACT_SHARED_SECRET:'qa-secret', TURNSTILE_SECRET_KEY:'qa' };
const fetchImpl = async (url, init) => {
  if (url.includes('turnstile')) return Response.json({ success: true });
  const body = JSON.parse(init.body); appsScriptCalls.push(body.submissionId);
  const out = JSON.parse(ctx.doPost({ postData: { contents: init.body } }).getContent());
  console.log('  Apps Script ->', JSON.stringify(out));
  return Response.json(out);
};
// Mensaje igual al que arma IdeaForm.buildMessage('') en ES
const payload = { name:'QA Servicios sintético', mail:'qa@example.invalid', message:'QA traza Servicios — prueba sintética\nPresupuesto: Aún no lo sé',
  submissionId:'5e1f0c3a-8d2b-4c7e-9a10-2b3c4d5e6f70', website:'', turnstileToken:'qa-token', language:'es' };
const send = async (label) => { const r = await handleContact(new Request('https://qa.local/api/contact',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(payload)}), env, fetchImpl); console.log(label, r.status, JSON.stringify(await r.json())); };
await send('1) primer envío  -> HTTP');
await send('2) reintento mismo submissionId -> HTTP');
console.log('Filas contact_v2 (sin encabezado):', rows.length-1, '| estados:', rows.slice(1).map(r=>`${r[0]} mail=${r[5]} acuse=${r[6]} source=${r[7]}`));
console.log('Correos aceptados por MailApp:', sent.length, sent.map(s=>`${s.to} «${s.subject}»`));
console.log('Llamadas a Apps Script:', appsScriptCalls.length);
