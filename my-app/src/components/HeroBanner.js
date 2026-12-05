import React, { useState, useEffect, useCallback, useMemo, useContext } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../contexts/LanguageContext';
import { servicesPath } from '../data/servicesCatalog';
import { ThemeContext } from '../contexts/ThemeContext';
import { usePrefersReducedMotion, scrollIntoViewWithMotionPreference } from './utils/generalUtils';
import heroPortrait from '../assets/images/profile-picture-elier2.png';
import '../styles/components/HeroBanner.css';

const DynamicHeroBanner = ({ style }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [scrollPosition, setScrollPosition] = useState(0);
  const { language } = useLanguage();
  const { currentTheme } = useContext(ThemeContext);
  const prefersReducedMotion = usePrefersReducedMotion();

  const heroContent = useMemo(() => ({
    es: [
      {
        title: 'Transformo procesos complicados en soluciones que realmente funcionan.',
        subtitle: 'Ex-COO de GoFarma y Digital Product Owner en CHUBB.',
        description: 'Hago webs, apps, automatizaciones y chatbots con IA para negocios y equipos: de la idea a algo que funciona, con precio claro desde el inicio.',
        servicesCta: 'Servicios y precios',
        icon: '🧪',
        cta: 'Conversemos',
        secondaryCta: 'Ver trayectoria'
      }
    ],
    en: [
      {
        title: 'I turn complex business processes into digital solutions that actually work',
        subtitle: 'Ex-COO at GoFarma and Digital Product Owner at CHUBB.',
        description: 'I build websites, apps, automation and AI chatbots for businesses and teams: from idea to something that works, with a clear price from day one.',
        servicesCta: 'Services and pricing',
        icon: '🧪',
        cta: 'Let’s connect',
        secondaryCta: 'View experience'
      }
    ],
    'pt-br': [
      {
        title: 'Transformo processos complexos em soluções que realmente funcionam.',
        subtitle: 'Ex-COO da GoFarma e Digital Product Owner na CHUBB.',
        description: 'Faço sites, apps, automações e chatbots com IA para negócios e equipes: da ideia a algo que funciona, com preço claro desde o início.',
        servicesCta: 'Serviços e preços',
        icon: '🧪',
        cta: 'Vamos conversar',
        secondaryCta: 'Ver minha trajetória'
      }
    ]
  }), []);

  const scrollHintText = useMemo(() => ({ es: 'Ver soluciones', en: 'See solutions', 'pt-br': 'Ver soluções' }), []);
  const currentHeroContent = useMemo(() => heroContent[language], [heroContent, language]);
  const currentContent = currentHeroContent[currentIndex];

  useEffect(() => {
    if (currentHeroContent.length <= 1) return;
    const timer = setInterval(() => {
      setIsTransitioning(true);
      setTimeout(() => {
        setCurrentIndex((prev) => (prev + 1) % currentHeroContent.length);
        setIsTransitioning(false);
      }, 500);
    }, 25000);
    return () => clearInterval(timer);
  }, [currentHeroContent.length]);

  useEffect(() => {
    const handleScroll = () => setScrollPosition(window.pageYOffset);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (prefersReducedMotion) {
      return undefined;
    }

    const canvas = document.getElementById('star-canvas');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };

    let animationFrameId;
    const stars = Array.from({ length: 500 }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      radius: Math.random() * 1.5,
      speed: Math.random() * 0.1 + 0.05,
    }));

    const drawStars = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      stars.forEach((star) => {
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.radius, 0, 2 * Math.PI);
        ctx.fillStyle = 'white';
        ctx.fill();
        star.x -= star.speed;
        if (star.x < 0) {
          star.x = canvas.width;
          star.y = Math.random() * canvas.height;
        }
      });
      animationFrameId = requestAnimationFrame(drawStars);
    };

    if (currentTheme === 'dark') {
      resizeCanvas();
      drawStars();
      window.addEventListener('resize', resizeCanvas);
    }

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', resizeCanvas);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, [currentTheme, prefersReducedMotion]);

  const getFadeClass = useCallback(() => (scrollPosition > 100 ? 'fade-out' : 'fade-in'), [scrollPosition]);

  const scrollToSection = useCallback((id) => {
    scrollIntoViewWithMotionPreference(document.getElementById(id));
  }, []);

  return (
    <header id="hero-banner" className={`hero-banner ${scrollPosition ? 'zoom' : ''} ${currentTheme}-theme`} style={style}>
      <canvas id="star-canvas"></canvas>

      <div className={`hero-layout ${isTransitioning ? 'fade-out-content' : 'fade-in-content'}`}>
        <figure className="hero-portrait-card" aria-label="Elier Loya">
          <img src={heroPortrait} alt="Elier Loya" className="hero-portrait" />
          <figcaption>
            <strong>Elier Loya</strong>
            <span>Digital Product Owner · Ex-COO startup</span>
          </figcaption>
        </figure>

        <div className="info-container">
          <span className="hero-eyebrow">
            {language === 'es' ? 'Producto digital · Operaciones · IA aplicada' : language === 'pt-br' ? 'Produto digital · Operações · IA aplicada' : 'Digital product · Operations · Applied AI'}
          </span>
          <h1 className="hero-title shiny">{currentContent?.title}</h1>
          <p className="hero-subtitle">{currentContent?.subtitle}</p>
          <p className="hero-description">{currentContent?.description}</p>
          <div className="hero-actions" aria-label={language === 'pt-br' ? 'Ações principais' : language === 'en' ? 'Primary actions' : 'Acciones principales'}>
            <button className="hero-button" onClick={() => scrollToSection('contacto')}>
              {currentContent?.cta}
            </button>
            <button className="hero-button-secondary" onClick={() => scrollToSection('portafolio')}>
              {currentContent?.secondaryCta}
            </button>
            <Link className="hero-services-link" to={servicesPath(language)}>
              {currentContent?.servicesCta} <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </div>

      <div className={`scroll-indicator scroll-indicator--secondary ${getFadeClass()}`} onClick={() => scrollToSection('soluciones')}>
        {scrollHintText[language]} <div className="scroll-arrow">▼</div>
      </div>
    </header>
  );
};

export default DynamicHeroBanner;
