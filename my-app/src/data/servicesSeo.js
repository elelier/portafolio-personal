// Títulos y descripciones de /servicios y /recomienda. Sin imports para que
// scripts/generate-static-routes.js lo pueda leer al generar el HTML estático.

const SERVICES_SEO = {
  'es': {
    title: 'Servicios y precios: webs, apps, automatizaciones y chatbots | Elier Loya',
    description: 'Webs, apps a medida, automatizaciones y chatbots con IA para negocios. Precios desde $8,000 MXN, ejemplos reales y una primera llamada gratis.',
  },
  'en': {
    title: 'Services and pricing: websites, apps, automation and chatbots | Elier Loya',
    description: 'Websites, custom apps, automation and AI chatbots for small businesses. Prices from $8,000 MXN, real examples and a free first call.',
  },
  'pt-br': {
    title: 'Serviços e preços: sites, apps, automações e chatbots | Elier Loya',
    description: 'Sites, apps sob medida, automações e chatbots com IA para pequenos negócios. Preços a partir de R$ 2.000, exemplos reais e primeira conversa grátis.',
  },
};

const REFER_SEO = {
  'es': {
    title: 'Elier Loya hace webs, apps, automatizaciones y chatbots',
    description: 'Si conoces a alguien con un negocio o una idea que necesite tecnología, compártele esta página. Precios claros y primera llamada gratis.',
  },
  'en': {
    title: 'Elier Loya builds websites, apps, automation and chatbots',
    description: 'If you know someone with a business or an idea that needs technology, share this page with them. Clear prices and a free first call.',
  },
  'pt-br': {
    title: 'Elier Loya faz sites, apps, automações e chatbots',
    description: 'Se você conhece alguém com um negócio ou uma ideia que precisa de tecnologia, compartilhe esta página. Preços claros e primeira conversa grátis.',
  },
};

module.exports = { SERVICES_SEO, REFER_SEO };
