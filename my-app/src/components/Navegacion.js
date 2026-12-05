import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useLanguage } from '../contexts/LanguageContext';
import { scrollToSectionElement } from './utils/generalUtils';
import { activeSectionMap, getNavigationContent, observedSectionIds } from '../config/navigation';
import { homePathFor } from '../i18n/locales';
import { blogPath } from '../data/blogPosts';
import { servicesPath } from '../data/servicesCatalog';
import '../styles/components/Navegacion.css';

const sectionOrder = new Map(observedSectionIds.map((id, index) => [id, index]));

const getVisibleHeight = (entry) => entry.intersectionRect?.height || 0;

const getDominantVisibleEntry = (entries) => entries.reduce((dominant, entry) => {
  if (!dominant) {
    return entry;
  }

  const visibleHeightDifference = getVisibleHeight(entry) - getVisibleHeight(dominant);
  if (visibleHeightDifference > 0) {
    return entry;
  }

  if (
    visibleHeightDifference === 0
    && sectionOrder.get(entry.target.id) < sectionOrder.get(dominant.target.id)
  ) {
    return entry;
  }

  return dominant;
}, null);

function Navegacion() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [activeSection, setActiveSection] = useState(null);
  const { pathname } = useLocation();
  const isServicesPage = /^(?:\/en|\/pt-br)?\/servicios\/?$/i.test(pathname);
  const [isMobile, setIsMobile] = useState(() => window.innerWidth <= 830);
  const { language } = useLanguage();
  const aboutButtonRef = useRef(null);
  const menuToggleRef = useRef(null);
  const visibleSectionEntriesRef = useRef(new Map());
  const content = getNavigationContent(language);
  const homePath = homePathFor(language);

  const closeMenu = () => setMenuOpen(false);

  const handleScrollToElement = (id) => {
    const element = document.getElementById(id);
    if (element) {
      scrollToSectionElement(element);
      closeMenu();
      setAboutOpen(false);
    }
  };

  const toggleAbout = () => setAboutOpen((current) => !current);

  const handleAboutKeyDown = (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      toggleAbout();
    }
  };

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= 830);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    const observedSections = observedSectionIds
      .map((id) => document.getElementById(id))
      .filter(Boolean);
    const visibleSectionEntries = visibleSectionEntriesRef.current;

    if (!observedSections.length || typeof window.IntersectionObserver === 'undefined') {
      return undefined;
    }

    const observer = new window.IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            visibleSectionEntries.set(entry.target.id, entry);
          } else {
            visibleSectionEntries.delete(entry.target.id);
          }
        });

        const dominantEntry = getDominantVisibleEntry(
          Array.from(visibleSectionEntries.values())
        );
        setActiveSection(dominantEntry ? activeSectionMap[dominantEntry.target.id] || null : null);
      },
      { rootMargin: '-80px 0px -55% 0px', threshold: [0, 0.1, 0.5, 1] }
    );

    observedSections.forEach((section) => observer.observe(section));
    return () => {
      observer.disconnect();
      visibleSectionEntries.clear();
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        if (aboutOpen) {
          setAboutOpen(false);
          aboutButtonRef.current?.focus();
        } else if (menuOpen) {
          closeMenu();
          menuToggleRef.current?.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [aboutOpen, menuOpen]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuOpen && !event.target.closest('.nav-content') && !event.target.closest('.menu-toggle')) {
        closeMenu();
      }

      if (aboutOpen && !event.target.closest('.nav-secondary')) {
        setAboutOpen(false);
      }
    };

    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, [menuOpen, aboutOpen]);

  const isActive = (key) => (key === 'precios' ? isServicesPage : activeSection === key);
  const isAboutActive = isActive('sobreMi') || isActive('carrera');

  return (
    <nav className="navegacion" role="navigation" aria-label={content.navLabel}>
      <div className="nav-content">
        <div className="logo-container">
          <Link to={homePath} onClick={() => handleScrollToElement('hero-banner')}>
            <div className="logo">Elier Loya Mata</div>
          </Link>
        </div>

        <button
          ref={menuToggleRef}
          className="menu-toggle"
          onClick={() => setMenuOpen((current) => !current)}
          aria-label={menuOpen ? content.menuClose : content.menuOpen}
          aria-expanded={menuOpen}
          aria-controls="primary-navigation"
        >
          {menuOpen ? '✖' : '☰'}
        </button>

        <ul id="primary-navigation" hidden={isMobile && !menuOpen} className={`nav-links ${menuOpen ? 'open' : ''}`}>
          {content.primary.map((item) => (
            <li key={item.key}>
              <Link
                to={item.page === 'servicios' ? servicesPath(language) : `${homePath}#${item.target}`}
                className={isActive(item.key) ? 'is-active' : ''}
                aria-current={isActive(item.key) ? 'location' : undefined}
                onClick={() => {
                  if (item.page) {
                    setMenuOpen(false);
                  } else {
                    handleScrollToElement(item.target);
                  }
                }}
              >
                {item.label}
              </Link>
            </li>
          ))}

          <li className={`nav-secondary${isAboutActive ? ' is-active' : ''}`}>
            <button
              ref={aboutButtonRef}
              className="nav-secondary-toggle"
              type="button"
              aria-haspopup="true"
              aria-expanded={aboutOpen}
              aria-controls="about-navigation"
              onClick={toggleAbout}
              onKeyDown={handleAboutKeyDown}
            >
              {content.secondaryLabel}<span aria-hidden="true">⌄</span>
            </button>
            <ul
              id="about-navigation"
              hidden={!aboutOpen}
              aria-hidden={!aboutOpen}
              className={`nav-secondary-menu${aboutOpen ? ' open' : ''}`}
            >
              {content.secondary.map((item) => (
                <li key={item.key}>
                  <Link
                    to={item.page === 'blog' ? blogPath(language) : `${homePath}#${item.target}`}
                    className={isActive(item.key) ? 'is-active' : ''}
                    aria-current={isActive(item.key) ? 'location' : undefined}
                    onClick={() => {
                      if (item.page) {
                        setAboutOpen(false);
                        setMenuOpen(false);
                      } else {
                        handleScrollToElement(item.target);
                      }
                    }}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </li>

          <li>
            <Link
              to={`${homePath}#contacto`}
              className={`contact-button${isActive('contact') ? ' is-active' : ''}`}
              aria-current={isActive('contact') ? 'location' : undefined}
              onClick={() => handleScrollToElement('contacto')}
            >
              <span className="icon-container" aria-hidden="true">
                <i className="fas fa-comment-dots"></i>
              </span>
              {content.contact}
            </Link>
          </li>
        </ul>
      </div>
    </nav>
  );
}

export default Navegacion;
