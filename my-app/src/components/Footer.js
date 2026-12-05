import { blogPath } from '../data/blogPosts';
import { referPath, servicesPath } from '../data/servicesCatalog';
import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../contexts/LanguageContext';
import { scrollIntoViewWithMotionPreference } from './utils/generalUtils';
import { getNavigationContent } from '../config/navigation';
import { homePathFor } from '../i18n/locales';
import '../styles/components/Footer.css';

function Footer() {
  const { language } = useLanguage();

  const footerLinks = getNavigationContent(language);
  const homePath = homePathFor(language);

  const handleScrollToElement = (id) => {
    const element = document.getElementById(id);
    if (element) {
      scrollIntoViewWithMotionPreference(element);
    }
  };

  return (
    <footer className="footer">
      <div className="footer-content">
        <div className="footer-links">
          <Link to={homePath} onClick={() => handleScrollToElement('hero-banner')}>{footerLinks.inicio}</Link>
          {footerLinks.primary.map((item) => (item.page === 'servicios' ? (
            <Link key={item.key} to={servicesPath(language)}>{item.label}</Link>
          ) : (
            <Link key={item.key} to={`${homePath}#${item.target}`} onClick={() => handleScrollToElement(item.target)}>{item.label}</Link>
          )))}
          <Link to={referPath(language)}>{footerLinks.refer}</Link>
          {footerLinks.secondary.map((item) => (item.page === 'blog' ? (
            <Link key={item.key} to={blogPath(language)}>{item.label}</Link>
          ) : (
            <Link key={item.key} to={`${homePath}#${item.target}`} onClick={() => handleScrollToElement(item.target)}>{item.label}</Link>
          )))}
          <Link to={`${homePath}#contacto`} onClick={() => handleScrollToElement('contacto')}>{footerLinks.footerContact}</Link>
          <Link to={`${homePath}privacy-policy`}>{footerLinks.privacy}</Link>
          <Link to={`${homePath}terms-of-service`}>{footerLinks.terms}</Link>
        </div>
        <div className="footer-social">
          <p>{footerLinks.connect}</p>
          <div className="social-links">
            <a href="https://linkedin.com/in/elier/" target="_blank" rel="noopener noreferrer"><i className="fab fa-linkedin"></i> LinkedIn</a>
            <a href="https://github.com/elelier" target="_blank" rel="noopener noreferrer"><i className="fab fa-github"></i> GitHub</a>
            <a href="https://wa.me/528117801157" target="_blank" rel="noopener noreferrer"><i className="fab fa-whatsapp"></i> WhatsApp</a>
          </div>
        </div>
        <div className="footer-copyright">
          <p>&copy; {new Date().getFullYear()} Elier Loya Mata</p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
