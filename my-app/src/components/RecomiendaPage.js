import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../contexts/LanguageContext';
import SEO from './SEO';
import { OG_LOCALES } from '../i18n/locales';
import {
  REFER_EXAMPLES,
  REFER_EXAMPLE_LABELS,
  getExample,
  getReferCopy,
  referPath,
  servicesPath,
  whatsappLink,
} from '../data/servicesCatalog';
import { trackEvent } from './utils/trackEvent';
import '../styles/components/Blog.css';
import '../styles/components/ServiciosPage.css';

function RecomiendaPage() {
  const { language } = useLanguage();
  const t = getReferCopy(language);
  const [copied, setCopied] = useState(false);
  const pageUrl = `https://elelier.com${referPath(language)}?ref=share`;
  const shareMessage = `${t.shareText} ${pageUrl}`;
  const canShareNatively = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(pageUrl);
      setCopied(true);
      trackEvent('refer_copy_link', { language });
      window.setTimeout(() => setCopied(false), 2500);
    } catch (error) {
      setCopied(false);
    }
  };

  const shareNative = async () => {
    try {
      await navigator.share({ title: t.seo.title, text: t.shareText, url: pageUrl });
      trackEvent('refer_native_share', { language });
    } catch (error) {
      // El usuario canceló: no hay nada que hacer.
    }
  };

  return (
    <main className="blog-page svc-page">
      <SEO
        title={t.seo.title}
        description={t.seo.description}
        pathname={referPath(language)}
        robots="noindex,follow"
        locale={OG_LOCALES[language]}
      />
      <header className="blog-hero svc-hero">
        <p className="blog-eyebrow">{t.eyebrow}</p>
        <h1>{t.title}</h1>
        <p className="blog-hero__intro">{t.intro}</p>
        <div className="blog-hero__actions">
          <a
            className="blog-button blog-button--primary"
            href={whatsappLink(shareMessage, '')}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackEvent('refer_whatsapp_share', { language })}
          >
            <i className="fab fa-whatsapp" aria-hidden="true"></i> {t.shareWhatsapp}
          </a>
          {canShareNatively && (
            <button type="button" className="blog-button" onClick={shareNative}>{t.shareNative}</button>
          )}
          <button type="button" className="blog-button" onClick={copyLink} aria-live="polite">
            {copied ? `${t.copied} ✓` : t.copyLink}
          </button>
        </div>
      </header>

      <section className="svc-section" aria-labelledby="refer-examples-title">
        <h2 id="refer-examples-title">{t.examplesTitle}</h2>
        <div className="refer-grid">
          {REFER_EXAMPLES.map((id) => {
            const example = getExample(id);
            return (
              <a key={id} className="refer-card" href={example.url} target="_blank" rel="noopener noreferrer">
                <img src={example.image} alt="" loading="lazy" decoding="async" />
                <span className="refer-card__name">{example.name} ↗</span>
                <span className="refer-card__label">{REFER_EXAMPLE_LABELS[language]?.[id]}</span>
              </a>
            );
          })}
        </div>
      </section>

      <aside className="svc-refer" aria-label={t.seeServices}>
        <p>{t.thanks}</p>
        <div className="blog-hero__actions">
          <Link to={servicesPath(language)} className="blog-button">{t.seeServices} →</Link>
          <Link to={`${servicesPath(language)}#cuentame`} className="blog-button">{t.contactCta}</Link>
        </div>
      </aside>
    </main>
  );
}

export default RecomiendaPage;
