// Envía un evento a GA4 vía Google Tag Manager (dataLayer) si está disponible.
// Sin GTM (pruebas, bloqueadores) no hace nada.
export function trackEvent(name, params = {}) {
  if (typeof window === 'undefined') return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event: name, ...params });
}
