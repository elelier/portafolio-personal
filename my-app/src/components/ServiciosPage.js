import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useLanguage } from '../contexts/LanguageContext';
import SEO from './SEO';
import { blogPath } from '../data/blogPosts';
import { OG_LOCALES } from '../i18n/locales';
import {
  CONTACT_EMAIL,
  SERVICE_IDS,
  formatPrice,
  getExample,
  getServicesCopy,
  referPath,
  servicesPath,
  whatsappLink,
} from '../data/servicesCatalog';
import { trackEvent } from './utils/trackEvent';
import portrait from '../assets/images/profile-picture-elier2.png';
import '../styles/components/Blog.css';
import '../styles/components/ServiciosPage.css';

function ServiceRow({ id, index, language, t }) {
  const service = t.services[id];
  const example = service.example ? getExample(service.example) : null;
  const titleId = `servicio-${id}`;

  return (
    <article id={`servicio-${id}`} className={`svc-row${example ? '' : ' svc-row--no-media'}`} aria-labelledby={`${titleId}-title`}>
      <div className="svc-row__head">
        <span className="svc-row__index" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
        <h3 id={`${titleId}-title`}>{service.title}</h3>
        <p className="svc-row__price">
          <span>{t.fromLabel}</span> <strong>{formatPrice(id, language)}</strong>
        </p>
        <p className="svc-row__time">{service.time}</p>
      </div>
      <div className="svc-row__body">
        <p className="svc-row__story">{service.story}</p>
        {service.quote && (
          <figure className="svc-row__quote">
            <blockquote>“{service.quote}”</blockquote>
            <figcaption>{t.quoteFrom}</figcaption>
          </figure>
        )}
        <p className="svc-row__includes">
          <span className="visually-hidden">{t.includesLabel}: </span>
          {service.includes.join(' · ')}
        </p>
        <p className="svc-row__actions">
          <a
            className="svc-row__cta"
            href={whatsappLink(service.whatsapp)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackEvent('service_whatsapp_click', { service: id, language })}
          >
            {t.askService} <span aria-hidden="true">→</span>
          </a>
          {example?.articleSlug && (
            <Link to={blogPath(language, example.articleSlug)} className="svc-row__more">{t.readArticle}</Link>
          )}
        </p>
      </div>
      {example && (
        <a
          className="svc-row__media"
          href={example.url}
          {...(example.url.startsWith('/') ? {} : { target: '_blank', rel: 'noopener noreferrer' })}
        >
          <img src={example.image} alt="" loading="lazy" decoding="async" />
          <span>{example.name}{example.url.startsWith('/') ? '' : ' ↗'}</span>
        </a>
      )}
    </article>
  );
}

function IdeaForm({ language, t }) {
  const f = t.form;
  // when y budget guardan el índice de la opción para que sigan siendo válidos al cambiar de idioma.
  const [values, setValues] = useState({ business: '', goal: '', today: '', when: 0, budget: 0 });
  const [error, setError] = useState('');

  const update = (field) => (event) => setValues((current) => ({ ...current, [field]: event.target.value }));

  const buildMessage = () => [
    f.messageIntro,
    values.business && `• ${f.business} ${values.business}`,
    `• ${f.goal} ${values.goal}`,
    values.today && `• ${f.today} ${values.today}`,
    `• ${f.when} ${f.whenOptions[values.when]}`,
    `• ${f.budget}: ${f.budgetOptions[values.budget]}`,
  ].filter(Boolean).join('\n');

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!values.goal.trim()) {
      setError(f.required);
      return;
    }
    setError('');
    trackEvent('idea_form_submit', { language, budget: f.budgetOptions[values.budget], when: f.whenOptions[values.when] });
    window.open(whatsappLink(buildMessage()), '_blank', 'noopener,noreferrer');
  };

  return (
    <form className="svc-form" onSubmit={handleSubmit} noValidate>
      <label>
        <span>{f.business}</span>
        <input type="text" value={values.business} onChange={update('business')} placeholder={f.businessPlaceholder} maxLength={160} />
      </label>
      <label>
        <span>{f.goal} *</span>
        <textarea
          value={values.goal}
          onChange={update('goal')}
          placeholder={f.goalPlaceholder}
          rows={3}
          maxLength={600}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? 'svc-form-error' : undefined}
          required
        />
      </label>
      <label>
        <span>{f.today}</span>
        <input type="text" value={values.today} onChange={update('today')} placeholder={f.todayPlaceholder} maxLength={160} />
      </label>
      <div className="svc-form__row">
        <label>
          <span>{f.when}</span>
          <select value={values.when} onChange={(event) => setValues((current) => ({ ...current, when: Number(event.target.value) }))}>
            {f.whenOptions.map((option, index) => <option key={option} value={index}>{option}</option>)}
          </select>
        </label>
        <label>
          <span>{f.budget}</span>
          <select value={values.budget} onChange={(event) => setValues((current) => ({ ...current, budget: Number(event.target.value) }))}>
            {f.budgetOptions.map((option, index) => <option key={option} value={index}>{option}</option>)}
          </select>
        </label>
      </div>
      {error && <p className="svc-form__error" id="svc-form-error" role="alert">{error}</p>}
      <div className="svc-form__actions">
        <button type="submit" className="blog-button blog-button--primary">
          <i className="fab fa-whatsapp" aria-hidden="true"></i> {f.submit}
        </button>
        <a href={`mailto:${CONTACT_EMAIL}`} className="svc-form__email">{f.email}</a>
      </div>
    </form>
  );
}

function ServiciosPage() {
  const { language } = useLanguage();
  const t = getServicesCopy(language);
  const { hash } = useLocation();

  // La página se carga en diferido: al montar, lleva al ancla pedida (p. ej. #cuentame desde /recomienda).
  useEffect(() => {
    if (!hash) return;
    const target = document.getElementById(hash.slice(1));
    if (target) target.scrollIntoView();
  }, [hash]);

  return (
    <main className="blog-page svc-page">
      <SEO
        title={t.seo.title}
        description={t.seo.description}
        pathname={servicesPath(language)}
        robots="index,follow"
        locale={OG_LOCALES[language]}
        alternates={[['es', servicesPath('es')], ['en', servicesPath('en')], ['pt-BR', servicesPath('pt-br')], ['x-default', servicesPath('es')]]}
      />
      <header className="svc-intro">
        <p className="blog-eyebrow">{t.eyebrow}</p>
        <h1>{t.title}</h1>
        <div className="svc-intro__letter">
          <img src={portrait} alt="" width="56" height="56" />
          <div>
            <p>{t.intro}</p>
            <p className="svc-intro__signature">{t.signature}</p>
          </div>
        </div>
        <ul className="svc-index" aria-label={t.pricesTitle}>
          {SERVICE_IDS.map((id) => (
            <li key={id}>
              <a href={`#servicio-${id}`}>
                <span>{t.services[id].title}</span>
                <strong>{formatPrice(id, language)}</strong>
              </a>
            </li>
          ))}
        </ul>
        <div className="blog-hero__actions">
          <a href="#cuentame" className="blog-button blog-button--primary">{t.primaryCta}</a>
        </div>
      </header>

      <section id="precios" className="svc-section" aria-labelledby="svc-precios-title">
        <div className="svc-section__head">
          <h2 id="svc-precios-title">{t.pricesTitle}</h2>
          <p>{t.pricesIntro}</p>
        </div>
        <div className="svc-list">
          {SERVICE_IDS.map((id, index) => <ServiceRow key={id} id={id} index={index} language={language} t={t} />)}
        </div>
        <ul className="svc-notes">
          {t.extras.map((item) => <li key={item}>{item}</li>)}
        </ul>
      </section>

      <section className="svc-section svc-process" aria-labelledby="svc-process-title">
        <h2 id="svc-process-title">{t.processTitle}</h2>
        <p>{t.processText}</p>
      </section>

      <section id="cuentame" className="svc-section svc-contact" aria-labelledby="svc-form-title">
        <div className="svc-contact__intro">
          <h2 id="svc-form-title">{t.form.title}</h2>
          <p>{t.form.intro}</p>
          <p className="svc-refer-line">
            {t.referText} <Link to={referPath(language)}>{t.referCta} →</Link>
          </p>
        </div>
        <IdeaForm language={language} t={t} />
      </section>
    </main>
  );
}

export default ServiciosPage;
