import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useLanguage } from '../contexts/LanguageContext';
import SEO from './SEO';
import { blogPath } from '../data/blogPosts';
import { OG_LOCALES } from '../i18n/locales';
import {
  SERVICE_IDS,
  STARTER_SERVICE_ID,
  formatPrice,
  getExample,
  getServicesCopy,
  referPath,
  servicesPath,
  whatsappLink,
} from '../data/servicesCatalog';
import { trackEvent } from './utils/trackEvent';
import { CONTACT_MESSAGE_MAX, ContactSecurityError, useContactSubmit } from './utils/useContactSubmit';
import portrait from '../assets/images/profile-picture-elier2.png';
import '../styles/components/Blog.css';
import '../styles/components/ServiciosPage.css';

const SEVA_CASE_COPY = {
  es: {
    title: 'Organizar una venta de mudanza',
    description: 'Un catálogo privado para llevar preguntas y apartados sin perder de vista cada artículo.',
    link: 'Ver caso',
    imageAlt: 'Portada de SeVa: catálogo privado con acceso por invitación.',
  },
  en: {
    title: 'Organizing a moving sale',
    description: 'A private catalog to track questions and holds without losing sight of each item.',
    link: 'Read the case',
    imageAlt: 'SeVa cover: a private catalog with invite-only access.',
  },
  'pt-br': {
    title: 'Organizar uma venda de mudança',
    description: 'Um catálogo privado para acompanhar perguntas e reservas sem perder nenhum objeto de vista.',
    link: 'Ver o caso',
    imageAlt: 'Capa do SeVa: catálogo privado com acesso por convite.',
  },
};

function ServiceRow({ id, index, language, t }) {
  const service = t.services[id];
  const example = service.example ? getExample(service.example) : null;
  const titleId = `servicio-${id}`;
  const isStarter = id === STARTER_SERVICE_ID;

  return (
    <article id={`servicio-${id}`} className={`svc-row${example ? '' : ' svc-row--no-media'}${isStarter ? ' svc-row--starter' : ''}`} aria-labelledby={`${titleId}-title`}>
      <div className="svc-row__head">
        <span className="svc-row__index" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
        {isStarter && <p className="svc-starter-badge">{t.starterLabel}</p>}
        <h3 id={`${titleId}-title`}>{service.title}</h3>
        <p className="svc-row__price">
          <span>{t.fromLabel}</span> <strong>{formatPrice(id, language)}</strong>
        </p>
        <p className="svc-row__time">{service.time}</p>
        {isStarter && <p className="svc-row__starter-note">{t.starterNote}</p>}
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
  // budget guarda el índice de la opción para que sigan siendo válidos al cambiar de idioma.
  const [values, setValues] = useState({ name: '', mail: '', goal: '', budget: 0 });
  const [feedback, setFeedback] = useState({ type: '', message: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { submitContact, useGoogleContact, turnstileSiteKey, turnstileToken, turnstileContainerRef } = useContactSubmit(language, 'servicios');

  const update = (field) => (event) => setValues((current) => ({ ...current, [field]: event.target.value }));

  // El canal de correo acepta hasta 500 caracteres: si no cabe, se recorta la descripción de la idea.
  const buildMessage = (intro) => {
    const lines = (goal) => [
      intro,
      goal,
      `${f.budget.replace(/\s*\(.*\)$/, '')}: ${f.budgetOptions[values.budget]}`,
    ].filter(Boolean).join('\n');
    const goal = values.goal.trim();
    const room = CONTACT_MESSAGE_MAX - lines('').length;
    return lines(goal.length > room ? `${goal.slice(0, Math.max(room - 1, 0))}…` : goal);
  };

  const trackDetails = () => ({ language, budget: f.budgetOptions[values.budget] });

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSubmitting) return;
    const mail = values.mail.trim();
    if (!values.name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail) || !values.goal.trim()) {
      setFeedback({ type: 'error', message: f.required });
      return;
    }
    if (useGoogleContact && (!turnstileSiteKey || !turnstileToken)) {
      setFeedback({ type: 'error', message: f.security });
      return;
    }
    setFeedback({ type: '', message: '' });
    setIsSubmitting(true);
    try {
      const status = await submitContact({
        name: values.name.trim(),
        mail,
        message: buildMessage(''),
        budget: f.budgetOptions[values.budget],
        website: event.currentTarget.elements.namedItem('website')?.value || ''
      });
      trackEvent('idea_form_submit', { ...trackDetails(), channel: 'email' });
      setFeedback({ type: status === 'partial' ? 'warning' : 'success', message: status === 'partial' ? f.partial : f.success });
      setValues({ name: '', mail: '', goal: '', budget: 0 });
    } catch (error) {
      setFeedback({ type: 'error', message: error instanceof ContactSecurityError ? f.security : f.error });
    } finally {
      setIsSubmitting(false);
    }
  };

  const openWhatsApp = () => {
    trackEvent('idea_form_submit', { ...trackDetails(), channel: 'whatsapp' });
    const message = values.goal.trim() ? buildMessage(f.messageIntro) : f.messageIntro;
    window.open(whatsappLink(message), '_blank', 'noopener,noreferrer');
  };

  const invalid = feedback.type === 'error' && feedback.message === f.required;

  return (
    <form className="svc-form" onSubmit={handleSubmit} noValidate>
      <div className="svc-form__row">
        <label>
          <span>{f.name} *</span>
          <input type="text" name="name" autoComplete="name" value={values.name} onChange={update('name')} maxLength={120} required aria-invalid={invalid && !values.name.trim()} />
        </label>
        <label>
          <span>{f.mail} *</span>
          <input type="email" name="email" autoComplete="email" value={values.mail} onChange={update('mail')} maxLength={160} required aria-invalid={invalid && !values.mail.trim()} />
        </label>
      </div>
      <label>
        <span>{f.goal} *</span>
        <textarea
          value={values.goal}
          onChange={update('goal')}
          placeholder={f.goalPlaceholder}
          rows={4}
          maxLength={400}
          aria-invalid={invalid && !values.goal.trim()}
          aria-describedby={feedback.message ? 'svc-form-feedback' : undefined}
          required
        />
      </label>
      <label>
        <span>{f.budget}</span>
        <select value={values.budget} onChange={(event) => setValues((current) => ({ ...current, budget: Number(event.target.value) }))}>
          {f.budgetOptions.map((option, index) => <option key={option} value={index}>{option}</option>)}
        </select>
      </label>
      {useGoogleContact && (
        <>
          <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="svc-form__honeypot" />
          <div className="svc-form__turnstile" ref={turnstileContainerRef} aria-label={f.securityLabel} />
        </>
      )}
      {feedback.message && (
        <p className={`svc-form__feedback svc-form__feedback--${feedback.type}`} id="svc-form-feedback" role={feedback.type === 'error' ? 'alert' : 'status'}>
          {feedback.message}
        </p>
      )}
      <div className="svc-form__actions">
        <button type="submit" className="blog-button blog-button--primary" disabled={isSubmitting || (useGoogleContact && !turnstileToken)}>
          {isSubmitting ? f.submitting : f.submit}
        </button>
        <button type="button" className="svc-form__whatsapp" onClick={openWhatsApp}>
          <i className="fab fa-whatsapp" aria-hidden="true"></i> {f.whatsapp}
        </button>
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
    if (!target) return;

    let active = true;
    let timeoutId;
    let frameId;
    target.scrollIntoView();

    const imagesAboveTarget = [...document.querySelectorAll('.svc-page img')]
      .filter((image) => target.compareDocumentPosition(image) & Node.DOCUMENT_POSITION_PRECEDING);
    const waitForImage = (image) => {
      if (image.complete) return Promise.resolve();
      const loaded = new Promise((resolve) => {
        image.addEventListener('load', resolve, { once: true });
        image.addEventListener('error', resolve, { once: true });
      });
      // A direct deep link can leave lazy images above the anchor unloaded until after
      // the first scroll. Load that small, preceding set so their layout has settled.
      image.loading = 'eager';
      return loaded;
    };
    const settleAnchor = async () => {
      const fontsReady = document.fonts?.ready || Promise.resolve();
      await Promise.race([
        Promise.all([fontsReady, ...imagesAboveTarget.map(waitForImage)]),
        new Promise((resolve) => { timeoutId = window.setTimeout(resolve, 2000); }),
      ]);
      if (!active) return;
      frameId = window.requestAnimationFrame(() => {
        frameId = window.requestAnimationFrame(() => target.scrollIntoView());
      });
    };
    settleAnchor();
    return () => {
      active = false;
      window.clearTimeout(timeoutId);
      if (frameId) window.cancelAnimationFrame(frameId);
    };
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
              <a href={`#servicio-${id}`} className={id === STARTER_SERVICE_ID ? 'svc-index__starter' : undefined}>
                <span>
                  {t.services[id].title}
                  {id === STARTER_SERVICE_ID && <em className="svc-starter-badge">{t.starterLabel}</em>}
                </span>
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

      <section id="caso-seva" className="svc-section svc-case-study" aria-labelledby="svc-case-study-title">
        <img className="svc-case-study__image" src="/images/blog/seva/portada.webp" alt={SEVA_CASE_COPY[language].imageAlt} loading="lazy" decoding="async" width="1200" height="630" />
        <div className="svc-case-study__copy">
          <p className="blog-eyebrow">SeVa</p>
          <h2 id="svc-case-study-title">{SEVA_CASE_COPY[language].title}</h2>
          <p>{SEVA_CASE_COPY[language].description}</p>
          <Link to={blogPath(language, 'vender-mis-cosas-con-mi-propia-app')} className="svc-case-study__link">
            {SEVA_CASE_COPY[language].link} <span aria-hidden="true">→</span>
          </Link>
        </div>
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
