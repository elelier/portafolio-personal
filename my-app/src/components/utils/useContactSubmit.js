// Envío compartido del formulario de contacto: lo usan Contacto (home) y el formulario de Servicios.
// Mismo canal de correo en ambos: /api/contact (Google Apps Script + Turnstile) o BuildShip si no hay bandera.
import { useCallback, useEffect, useRef, useState } from 'react';

export const CONTACT_ENDPOINT = 'https://81ocg9.buildship.run/contact_me';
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

// origin ('servicios' | 'contacto') solo alimenta la señal de Core DB; no cambia la hoja ni los correos.
export function useContactSubmit(language, origin) {
  // The default remains BuildShip in every build without an explicit Preview flag.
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
  const submitContact = useCallback(async ({ name, mail, message, website = '', budget = '' }) => {
    if (useGoogleContact && (!turnstileSiteKey || !turnstileToken)) {
      throw new ContactSecurityError('turnstile');
    }
    try {
      const body = { name, mail, message };
      if (useGoogleContact) {
        const fingerprint = JSON.stringify({ name, mail, message });
        const submissionId = pendingContactRef.current?.fingerprint === fingerprint
          ? pendingContactRef.current.submissionId
          : newContactSubmissionId();
        pendingContactRef.current = { fingerprint, submissionId };
        Object.assign(body, { submissionId, website, turnstileToken, language, origin });
        if (budget) body.budget = budget;
      }
      const response = await fetch(useGoogleContact ? GOOGLE_CONTACT_ENDPOINT : CONTACT_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(body)
      });

      if (!response.ok) {
        throw new Error('Contact request failed');
      }

      if (!useGoogleContact) return 'sent';
      const receipt = await response.json();
      const expectedNotification = response.status === 201 ? 'sent' : 'partial';
      if ((response.status !== 201 && response.status !== 202) || receipt.ok !== true ||
        receipt.submissionId !== body.submissionId || receipt.notificationStatus !== expectedNotification) {
        throw new Error('Invalid contact receipt');
      }
      pendingContactRef.current = null;
      return expectedNotification;
    } finally {
      if (useGoogleContact) {
        setTurnstileToken('');
        if (window.turnstile && turnstileWidgetRef.current !== null) {
          window.turnstile.reset(turnstileWidgetRef.current);
        }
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
