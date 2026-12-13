// Envío compartido del formulario de contacto: lo usan Contacto (home) y el formulario de Servicios.
// Único canal: /api/contact (Pages Function con Turnstile → Google Apps Script → Leads/contact_v2).
// El envío directo a BuildShip se retiró en dic 2026: no tenía verificación antibots y era la puerta del spam.
import { useCallback, useEffect, useRef, useState } from 'react';
import { trackStoredContactLead } from './contactAnalytics';

export const GOOGLE_CONTACT_ENDPOINT = '/api/contact';
export const CONTACT_MESSAGE_MAX = 500;

export class ContactSecurityError extends Error {}

function newContactSubmissionId() {
  if (typeof window.crypto.randomUUID === 'function') {
    return window.crypto.randomUUID();
  }
  const bytes = new Uint8Array(16);
  window.crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-');
}

// origin ('servicios' | 'contacto'), budget y project solo alimentan la señal de Core DB; no cambian la hoja ni los correos.
export function useContactSubmit(language, origin) {
  // Sin la bandera google el formulario no envía nada: muestra el error con WhatsApp y correo.
  const useGoogleContact = process.env.REACT_APP_CONTACT_PROVIDER === 'google';
  const turnstileSiteKey = process.env.REACT_APP_TURNSTILE_SITE_KEY;
  const [turnstileToken, setTurnstileToken] = useState('');
  const turnstileContainerRef = useRef(null);
  const turnstileWidgetRef = useRef(null);
  const pendingContactRef = useRef(null);

  useEffect(() => {
    if (!useGoogleContact || !turnstileSiteKey) return undefined;
    let disposed = false;
    const renderTurnstile = () => {
      if (disposed || !window.turnstile || !turnstileContainerRef.current || turnstileWidgetRef.current !== null) return;
      turnstileWidgetRef.current = window.turnstile.render(turnstileContainerRef.current, {
        sitekey: turnstileSiteKey,
        callback: (token) => setTurnstileToken(token),
        'expired-callback': () => setTurnstileToken(''),
        'error-callback': () => setTurnstileToken('')
      });
    };
    let script = document.querySelector('script[data-elelier-turnstile]');
    if (!script) {
      script = document.createElement('script');
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.async = true;
      script.dataset.elelierTurnstile = 'true';
      document.head.appendChild(script);
    }
    script.addEventListener('load', renderTurnstile);
    renderTurnstile();
    return () => {
      disposed = true;
      script.removeEventListener('load', renderTurnstile);
      if (window.turnstile && turnstileWidgetRef.current !== null) {
        window.turnstile.remove(turnstileWidgetRef.current);
        turnstileWidgetRef.current = null;
      }
    };
  }, [useGoogleContact, turnstileSiteKey]);

  // Resuelve 'sent' o 'partial' (guardado, pero falló un correo). Lanza ContactSecurityError o Error.
  const submitContact = useCallback(async ({ name, mail, message, website = '', budget = '', project = '' }) => {
    if (!useGoogleContact) {
      throw new Error('Contact provider not configured');
    }
    if (!turnstileSiteKey || !turnstileToken) {
      throw new ContactSecurityError('turnstile');
    }
    try {
      const fingerprint = JSON.stringify({ name, mail, message });
      const submissionId = pendingContactRef.current?.fingerprint === fingerprint
        ? pendingContactRef.current.submissionId
        : newContactSubmissionId();
      pendingContactRef.current = { fingerprint, submissionId };
      const body = { name, mail, message, submissionId, website, turnstileToken, language, origin };
      if (budget) body.budget = budget;
      if (project) body.project = project;
      const response = await fetch(GOOGLE_CONTACT_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(body)
      });

      if (!response.ok) {
        throw new Error('Contact request failed');
      }

      const receipt = await response.json();
      const expectedNotification = response.status === 201 ? 'sent' : 'partial';
      if ((response.status !== 201 && response.status !== 202) || receipt.ok !== true ||
        receipt.submissionId !== body.submissionId || receipt.notificationStatus !== expectedNotification) {
        throw new Error('Invalid contact receipt');
      }
      pendingContactRef.current = null;
      // Una sola vez por recibo: el submissionId ya se descartó arriba.
      trackStoredContactLead(expectedNotification, origin, language);
      return expectedNotification;
    } finally {
      setTurnstileToken('');
      if (window.turnstile && turnstileWidgetRef.current !== null) {
        window.turnstile.reset(turnstileWidgetRef.current);
      }
    }
  }, [useGoogleContact, turnstileSiteKey, turnstileToken, language, origin]);

  return {
    submitContact,
    useGoogleContact,
    turnstileSiteKey,
    turnstileToken,
    turnstileContainerRef
  };
}
