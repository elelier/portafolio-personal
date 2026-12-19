// Generate locale-specific HTML that is meaningful before JavaScript loads.
// CRA remains the runtime; Cloudflare Pages serves these files for direct visits.
const fs = require('fs');
const path = require('path');

const outputDir = process.env.STATIC_ROUTE_BUILD_DIR
  ? path.resolve(process.env.STATIC_ROUTE_BUILD_DIR)
  : path.resolve(__dirname, '..', 'build');
const source = path.join(outputDir, 'index.html');
const origin = 'https://elelier.com';
const socialImage = origin + '/images/social/elier-loya-og-2026-v2.jpg';

const heroContent = require('../src/i18n/homeHero.json');
const manifest = path.join(outputDir, 'asset-manifest.json');
const portrait = fs.existsSync(manifest)
  ? JSON.parse(fs.readFileSync(manifest, 'utf8')).files['static/media/profile-picture-elier2.png']
  : null;

const localized = {
  es: {
    tag: 'es-MX',
    ogLocale: 'es_MX',
    title: 'Transformo procesos complicados en soluciones que realmente funcionan. | Elier Loya',
    description: 'Transformo procesos complicados en soluciones que realmente funcionan. Especialista en operaciones, producto digital e IA aplicada.',
    sections: ['Productos digitales y sitios web', 'Automatización y mejora de procesos', 'Proyectos reales y trayectoria profesional'],
    contact: 'Contactar a Elier',
    mainLabel: 'Presentación del portafolio',
  },
  en: {
    tag: 'en',
    ogLocale: 'en_US',
    title: 'I turn complex processes into solutions that actually work | Elier Loya',
    description: 'Digital product, operations, automation and applied AI. I turn complex business challenges into practical solutions.',
    sections: ['Digital products and websites', 'Automation and process improvement', 'Real projects and professional experience'],
    contact: 'Contact Elier',
    mainLabel: 'Portfolio introduction',
  },
  'pt-br': {
    tag: 'pt-BR',
    ogLocale: 'pt_BR',
    title: 'Transformo processos complexos em soluções que realmente funcionam | Elier Loya',
    description: 'Produto digital, operações, automação e IA aplicada. Transformo desafios de negócios em soluções práticas.',
    sections: ['Produtos digitais e sites', 'Automação e melhoria de processos', 'Projetos reais e trajetória profissional'],
    contact: 'Entre em contato com Elier',
    mainLabel: 'Apresentação do portfólio',
  }
};

const homePaths = ['/', '/en/', '/pt-br/'];
const localeHreflang = ['es', 'en', 'pt-BR'];

function escapeHtml(text) {
  return String(text).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}

function setMeta(html, attribute, key, value) {
  const tag = `<meta ${attribute}="${key}" content="${escapeHtml(value)}" data-rh="true">`;
  const pattern = new RegExp(`<meta\\s+${attribute}="${key}"\\s+content="[^"]*"\\s*\\/?>`, 'i');
  return pattern.test(html) ? html.replace(pattern, tag) : html.replace('</head>', `    ${tag}\n</head>`);
}

function generateLocaleHtml(sourceHtml, lang, info) {
  const route = ({ es: '/', en: '/en/', 'pt-br': '/pt-br/' })[lang];
  const canonical = origin + route;
  let html = sourceHtml.replace(/<html lang="[^"]*"/i, `<html lang="${info.tag}"`);
  html = html.replace(/<title>[^<]*<\/title>/i, `<title>${escapeHtml(info.title)}</title>`);
  html = setMeta(html, 'name', 'description', info.description);
  html = setMeta(html, 'property', 'og:title', info.title);
  html = setMeta(html, 'property', 'og:description', info.description);
  html = setMeta(html, 'property', 'og:url', canonical);
  html = setMeta(html, 'property', 'og:locale', info.ogLocale);
  html = setMeta(html, 'property', 'og:image', socialImage);
  html = setMeta(html, 'name', 'twitter:image', socialImage);
  html = setMeta(html, 'name', 'twitter:title', info.title);
  html = setMeta(html, 'name', 'twitter:description', info.description);
  html = setMeta(html, 'name', 'robots', 'index,follow');
  // Keep the JSON-LD image stable as well as the social card image.
  html = html.replace(/https:\/\/elelier\.com\/static\/media\/eleliercom\.[a-z0-9]+\.png/g, socialImage);
  html = html.replace(/<link\s+rel="canonical"[^>]*>/gi, '');
  html = html.replace(/<link\s+rel="alternate"\s+hreflang="[^"]+"[^>]*>/gi, '');
  // Helmet's client-side head reconciliation only removes tags marked data-rh.
  // Without this ownership marker, static metadata remains after a locale switch.
  html = html.replace(/<meta\b[^>]*>/gi, (tag) =>
    tag.includes('data-rh=') ? tag : tag.replace(/\s*\/?\>$/, (end) => ` data-rh="true"${end}`)
  );
  const alternateTags = homePaths.map((route, i) => `<link rel="alternate" hreflang="${localeHreflang[i]}" href="${origin + route}" data-rh="true">`).join('\n    ');
  html = html.replace('</head>', `    <link rel="canonical" href="${canonical}" data-rh="true">\n    ${alternateTags}\n    <link rel="alternate" hreflang="x-default" href="${origin}/" data-rh="true">\n</head>`);
  // Match ThemeProvider before first paint, including the body padding reset.
  html = html.replace('<body>', `<body class="dark-theme" data-theme="dark">
    <script>try {
      if (localStorage.getItem('theme') === 'light') {
        document.body.classList.replace('dark-theme', 'light-theme');
        document.body.dataset.theme = 'light';
      }
    } catch {}</script>`);
  const [hero] = heroContent[lang];
  const preview = `<main lang="${info.tag}" aria-label="${escapeHtml(info.mainLabel)}">
      <div class="hero-banner">
        <div class="hero-layout">
          <figure class="hero-portrait-card">
            ${portrait ? `<img class="hero-portrait" src="${escapeHtml(portrait)}" alt="Elier Loya" fetchpriority="low">` : ''}
            <figcaption><strong>Elier Loya</strong><span>Digital Product Owner · Ex-COO startup</span></figcaption>
          </figure>
          <div class="info-container">
            <span class="hero-eyebrow">${escapeHtml(hero.eyebrow)}</span>
            <h1 class="hero-title shiny">${escapeHtml(hero.title)}</h1>
            <p class="hero-subtitle">${escapeHtml(hero.subtitle)}</p>
            <p class="hero-description">${escapeHtml(hero.description)}</p>
            <div class="hero-actions">
              <a class="hero-button" href="mailto:hola@elelier.com">${escapeHtml(info.contact)}</a>
              <a class="hero-services-link" href="${route}servicios/">${escapeHtml(hero.servicesCta)} <span aria-hidden="true">→</span></a>
            </div>
          </div>
        </div>
      </div>
      <ul>${info.sections.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>
    </main>`;
  if (!html.includes('<div id="root"></div>')) {
    throw new Error('Cannot find CRA root in localized HTML source');
  }
  return html.replace('<div id="root"></div>', `<div id="root">${preview}</div>`);
}

if (!fs.existsSync(source)) throw new Error(`Missing build/index.html: ${source}`);
const sourceHtml = fs.readFileSync(source, 'utf8');
for (const [lang, info] of Object.entries(localized)) {
  const directory = lang === 'es' ? outputDir : path.join(outputDir, lang);
  fs.mkdirSync(directory, { recursive: true });
  fs.writeFileSync(path.join(directory, 'index.html'), generateLocaleHtml(sourceHtml, lang, info));
}
console.log('Generated localized homepage HTML for es, en and pt-br.');
