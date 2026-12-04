import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import HeroBanner from './HeroBanner';
import { LanguageContext } from '../contexts/LanguageContext';
import { ThemeContext } from '../contexts/ThemeContext';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const renderHero = (language = 'es') => {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);

  act(() => {
    root.render(
      <MemoryRouter>
        <LanguageContext.Provider value={{ language }}>
          <ThemeContext.Provider value={{ currentTheme: 'light' }}>
            <HeroBanner />
          </ThemeContext.Provider>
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

describe('HeroBanner', () => {
  beforeEach(() => {
    jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      clearRect: jest.fn()
    });
    window.matchMedia = jest.fn().mockImplementation((query) => ({
      matches: query.includes('prefers-reduced-motion') ? false : false,
      media: query,
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
      addListener: jest.fn(),
      removeListener: jest.fn(),
      onchange: null,
      dispatchEvent: jest.fn()
    }));
    window.requestAnimationFrame = jest.fn();
    window.HTMLElement.prototype.scrollIntoView = jest.fn();
  });

  afterEach(() => {
    jest.restoreAllMocks();
    document.body.innerHTML = '';
  });

  it('shows the approved Spanish hero message and scroll CTA to contacto', () => {
    const contacto = document.createElement('section');
    contacto.id = 'contacto';
    contacto.scrollIntoView = jest.fn();
    document.body.appendChild(contacto);

    const soluciones = document.createElement('section');
    soluciones.id = 'soluciones';
    soluciones.scrollIntoView = jest.fn();
    document.body.appendChild(soluciones);

    const portafolio = document.createElement('section');
    portafolio.id = 'portafolio';
    portafolio.scrollIntoView = jest.fn();
    document.body.appendChild(portafolio);

    const { container, cleanup } = renderHero('es');

    expect(container.textContent).toContain('Transformo procesos complicados en soluciones que realmente funcionan.');
    expect(container.textContent).toContain('con precio claro desde el inicio');
    expect(container.textContent).not.toContain('sin humo');
    expect(container.textContent).not.toContain('Solo tomo proyectos con foco');
    expect(container.textContent).not.toContain('producto digital funcional en semanas, no meses');

    const primaryCta = container.querySelector('.hero-button');
    expect(primaryCta.textContent).toContain('Conversemos');
    expect(primaryCta.tagName).toBe('BUTTON');
    expect(container.innerHTML).not.toContain('calendly.com');

    act(() => {
      primaryCta.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });

    expect(contacto.scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth' });

    const secondaryCta = container.querySelector('.hero-button-secondary');
    expect(secondaryCta.textContent).toContain('Ver trayectoria');

    act(() => {
      secondaryCta.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });

    expect(portafolio.scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth' });

    const scrollIndicator = container.querySelector('.scroll-indicator');
    expect(scrollIndicator.textContent).toContain('Ver soluciones');

    act(() => {
      scrollIndicator.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });

    expect(soluciones.scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth' });

    cleanup();
    portafolio.remove();
  });

  it('renders a single H1 in the hero and keeps the credential as supporting text', () => {
    const { container, cleanup } = renderHero('es');

    expect(container.querySelectorAll('h1')).toHaveLength(1);
    expect(container.querySelector('h1.hero-title.shiny')?.textContent).toBe(
      'Transformo procesos complicados en soluciones que realmente funcionan.'
    );
    expect(container.querySelector('h2.hero-title')).toBeNull();
    expect(container.querySelector('h3.hero-subtitle')).toBeNull();
    expect(container.querySelectorAll('h3').length).toBe(0);
    expect(container.textContent).toContain('Ex-COO de GoFarma y Digital Product Owner en CHUBB.');

    cleanup();
  });

  it('uses the approved English hero positioning and CTA copy', () => {
    const soluciones = document.createElement('section');
    soluciones.id = 'soluciones';
    soluciones.scrollIntoView = jest.fn();
    document.body.appendChild(soluciones);

    const { container, cleanup } = renderHero('en');

    expect(container.textContent).toContain('I turn complex business processes into digital solutions that actually work');
    expect(container.textContent).toContain('I build websites, apps, automation and AI chatbots');
    expect(container.textContent).toContain('from idea to something that works');
    expect(container.textContent).not.toContain('working digital product in weeks, not months');
    expect(container.textContent).not.toContain('turn your business idea into a working digital product');
    expect(container.querySelector('.hero-button').textContent).toContain('Let’s connect');
    expect(container.querySelector('.hero-button-secondary').textContent).toContain('View experience');
    expect(container.querySelector('.scroll-indicator').textContent).toContain('See solutions');
    expect(container.innerHTML).not.toContain('calendly.com');

    cleanup();
  });

  it('respects reduced motion by skipping the star canvas animation and smooth scrolling', () => {
    window.matchMedia = jest.fn().mockImplementation((query) => ({
      matches: query === '(prefers-reduced-motion: reduce)',
      media: query,
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
      addListener: jest.fn(),
      removeListener: jest.fn(),
      onchange: null,
      dispatchEvent: jest.fn()
    }));

    const contacto = document.createElement('section');
    contacto.id = 'contacto';
    contacto.scrollIntoView = jest.fn();
    document.body.appendChild(contacto);

    const { container, cleanup } = renderHero('es');

    expect(window.requestAnimationFrame).not.toHaveBeenCalled();

    const primaryCta = container.querySelector('.hero-button');
    act(() => {
      primaryCta.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });

    expect(contacto.scrollIntoView).toHaveBeenCalledWith({ behavior: 'auto' });

    cleanup();
  });
});
