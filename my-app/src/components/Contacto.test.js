import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import Contacto from './Contacto';
import { LanguageContext } from '../contexts/LanguageContext';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const WHATSAPP_URL = 'https://wa.me/528117801157';
const EMAIL = 'hola@elelier.com';

function createDeferred() {
  let resolve;
  let reject;
  const promise = new Promise((promiseResolve, promiseReject) => {
    resolve = promiseResolve;
    reject = promiseReject;
  });

  return { promise, resolve, reject };
}

const renderContacto = (language = 'es', initialRoute = '/') => {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);

  act(() => {
    root.render(
      <MemoryRouter initialEntries={[initialRoute]}>
        <LanguageContext.Provider value={{ language }}>
          <Contacto />
        </LanguageContext.Provider>
      </MemoryRouter>
    );
  });

  return {
    container,
    cleanup: () => {
      act(() => root.unmount());
      container.remove();
    }
  };
};

const getFieldByLabel = (container, labelText) => {
  const label = Array.from(container.querySelectorAll('label')).find((item) => item.textContent === labelText);
  if (!label) {
    throw new Error(`Missing label: ${labelText}`);
  }

  const control = container.querySelector(`#${label.getAttribute('for')}`);
  if (!control) {
    throw new Error(`Missing control for label: ${labelText}`);
  }

  return control;
};

const setFieldValue = (field, value) => {
  act(() => {
    const prototype = field.tagName === 'TEXTAREA' ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
    const valueSetter = Object.getOwnPropertyDescriptor(prototype, 'value').set;
    valueSetter.call(field, value);
    field.dispatchEvent(new Event('input', { bubbles: true }));
  });
};

const submitForm = (container) => {
  act(() => {
    container.querySelector('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  });
};

describe('Contacto', () => {
  beforeEach(() => {
    global.fetch = jest.fn();
  });

  afterEach(() => {
    jest.restoreAllMocks();
    document.body.innerHTML = '';
  });

  it('renders the full approved Spanish conversation copy', () => {
    const { container, cleanup } = renderContacto('es');

    expect(container.textContent).toContain('Hablemos');
    expect(container.textContent).toContain('Hablemos de tu próxima oportunidad o reto');
    expect(container.textContent).toContain(
      '¿Tienes una oportunidad profesional, una colaboración o un proceso que quieres mejorar? Cuéntame el contexto y te responderé con el siguiente paso más útil.'
    );
    expect(container.textContent).toContain('Ruta directa');
    expect(container.textContent).toContain('Escríbeme por WhatsApp');
    expect(container.textContent).toContain('Si prefieres, empieza con un resumen breve del reto.');
    expect(container.textContent).toContain('O comparte un poco más de contexto');
    expect(container.textContent).toContain('No necesitas un brief perfecto. Con el contexto suficiente para entender el reto basta.');
    expect(container.textContent).toContain('También puedes encontrarme en');
    expect(container.textContent).toContain('MTY, MX');
    expect(container.textContent).toContain('Mudanza a São Paulo, BR · 2027');

    cleanup();
  });

  it('renders the full approved English conversation copy', () => {
    const { container, cleanup } = renderContacto('en');

    expect(container.textContent).toContain('Let’s talk');
    expect(container.textContent).toContain('Let’s talk about your next opportunity or challenge');
    expect(container.textContent).toContain(
      'Have a professional opportunity, a collaboration or a process to improve? Share the context and I will reply with the most useful next step.'
    );
    expect(container.textContent).toContain('Direct route');
    expect(container.textContent).toContain('Message me on WhatsApp');
    expect(container.textContent).toContain('If you prefer, start with a short summary of the challenge.');
    expect(container.textContent).toContain('Or share a little more context');
    expect(container.textContent).toContain('You do not need a perfect brief. Just enough context to understand the challenge.');
    expect(container.textContent).toContain('You can also find me on');
    expect(container.textContent).toContain('MTY, MX');
    expect(container.textContent).toContain('Moving to São Paulo, BR · 2027');

    cleanup();
  });

  it.each([
    ['es', 'Mudanza a São Paulo, BR · 2027', 'CV en español (PDF)', 'Ver CV en español (PDF, abre en una pestaña nueva)', '/cv/es'],
    ['en', 'Moving to São Paulo, BR · 2027', 'English CV (PDF)', 'View CV in English (PDF, opens in a new tab)', '/cv/en']
  ])('shows a compact current/future location and localized CV link in %s', (language, move, label, accessibleLabel, cvPath) => {
    const { container, cleanup } = renderContacto(language);
    const location = container.querySelector('.contacto-location');
    const cv = container.querySelector(`.contacto-secondary a[href="${cvPath}"]`);

    expect(location.querySelector('.contacto-location__now').textContent).toBe('MTY, MX');
    expect(location.querySelector('.contacto-location__move').textContent).toBe(move);
    expect(cv).not.toBeNull();
    expect(cv.textContent).toBe(label);
    expect(cv.getAttribute('aria-label')).toBe(accessibleLabel);
    expect(cv.getAttribute('target')).toBe('_blank');
    expect(cv.getAttribute('rel')).toBe('noopener noreferrer');
    expect(container.querySelectorAll('.contacto-secondary a[href^="/cv"]')).toHaveLength(1);
    expect(container.querySelector('a[href="/cv"]')).toBeNull();
    expect(container.querySelector('a[href="/cv/pt-br"]')).toBeNull();

    cleanup();
  });

  it.each(['es', 'en'])('shows the professional email as the only public email in %s', (language) => {
    const { container, cleanup } = renderContacto(language);
    const links = Array.from(container.querySelectorAll('.contacto-secondary a[href^="mailto:"]'));

    expect(links).toHaveLength(1);
    expect(links[0].getAttribute('href')).toBe('mailto:hola@elelier.com');
    expect(links[0].textContent).toBe('hola@elelier.com');
    expect(container.innerHTML).not.toContain('loya.elier@gmail.com');

    cleanup();
  });

  it('renders the discreet auto insurance CTA with the local route in both languages', () => {
    const cases = [
      { language: 'es', label: '¿Buscas seguro de auto? Cotiza con Chubb →' },
      { language: 'en', label: 'Looking for auto insurance? Get a quote with Chubb →' }
    ];

    for (const { language, label } of cases) {
      const { container, cleanup } = renderContacto(language);
      const cta = container.querySelector('.contacto-auto-cta a');

      expect(cta).toBeTruthy();
      expect(cta.textContent).toBe(label);
      expect(cta.getAttribute('href')).toBe('/seguro-auto');

      cleanup();
    }
  });

  it('keeps the published WhatsApp link', () => {
    const { container, cleanup } = renderContacto('es');
    const whatsapp = Array.from(container.querySelectorAll('a')).find((link) =>
      link.textContent.includes('Escríbeme por WhatsApp')
    );

    expect(whatsapp).toBeTruthy();
    expect(whatsapp.getAttribute('href')).toBe(WHATSAPP_URL);
    expect(whatsapp.getAttribute('target')).toBe('_blank');
    expect(whatsapp.getAttribute('rel')).toBe('noopener noreferrer');

    cleanup();
  });

  it('tracks WhatsApp and email clicks as contact_click, never as a lead', () => {
    window.dataLayer = [];
    const { container, cleanup } = renderContacto('pt-br');
    container.querySelector('a.contacto-whatsapp').addEventListener('click', (e) => e.preventDefault());
    container.querySelector('a.contacto-whatsapp').click();
    const mail = container.querySelector('a[href^="mailto:"]');
    mail.addEventListener('click', (e) => e.preventDefault());
    mail.click();
    expect(window.dataLayer).toEqual([
      { event: 'contact_click', method: 'whatsapp', placement: 'contact_primary', language: 'pt-br' },
      { event: 'contact_click', method: 'email', placement: 'contact_secondary', language: 'pt-br' }
    ]);
    cleanup();
  });

  it('uses accessible labels and expected required fields', () => {
    const { container, cleanup } = renderContacto('es');
    const name = getFieldByLabel(container, 'Tu nombre');
    const mail = getFieldByLabel(container, 'Tu correo');
    const message = getFieldByLabel(container, 'Cuéntame sobre la oportunidad profesional o el reto que quieres resolver');

    expect(name.getAttribute('id')).toBe('contact-name');
    expect(name.getAttribute('name')).toBe('name');
    expect(name.required).toBe(true);
    expect(name.getAttribute('autocomplete')).toBe('name');
    expect(mail.getAttribute('id')).toBe('contact-mail');
    expect(mail.getAttribute('name')).toBe('mail');
    expect(mail.required).toBe(true);
    expect(mail.type).toBe('email');
    expect(mail.getAttribute('autocomplete')).toBe('email');
    expect(message.getAttribute('id')).toBe('contact-message');
    expect(message.getAttribute('name')).toBe('message');
    expect(message.required).toBe(true);
    expect(message.getAttribute('autocomplete')).toBe('off');

    cleanup();
  });

  it('never sends anything when the Google provider is not configured (BuildShip retired)', async () => {
    const { container, cleanup } = renderContacto('es');

    setFieldValue(getFieldByLabel(container, 'Tu nombre'), 'Ana');
    setFieldValue(getFieldByLabel(container, 'Tu correo'), 'ana@example.com');
    setFieldValue(
      getFieldByLabel(container, 'Cuéntame sobre la oportunidad profesional o el reto que quieres resolver'),
      'Quiero simplificar un proceso interno.'
    );

    submitForm(container);
    await act(async () => {});

    expect(global.fetch).not.toHaveBeenCalled();
    expect(container.querySelector('[aria-live="polite"]').textContent).toContain(
      'No pude enviar tu mensaje en este momento. Puedes escribirme por WhatsApp o correo.'
    );
    expect(container.querySelector(`a[href="${WHATSAPP_URL}"]`)).toBeTruthy();
    expect(container.innerHTML).not.toContain('buildship');

    cleanup();
  });

  it('does not render removed legacy routes, assets or scheduling copy', () => {
    const { container, cleanup } = renderContacto('en');
    const html = container.innerHTML;

    expect(container.textContent).not.toContain('Diagnóstico');
    expect(container.textContent).not.toContain('Calendly');
    expect(container.textContent).not.toContain('Cal.com');
    expect(container.textContent).not.toContain('Google Maps');
    expect(html).not.toContain('calendly');
    expect(html).not.toContain('google.com/maps');
    expect(container.querySelector('a[href$=".pdf"]')).toBeNull();
    expect(html).not.toContain('diagnosis/');

    cleanup();
  });

  it('keeps the quote subject prefill', () => {
    const { container, cleanup } = renderContacto('en', '/contacto?subject=quote');
    const message = getFieldByLabel(container, 'Tell me about the professional opportunity or challenge you want to solve');

    expect(message.value).toBe('Hi, I would like to request a quote.');

    cleanup();
  });
});

describe('Contacto on Google Preview', () => {
  let oldProvider;
  let oldSiteKey;
  let oldTurnstile;
  let oldCryptoDescriptor;

  beforeEach(() => {
    oldProvider = process.env.REACT_APP_CONTACT_PROVIDER;
    oldSiteKey = process.env.REACT_APP_TURNSTILE_SITE_KEY;
    oldTurnstile = window.turnstile;
    oldCryptoDescriptor = Object.getOwnPropertyDescriptor(window, 'crypto');
    process.env.REACT_APP_CONTACT_PROVIDER = 'google';
    process.env.REACT_APP_TURNSTILE_SITE_KEY = 'test-public-site-key';
    window.turnstile = { render: jest.fn(() => 'widget-1'), reset: jest.fn(), remove: jest.fn() };
    Object.defineProperty(window, 'crypto', { configurable: true, value: { randomUUID: () => 'ba1b535e-df45-4098-9216-d4ea4e78d59c' } });
    global.fetch = jest.fn();
  });

  afterEach(() => {
    if (oldProvider === undefined) delete process.env.REACT_APP_CONTACT_PROVIDER;
    else process.env.REACT_APP_CONTACT_PROVIDER = oldProvider;
    if (oldSiteKey === undefined) delete process.env.REACT_APP_TURNSTILE_SITE_KEY;
    else process.env.REACT_APP_TURNSTILE_SITE_KEY = oldSiteKey;
    window.turnstile = oldTurnstile;
    if (oldCryptoDescriptor) Object.defineProperty(window, 'crypto', oldCryptoDescriptor);
    else delete window.crypto;
    jest.restoreAllMocks();
    document.body.innerHTML = '';
  });

  function fillGoogleContact(container) {
    setFieldValue(getFieldByLabel(container, 'Tu nombre'), 'Ana');
    setFieldValue(getFieldByLabel(container, 'Tu correo'), 'ana@example.com');
    setFieldValue(getFieldByLabel(container, 'Cuéntame sobre la oportunidad profesional o el reto que quieres resolver'), 'Necesito ayuda con un proceso.');
  }

  function approveCaptcha() {
    expect(window.turnstile.render).toHaveBeenCalledTimes(1);
    act(() => window.turnstile.render.mock.calls[0][1].callback('qa-turnstile-token'));
  }

  it('submits only to the same-origin route with UUID, language and Turnstile token', async () => {
    global.fetch.mockImplementation(async (url, request) => {
      const body = JSON.parse(request.body);
      return { ok: true, status: 201, json: async () => ({ ok: true, submissionId: body.submissionId, notificationStatus: 'sent' }) };
    });
    const { container, cleanup } = renderContacto('es');
    fillGoogleContact(container);
    approveCaptcha();
    submitForm(container);
    await act(async () => {});

    expect(global.fetch).toHaveBeenCalledTimes(1);
    const [url, request] = global.fetch.mock.calls[0];
    const body = JSON.parse(request.body);
    expect(url).toBe('/api/contact');
    expect(body).toMatchObject({ name: 'Ana', mail: 'ana@example.com', message: 'Necesito ayuda con un proceso.', website: '', language: 'es', turnstileToken: 'qa-turnstile-token', origin: 'contacto' });
    expect(body.submissionId).toMatch(/^[0-9a-f]{8}-[0-9a-f-]{27,}$/i);
    expect(container.querySelector('[aria-live="polite"]').textContent).toContain(
      'Gracias, ya recibí tu mensaje. Revisaré el contexto y te responderé con el siguiente paso más útil.'
    );
    expect(window.turnstile.reset).toHaveBeenCalledTimes(1);
    cleanup();
  });

  it('sends the project chosen on a Casos reales card, lets the visitor remove it and clears it after success', async () => {
    global.fetch.mockImplementation(async (url, request) => {
      const body = JSON.parse(request.body);
      return { ok: true, status: 201, json: async () => ({ ok: true, submissionId: body.submissionId, notificationStatus: 'sent' }) };
    });
    const { container, cleanup } = renderContacto('es');
    expect(container.querySelector('.contacto-project')).toBeNull();

    act(() => window.dispatchEvent(new CustomEvent('elelier:contact-project', { detail: { id: 'mirancho', name: 'MiRancho' } })));
    expect(container.querySelector('.contacto-project').textContent).toContain('Me escribes sobre: MiRancho');

    fillGoogleContact(container);
    approveCaptcha();
    submitForm(container);
    await act(async () => {});

    expect(JSON.parse(global.fetch.mock.calls[0][1].body)).toMatchObject({ origin: 'contacto', project: 'mirancho' });
    expect(container.querySelector('[aria-live="polite"]').textContent).toContain('Gracias, ya recibí tu mensaje.');
    expect(container.querySelector('.contacto-project')).toBeNull();

    act(() => window.dispatchEvent(new CustomEvent('elelier:contact-project', { detail: { id: 'seva', name: 'SeVa' } })));
    act(() => container.querySelector('.contacto-project__clear').click());
    expect(container.querySelector('.contacto-project')).toBeNull();
    cleanup();
  });

  it('does not send a project when the visitor did not come from a card', async () => {
    global.fetch.mockImplementation(async (url, request) => {
      const body = JSON.parse(request.body);
      return { ok: true, status: 201, json: async () => ({ ok: true, submissionId: body.submissionId, notificationStatus: 'sent' }) };
    });
    const { container, cleanup } = renderContacto('es');
    fillGoogleContact(container);
    approveCaptcha();
    submitForm(container);
    await act(async () => {});
    expect('project' in JSON.parse(global.fetch.mock.calls[0][1].body)).toBe(false);
    cleanup();
  });

  it('shows a truthful partial receipt and direct contact links for HTTP 202', async () => {
    global.fetch.mockImplementation(async (_url, request) => {
      const body = JSON.parse(request.body);
      return { ok: true, status: 202, json: async () => ({ ok: true, submissionId: body.submissionId, notificationStatus: 'partial' }) };
    });
    const { container, cleanup } = renderContacto('es');
    fillGoogleContact(container);
    approveCaptcha();
    submitForm(container);
    await act(async () => {});
    expect(container.querySelector('[aria-live="polite"]').textContent).toContain('quedó registrado');
    expect(container.querySelector('[aria-live="polite"] a[href^="mailto:"]')).toBeTruthy();
    cleanup();
  });

  it('rejects a success HTTP status with invalid backend receipt and retains user fields', async () => {
    global.fetch.mockResolvedValue({ ok: true, status: 201, json: async () => ({ ok: false }) });
    const { container, cleanup } = renderContacto('es');
    fillGoogleContact(container);
    approveCaptcha();
    submitForm(container);
    await act(async () => {});
    expect(container.querySelector('[aria-live="polite"]').textContent).toContain('No pude enviar tu mensaje');
    expect(getFieldByLabel(container, 'Tu nombre').value).toBe('Ana');
    cleanup();
  });

  const leadEvents = () => (window.dataLayer || []).filter((entry) => entry && entry.event === 'generate_lead');

  it('pushes one generate_lead without personal data after a valid 201 receipt', async () => {
    window.dataLayer = [];
    global.fetch.mockImplementation(async (_url, request) => {
      const body = JSON.parse(request.body);
      return { ok: true, status: 201, json: async () => ({ ok: true, submissionId: body.submissionId, notificationStatus: 'sent' }) };
    });
    const { container, cleanup } = renderContacto('es');
    fillGoogleContact(container);
    approveCaptcha();
    submitForm(container);
    await act(async () => {});
    expect(leadEvents()).toEqual([
      { event: 'generate_lead', method: 'form', form_id: 'contacto', notification_status: 'sent', language: 'es' }
    ]);
    const serialized = JSON.stringify(window.dataLayer);
    ['Ana', 'ana@example.com', 'Necesito ayuda', 'qa-turnstile-token', 'ba1b535e'].forEach((value) => {
      expect(serialized).not.toContain(value);
    });
    cleanup();
  });

  it('marks a 202 receipt as a partial lead', async () => {
    window.dataLayer = [];
    global.fetch.mockImplementation(async (_url, request) => {
      const body = JSON.parse(request.body);
      return { ok: true, status: 202, json: async () => ({ ok: true, submissionId: body.submissionId, notificationStatus: 'partial' }) };
    });
    const { container, cleanup } = renderContacto('en');
    setFieldValue(container.querySelector('input[name="name"]'), 'Ana');
    setFieldValue(container.querySelector('input[name="mail"]'), 'ana@example.com');
    setFieldValue(container.querySelector('textarea'), 'Need help with a process.');
    approveCaptcha();
    submitForm(container);
    await act(async () => {});
    expect(leadEvents()).toEqual([
      { event: 'generate_lead', method: 'form', form_id: 'contacto', notification_status: 'partial', language: 'en' }
    ]);
    cleanup();
  });

  it('never pushes generate_lead for invalid receipts or HTTP errors', async () => {
    window.dataLayer = [];
    global.fetch.mockResolvedValueOnce({ ok: true, status: 201, json: async () => ({ ok: false }) });
    const { container, cleanup } = renderContacto('es');
    fillGoogleContact(container);
    approveCaptcha();
    submitForm(container);
    await act(async () => {});
    global.fetch.mockResolvedValueOnce({ ok: false, status: 500, json: async () => ({}) });
    act(() => window.turnstile.render.mock.calls[0][1].callback('qa-turnstile-token-2'));
    submitForm(container);
    await act(async () => {});
    expect(leadEvents()).toHaveLength(0);
    cleanup();
  });

  it('keeps the success message even if analytics throws', async () => {
    const throwingLayer = [];
    throwingLayer.push = () => { throw new Error('blocked'); };
    window.dataLayer = throwingLayer;
    global.fetch.mockImplementation(async (_url, request) => {
      const body = JSON.parse(request.body);
      return { ok: true, status: 201, json: async () => ({ ok: true, submissionId: body.submissionId, notificationStatus: 'sent' }) };
    });
    const { container, cleanup } = renderContacto('es');
    fillGoogleContact(container);
    approveCaptcha();
    submitForm(container);
    await act(async () => {});
    expect(container.querySelector('[aria-live="polite"]').textContent).toContain('Gracias, ya recibí tu mensaje');
    window.dataLayer = [];
    cleanup();
  });

  it('disables the submit button while sending and prevents double submit', () => {
    const pending = createDeferred();
    global.fetch.mockReturnValue(pending.promise);
    const { container, cleanup } = renderContacto('es');
    fillGoogleContact(container);
    approveCaptcha();

    submitForm(container);
    const button = container.querySelector('button[type="submit"]');
    expect(button.disabled).toBe(true);
    expect(button.textContent).toContain('Enviando mensaje…');

    submitForm(container);
    expect(global.fetch).toHaveBeenCalledTimes(1);

    act(() => {
      pending.resolve({ ok: false });
    });

    cleanup();
  });

  it('shows WhatsApp and email fallbacks for HTTP errors and network errors', async () => {
    const cases = [
      () => Promise.resolve({ ok: false }),
      () => Promise.reject(new Error('network'))
    ];

    for (const createResponse of cases) {
      global.fetch.mockReset();
      window.turnstile.render.mockClear();
      global.fetch.mockImplementation(createResponse);
      const { container, cleanup } = renderContacto('es');

      fillGoogleContact(container);
      approveCaptcha();

      submitForm(container);
      await act(async () => {});

      expect(container.querySelector('[aria-live="polite"]').textContent).toContain(
        'No pude enviar tu mensaje en este momento. Puedes escribirme por WhatsApp o correo.'
      );
      expect(container.querySelector(`a[href="${WHATSAPP_URL}"]`)).toBeTruthy();
      expect(container.querySelectorAll(`a[href="mailto:${EMAIL}"]`)).toHaveLength(2);
      expect(container.innerHTML).not.toContain('loya.elier@gmail.com');

      cleanup();
    }
  });

  it('does not send anything when security verification has not completed', () => {
    const { container, cleanup } = renderContacto('en');
    submitForm(container);
    expect(global.fetch).not.toHaveBeenCalled();
    expect(container.querySelector('[aria-live="polite"]').textContent).toContain('security verification');
    cleanup();
  });
});
