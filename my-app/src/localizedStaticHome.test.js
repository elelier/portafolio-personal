const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const { HOME_COPY, HOME_PATHS, localeFromPath, homePathFor } = require('./i18n/locales');

describe('trilingual public routes and initial HTML', () => {
  it('uses explicit routes, never a browser locale redirect', () => {
    expect(HOME_PATHS).toEqual({ es: '/', en: '/en/', 'pt-br': '/pt-br/' });
    expect(localeFromPath('/')).toBe('es');
    expect(localeFromPath('/en/')).toBe('en');
    expect(localeFromPath('/pt-br/')).toBe('pt-br');
    expect(localeFromPath('/contacto')).toBe('es');
    expect(homePathFor('pt-br')).toBe('/pt-br/');
  });

  it.each(['es', 'en', 'pt-br'])('generates accessible indexable HTML for %s before hydration', (lang) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'elelier-i18n-'));
    try {
      fs.copyFileSync(path.resolve(__dirname, '../public/index.html'), path.join(dir, 'index.html'));
      fs.writeFileSync(path.join(dir, 'asset-manifest.json'), JSON.stringify({
        files: { 'static/media/profile-picture-elier2.png': '/static/media/portrait.hash.png' }
      }));
      const processResult = spawnSync(process.execPath, [path.resolve(__dirname, '../scripts/generate-localized-home.js')], {
        env: { ...process.env, STATIC_ROUTE_BUILD_DIR: dir },
        encoding: 'utf8'
      });
      expect(processResult.status).toBe(0);
      const htmlPath = lang === 'es' ? path.join(dir, 'index.html') : path.join(dir, lang, 'index.html');
      const html = fs.readFileSync(htmlPath, 'utf8');
      expect(html).toContain('<title>' + HOME_COPY[lang].title + '</title>');
      expect(html).toContain('content="' + HOME_COPY[lang].description + '"');
      expect(html).toContain('<link rel="canonical" href="https://elelier.com' + HOME_PATHS[lang] + '"');
      expect(html).toContain('hreflang="es" href="https://elelier.com/"');
      expect(html).toContain('hreflang="pt-BR" href="https://elelier.com/pt-br/"');
      expect(html).toContain('hreflang="en" href="https://elelier.com/en/"');
      expect(html).toContain('hreflang="x-default" href="https://elelier.com/"');
      expect(html).toContain('<meta name="robots" content="index,follow"');
      expect(html).toContain('<main lang="' + ({ es: 'es-MX', en: 'en', 'pt-br': 'pt-BR' })[lang] + '"');
      const document = new DOMParser().parseFromString(html, 'text/html');
      const [hero] = require('./i18n/homeHero.json')[lang];
      expect(document.body.dataset.theme).toBe('dark');
      expect(document.querySelectorAll('h1')).toHaveLength(1);
      expect(document.querySelector('main .hero-layout h1.hero-title').textContent).toBe(hero.title);
      expect(document.querySelector('.hero-description').textContent).toBe(hero.description);
      expect(document.querySelector('.hero-portrait').getAttribute('src')).toBe('/static/media/portrait.hash.png');
      expect(document.querySelector('.hero-services-link').getAttribute('href')).toBe(HOME_PATHS[lang] + 'servicios/');
      expect(document.querySelectorAll('link[rel="canonical"]')).toHaveLength(1);
      expect(document.querySelectorAll('link[rel="alternate"][hreflang]')).toHaveLength(4);
      for (const selector of ['link[rel="canonical"]', 'link[rel="alternate"][hreflang]', 'meta[name="description"]', 'meta[property="og:url"]']) {
        expect([...document.querySelectorAll(selector)].every((tag) => tag.getAttribute('data-rh') === 'true')).toBe(true);
      }
      expect(html).toContain('mailto:hola@elelier.com');
      expect(html).not.toContain('static/media/eleliercom.');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('serves localized legal URLs directly with intentional noindex metadata', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'elelier-legal-'));
    try {
      fs.copyFileSync(path.resolve(__dirname, '../public/index.html'), path.join(dir, 'index.html'));
      const result = spawnSync(process.execPath, [path.resolve(__dirname, '../scripts/generate-static-routes.js')], {
        env: { ...process.env, STATIC_ROUTE_BUILD_DIR: dir },
        encoding: 'utf8',
      });
      expect(result.status).toBe(0);
      for (const [lang, tag, name, pathSuffix] of [
        ['en', 'en', 'Privacy Policy', 'privacy-policy'],
        ['en', 'en', 'Terms of Service', 'terms-of-service'],
        ['pt-br', 'pt-BR', 'Política de Privacidade', 'privacy-policy'],
        ['pt-br', 'pt-BR', 'Termos de Serviço', 'terms-of-service'],
      ]) {
        const html = fs.readFileSync(path.join(dir, lang, pathSuffix, 'index.html'), 'utf8');
        const document = new DOMParser().parseFromString(html, 'text/html');
        expect(document.documentElement.lang).toBe(tag);
        expect(document.title).toContain(name);
        expect(document.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe('noindex,follow');
        expect(document.querySelector('link[rel="canonical"]')?.getAttribute('href'))
          .toBe(`https://elelier.com/${lang}/${pathSuffix}`);
      }
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
