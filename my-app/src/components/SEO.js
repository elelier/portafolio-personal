import React from 'react';
import { Helmet } from 'react-helmet-async';
import { useLocation } from 'react-router-dom';
import { HOME_PATHS, LANGUAGE_TAGS } from '../i18n/locales';

const SITE_URL = 'https://elelier.com';
export const DEFAULT_OG_IMAGE = `${SITE_URL}/images/social/elier-loya-og-2026-v2.jpg`;
const DEFAULT_OG_IMAGE_ALT = 'Elier Loya y sus especialidades Digital Transformation, Operations y Applied AI, en letras grandes sobre fondo azul estrellado con ondas abstractas.';

export function buildUrl(pathname = '/') {
  const sanitizedPath = `${pathname || '/'}`.split('?')[0].split('#')[0];
  const normalizedPath = sanitizedPath.startsWith('/') ? sanitizedPath : `/${sanitizedPath}`;
  return `${SITE_URL}${normalizedPath}`;
}

function SEO({
  title,
  description,
  pathname,
  canonicalPath,
  image = DEFAULT_OG_IMAGE,
  type = 'website',
  robots = 'index,follow',
  keywords,
  imageAlt = image === DEFAULT_OG_IMAGE ? DEFAULT_OG_IMAGE_ALT : undefined,
  locale = 'es_MX',
  alternates
}) {
  const location = useLocation();
  const currentPath = pathname || location.pathname || '/';
  const canonicalUrl = buildUrl(canonicalPath || currentPath);

  return (
    <Helmet>
      <html lang={locale.startsWith('es') ? LANGUAGE_TAGS.es : locale.startsWith('pt') ? LANGUAGE_TAGS['pt-br'] : LANGUAGE_TAGS.en} />
      <title>{title}</title>
      <meta charSet="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <meta name="description" content={description} />
      {keywords ? <meta name="keywords" content={keywords} /> : null}
      <meta name="robots" content={robots} />

      <link rel="canonical" href={canonicalUrl} />
      {Object.values(HOME_PATHS).includes(canonicalPath || currentPath) ? Object.entries(HOME_PATHS).map(([lang, route]) => (
        <link key={lang} rel="alternate" hrefLang={lang === 'pt-br' ? 'pt-BR' : lang} href={buildUrl(route)} />
      )) : null}
      {Object.values(HOME_PATHS).includes(canonicalPath || currentPath) ? <link rel="alternate" hrefLang="x-default" href={buildUrl('/')} /> : null}
      {Array.isArray(alternates) ? alternates.map(([hrefLang, route]) => (
        <link key={hrefLang} rel="alternate" hrefLang={hrefLang} href={buildUrl(route)} />
      )) : null}

      <meta property="og:locale" content={locale} />
      <meta property="og:type" content={type} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:site_name" content="Elier Loya" />
      <meta property="og:image" content={image} />
      {imageAlt ? <meta property="og:image:alt" content={imageAlt} /> : null}

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={image} />
      {imageAlt ? <meta name="twitter:image:alt" content={imageAlt} /> : null}
    </Helmet>
  );
}

export default SEO;
