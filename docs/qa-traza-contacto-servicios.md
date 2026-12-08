# Traza de punta a punta: contacto desde /servicios

> QA de solo lectura del **8 de diciembre de 2026**, primer paso de la fase 2 de [elelier-core-db#40](https://github.com/elelier/elelier-core-db/issues/40). Sin cambios en producción, sin envíos reales y sin correos a terceros. Complementa el [estado canónico del contacto](contact-current-state.md) y la [frontera con Core DB](https://github.com/elelier/portafolio-personal/pull/81).

## Resumen

Un envío de «Cuéntame tu idea» en `/servicios` usa **el mismo canal** que el formulario de Contacto de la home: `useContactSubmit` → `POST /api/contact` (Pages Function) → Turnstile → Apps Script → hoja **Leads**, pestaña `contact_v2` → correo a EL y acuse al visitante. La confirmación de recepción es la fila en `contact_v2`; la persona que lo atiende es EL, por el correo interno con `Reply-To` del visitante.

El punto único recomendado para la señal de Core DB es **`my-app/functions/_lib/contact.mjs`, justo después de validar el recibo de Apps Script y solo si `duplicate === false`**. Hoy la función descarta ese campo, así que ese es el cambio mínimo de la fase 2.

## Recorrido verificado

| # | Paso | Dónde (código) | Qué confirma | Evidencia |
| --- | --- | --- | --- | --- |
| 1 | Formulario «Cuéntame tu idea» | `my-app/src/components/ServiciosPage.js` (`IdeaForm`) | Arma `message` = idea + línea `Presupuesto: …` (≤500 caracteres). Canal WhatsApp es aparte y no pasa por aquí | Lectura de código |
| 2 | Envío compartido | `my-app/src/components/utils/useContactSubmit.js` | Con `REACT_APP_CONTACT_PROVIDER=google` usa `/api/contact`; genera `submissionId` (UUID) y lo reutiliza si el mismo contenido se reintenta. Solo da éxito con HTTP 201/202 y recibo coherente | Lectura de código |
| 3 | Bandera en producción | Cloudflare Pages `elelier` | `REACT_APP_CONTACT_PROVIDER=google` en **Production y Preview**; los tres secretos (`CONTACT_APPS_SCRIPT_URL`, `CONTACT_SHARED_SECRET`, `TURNSTILE_SECRET_KEY`) existen. Despliegue activo = `main` `59cb7e5` (6 dic 2026). BuildShip ya no se usa en producción | API de Cloudflare, lectura sin valores secretos |
| 4 | Pages Function | `my-app/functions/_lib/contact.mjs` | Valida campos, honeypot y Turnstile; reenvía a Apps Script con secreto compartido y `source: 'elelier.com'`; exige `ok/stored/submissionId` y responde 201 (correos aceptados) o 202 (guardado, correo parcial) | Código + 8/8 pruebas (`contact.test.mjs`) |
| 5 | Apps Script | `my-app/google-apps-script/Code.gs` | Bajo `LockService`, busca el `submissionId` en `contact_v2`; si existe responde `duplicate: true` sin escribir ni enviar; si no, agrega la fila (`pending`), envía el aviso interno y el acuse, y marca `sent`/`failed` | Código + 12/12 pruebas (`Code.test.cjs`) |
| 6 | Destino final | Hoja **Leads** → `contact_v2` | **Confirmación de recepción**: la fila con `submission_id`, `created_at_utc` y estados de correo. Es la fuente de verdad documentada; GA4 no lo sustituye | Hoja leída en modo lectura (ver «Límites») |
| 7 | Quién lo atiende | Correo interno a `CONTACT_NOTIFY_EMAIL` (Script Property) | Le llega a EL con `Reply-To` del visitante y botón «Abrir registro en Google Sheets». El acuse sale desde la cuenta de Google de EL con `Reply-To: hola@elelier.com` | Código + README de Apps Script |

### Envío sintético (sin red)

`node my-app/scripts/qa-trace-servicios-contact.mjs` corre el código real de la Function y de `Code.gs` con simuladores de Sheets y MailApp (destinatarios `*.invalid`). Resultado del 8 dic 2026:

```text
1) primer envío                    -> Apps Script duplicate:false -> HTTP 201 notificationStatus:sent
2) reintento con el mismo submissionId -> Apps Script duplicate:true  -> HTTP 201 notificationStatus:sent
Filas contact_v2: 1 · correos aceptados: 2 · llamadas a Apps Script: 2
```

Hallazgo: para la Function el reintento es **indistinguible** del primer envío (mismo 201). Si la señal se registrara ahí sin mirar `duplicate`, un reintento duplicaría la señal.

## Dónde registrar la señal en Core DB (una sola vez)

| Candidato | ¿Duplica? | Veredicto |
| --- | --- | --- |
| Frontend (`ServiciosPage` / `useContactSubmit`) | Sí: se puede evadir o repetir, y corre antes de saber si se guardó | Descartado |
| Apps Script, rama de fila nueva | No (está bajo el lock y después del chequeo de duplicado) | Viable, pero exige otro secreto en Script Properties y un deployment versionado manual en Google con el gate de IDs; más riesgo operativo |
| **Pages Function, después del recibo válido y con `duplicate === false`** | No: Apps Script ya decidió si es nuevo | **Recomendado**. Server-side, Turnstile ya validado, coincide con la fase 2 del #40 |

Cambio mínimo propuesto para la fase 2 (no implementado aquí):

1. En `contact.mjs`, leer `result.duplicate` (Apps Script ya lo devuelve) y solo si es `false` llamar `submit_signal` con `context.waitUntil(...)`, timeout corto y sin reintentos. Un fallo de Core DB **nunca** cambia el 201/202 ni la UX.
2. Payload sugerido: `space_key: 'elelier'`, `app_key` nuevo (`elelier-web`, a crear y ligar en Core DB), `kind: 'lead'`, `route: '/servicios'`, `action_label: 'Cuéntame tu idea'`, `data: { submission_id, language, budget }`, `person` solo con nombre y correo.
3. Agregar al payload del frontend un campo de origen (`origin: 'servicios' | 'contacto'`) y permitirlo en `cleanPayload`. Hoy **no existe forma fiable de distinguir** un contacto de Servicios de uno de la home: `source` siempre es `elelier.com`, y la única pista es la línea `Presupuesto:` en el mensaje.
4. Correlación: `submission_id` en `data` permite cuadrar Core DB contra `contact_v2`.

Riesgo residual: si Apps Script guarda pero su respuesta se pierde (timeout de 20 s), la Function responde 502, el reintento llega como `duplicate: true` y no se registra señal. Es un subconteo raro, no un duplicado; se detecta cuadrando por `submission_id`. `submit_signal` no tiene llave de idempotencia propia (solo un límite de 60 intentos por 10 min por espacio/app/kind), así que la deduplicación depende de este punto.

## Límites: lo que no se pudo verificar en QA

| Paso | Por qué no |
| --- | --- |
| Envío real en Preview o Production | Turnstile no se puede resolver de forma automatizada, y Preview **comparte** Script Properties, hoja `contact_v2` y correo real con Production. Un envío real escribe en la hoja de producción y manda dos correos. Requiere autorización y que EL complete Turnstile |
| Destinatario real del aviso interno | `CONTACT_NOTIFY_EMAIL` vive en Script Properties; no hay acceso de lectura desde aquí |
| Entrega en bandeja | MailApp confirma aceptación, no entrega. No hay acceso a Gmail ni a `hola@` |
| Qué deployment de Apps Script usa cada ambiente | `CONTACT_APPS_SCRIPT_URL` está cifrado en Cloudflare |
| Llamadas a `/api/contact` en producción | La analítica de Pages Functions agrega todas las rutas (`/api/chat` incluida) y está muestreada; no se puede aislar `/api/contact` |
| Core DB en vivo (spaces, apps, links, `submit_signal`) | El proyecto Supabase de Core DB no es visible desde el conector de esta sesión (fase 0 del #40 pendiente) |

## Fuera del flujo

- Worker `elelier-leads` (`workers/lead-worker.js`): sigue desplegado en Cloudflare (última modificación 11 ene 2026), pero su Supabase `elelier-leads` está **pausado** y ningún formulario actual lo llama.
- `trackEvent('idea_form_submit')` empuja a `dataLayer` tras un recibo válido; no es una señal de Core DB y necesita disparador en GTM para llegar a GA4. `generate_lead` sigue en el PR draft #80.
