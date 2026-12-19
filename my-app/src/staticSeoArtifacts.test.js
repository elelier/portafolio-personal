const fs = require('fs');
const path = require('path');
const { INDEXABLE_SITEMAP_PATHS } = require('./config/routeSeoPolicy');

const publicDir = path.resolve(__dirname, '../public');
const robotsPath = path.join(publicDir, 'robots.txt');
const sitemapPath = path.join(publicDir, 'sitemap.xml');
const redirectsPath = path.join(publicDir, '_redirects');
const chubbAutoUrl =
  'https://mx.omnilink.chubb.com/omnilink_vd/?utm_medium=referral&utm_source=gana%20mientras%20proteges&utm_campaign=1175804';
const expectedDynamicRedirects = [
  '/proyecto/:token /index.html 200',
  '/proyecto/:token/ /index.html 200',
  '/cotizacion/:id / 200',
  '/cotizacion/:id/ / 200',
  '/mockup/:id /index.html 200',
  '/mockup/:id/ /index.html 200',
  '/admin/leads /index.html 200',
  '/admin/leads/ /index.html 200',
  '/entradas/:slug /index.html 200',
  '/entradas/:slug/ /index.html 200',
];

function read(filePath) {
  return fs.readFileSync(filePath, 'utf8');
}

function extractSitemapPaths(sitemap) {
  return [...sitemap.matchAll(/<loc>https:\/\/[^/]+([^<]*)<\/loc>/g)].map(([, pathname]) =>
    pathname || '/'
  );
}

describe('static SEO artifacts', () => {
  it('lists every published blog post in the sitemap', () => {
    const { getPublishedPosts } = require('./data/blogPosts');
    const paths = extractSitemapPaths(read(sitemapPath));
    getPublishedPosts().forEach((post) => {
      expect(paths).toContain(`/blog/${post.slug}/`);
      if (post.en) expect(paths).toContain(`/en/blog/${post.slug}/`);
      if (post['pt-br']) expect(paths).toContain(`/pt-br/blog/${post.slug}/`);
    });
  });

  it('keeps the approved sitemap authority and legacy path set coherent', () => {
    const robots = read(robotsPath);
    const sitemap = read(sitemapPath);

    expect(robots).toContain('Sitemap: https://elelier.com/sitemap.xml');
    expect(robots).not.toContain('https://www.elelier.com/sitemap.xml');

    expect(sitemap).not.toContain('https://www.elelier.com');
    expect(sitemap).not.toContain('<lastmod>');
    expect(extractSitemapPaths(sitemap)).toEqual(INDEXABLE_SITEMAP_PATHS);
    expect(extractSitemapPaths(sitemap)).toEqual([
      '/', '/en/', '/pt-br/', '/privacy-policy/', '/terms-of-service/',
      '/servicios/', '/en/servicios/', '/pt-br/servicios/',
      '/blog/', '/blog/app-rancho-de-mi-papa/',
      '/en/blog/app-rancho-de-mi-papa/', '/pt-br/blog/app-rancho-de-mi-papa/',
      '/blog/vender-mis-cosas-con-mi-propia-app/', '/en/blog/vender-mis-cosas-con-mi-propia-app/',
      '/pt-br/blog/vender-mis-cosas-con-mi-propia-app/',
    ]);
    expect(sitemap).not.toContain('<loc>https://elelier.com/privacy-policy</loc>');
    expect(sitemap).not.toContain('<loc>https://elelier.com/terms-of-service</loc>');
    expect(sitemap).not.toContain('/proyecto/');
    expect(sitemap).not.toContain('/admin/leads');
    expect(sitemap).not.toContain('/client-demo');
    expect(sitemap).not.toContain('/cotizacion/');
    expect(sitemap).not.toContain('/mockup/');
    expect(sitemap).not.toContain('/sites');
    expect(sitemap).not.toContain('/tarifas-2024');
    expect(sitemap).not.toContain('/hero-banner');
    expect(sitemap).not.toContain('/entradas/2408_IA_Transforma_ecommerce');
  });

  it('sets noindex on quotation responses before React runs', () => {
    const headers = read(path.join(publicDir, '_headers'));
    expect(headers).toMatch(/^\/cotizacion\/\*\r?\n[ \t]+X-Robots-Tag: noindex, nofollow\r?$/m);
  });

  it('keeps Cloudflare Pages SPA rewrites narrowly scoped to dynamic routes', () => {
    expect(fs.existsSync(redirectsPath)).toBe(true);

    const redirects = read(redirectsPath);

    expect(redirects).not.toMatch(/^\/\* \/index\.html 200$/m);

    for (const rule of expectedDynamicRedirects) {
      expect(redirects).toContain(rule);
    }

    expect(redirects).not.toContain('/proyecto/* /index.html 200');
    expect(redirects).not.toContain('/cotizacion/* /index.html 200');
    expect(redirects).not.toContain('/mockup/* /index.html 200');
    expect(redirects).not.toContain('/admin/* /index.html 200');
    expect(redirects).not.toContain('/entradas/* /index.html 200');
    expect(redirects).not.toContain('/portafolio/* /index.html 200');
    expect(redirects).not.toContain('/sobre-mi/* /index.html 200');
    expect(redirects).not.toContain('/servicios/* /index.html 200');
    expect(redirects).not.toContain('/contacto/* /index.html 200');
    expect(redirects).not.toContain('/blog/* /index.html 200');
    expect(redirects).not.toContain('/aionlabs/* /index.html 200');
    expect(redirects).not.toContain('/privacy-policy/* /index.html 200');
    expect(redirects).not.toContain('/terms-of-service/* /index.html 200');

    const robots = read(robotsPath);
    const sitemap = read(sitemapPath);

    expect(robots).toContain('Sitemap: https://elelier.com/sitemap.xml');
    expect(sitemap).toContain('https://elelier.com/');
  });

  it('redirects all localized CV routes while keeping the legacy English permalink', () => {
    const redirectLines = read(redirectsPath).split(/\r?\n/);
    const englishCvUrl = 'https://assets.elelier.com/cv/elier-loya.pdf';
    const spanishCvUrl = 'https://assets.elelier.com/cv/Elier_Loya_CV_ES_2026_publico.pdf';
    const portugueseCvUrl = 'https://assets.elelier.com/cv/Elier_Loya_CV_PT_2026_publico.pdf';
    const cvDestinations = [
      ['/cv', englishCvUrl],
      ['/cv/', englishCvUrl],
      ['/cv/en', englishCvUrl],
      ['/cv/en/', englishCvUrl],
      ['/cv/es', spanishCvUrl],
      ['/cv/es/', spanishCvUrl],
      ['/cv/pt-br', portugueseCvUrl],
      ['/cv/pt-br/', portugueseCvUrl]
    ];

    for (const [route, destination] of cvDestinations) {
      expect(redirectLines.filter((line) => line.startsWith(`${route} `))).toEqual([
        `${route} ${destination} 302`
      ]);
    }
  });

  it('keeps both short auto insurance paths as exact 302 redirects', () => {
    const redirects = read(redirectsPath);

    expect(redirects).toContain(`/seguro-auto ${chubbAutoUrl} 302`);
    expect(redirects).toContain(`/seguro-auto/ ${chubbAutoUrl} 302`);
  });
});
