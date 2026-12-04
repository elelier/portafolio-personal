// Catálogo de servicios con precio «desde» para /servicios y /recomienda.
// Precios orientativos (dic 2026) investigados contra el mercado freelance de México y Brasil;
// ver el documento de propuesta del proyecto. Cambiar aquí actualiza todas las páginas.

import miRanchoPreview from '../assets/images/casos-mirancho-preview.jpg';
import sevaPreview from '../assets/images/casos-seva-preview.jpg';
import mtyRespiraPreview from '../assets/images/casos-mtyrespira-preview.jpg';
import arqidiaPreview from '../assets/images/casos-arqidia-preview.jpg';
import { SERVICES_SEO, REFER_SEO } from './servicesSeo';
import oneClicTripPreview from '../assets/images/casos-oneclictrip-preview.jpg';

export const WHATSAPP_NUMBER = '528117801157';
export const CONTACT_EMAIL = 'hola@elelier.com';

export const LOCALE_PREFIX = { es: '', en: '/en', 'pt-br': '/pt-br' };

export function servicesPath(language = 'es') {
  return `${LOCALE_PREFIX[language] ?? ''}/servicios/`;
}

export function referPath(language = 'es') {
  return `${LOCALE_PREFIX[language] ?? ''}/recomienda/`;
}

export function whatsappLink(text, number = WHATSAPP_NUMBER) {
  const base = number ? `https://wa.me/${number}` : 'https://wa.me/';
  return `${base}?text=${encodeURIComponent(text)}`;
}

const PRICES = {
  landing: { mxn: 8000, brl: 2000 },
  web: { mxn: 18000, brl: 4500 },
  automation: { mxn: 8000, brl: 2000 },
  chatbot: { mxn: 12000, brl: 3000 },
  app: { mxn: 40000, brl: 10000 },
  maintenance: { mxn: 1200, brl: 300 },
};

export function formatPrice(serviceId, language = 'es') {
  const price = PRICES[serviceId];
  if (!price) return '';
  if (language === 'pt-br') {
    return `R$ ${price.brl.toLocaleString('pt-BR')}`;
  }
  return `$${price.mxn.toLocaleString('es-MX')} MXN`;
}

const EXAMPLES = {
  mirancho: { name: 'MiRancho', url: 'https://mirancho.elelier.com/', image: miRanchoPreview, articleSlug: 'app-rancho-de-mi-papa' },
  seva: { name: 'SeVa', url: 'https://seva-7x5.pages.dev/', image: sevaPreview, articleSlug: 'vender-mis-cosas-con-mi-propia-app' },
  mtyrespira: { name: 'MonterreyRespira', url: 'https://mtyrespira.elelier.com/', image: mtyRespiraPreview },
  arqidia: { name: 'Arqidia', url: 'https://arqidia.mx/', image: arqidiaPreview },
  oneclictrip: { name: 'OneClicTrip', url: 'https://www.oneclictrip.com/', image: oneClicTripPreview },
};

export function getExample(id) {
  return EXAMPLES[id];
}

export const SERVICE_IDS = ['landing', 'web', 'automation', 'chatbot', 'app'];

const COPY = {
  es: {
    seo: SERVICES_SEO['es'],
    eyebrow: 'Servicios y precios',
    title: 'Webs, apps, automatizaciones y chatbots para tu negocio',
    intro: 'Si tienes un negocio, una idea o un proceso que te quita tiempo, te ayudo a resolverlo con tecnología, sin vueltas y con un precio claro desde el inicio.',
    primaryCta: 'Cuéntame tu idea',
    secondaryCta: 'Ver precios',
    pricesTitle: 'Qué hago y cuánto cuesta',
    pricesIntro: 'Precios «desde», sin IVA. El precio final se acuerda antes de empezar, según lo que necesites.',
    fromLabel: 'Desde',
    timeLabel: 'Tiempo',
    forLabel: 'Para quién',
    includesLabel: 'Incluye',
    exampleLabel: 'Ejemplo real',
    readArticle: 'Leer cómo lo hice',
    askService: 'Lo quiero',
    services: {
      landing: {
        title: 'Landing page',
        forWho: 'Para lanzar algo rápido: un negocio, un evento o una promoción en una sola página.',
        includes: ['1 página con tu propuesta, lista para celular', 'Botón de WhatsApp o formulario', 'Publicación con tu dominio y analítica'],
        time: '1 semana',
        example: 'oneclictrip',
        whatsapp: 'Hola Elier, me interesa una landing page.',
      },
      web: {
        title: 'Sitio web completo',
        forWho: 'Negocios que necesitan verse profesionales y recibir mensajes o pedidos.',
        includes: ['Varias secciones o páginas, diseño a medida', 'Formulario o WhatsApp para recibir consultas', 'SEO técnico, analítica y publicación con tu dominio'],
        time: '2 a 4 semanas',
        example: 'arqidia',
        whatsapp: 'Hola Elier, me interesa un sitio web para mi negocio.',
      },
      automation: {
        title: 'Automatización o integración',
        forWho: 'Quien repite a mano la misma tarea: copiar datos, mandar avisos, armar reportes.',
        includes: ['1 flujo completo (p. ej. formulario → hoja de cálculo → aviso por WhatsApp)', 'Conexión entre las herramientas que ya usas', 'Guía corta para que lo operes tú'],
        time: '1 semana',
        example: 'mtyrespira',
        whatsapp: 'Hola Elier, quiero automatizar una tarea de mi negocio.',
      },
      chatbot: {
        title: 'Chatbot con IA',
        forWho: 'Negocios que responden las mismas preguntas todo el día.',
        includes: ['Bot entrenado con la información de tu negocio', 'En tu web o en WhatsApp', '1 mes de ajustes incluido'],
        time: '1 a 2 semanas',
        exampleText: 'El chat de este sitio, en 3 idiomas',
        whatsapp: 'Hola Elier, me interesa un chatbot para mi negocio.',
      },
      app: {
        title: 'App a medida',
        forWho: 'Ideas o procesos que ya no caben en Excel ni en grupos de WhatsApp.',
        includes: ['Prototipo funcional de 1 flujo principal', 'Lista para usar con personas reales', 'Empieza con una sesión de diagnóstico'],
        time: '3 a 6 semanas',
        example: 'mirancho',
        whatsapp: 'Hola Elier, tengo una idea para una app.',
      },
    },
    extrasTitle: 'También',
    extras: [
      'Primera llamada de 30 minutos gratis: vemos qué necesitas y qué no.',
      `Mantenimiento opcional desde ${formatPrice('maintenance', 'es')} al mes: hosting, cambios menores y respaldo.`,
      'No incluye dominio ni costos de terceros (WhatsApp Business, IA de pago) si tu proyecto los necesita.',
    ],
    stepsTitle: 'Cómo funciona',
    steps: [
      { title: 'Me cuentas', text: 'Por WhatsApp o con el formulario de abajo. Si no sabes qué necesitas, está bien: para eso es la llamada.' },
      { title: 'Te propongo', text: 'Alcance, precio y fecha por escrito, antes de empezar.' },
      { title: 'Lo construimos', text: 'Avances visibles cada semana hasta que funcione como lo necesitas.' },
    ],
    form: {
      title: 'Cuéntame tu idea',
      intro: 'Cinco preguntas rápidas. Al enviar se abre WhatsApp con tu mensaje listo; te respondo en menos de 24 horas.',
      business: '¿Qué negocio o proyecto tienes?',
      businessPlaceholder: 'Ej. una pastelería, un despacho, una idea de app',
      goal: '¿Qué quieres lograr?',
      goalPlaceholder: 'Ej. recibir pedidos por internet, dejar de hacer reportes a mano',
      today: '¿Qué usas hoy?',
      todayPlaceholder: 'Ej. Excel, WhatsApp, nada todavía',
      when: '¿Para cuándo lo necesitas?',
      whenOptions: ['Lo antes posible', 'En 1 a 2 meses', 'Sin prisa, estoy explorando'],
      budget: 'Presupuesto aproximado',
      budgetOptions: ['No sé todavía', 'Menos de $15,000 MXN', '$15,000 a $40,000 MXN', 'Más de $40,000 MXN'],
      submit: 'Enviar por WhatsApp',
      email: `O escríbeme a ${CONTACT_EMAIL}`,
      messageIntro: 'Hola Elier, te escribo desde elelier.com.',
      required: 'Cuéntame al menos qué quieres lograr.',
    },
    referTitle: '¿Conoces a alguien que lo necesite?',
    referText: 'La mayoría de mis proyectos llegan por recomendación. Si alguien te viene a la mente, compártele esta página.',
    referCta: 'Recomiéndame',
  },
  en: {
    seo: SERVICES_SEO['en'],
    eyebrow: 'Services and pricing',
    title: 'Websites, apps, automation and chatbots for your business',
    intro: 'If you have a business, an idea or a process that eats your time, I help you solve it with technology, plainly and with a clear price from day one.',
    primaryCta: 'Tell me your idea',
    secondaryCta: 'See pricing',
    pricesTitle: 'What I do and what it costs',
    pricesIntro: 'Starting prices, before tax. The final price is agreed before we start, based on what you need.',
    fromLabel: 'From',
    timeLabel: 'Time',
    forLabel: 'For',
    includesLabel: 'Includes',
    exampleLabel: 'Real example',
    readArticle: 'Read how I built it',
    askService: 'I want this',
    services: {
      landing: {
        title: 'Landing page',
        forWho: 'To launch something fast: a business, an event or a promotion on a single page.',
        includes: ['1 page with your offer, mobile-ready', 'WhatsApp button or contact form', 'Launch on your domain with analytics'],
        time: '1 week',
        example: 'oneclictrip',
        whatsapp: 'Hi Elier, I am interested in a landing page.',
      },
      web: {
        title: 'Full website',
        forWho: 'Businesses that need to look professional and receive messages or orders.',
        includes: ['Several sections or pages, custom design', 'Form or WhatsApp to receive inquiries', 'Technical SEO, analytics and launch on your domain'],
        time: '2 to 4 weeks',
        example: 'arqidia',
        whatsapp: 'Hi Elier, I am interested in a website for my business.',
      },
      automation: {
        title: 'Automation or integration',
        forWho: 'Anyone repeating the same task by hand: copying data, sending reminders, building reports.',
        includes: ['1 complete flow (e.g. form → spreadsheet → WhatsApp alert)', 'Connected to the tools you already use', 'A short guide so you can run it'],
        time: '1 week',
        example: 'mtyrespira',
        whatsapp: 'Hi Elier, I want to automate a task in my business.',
      },
      chatbot: {
        title: 'AI chatbot',
        forWho: 'Businesses answering the same questions all day.',
        includes: ['A bot trained on your business information', 'On your website or WhatsApp', '1 month of adjustments included'],
        time: '1 to 2 weeks',
        exampleText: 'The chat on this site, in 3 languages',
        whatsapp: 'Hi Elier, I am interested in a chatbot for my business.',
      },
      app: {
        title: 'Custom app',
        forWho: 'Ideas or processes that no longer fit in a spreadsheet or a WhatsApp group.',
        includes: ['Working prototype of 1 main flow', 'Ready to use with real people', 'Starts with a discovery session'],
        time: '3 to 6 weeks',
        example: 'mirancho',
        whatsapp: 'Hi Elier, I have an idea for an app.',
      },
    },
    extrasTitle: 'Also',
    extras: [
      'Free 30-minute first call: we figure out what you need and what you do not.',
      `Optional maintenance from ${formatPrice('maintenance', 'en')} per month: hosting, small changes and backups.`,
      'Domain and third-party costs (WhatsApp Business, paid AI) are not included if your project needs them.',
    ],
    stepsTitle: 'How it works',
    steps: [
      { title: 'You tell me', text: 'On WhatsApp or with the form below. If you do not know what you need, that is fine: that is what the call is for.' },
      { title: 'I propose', text: 'Scope, price and date in writing, before we start.' },
      { title: 'We build it', text: 'Visible progress every week until it works the way you need.' },
    ],
    form: {
      title: 'Tell me your idea',
      intro: 'Five quick questions. When you send it, WhatsApp opens with your message ready; I reply within 24 hours.',
      business: 'What business or project do you have?',
      businessPlaceholder: 'E.g. a bakery, a law office, an app idea',
      goal: 'What do you want to achieve?',
      goalPlaceholder: 'E.g. take orders online, stop building reports by hand',
      today: 'What do you use today?',
      todayPlaceholder: 'E.g. Excel, WhatsApp, nothing yet',
      when: 'When do you need it?',
      whenOptions: ['As soon as possible', 'In 1 to 2 months', 'No rush, just exploring'],
      budget: 'Approximate budget',
      budgetOptions: ['Not sure yet', 'Under $15,000 MXN', '$15,000 to $40,000 MXN', 'Over $40,000 MXN'],
      submit: 'Send on WhatsApp',
      email: `Or email me at ${CONTACT_EMAIL}`,
      messageIntro: 'Hi Elier, I am writing from elelier.com.',
      required: 'Tell me at least what you want to achieve.',
    },
    referTitle: 'Know someone who needs this?',
    referText: 'Most of my projects come from referrals. If someone comes to mind, share this page with them.',
    referCta: 'Refer me',
  },
  'pt-br': {
    seo: SERVICES_SEO['pt-br'],
    eyebrow: 'Serviços e preços',
    title: 'Sites, apps, automações e chatbots para o seu negócio',
    intro: 'Se você tem um negócio, uma ideia ou um processo que toma seu tempo, eu ajudo a resolver com tecnologia, sem enrolação e com preço claro desde o início.',
    primaryCta: 'Conte sua ideia',
    secondaryCta: 'Ver preços',
    pricesTitle: 'O que eu faço e quanto custa',
    pricesIntro: 'Preços a partir de. O valor final é combinado antes de começar, de acordo com o que você precisa.',
    fromLabel: 'A partir de',
    timeLabel: 'Prazo',
    forLabel: 'Para quem',
    includesLabel: 'Inclui',
    exampleLabel: 'Exemplo real',
    readArticle: 'Ler como eu fiz',
    askService: 'Quero este',
    services: {
      landing: {
        title: 'Landing page',
        forWho: 'Para lançar algo rápido: um negócio, um evento ou uma promoção em uma página só.',
        includes: ['1 página com a sua proposta, pronta para celular', 'Botão de WhatsApp ou formulário', 'Publicação no seu domínio com analytics'],
        time: '1 semana',
        example: 'oneclictrip',
        whatsapp: 'Olá Elier, tenho interesse em uma landing page.',
      },
      web: {
        title: 'Site completo',
        forWho: 'Negócios que precisam parecer profissionais e receber mensagens ou pedidos.',
        includes: ['Várias seções ou páginas, design sob medida', 'Formulário ou WhatsApp para receber contatos', 'SEO técnico, analytics e publicação no seu domínio'],
        time: '2 a 4 semanas',
        example: 'arqidia',
        whatsapp: 'Olá Elier, tenho interesse em um site para o meu negócio.',
      },
      automation: {
        title: 'Automação ou integração',
        forWho: 'Quem repete a mesma tarefa à mão: copiar dados, mandar avisos, montar relatórios.',
        includes: ['1 fluxo completo (ex. formulário → planilha → aviso no WhatsApp)', 'Conexão entre as ferramentas que você já usa', 'Guia curto para você operar'],
        time: '1 semana',
        example: 'mtyrespira',
        whatsapp: 'Olá Elier, quero automatizar uma tarefa do meu negócio.',
      },
      chatbot: {
        title: 'Chatbot com IA',
        forWho: 'Negócios que respondem as mesmas perguntas o dia todo.',
        includes: ['Bot treinado com as informações do seu negócio', 'No seu site ou no WhatsApp', '1 mês de ajustes incluído'],
        time: '1 a 2 semanas',
        exampleText: 'O chat deste site, em 3 idiomas',
        whatsapp: 'Olá Elier, tenho interesse em um chatbot para o meu negócio.',
      },
      app: {
        title: 'App sob medida',
        forWho: 'Ideias ou processos que já não cabem em planilha nem em grupo de WhatsApp.',
        includes: ['Protótipo funcional de 1 fluxo principal', 'Pronto para usar com pessoas reais', 'Começa com uma sessão de diagnóstico'],
        time: '3 a 6 semanas',
        example: 'mirancho',
        whatsapp: 'Olá Elier, tenho uma ideia de app.',
      },
    },
    extrasTitle: 'Também',
    extras: [
      'Primeira conversa de 30 minutos grátis: vemos o que você precisa e o que não precisa.',
      `Manutenção opcional a partir de ${formatPrice('maintenance', 'pt-br')} por mês: hospedagem, pequenas mudanças e backup.`,
      'Não inclui domínio nem custos de terceiros (WhatsApp Business, IA paga) se o projeto precisar.',
    ],
    stepsTitle: 'Como funciona',
    steps: [
      { title: 'Você me conta', text: 'Pelo WhatsApp ou pelo formulário abaixo. Se não sabe o que precisa, tudo bem: a conversa serve para isso.' },
      { title: 'Eu proponho', text: 'Escopo, preço e prazo por escrito, antes de começar.' },
      { title: 'A gente constrói', text: 'Avanços visíveis toda semana até funcionar do jeito que você precisa.' },
    ],
    form: {
      title: 'Conte sua ideia',
      intro: 'Cinco perguntas rápidas. Ao enviar, o WhatsApp abre com sua mensagem pronta; respondo em menos de 24 horas.',
      business: 'Qual é o seu negócio ou projeto?',
      businessPlaceholder: 'Ex. uma confeitaria, um escritório, uma ideia de app',
      goal: 'O que você quer conseguir?',
      goalPlaceholder: 'Ex. receber pedidos pela internet, parar de fazer relatórios à mão',
      today: 'O que você usa hoje?',
      todayPlaceholder: 'Ex. Excel, WhatsApp, nada ainda',
      when: 'Para quando você precisa?',
      whenOptions: ['O quanto antes', 'Em 1 a 2 meses', 'Sem pressa, estou explorando'],
      budget: 'Orçamento aproximado',
      budgetOptions: ['Ainda não sei', 'Até R$ 4.000', 'R$ 4.000 a R$ 10.000', 'Mais de R$ 10.000'],
      submit: 'Enviar pelo WhatsApp',
      email: `Ou escreva para ${CONTACT_EMAIL}`,
      messageIntro: 'Olá Elier, estou escrevendo pelo elelier.com.',
      required: 'Me conte pelo menos o que você quer conseguir.',
    },
    referTitle: 'Conhece alguém que precisa disso?',
    referText: 'A maioria dos meus projetos chega por indicação. Se alguém vier à mente, compartilhe esta página.',
    referCta: 'Me indique',
  },
};

const REFER_COPY = {
  es: {
    seo: REFER_SEO['es'],
    eyebrow: 'Recomiéndame',
    title: 'Hago webs, apps, automatizaciones y chatbots para negocios',
    intro: 'Si conoces a alguien con un negocio, una idea o un proceso que le quita tiempo, esta página es para mandársela. Gracias por pensar en mí.',
    examplesTitle: 'Algunas cosas que he hecho',
    shareWhatsapp: 'Compartir por WhatsApp',
    copyLink: 'Copiar link',
    copied: 'Link copiado',
    shareNative: 'Compartir',
    shareText: 'Te paso el contacto de Elier: hace webs, apps, automatizaciones y chatbots para negocios, con precios claros y una primera llamada gratis.',
    seeServices: 'Ver servicios y precios',
    contactCta: 'Escribirle a Elier',
    thanks: 'Si tu recomendación se convierte en proyecto, te aviso y te lo agradezco en persona.',
  },
  en: {
    seo: REFER_SEO['en'],
    eyebrow: 'Refer me',
    title: 'I build websites, apps, automation and chatbots for businesses',
    intro: 'If you know someone with a business, an idea or a process that eats their time, this is the page to send them. Thank you for thinking of me.',
    examplesTitle: 'Some things I have built',
    shareWhatsapp: 'Share on WhatsApp',
    copyLink: 'Copy link',
    copied: 'Link copied',
    shareNative: 'Share',
    shareText: 'Sharing Elier’s contact: he builds websites, apps, automation and chatbots for businesses, with clear prices and a free first call.',
    seeServices: 'See services and pricing',
    contactCta: 'Message Elier',
    thanks: 'If your referral turns into a project, I will let you know and thank you personally.',
  },
  'pt-br': {
    seo: REFER_SEO['pt-br'],
    eyebrow: 'Me indique',
    title: 'Faço sites, apps, automações e chatbots para negócios',
    intro: 'Se você conhece alguém com um negócio, uma ideia ou um processo que toma seu tempo, esta é a página para mandar. Obrigado por lembrar de mim.',
    examplesTitle: 'Algumas coisas que eu fiz',
    shareWhatsapp: 'Compartilhar no WhatsApp',
    copyLink: 'Copiar link',
    copied: 'Link copiado',
    shareNative: 'Compartilhar',
    shareText: 'Te passo o contato do Elier: ele faz sites, apps, automações e chatbots para negócios, com preços claros e primeira conversa grátis.',
    seeServices: 'Ver serviços e preços',
    contactCta: 'Falar com o Elier',
    thanks: 'Se a sua indicação virar projeto, eu te aviso e agradeço pessoalmente.',
  },
};

export function getServicesCopy(language = 'es') {
  return COPY[language] || COPY.es;
}

export function getReferCopy(language = 'es') {
  return REFER_COPY[language] || REFER_COPY.es;
}

export const REFER_EXAMPLES = ['mirancho', 'seva', 'mtyrespira', 'arqidia'];

export const REFER_EXAMPLE_LABELS = {
  es: { mirancho: 'App para el rancho de mi papá', seva: 'App para vender mis cosas', mtyrespira: 'Calidad del aire en Monterrey, en vivo', arqidia: 'Sitio web para un despacho de arquitectura' },
  en: { mirancho: 'An app for my dad’s ranch', seva: 'An app to sell my belongings', mtyrespira: 'Live air quality in Monterrey', arqidia: 'Website for an architecture studio' },
  'pt-br': { mirancho: 'App para o rancho do meu pai', seva: 'App para vender minhas coisas', mtyrespira: 'Qualidade do ar em Monterrey, ao vivo', arqidia: 'Site para um escritório de arquitetura' },
};
