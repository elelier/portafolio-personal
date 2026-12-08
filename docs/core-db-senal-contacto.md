# Señal de Core DB por cada contacto nuevo

Fase 2 de [elelier-core-db#40](https://github.com/elelier/elelier-core-db/issues/40). Cada contacto **nuevo** de elelier.com (home o `/servicios`) deja, además de la fila en `contact_v2`, una señal `lead` en Core DB. La hoja sigue siendo la fuente de verdad; Core DB es el buzón común para leer «qué entró» junto con el resto de proyectos.

## Cómo funciona

1. `/api/contact` (`my-app/functions/_lib/contact.mjs`) valida, pasa Turnstile y guarda en Apps Script como siempre.
2. Solo si Apps Script responde `duplicate: false` (fila nueva) y la señal está configurada, llama `POST {CORE_DB_URL}/rest/v1/rpc/submit_signal` con `context.waitUntil`: la respuesta al visitante no espera a Core DB.
3. Un reintento con el mismo `submissionId` llega como `duplicate: true` y **no** manda otra señal.
4. Si Core DB falla (error HTTP, red o más de 5 s), se registra `core_signal_failed` en los logs de la Function con el `submissionId` y nada más: el visitante ve lo mismo y los correos salen igual.

Payload (contrato `submit_signal`, campos en la raíz):

| Campo | Valor |
| --- | --- |
| `space_key` / `app_key` | `elelier` / `elelier-web` |
| `kind` | `lead` |
| `title` | `Nuevo contacto desde Servicios` · `… desde Contacto` · `… desde elelier.com` (origen desconocido) |
| `summary` | El mensaje (≤ 500 caracteres) |
| `route` / `action_label` | `/servicios` + `Cuéntame tu idea`, o `/#contacto` + `Formulario de contacto` |
| `person` | `full_name`, `email`, `preferred_channel: email` |
| `data` | `submission_id`, `origin` (`servicios`·`contacto`·`unknown`), `language`, `budget` (solo Servicios), `sheet: contact_v2` |

El frontend manda `origin` y, en Servicios, `budget`. La Function los acepta como opcionales, los valida contra una lista y **no** los reenvía a Apps Script: la hoja y los correos no cambian.

Para cuadrar Core DB contra la hoja: `signals.data->>'submission_id'` = `contact_v2.submission_id`.

## Configuración (Cloudflare Pages `elelier`, Production)

| Variable | Tipo | Valor |
| --- | --- | --- |
| `CORE_DB_URL` | Texto | `https://adntcjusglrkeolucbyk.supabase.co` (sin `/` final) |
| `CORE_DB_PUBLISHABLE_KEY` | Secreto | Publishable key (`sb_publishable_…`) del proyecto Core DB. La `anon` legacy también funciona, pero Supabase la retira a fines de 2026 |
| `CORE_SIGNALS_ENABLED` | Texto | `true` |

Las tres tienen que estar; si falta una, la señal queda apagada sin errores. La llave es la pública del proyecto (`submit_signal` está concedida a `anon` y valida espacio, app, vínculo, tamaños y un límite de 60 por 10 min). Nunca usar la `service_role`/secret key. Las `sb_…` se mandan solo en el header `apikey` (Supabase rechaza `Authorization: Bearer sb_…`); la legacy va en ambos.

Recomendado **solo en Production**: Preview comparte hoja y correos con Production y mandaría señales de pruebas.

## Orden para activarlo

1. Aplicar en Core DB `supabase/migrations/028_seed_elelier_web_app.sql` (app `elelier-web` ligada al espacio `elelier`). Sin esto `submit_signal` responde `app_key is not enabled` y solo queda el aviso en logs.
2. Poner las tres variables en Cloudflare Pages (Production).
3. Fusionar este cambio (o redesplegar si ya está fusionado: las variables se leen al desplegar).
4. Enviar un contacto de prueba y verificar la fila en `contact_v2` y la señal en Core DB con el mismo `submission_id`.

Apagar: `CORE_SIGNALS_ENABLED` distinto de `true` y redesplegar.

## Límite conocido

Si Apps Script guarda pero su respuesta se pierde (timeout de 20 s), el visitante ve error, su reintento llega como duplicado y no hay señal. Es un subconteo raro, no un duplicado; se detecta cuadrando por `submission_id`.
