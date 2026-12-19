import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import ServiciosPage from './ServiciosPage';
import RecomiendaPage from './RecomiendaPage';
import { LanguageProvider } from '../contexts/LanguageContext';
import { formatPrice, whatsappLink } from '../data/servicesCatalog';

jest.mock('react-helmet-async');

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const render = (element, path) => {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  act(() => {
    root.render(
      <HelmetProvider>
        <MemoryRouter initialEntries={[path]}>
          <LanguageProvider>{element}</LanguageProvider>
        </MemoryRouter>
      </HelmetProvider>
    );
  });
  return {
    container,
    cleanup: () => {
      act(() => root.unmount());
      container.remove();
    },
  };
};

describe('ServiciosPage', () => {
  it('muestra los cinco servicios con precio desde en MXN', () => {
    const { container, cleanup } = render(<ServiciosPage />, '/servicios/');
    const cards = container.querySelectorAll('.svc-row');
    expect(cards).toHaveLength(5);
    expect(container.textContent).toContain(formatPrice('web', 'es'));
    expect(container.textContent).toContain('$18,000 MXN');
    expect(container.textContent).toContain('$40,000 MXN');
    expect(container.querySelector('#cuentame form, #cuentame .svc-form')).not.toBeNull();
    cleanup();
  });

  it('usa reales en portugués', () => {
    const { container, cleanup } = render(<ServiciosPage />, '/pt-br/servicios/');
    expect(container.textContent).toContain('R$ 4.500');
    expect(container.textContent).toContain('Conte sua ideia');
    cleanup();
  });

  it('resuelve un enlace profundo al ancla del caso tras cargar la página diferida', () => {
    const originalScroll = HTMLElement.prototype.scrollIntoView;
    HTMLElement.prototype.scrollIntoView = jest.fn();
    const { container, cleanup } = render(<ServiciosPage />, '/servicios/#caso-seva');
    expect(container.querySelector('#caso-seva')).not.toBeNull();
    expect(HTMLElement.prototype.scrollIntoView).toHaveBeenCalled();
    cleanup();
    if (originalScroll) HTMLElement.prototype.scrollIntoView = originalScroll;
    else delete HTMLElement.prototype.scrollIntoView;
  });

  it.each([
    ['/servicios/', 'Organizar una venta de mudanza', 'Un catálogo privado para llevar preguntas y apartados sin perder de vista cada artículo.', '/blog/vender-mis-cosas-con-mi-propia-app/'],
    ['/en/servicios/', 'Organizing a moving sale', 'A private catalog to track questions and holds without losing sight of each item.', '/en/blog/vender-mis-cosas-con-mi-propia-app/'],
    ['/pt-br/servicios/', 'Organizar uma venda de mudança', 'Um catálogo privado para acompanhar perguntas e reservas sem perder nenhum objeto de vista.', '/pt-br/blog/vender-mis-cosas-con-mi-propia-app/'],
  ])('enlaza el caso real de SeVa después del proceso en %s', (path, title, description, href) => {
    const { container, cleanup } = render(<ServiciosPage />, path);
    const card = container.querySelector('#caso-seva');
    expect(card).not.toBeNull();
    expect(card.querySelector('h2').textContent).toBe(title);
    expect(card.textContent).toContain(description);
    expect(card.querySelector('img').getAttribute('src')).toBe('/images/blog/seva/portada.webp');
    expect(card.querySelector('img').getAttribute('alt')).toBeTruthy();
    expect(card.querySelector('a').getAttribute('href')).toBe(href);
    expect(card.querySelector('a').hasAttribute('target')).toBe(false);
    expect(card.compareDocumentPosition(container.querySelector('#cuentame')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    cleanup();
  });

  it.each([
    ['/servicios/', 'Para empezar', '$8,000 MXN'],
    ['/en/servicios/', 'Start here', '$8,000 MXN'],
    ['/pt-br/servicios/', 'Para começar', 'R$ 2.000'],
  ])('marca la landing como servicio de arranque con su precio en %s', (path, label, price) => {
    const { container, cleanup } = render(<ServiciosPage />, path);
    const starter = container.querySelectorAll('.svc-row--starter');
    expect(starter).toHaveLength(1);
    expect(starter[0].id).toBe('servicio-landing');
    expect(starter[0].querySelector('.svc-starter-badge').textContent).toBe(label);
    expect(starter[0].querySelector('.svc-row__price strong').textContent).toBe(price);
    const indexLink = container.querySelector('.svc-index__starter');
    expect(indexLink.getAttribute('href')).toBe('#servicio-landing');
    expect(indexLink.textContent).toContain(label);
    cleanup();
  });

  it('pide nombre, correo y objetivo antes de enviar', () => {
    const fetchMock = jest.fn();
    global.fetch = fetchMock;
    window.dataLayer = [];
    const { container, cleanup } = render(<ServiciosPage />, '/servicios/');
    const form = container.querySelector('.svc-form');
    act(() => {
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(container.querySelector('[role="alert"]').textContent).toContain('tu correo');
    delete global.fetch;
    cleanup();
  });
});

const setInput = (element, value) => {
  const proto = element.tagName === 'TEXTAREA' ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, 'value').set.call(element, value);
  element.dispatchEvent(new Event('input', { bubbles: true }));
};

describe('IdeaForm por correo', () => {
  let oldProvider;
  let oldSiteKey;
  let oldTurnstile;
  let oldCryptoDescriptor;

  beforeEach(() => {
    oldCryptoDescriptor = Object.getOwnPropertyDescriptor(window, 'crypto');
    Object.defineProperty(window, 'crypto', { configurable: true, value: { randomUUID: () => 'ba1b535e-df45-4098-9216-d4ea4e78d59c' } });
    oldProvider = process.env.REACT_APP_CONTACT_PROVIDER;
    oldSiteKey = process.env.REACT_APP_TURNSTILE_SITE_KEY;
    oldTurnstile = window.turnstile;
    process.env.REACT_APP_CONTACT_PROVIDER = 'google';
    process.env.REACT_APP_TURNSTILE_SITE_KEY = 'test-public-site-key';
    window.turnstile = { render: jest.fn(() => 'widget-1'), reset: jest.fn(), remove: jest.fn() };
  });

  afterEach(() => {
    if (oldProvider === undefined) delete process.env.REACT_APP_CONTACT_PROVIDER;
    else process.env.REACT_APP_CONTACT_PROVIDER = oldProvider;
    if (oldSiteKey === undefined) delete process.env.REACT_APP_TURNSTILE_SITE_KEY;
    else process.env.REACT_APP_TURNSTILE_SITE_KEY = oldSiteKey;
    window.turnstile = oldTurnstile;
    if (oldCryptoDescriptor) Object.defineProperty(window, 'crypto', oldCryptoDescriptor);
    else delete window.crypto;
    delete global.fetch;
  });

  it('envía la idea por el mismo canal de correo que Contacto', async () => {
    const fetchMock = jest.fn(async (_url, request) => {
      const sent = JSON.parse(request.body);
      return { ok: true, status: 201, json: async () => ({ ok: true, submissionId: sent.submissionId, notificationStatus: 'sent' }) };
    });
    global.fetch = fetchMock;
    const { container, cleanup } = render(<ServiciosPage />, '/servicios/');
    act(() => {
      setInput(container.querySelector('input[name="name"]'), 'Ana');
      setInput(container.querySelector('input[name="email"]'), 'ana@example.com');
      setInput(container.querySelector('textarea'), 'x'.repeat(400));
    });
    expect(window.turnstile.render).toHaveBeenCalledTimes(1);
    act(() => window.turnstile.render.mock.calls[0][1].callback('qa-turnstile-token'));
    await act(async () => {
      container.querySelector('.svc-form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe('/api/contact');
    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body.name).toBe('Ana');
    expect(body.mail).toBe('ana@example.com');
    expect(body.origin).toBe('servicios');
    expect(body.turnstileToken).toBe('qa-turnstile-token');
    expect(body.message).toContain('Presupuesto aproximado: No sé todavía');
    expect(body.message.length).toBeLessThanOrEqual(500);
    expect(container.querySelector('[role="status"]').textContent).toContain('ya me llegó tu idea');
    expect(window.dataLayer.filter((e) => e.event === 'generate_lead')).toEqual([
      { event: 'generate_lead', method: 'form', form_id: 'servicios', notification_status: 'sent', language: 'es' }
    ]);
    expect(window.dataLayer.map((e) => e.event)).toContain('idea_form_submit');
    cleanup();
  });

  it('no envía nada si el sitio no tiene configurado el canal de Google', async () => {
    delete process.env.REACT_APP_CONTACT_PROVIDER;
    const fetchMock = jest.fn();
    global.fetch = fetchMock;
    const { container, cleanup } = render(<ServiciosPage />, '/servicios/');
    act(() => {
      setInput(container.querySelector('input[name="name"]'), 'Ana');
      setInput(container.querySelector('input[name="email"]'), 'ana@example.com');
      setInput(container.querySelector('textarea'), 'Quiero una app');
    });
    await act(async () => {
      container.querySelector('.svc-form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    expect(fetchMock).not.toHaveBeenCalled();
    cleanup();
  });
});

describe('RecomiendaPage', () => {
  it('ofrece compartir por WhatsApp con el link de la página', () => {
    const { container, cleanup } = render(<RecomiendaPage />, '/recomienda/');
    const share = container.querySelector('a[href^="https://wa.me/?text="]');
    expect(share).not.toBeNull();
    expect(decodeURIComponent(share.getAttribute('href'))).toContain('https://elelier.com/recomienda/?ref=share');
    expect(container.querySelectorAll('.refer-card')).toHaveLength(4);
    cleanup();
  });
});

describe('whatsappLink', () => {
  it('codifica el texto', () => {
    expect(whatsappLink('Hola Elier')).toBe('https://wa.me/528117801157?text=Hola%20Elier');
  });
});

describe('IdeaForm al cambiar de idioma', () => {
  it('arma el mensaje con las opciones del idioma actual', () => {
    const open = jest.spyOn(window, 'open').mockImplementation(() => null);
    const { container, cleanup } = render(<ServiciosPage />, '/pt-br/servicios/');
    act(() => {
      setInput(container.querySelector('textarea'), 'Receber pedidos');
    });
    const budget = container.querySelectorAll('select')[0];
    const selectSetter = Object.getOwnPropertyDescriptor(window.HTMLSelectElement.prototype, 'value').set;
    act(() => {
      selectSetter.call(budget, '2');
      budget.dispatchEvent(new Event('change', { bubbles: true }));
    });
    act(() => {
      container.querySelector('.svc-form__whatsapp').click();
    });
    expect(decodeURIComponent(open.mock.calls[0][0])).toContain('R$ 4.000 a R$ 10.000');
    open.mockRestore();
    cleanup();
  });
});
