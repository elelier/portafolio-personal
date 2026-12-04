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
import '../styles/components/Blog.css';
import '../styles/components/ServiciosPage.css';

function ServiceCard({ id, language, t }) {
  const service = t.services[id];
  const example = service.example ? getExample(service.example) : null;
  const titleId = `servicio-${id}`;

  return (
    <article className="svc-card" aria-labelledby={titleId}>
      <header className="svc-card__head">
        <h3 id={titleId}>{service.title}</h3>
        <p className="svc-card__price">
          <span>{t.fromLabel}</span>
          <strong>{formatPrice(id, language)}</strong>
        </p>
      </header>
      <p className="svc-card__for"><span className="visually-hidden">{t.forLabel}: </span>{service.forWho}</p>
      <ul className="svc-card__includes" aria-label={t.includesLabel}>
        {service.includes.map((item) => <li key={item}>{item}</li>)}
      </ul>
      <p className="svc-card__meta">
        <span>{t.timeLabel}: {service.time}</span>
      </p>
      <p className="svc-card__example">
        <span>{t.exampleLabel}: </span>
        {example ? (
          <>
            <a href={example.url} target="_blank" rel="noopener noreferrer">{example.name} ↗</a>
            {example.articleSlug && (
              <>
                {' · '}
                <Link to={blogPath(language, example.articleSlug)}>{t.readArticle}</Link>
              </>
            )}
          </>
        ) : (
          <span>{service.exampleText}</span>
        )}
      </p>
      <a
        className="blog-button svc-card__cta"
        href={whatsappLink(service.whatsapp)}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => trackEvent('service_whatsapp_click', { service: id, language })}
      >
        <i className="fab fa-whatsapp" aria-hidden="true"></i> {t.askService}
      </a>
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
      <header className="blog-hero svc-hero">
        <p className="blog-eyebrow">{t.eyebrow}</p>
        <h1>{t.title}</h1>
        <p className="blog-hero__intro">{t.intro}</p>
        <div className="blog-hero__actions">
          <a href="#cuentame" className="blog-button blog-button--primary">{t.primaryCta}</a>
          <a href="#precios" className="blog-button">{t.secondaryCta}</a>
        </div>
      </header>

      <section id="precios" className="svc-section" aria-labelledby="svc-precios-title">
        <h2 id="svc-precios-title">{t.pricesTitle}</h2>
        <p className="svc-section__intro">{t.pricesIntro}</p>
        <div className="svc-grid">
          {SERVICE_IDS.map((id) => <ServiceCard key={id} id={id} language={language} t={t} />)}
        </div>
        <div className="svc-extras">
          <h3>{t.extrasTitle}</h3>
          <ul>
            {t.extras.map((item) => <li key={item}>{item}</li>)}
          </ul>
        </div>
      </section>

      <section className="svc-section" aria-labelledby="svc-steps-title">
        <h2 id="svc-steps-title">{t.stepsTitle}</h2>
        <ol className="svc-steps">
          {t.steps.map((step) => (
            <li key={step.title}>
              <strong>{step.title}</strong>
              <span>{step.text}</span>
            </li>
          ))}
        </ol>
      </section>

      <section id="cuentame" className="svc-section svc-section--form" aria-labelledby="svc-form-title">
        <h2 id="svc-form-title">{t.form.title}</h2>
        <p className="svc-section__intro">{t.form.intro}</p>
        <IdeaForm language={language} t={t} />
      </section>

      <aside className="svc-refer" aria-labelledby="svc-refer-title">
        <h2 id="svc-refer-title">{t.referTitle}</h2>
        <p>{t.referText}</p>
        <Link to={referPath(language)} className="blog-button">{t.referCta} →</Link>
      </aside>
    </main>
  );
}

export default ServiciosPage;
