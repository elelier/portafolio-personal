// Eventos de contacto para GA4 (vía dataLayer → GTM). Solo valores fijos:
// nunca nombre, correo, mensaje, token de Turnstile ni submissionId (#65).
import { trackEvent } from './trackEvent';

const LANGUAGES = ['es', 'en', 'pt-br'];
const FORMS = ['contacto', 'servicios'];
const METHODS = ['whatsapp', 'email'];
const PLACEMENTS = ['contact_primary', 'contact_secondary', 'contact_fallback'];

function safeLanguage(language) {
  return LANGUAGES.includes(language) ? language : 'unknown';
}

function emit(name, params) {
  try {
    trackEvent(name, params);
    return true;
  } catch (_error) {
    // La analítica nunca debe afectar un contacto ya guardado.
    return false;
  }
}

// Lead verificado: solo tras recibo válido de /api/contact (201 → sent, 202 → partial).
export function trackStoredContactLead(notificationStatus, origin, language) {
  if (notificationStatus !== 'sent' && notificationStatus !== 'partial') return false;
  return emit('generate_lead', {
    method: 'form',
    form_id: FORMS.includes(origin) ? origin : 'unknown',
    notification_status: notificationStatus,
    language: safeLanguage(language)
  });
}

// Clic directo a WhatsApp o correo desde Contacto. Nunca cuenta como lead.
export function trackDirectContactClick(method, placement, language) {
  if (!METHODS.includes(method) || !PLACEMENTS.includes(placement)) return false;
  return emit('contact_click', { method, placement, language: safeLanguage(language) });
}
