/* Valida sobre el build que /servicios sea indexable en ES, EN y PT-BR (issue #97):
 *   1. Cada idioma tiene su propio HTML (Cloudflare Pages lo sirve con 200), sin reglas de
 *      _redirects que lo intercepten, con <html lang>, robots index y canonical a sí misma.
 *   2. hreflang recíproco entre las 3 versiones, más x-default.
 *   3. Las 3 URLs están en sitemap.xml.
 *   4. robots.txt no las bloquea y declara el Sitemap correcto.
 *   5. title y meta description únicos por idioma.
 * Uso: node scripts/verify-services-seo.cjs [carpeta-build]   (por defecto ./build)
 */
const fs = require('node:fs');
const path = require('node:path');

const ORIGIN = 'https://elelier.com';
const SITEMAP_URL = `${ORIGIN}/sitemap.xml`;
const PAGES = [
  { hreflang: 'es', htmlLang: 'es-MX', route: '/servicios/' },
  { hreflang: 'en', htmlLang: 'en', route: '/en/servicios/' },
  { hreflang: 'pt-BR', htmlLang: 'pt-BR', route: '/pt-br/servicios/' },
];
const X_DEFAULT = '/servicios/';

function attr(tag, name) {
  const match = tag.match(new RegExp(`\\b${name}=["']([^"']*)["']`, 'i'));
  return match ? match[1] : null;
}

function headOf(html) {
  const match = html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i);
  return match ? match[1] : '';
}

function tagsIn(head, regex) {
  return head.match(regex) || [];
}

// Convierte una regla de robots.txt (con * y $) en una expresión regular.
function robotsRuleToRegex(rule) {
  const anchored = rule.endsWith('$');
  const body = (anchored ? rule.slice(0, -1) : rule)
    .split('*')
    .map((part) => part.replace(/[.+?^${}()|[\]\\]/g, '\\$&'))
    .join('.*');
  return new RegExp(`^${body}${anchored ? '$' : ''}`);
}

// Evalúa robots.txt para un user-agent con la regla de coincidencia más larga (como Google).
function isAllowedByRobots(robotsTxt, pathname, userAgent = 'googlebot') {
  const groups = [];
  let current = null;
  let lastWasAgent = false;
  for (const raw of robotsTxt.split(/\r?\n/)) {
    const line = raw.replace(/#.*/, '').trim();
    if (!line) continue;
    const idx = line.indexOf(':');
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim().toLowerCase();
    const value = line.slice(idx + 1).trim();
    if (key === 'user-agent') {
      if (!lastWasAgent) {
        current = { agents: [], rules: [] };
        groups.push(current);
      }
      current.agents.push(value.toLowerCase());
      lastWasAgent = true;
    } else {
      lastWasAgent = false;
      if (current && (key === 'allow' || key === 'disallow')) current.rules.push({ allow: key === 'allow', value });
    }
  }
  const specific = groups.filter((g) => g.agents.some((a) => a !== '*' && userAgent.includes(a)));
  const applicable = specific.length ? specific : groups.filter((g) => g.agents.includes('*'));
  let best = { length: -1, allow: true };
  for (const { allow, value } of applicable.flatMap((g) => g.rules)) {
    if (!value) continue; // "Disallow:" vacío no bloquea nada.
    if (!robotsRuleToRegex(value).test(pathname)) continue;
    if (value.length > best.length || (value.length === best.length && allow)) best = { length: value.length, allow };
  }
  return best.allow;
}

// ¿Alguna regla de _redirects atrapa la ruta (redirección o reescritura)?
function redirectRuleFor(redirectsTxt, pathname) {
  for (const raw of redirectsTxt.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const [source] = line.split(/\s+/);
    const pattern = new RegExp(`^${source
      .replace(/[.+?^${}()|[\]\\]/g, '\\$&')
      .replace(/\\\*|\*/g, '.*')
      .replace(/:[A-Za-z_]+/g, '[^/]+')}$`);
    if (pattern.test(pathname) || pattern.test(pathname.replace(/\/$/, ''))) return line;
  }
  return null;
}

function verifyServicesSeo(buildDir) {
  const errors = [];
  const fail = (msg) => errors.push(msg);
  const read = (rel) => {
    const file = path.join(buildDir, rel);
    return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
  };
  const expectedAlternates = new Map([
    ...PAGES.map(({ hreflang, route }) => [hreflang, ORIGIN + route]),
    ['x-default', ORIGIN + X_DEFAULT],
  ]);
  const titles = new Map();
  const descriptions = new Map();

  // 1 y 2. HTML propio por idioma, canonical a sí misma y hreflang recíproco.
  const redirects = read('_redirects') || '';
  for (const { hreflang, htmlLang, route } of PAGES) {
    const url = ORIGIN + route;
    const html = read(path.join(route, 'index.html'));
    if (!html) {
      fail(`[1] ${route}: falta ${path.join(route, 'index.html')} en el build (Cloudflare no lo serviría con 200).`);
      continue;
    }
    const rule = redirectRuleFor(redirects, route);
    if (rule) fail(`[1] ${route}: _redirects la intercepta con «${rule}».`);

    const head = headOf(html);
    const lang = (html.match(/<html\b[^>]*>/i) || [''])[0];
    if (attr(lang, 'lang') !== htmlLang) fail(`[1] ${route}: <html lang> es «${attr(lang, 'lang')}», se esperaba «${htmlLang}».`);

    const canonicals = tagsIn(head, /<link\b(?=[^>]*\brel=["']canonical["'])[^>]*>/gi);
    if (canonicals.length !== 1) fail(`[1] ${route}: hay ${canonicals.length} canonical, debe haber 1.`);
    else if (attr(canonicals[0], 'href') !== url) fail(`[1] ${route}: canonical apunta a «${attr(canonicals[0], 'href')}», no a ${url}.`);

    const robotsMeta = tagsIn(head, /<meta\b(?=[^>]*\bname=["']robots["'])[^>]*>/gi);
    if (robotsMeta.some((t) => /noindex/i.test(attr(t, 'content') || ''))) fail(`[1] ${route}: meta robots tiene noindex.`);

    const alternates = new Map();
    for (const tag of tagsIn(head, /<link\b(?=[^>]*\brel=["']alternate["'])(?=[^>]*\bhreflang=)[^>]*>/gi)) {
      const code = attr(tag, 'hreflang');
      if (alternates.has(code)) fail(`[2] ${route}: hreflang «${code}» repetido.`);
      alternates.set(code, attr(tag, 'href'));
    }
    for (const [code, href] of expectedAlternates) {
      if (alternates.get(code) !== href) fail(`[2] ${route}: hreflang «${code}» es «${alternates.get(code) || 'ausente'}», se esperaba ${href}.`);
    }
    for (const code of alternates.keys()) {
      if (!expectedAlternates.has(code)) fail(`[2] ${route}: hreflang inesperado «${code}».`);
    }
    if (alternates.get(hreflang) !== url) fail(`[2] ${route}: no se declara a sí misma como hreflang «${hreflang}».`);

    // 5. title y description únicos por idioma.
    const title = (head.match(/<title>([^<]*)<\/title>/i) || [])[1];
    const descTag = tagsIn(head, /<meta\b(?=[^>]*\bname=["']description["'])[^>]*>/gi)[0];
    const description = descTag ? attr(descTag, 'content') : null;
    if (!title) fail(`[5] ${route}: sin <title>.`);
    if (!description) fail(`[5] ${route}: sin meta description.`);
    if (title && titles.has(title)) fail(`[5] ${route}: mismo title que ${titles.get(title)}.`);
    if (description && descriptions.has(description)) fail(`[5] ${route}: misma description que ${descriptions.get(description)}.`);
    if (title) titles.set(title, route);
    if (description) descriptions.set(description, route);
  }

  // 3. Sitemap.
  const sitemap = read('sitemap.xml');
  if (!sitemap) fail('[3] falta sitemap.xml en el build.');
  else {
    const locs = new Set([...sitemap.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map(([, loc]) => loc));
    for (const { route } of PAGES) {
      if (!locs.has(ORIGIN + route)) fail(`[3] sitemap.xml no incluye ${ORIGIN + route}.`);
    }
  }

  // 4. robots.txt.
  const robots = read('robots.txt');
  if (!robots) fail('[4] falta robots.txt en el build.');
  else {
    for (const { route } of PAGES) {
      for (const ua of ['googlebot', 'bingbot']) {
        if (!isAllowedByRobots(robots, route, ua)) fail(`[4] robots.txt bloquea ${route} para ${ua}.`);
      }
    }
    const sitemapLines = [...robots.matchAll(/^\s*sitemap:\s*(\S+)/gim)].map(([, u]) => u);
    if (!sitemapLines.includes(SITEMAP_URL)) fail(`[4] robots.txt no declara «Sitemap: ${SITEMAP_URL}» (tiene: ${sitemapLines.join(', ') || 'ninguna'}).`);
  }

  return errors;
}

module.exports = { verifyServicesSeo, isAllowedByRobots, redirectRuleFor, PAGES };

if (require.main === module) {
  const buildDir = path.resolve(process.argv[2] || path.join(__dirname, '..', 'build'));
  const errors = verifyServicesSeo(buildDir);
  if (errors.length) {
    console.error(`SEO /servicios: ${errors.length} problema(s) en ${buildDir}`);
    errors.forEach((e) => console.error(`  - ${e}`));
    process.exit(1);
  }
  console.log(`SEO /servicios OK en ${buildDir}: ${PAGES.map((p) => p.route).join(', ')}`);
}
