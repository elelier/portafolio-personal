import { handleContact } from '../_lib/contact.mjs';

// waitUntil deja terminar la señal a Core DB sin retrasar la respuesta al visitante.
export const onRequest = (context) => handleContact(context.request, context.env, fetch, (promise) => context.waitUntil(promise));
