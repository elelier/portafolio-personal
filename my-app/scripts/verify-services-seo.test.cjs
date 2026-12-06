const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');
const { verifyServicesSeo, isAllowedByRobots, redirectRuleFor, PAGES } = require('./verify-services-seo.cjs');

const ORIGIN = 'https://elelier.com';
const LANGS = { es: 'es-MX', en: 'en', 'pt-BR': 'pt-BR' };

function pageHtml({ hreflang, route }, overrides = {}) {
  const alternates = overrides.alternates || [
    ...PAGES.map((p) => [p.hreflang, ORIGIN + p.route]),
    ['x-default', `${ORIGIN}/servicios/`],
  ];
  return `<!doctype html><html lang="${overrides.lang || LANGS[hreflang]}"><head>
<title>${overrides.title || `Servicios ${hreflang}`}</title>
<meta name="description" content="${overrides.description || `Descripción ${hreflang}`}">
<meta name="robots" content="${overrides.robots || 'index,follow'}">
<link rel="canonical" href="${overrides.canonical || ORIGIN + route}">
${alternates.map(([c, h]) => `<link rel="alternate" hreflang="${c}" href="${h}">`).join('\n')}
</head><body></body></html>`;
}

function fixture(mutate = () => {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'svc-seo-'));
  const files = {
    'robots.txt': 'User-agent: *\nAllow: /\nDisallow: /admin/\n\nSitemap: https://elelier.com/sitemap.xml\n',
    'sitemap.xml': `<urlset>${PAGES.map((p) => `<url><loc>${ORIGIN + p.route}</loc></url>`).join('')}</urlset>`,
    '_redirects': '/proyecto/:token /index.html 200\n',
  };
  PAGES.forEach((p) => { files[path.join(p.route, 'index.html')] = pageHtml(p); });
  mutate(files);
  for (const [rel, content] of Object.entries(files)) {
    if (content == null) continue;
    fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
    fs.writeFileSync(path.join(dir, rel), content);
  }
  return dir;
}

const enFile = path.join('/en/servicios/', 'index.html');

test('acepta un build correcto', () => {
  assert.deepEqual(verifyServicesSeo(fixture()), []);
});

test('detecta HTML faltante, canonical ajena y noindex', () => {
  const errors = verifyServicesSeo(fixture((f) => {
    f[path.join('/pt-br/servicios/', 'index.html')] = null;
    f[enFile] = pageHtml(PAGES[1], { canonical: `${ORIGIN}/servicios/`, robots: 'noindex,follow' });
  }));
  assert.ok(errors.some((e) => e.startsWith('[1] /pt-br/servicios/: falta')));
  assert.ok(errors.some((e) => e.includes('canonical apunta')));
  assert.ok(errors.some((e) => e.includes('noindex')));
});

test('detecta hreflang no recíproco o sin x-default', () => {
  const errors = verifyServicesSeo(fixture((f) => {
    f[enFile] = pageHtml(PAGES[1], { alternates: [['es', `${ORIGIN}/servicios/`], ['en', `${ORIGIN}/en/servicios/`]] });
  }));
  assert.ok(errors.some((e) => e.includes('hreflang «pt-BR»')));
  assert.ok(errors.some((e) => e.includes('hreflang «x-default»')));
});

test('detecta sitemap incompleto, robots que bloquea y Sitemap incorrecto', () => {
  const errors = verifyServicesSeo(fixture((f) => {
    f['sitemap.xml'] = `<urlset><url><loc>${ORIGIN}/servicios/</loc></url></urlset>`;
    f['robots.txt'] = 'User-agent: *\nDisallow: /en/\n\nSitemap: https://www.elelier.com/sitemap.xml\n';
  }));
  assert.ok(errors.some((e) => e.includes('[3] sitemap.xml no incluye https://elelier.com/en/servicios/')));
  assert.ok(errors.some((e) => e.includes('[4] robots.txt bloquea /en/servicios/')));
  assert.ok(errors.some((e) => e.includes('[4] robots.txt no declara')));
});

test('detecta title o description repetidos y reglas de _redirects que interceptan', () => {
  const errors = verifyServicesSeo(fixture((f) => {
    f[enFile] = pageHtml(PAGES[1], { title: 'Servicios es', description: 'Descripción es' });
    f['_redirects'] = '/en/servicios /servicios/ 301\n';
  }));
  assert.ok(errors.some((e) => e.startsWith('[5]') && e.includes('title')));
  assert.ok(errors.some((e) => e.startsWith('[5]') && e.includes('description')));
  assert.ok(errors.some((e) => e.includes('_redirects la intercepta')));
});

test('robots.txt usa la regla más larga y el grupo específico del bot', () => {
  const robots = 'User-agent: *\nDisallow: /\nAllow: /servicios/\n\nUser-agent: Bingbot\nDisallow: /servicios/\n';
  assert.equal(isAllowedByRobots(robots, '/servicios/', 'googlebot'), true);
  assert.equal(isAllowedByRobots(robots, '/en/servicios/', 'googlebot'), false);
  assert.equal(isAllowedByRobots(robots, '/servicios/', 'bingbot'), false);
  assert.equal(redirectRuleFor('/cv /x.pdf 302', '/servicios/'), null);
});
