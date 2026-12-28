/**
 * BUDDHI ASSISTANT — DEEPAK JAIN
 * Client-side NLP retrieval, guided triage, and in-chat booking.
 */
(function () {
  'use strict';

  const WHATSAPP_NUMBER = '918591250348';
  const WHATSAPP_BASE = `https://wa.me/${WHATSAPP_NUMBER}`;
  const CATALOGUE_URL = 'https://wa.me/c/918591250348';
  const EMAIL_ADDRESS = 'ceo4wisdom@gmail.com';
  const LINKEDIN_URL = 'https://www.linkedin.com/in/deepak-jain-19b04a25b';
  const SESSION_HISTORY_KEY = 'buddhi_chat_history_v2';
  const SESSION_CONTEXT_KEY = 'buddhi_chat_context_v2';

  const DEFAULT_CHIPS = [
    'Find the right service',
    'Services',
    'Book Rs 501 session',
    'Rule 78',
    '8 MW solar'
  ];

  // Clean 1.5px-stroke inline SVG icons (zero emojis anywhere)
  const ICONS = {
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>',
    soundOn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>',
    soundOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M23 9l-6 6M17 9l6 6"/></svg>',
    reset: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>',
    send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 2 11 13"/><path d="M22 2l-7 20-4-9-9-4 20-7z"/></svg>',
    mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0"/><path d="M12 17v5M8 22h8"/></svg>',
    arrowUpRight: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M7 7h10v10"/></svg>',
    message: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>',
    mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/></svg>',
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>',
    listen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>'
  };

  // Use rupee symbol cleanly in displayed UI copy
  DEFAULT_CHIPS[2] = 'Book \u20B9501 session';

  const TRIAGE_CHIPS = [
    'Debt & cash flow',
    'Brand & funding',
    'Commercial solar',
    'IT & AI',
    'Gen Z mentoring'
  ];

  const TRIAGE_MAP = {
    'debt & cash flow': {
      topic: 'finance',
      reply: 'Debt and cash-flow work starts by reading your real numbers: loan terms, receivables, and monthly burn. We then build a direct plan for lender talks, pricing, and working-capital release.',
      prefillChallenge: 'Debt restructuring and cash flow',
      showBookingForm: true,
      sectionId: 'work',
      sectionLabel: 'View Finance advisory',
      chips: ['Case Study 001', 'Rule 78', 'Contact details']
    },
    'brand & funding': {
      topic: 'marketing',
      reply: 'We pair brand positioning with commercial deal structure so visibility turns into cash flow. On Case Study 001, that meant shifting Tanuj\u2019s \u20B960 lakh film raise to in-film product placement before release.',
      prefillChallenge: 'Brand positioning and funding',
      showBookingForm: true,
      sectionId: 'cases',
      sectionLabel: 'Read Case Study 001',
      chips: ['Case Study 001', 'Rule 78', 'Services']
    },
    'commercial solar': {
      topic: 'solar',
      reply: 'Our renewables focus covers captive commercial solar and dual-use agrivoltaics, pairing panels with active farmland. Our flagship 8 MW agrivoltaics plant has land secured and funding sign-off underway.',
      prefillChallenge: 'Commercial solar and agrivoltaics',
      showBookingForm: true,
      sectionId: 'dream',
      sectionLabel: 'View 8 MW solar project',
      chips: ['8 MW solar', '2030 IPO roadmap', 'Contact details']
    },
    'it & ai': {
      topic: 'it_ai',
      reply: 'We help operating businesses put practical IT systems, automation, and AI workflows into daily use without bloated vendor stacks. Every system is scoped around time saved or revenue tracked.',
      prefillChallenge: 'IT systems and AI automation',
      showBookingForm: true,
      sectionId: 'work',
      sectionLabel: 'View IT & AI work',
      chips: ['Services', '2030 IPO roadmap', 'Contact details']
    },
    'gen z mentoring': {
      topic: 'mentoring',
      reply: 'Our Gen Z mentoring cohort teaches practical business judgment, communication, and execution alongside experienced operators. Webinars and podcast sessions run alongside the cohort.',
      prefillChallenge: 'Gen Z mentoring cohort',
      showBookingForm: true,
      sectionId: 'community',
      sectionLabel: 'View community programs',
      chips: ['Careers & internships', 'Breaking Walls book', 'Contact details']
    }
  };

  const CHALLENGE_BY_TOPIC = {
    finance: 'Debt restructuring and cash flow',
    marketing: 'Brand positioning and growth',
    it_ai: 'IT systems and AI automation',
    solar: 'Commercial solar and 8 MW agrivoltaics',
    services: 'Business advisory consultation',
    booking: 'Initial strategy session',
    case_study: 'Funding and commercial deal structure',
    buddhi_rules: 'Applying the Buddhi framework',
    rule_78: 'Closing a stalled deal or decision',
    rule_80: 'Team culture and client retention',
    mentoring: 'Gen Z mentoring cohort',
    careers: 'Collaboration or internship inquiry',
    book: 'Breaking Walls, Building Legacy inquiry',
    catalogue: 'Catalogue and offerings inquiry',
    journey: 'Strategy and growth roadmap',
    press: 'Media or speaking inquiry',
    testimonials: 'Initial strategy session',
    about: 'Initial strategy session',
    contact: 'Initial strategy session'
  };

  const EXPAND_BY_TOPIC = {
    rule_78: {
      reply: 'In practice, Rule 78 means testing a simple commercial path before drafting a long deck. When Tanuj\u2019s \u20B960 lakh film financing stalled, shifting to in-film product placement created pre-release cash flow instead of waiting on more investor meetings.',
      sectionId: 'cases',
      sectionLabel: 'See Case Study 001',
      chips: ['What is the other rule?', 'Book \u20B9501 session', 'Services']
    },
    rule_80: {
      reply: 'Rule 80 shapes how Deepak Jain\u2019s office works internally and with clients: junior teammates, interns, subject experts, and CEOs all get straight respect and clear accountability. That consistency is what keeps both teams and client relationships durable.',
      sectionId: 'framework',
      sectionLabel: 'Explore the Buddhi Framework',
      chips: ['What is the other rule?', 'Testimonials', 'Careers & internships']
    },
    solar: {
      reply: 'The 8 MW Agrivoltaics Power Plant sits above active farmland so the same land produces both solar electricity and crops. Land is already secured and funding sign-off is currently underway, with plans feeding into the broader 2030 stock market listing roadmap.',
      sectionId: 'dream',
      sectionLabel: 'View the solar project',
      showBookingForm: true,
      prefillChallenge: 'Commercial solar and 8 MW agrivoltaics',
      chips: ['2030 IPO roadmap', 'Book \u20B9501 session', 'Contact details']
    },
    finance: {
      reply: 'Finance work covers stressed loans, EMI and NPA pressure, bank restructuring, cash-flow stabilization, and pricing discipline. We start with your actual statements and lender terms rather than generic templates.',
      sectionId: 'work',
      sectionLabel: 'View Finance advisory',
      showBookingForm: true,
      prefillChallenge: 'Debt restructuring and cash flow',
      chips: ['Book \u20B9501 session', 'Case Study 001', 'Contact details']
    },
    case_study: {
      reply: 'Tanuj came in with stalled investor conversations and a \u20B960 lakh requirement for an independent film. By reorganizing the commercial angle around in-film product placement, the film began generating cash flow before release and reduced pressure to borrow.',
      sectionId: 'cases',
      sectionLabel: 'Open Case Study 001',
      showBookingForm: true,
      prefillChallenge: 'Funding and commercial deal structure',
      chips: ['Rule 78', 'Marketing services', 'Book \u20B9501 session']
    },
    journey: {
      reply: 'The family business began in 1968 with Hindustan Instruments supplying BHEL, Grasim, and Space/Atomic Energy programs. K.C. Jain added Computer Components in 1986, Deepak led the 2009 CEO turnaround and launched consultancy, and the current roadmap targets a 2030 IPO.',
      sectionId: 'journey',
      sectionLabel: 'See the full timeline',
      chips: ['About Deepak Jain', '8 MW solar', 'Press coverage']
    },
    book: {
      reply: '*Breaking Walls, Building Legacy* is written under Deepak Jain\u2019s pen name, Buddhi. It documents 10 legendary 20th-century Indian women and translates their work into direct lessons for founders and operators today.',
      sectionId: 'community',
      sectionLabel: 'See book & community',
      chips: ['Press coverage', 'About Deepak Jain', 'Gen Z mentoring']
    },
    mentoring: {
      reply: 'Mentoring focuses on practical judgment for young professionals and students alongside executive webinars and podcasts. You can also apply as an intern or collaborate as a subject expert through Deepak\u2019s office.',
      sectionId: 'community',
      sectionLabel: 'View community programs',
      showCTA: true,
      chips: ['Careers & internships', 'Contact details', 'Rule 80']
    }
  };

  // Knowledge base with concise, direct, plain copy (2-4 sentences per reply)
  const KNOWLEDGE_BASE = {
    greeting: {
      priority: 1,
      tokens: ['hi', 'hello', 'hey', 'namaste', 'morning', 'afternoon', 'evening', 'greetings'],
      phrases: ['good morning', 'good afternoon', 'good evening'],
      reply: 'Hello, I am Buddhi, representing Deepak Jain\u2019s office. Tell me what you are working on, or pick a topic below to get straight to the relevant facts.',
      chips: DEFAULT_CHIPS
    },

    triage: {
      priority: 10,
      tokens: ['triage', 'recommend', 'choose'],
      phrases: ['find the right service', 'which service', 'not sure', 'help me choose', 'right service', 'where do i start'],
      reply: 'What are you working on right now?',
      chips: TRIAGE_CHIPS
    },

    rule_78: {
      priority: 9,
      tokens: ['78', 'overthinking', 'deals', 'simple'],
      phrases: ['rule 78', 'rule no 78', 'overthinking kills deals', 'simple execution'],
      reply: '**Rule 78:** "Overthinking kills deals. Simple execution closes them." It is the core check Deepak Jain uses when a project, loan talk, or fundraise stalls in endless analysis.',
      sectionId: 'framework',
      sectionLabel: 'View Buddhi Framework',
      chips: ['What is the other rule?', 'Case Study 001', 'Book \u20B9501 session']
    },

    rule_80: {
      priority: 9,
      tokens: ['80', 'teammate', 'junior', 'everyone', 'culture'],
      phrases: ['rule 80', 'rule no 80', 'look after everyone', 'junior teammate'],
      reply: '**Rule 80:** "Look after everyone, from the junior teammate to the biggest client. That is how you grow a company and your career." It governs how teams are mentored and how client relationships are handled.',
      sectionId: 'framework',
      sectionLabel: 'View Buddhi Framework',
      chips: ['What is the other rule?', 'Testimonials', 'Careers & internships']
    },

    buddhi_rules: {
      priority: 6,
      tokens: ['rule', 'rules', 'buddhi', 'framework', 'methodology', 'approach', 'steps', 'understand', 'analyse', 'analyze', 'philosophy'],
      phrases: ['buddhi framework', 'buddhi rules', 'how you work', 'four steps', 'rules we work by'],
      reply: 'The Buddhi Framework runs on four practical steps: understand the real numbers, analyse the bottleneck, act directly, and measure the outcome. Two rules anchor every engagement: **Rule 78** ("Overthinking kills deals. Simple execution closes them.") and **Rule 80** ("Look after everyone, from the junior teammate to the biggest client. That is how you grow a company and your career.").',
      sectionId: 'framework',
      sectionLabel: 'Explore Buddhi Framework',
      chips: ['Rule 78', 'Rule 80', 'Case Study 001', 'Services']
    },

    booking: {
      priority: 8,
      tokens: ['book', 'booking', 'fee', 'charge', 'cost', 'price', '501', 'appointment', 'schedule', 'call', 'meeting', 'session', 'hire', 'consult', 'consultation', 'slot', 'pricing'],
      phrases: ['book a session', 'book session', 'initial session', '1 on 1', 'one on one', 'strategy session', 'what is the fee', 'how much'],
      reply: 'An initial 1-on-1 session with Deepak Jain costs **\u20B9501/-**. Share your name, main challenge, and phone number below, and his office will line up the right specialist and confirm your slot.',
      showBookingForm: true,
      showCTA: true,
      chips: ['Find the right service', 'Rule 78', 'Contact details']
    },

    finance: {
      priority: 7,
      tokens: ['finance', 'npa', 'emi', 'loan', 'bank', 'cashflow', 'cash', 'flow', 'margin', 'debt', 'capital', 'money', 'restructur', 'working', 'lender', 'credit'],
      phrases: ['debt restructuring', 'cash flow', 'working capital', 'bank loan', 'stressed loan', 'emi pressure'],
      reply: 'Deepak Jain advises businesses on debt restructuring, NPA and EMI pressure, cash-flow bottlenecks, and margin pricing. The focus is on workable lender talks and actions tied to your actual statements.',
      sectionId: 'work',
      sectionLabel: 'View advisory areas',
      showBookingForm: true,
      prefillChallenge: 'Debt restructuring and cash flow',
      chips: ['Book \u20B9501 session', 'Case Study 001', 'Marketing services']
    },

    marketing: {
      priority: 7,
      tokens: ['marketing', 'brand', 'positioning', 'growth', 'leads', 'sales', 'visibility', 'partnerships', 'partnership', 'revenue', 'funding'],
      phrases: ['brand positioning', 'lead generation', 'in film placement', 'product placement', 'brand and funding'],
      reply: 'Marketing advisory covers brand positioning, sales visibility, commercial partnerships, and practical funding structures. Where standard pitches stall, we look for direct revenue routes such as product placement or strategic tie-ups.',
      sectionId: 'work',
      sectionLabel: 'View advisory areas',
      chips: ['Case Study 001', 'Book \u20B9501 session', 'Services']
    },

    it_ai: {
      priority: 7,
      tokens: ['it', 'ai', 'tech', 'software', 'automation', 'systems', 'website', 'digital', 'technology'],
      phrases: ['it and ai', 'ai automation', 'software systems', 'information technology'],
      reply: 'The IT and AI practice helps growing companies modernize core systems, automate repetitive workflows, and build practical digital tools. Scope stays grounded in daily team adoption and measurable savings.',
      sectionId: 'work',
      sectionLabel: 'View advisory areas',
      chips: ['Services', '2030 IPO roadmap', 'Book \u20B9501 session']
    },

    services: {
      priority: 6,
      tokens: ['service', 'services', 'offer', 'consulting', 'consultancy', 'pillars', 'advisory', 'help'],
      phrases: ['what do you do', 'consulting services', 'four pillars', 'areas of work'],
      reply: 'Deepak Jain\u2019s office works across four areas: **Finance** (debt, cash flow, pricing), **Marketing** (positioning, sales, commercial partnerships), **Renewables** (commercial solar and agrivoltaics), and **IT & AI** (systems and automation). Initial 1-on-1 consultations start at **\u20B9501/-**.',
      sectionId: 'work',
      sectionLabel: 'Explore services',
      chips: ['Find the right service', 'Book \u20B9501 session', 'Case Study 001']
    },

    case_study: {
      priority: 8,
      tokens: ['case', 'tanuj', 'film', 'movie', 'cinema', 'bollywood', '60', 'lakh', 'placement', 'example', 'proof', 'result', 'results'],
      phrases: ['case study', 'case study 001', '60 lakh', 'product placement', 'film case'],
      reply: '**Case Study 001:** Tanuj needed **\u20B960 lakh** for an independent film while investor talks had stalled. Applying Rule 78, the plan shifted to **in-film product placement**, bringing in pre-release cash flow without relying solely on private debt.',
      sectionId: 'cases',
      sectionLabel: 'Read Case Study 001',
      chips: ['Rule 78', 'Testimonials', 'Book \u20B9501 session']
    },

    catalogue: {
      priority: 8,
      tokens: ['catalog', 'catalogue', 'products', 'list', 'menu', 'offerings', 'brochure'],
      phrases: ['whatsapp catalogue', 'view catalogue', 'product list', 'service catalogue'],
      reply: `You can browse all listed services and offerings directly in the WhatsApp catalogue here: [Open WhatsApp Catalogue](${CATALOGUE_URL}). Tell me which area fits your business if you want a quick recommendation first.`,
      sectionId: 'work',
      sectionLabel: 'View work on page',
      chips: ['Find the right service', 'Book \u20B9501 session', 'Contact details']
    },

    press: {
      priority: 8,
      tokens: ['mint', 'ft', 'financial', 'times', 'free', 'press', 'journal', 'media', 'articles', 'news', 'featured', 'columnist', 'coverage'],
      phrases: ['financial times', 'free press journal', 'free press', 'mint article', 'press coverage'],
      reply: 'Deepak Jain\u2019s work and business commentary have been featured in *Mint*, *Financial Times*, and *Free Press Journal*. His writing focuses on practical execution, leadership, and building durable Indian businesses.',
      sectionId: 'journey',
      sectionLabel: 'See journey and press',
      chips: ['About Deepak Jain', 'Breaking Walls book', 'Contact details']
    },

    contact: {
      priority: 8,
      tokens: ['contact', 'vcard', 'vcf', 'save', 'number', 'phone', 'whatsapp', 'linkedin', 'email', 'reach', 'address', 'connect'],
      phrases: ['reach out', 'contact details', 'save contact', 'phone number', 'email address'],
      reply: `You can reach Deepak Jain\u2019s office directly:\n- **WhatsApp:** [+91 85912 50348](${WHATSAPP_BASE})\n- **Email:** [${EMAIL_ADDRESS}](mailto:${EMAIL_ADDRESS})\n- **LinkedIn:** [Deepak Jain](${LINKEDIN_URL})\n- **Catalogue:** [WhatsApp Catalogue](${CATALOGUE_URL})`,
      sectionId: 'contact',
      sectionLabel: 'Go to Contact section',
      showCTA: true,
      chips: ['Book \u20B9501 session', 'Catalogue', 'Careers & internships']
    },

    credits: {
      priority: 9,
      tokens: ['team', 'credit', 'credits', 'made', 'built', 'developer', 'akshat', 'ashna', 'vidhi', 'designer'],
      phrases: ['who made', 'who built', 'site credits', 'team credits', 'website team'],
      reply: 'This website was built by:\n- **Akshat Ambast:** Animation and design\n- **Ashna Rana:** Overall structure and content\n- **Vidhi Jain:** Helped with organizing data',
      sectionId: 'contact',
      sectionLabel: 'Go to footer',
      chips: ['About Deepak Jain', 'Services', 'Contact details']
    },

    solar: {
      priority: 8,
      tokens: ['solar', 'agrivoltaics', 'agrivoltaic', '8', 'mw', 'power', 'plant', 'renewable', 'renewables', 'energy', 'farm', 'farmland', 'sunflower', 'captive', 'dream'],
      phrases: ['8 mw', 'power plant', 'solar plant', 'agrivoltaics power plant', 'dream project'],
      reply: 'The flagship renewables venture is an **8 MW Agrivoltaics Power Plant** that generates solar power above active farmland so the same acreage produces clean energy and crops. Land is secured and funding sign-off is underway.',
      sectionId: 'dream',
      sectionLabel: 'View 8 MW solar project',
      chips: ['Book \u20B9501 session', '2030 IPO roadmap', 'Services']
    },

    book: {
      priority: 8,
      tokens: ['book', 'author', 'breaking', 'walls', 'legacy', 'women', 'publish', 'publishing', 'read', 'writing', 'write'],
      phrases: ['breaking walls', 'building legacy', 'breaking walls building legacy', 'the book', 'upcoming book', 'new book', '10 women'],
      reply: 'Under his pen name **Buddhi**, Deepak Jain is writing *Breaking Walls, Building Legacy*. The book profiles **10 legendary 20th-century Indian women** and distills their work into practical lessons for modern leaders.',
      sectionId: 'community',
      sectionLabel: 'See book & community',
      chips: ['Press coverage', 'About Deepak Jain', 'Gen Z mentoring']
    },

    mentoring: {
      priority: 8,
      tokens: ['gen', 'genz', 'cohort', 'student', 'students', 'mentor', 'mentoring', 'webinar', 'webinars', 'podcast', 'podcasts', 'class', 'classes', 'learn'],
      phrases: ['gen z', 'gen z cohort', 'online mentoring', 'mentoring cohort'],
      reply: 'Upcoming community programs include the **Gen Z online mentoring cohort**, executive webinars, and podcasts built around direct, practical business experience. Send a quick note on WhatsApp or email to hear when the next cohort opens.',
      sectionId: 'community',
      sectionLabel: 'View community programs',
      showCTA: true,
      chips: ['Careers & internships', 'Breaking Walls book', 'Contact details']
    },

    careers: {
      priority: 8,
      tokens: ['intern', 'internship', 'internships', 'job', 'jobs', 'career', 'careers', 'expert', 'experts', 'collaborate', 'partner', 'join', 'hiring', 'resume'],
      phrases: ['work with', 'subject expert', 'part time', 'join team'],
      reply: `Deepak Jain\u2019s office welcomes both experienced subject experts and curious interns looking to work on live finance, marketing, solar, and IT projects. Send your background to [${EMAIL_ADDRESS}](mailto:${EMAIL_ADDRESS}) or message [+91 85912 50348](${WHATSAPP_BASE}) on WhatsApp.`,
      sectionId: 'contact',
      sectionLabel: 'Go to Contact section',
      showCTA: true,
      chips: ['Rule 80', 'Gen Z mentoring', 'Contact details']
    },

    journey: {
      priority: 8,
      tokens: ['journey', 'history', 'timeline', '1968', '1986', '2009', '2030', 'ipo', 'hindustan', 'instruments', 'computer', 'components', 'bhel', 'grasim', 'atomic', 'space', 'listing', 'stock'],
      phrases: ['hindustan instruments', 'computer components', 'stock market listing', '2030 ipo', 'kc jain', 'k c jain'],
      reply: 'Four milestones trace the business:\n- **1968:** Hindustan Instruments (supplying BHEL, Grasim, and Space/Atomic Energy)\n- **1986:** Computer Components (founded by K.C. Jain)\n- **2009:** Management Consultancy (CEO turnaround)\n- **2030:** Stock Market Listing (IPO)',
      sectionId: 'journey',
      sectionLabel: 'View full timeline',
      chips: ['About Deepak Jain', '8 MW solar', 'Press coverage']
    },

    testimonials: {
      priority: 8,
      tokens: ['testimonial', 'testimonials', 'review', 'reviews', 'feedback', 'client', 'clients', 'athreya', 'jaishankar', 'kamlesh', 'padhiyar', 'bharat', 'shop'],
      phrases: ['hr shop international', 'bharat technologies', 'client feedback', 'what clients say'],
      reply: 'Two client leaders quoted on this page:\n- **Athreya Jaishankar**, MD, HR Shop International\n- **Kamlesh Padhiyar**, CEO, Bharat Technologies and Supplies\nBoth highlight practical clarity, accountability, and measurable business progress over long slide decks.',
      sectionId: 'cases',
      sectionLabel: 'Read testimonials',
      chips: ['Case Study 001', 'Book \u20B9501 session', 'Rule 78']
    },

    about: {
      priority: 7,
      tokens: ['deepak', 'jain', 'who', 'bio', 'background', 'experience', 'founder', 'virasaat'],
      phrases: ['who is deepak', 'deepak jain', 'about deepak', 'pen name'],
      reply: '**Deepak Jain** (pen name: **Buddhi**) is an entrepreneur, turnaround consultant, mentor, and author leading the family enterprise alongside his advisory office. His work spans instrumentation, computing, management consultancy, commercial solar, and IT/AI, with features in *Mint*, *Financial Times*, and *Free Press Journal*.',
      sectionId: 'journey',
      sectionLabel: 'View Deepak Jain\u2019s journey',
      chips: ['Journey milestones', 'Press coverage', 'Services', 'Book \u20B9501 session']
    }
  };

  // Words ignored during token matching
  const STOPWORDS = new Set([
    'a', 'an', 'the', 'is', 'are', 'am', 'was', 'were', 'be', 'been', 'being',
    'to', 'of', 'in', 'on', 'at', 'by', 'for', 'with', 'about', 'into', 'from',
    'and', 'or', 'but', 'if', 'then', 'so', 'as', 'that', 'this', 'these', 'those',
    'i', 'me', 'my', 'mine', 'we', 'our', 'you', 'your', 'he', 'him', 'his', 'she',
    'her', 'they', 'them', 'their', 'do', 'does', 'did', 'done', 'have', 'has', 'had',
    'can', 'could', 'will', 'would', 'shall', 'should', 'may', 'might', 'must',
    'tell', 'give', 'show', 'know', 'want', 'need', 'please', 'thanks', 'thank',
    'just', 'also', 'very', 'much', 'many', 'some', 'any', 'what', 'whats', 'how',
    'when', 'where', 'why', 'get', 'got', 'like', 'let', 'lets', 'there', 'here',
    'all', 'handle', 'work', 'works', 'working', 'offer', 'offered', 'explain', 'say',
    'does', 'more', 'info', 'information', 'detail', 'details', 'no', 'yes', 'sure', 'ok', 'okay'
  ]);

  // Suppress redundant/parent intents when a narrower child intent matched
  const SUPPRESS_WHEN_PRESENT = {
    rule_78: ['buddhi_rules'],
    rule_80: ['buddhi_rules'],
    finance: ['services'],
    marketing: ['services'],
    it_ai: ['services'],
    solar: ['services'],
    booking: ['book'],
    journey: ['about'],
    press: ['about'],
    case_study: ['marketing']
  };

  const SECTION_CHIPS = {
    work: ['Find the right service', 'Services', 'Book \u20B9501 session', 'Catalogue'],
    framework: ['Rule 78', 'Rule 80', 'Case Study 001', 'Book \u20B9501 session'],
    cases: ['Case Study 001', 'Testimonials', 'Rule 78', 'Book \u20B9501 session'],
    journey: ['Journey milestones', 'Press coverage', 'About Deepak Jain', '8 MW solar'],
    dream: ['8 MW solar', '2030 IPO roadmap', 'Book \u20B9501 session', 'Services'],
    community: ['Breaking Walls book', 'Gen Z mentoring', 'Press coverage', 'Careers & internships'],
    contact: ['Book \u20B9501 session', 'Contact details', 'Catalogue', 'Careers & internships']
  };

  /* ---------------------------------------------------------
     NLP Normalization, Stemming & Fuzzy Retrieval
     --------------------------------------------------------- */
  function normalizeText(text) {
    return String(text || '')
      .toLowerCase()
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/[\u201C\u201D]/g, '"')
      .replace(/\u20B9/g, ' ')
      .replace(/[^a-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function stemToken(token) {
    if (/^\d+$/.test(token) || token.length < 4) return token;
    if (token.endsWith('ies') && token.length > 4) return token.slice(0, -3) + 'y';
    if (token.endsWith('ing') && token.length > 5) return token.slice(0, -3);
    if (token.endsWith('ation') && token.length > 7) return token.slice(0, -5);
    if (token.endsWith('tion') && token.length > 6) return token.slice(0, -4);
    if (token.endsWith('ment') && token.length > 6) return token.slice(0, -4);
    if (token.endsWith('ed') && token.length > 5) return token.slice(0, -2);
    if (/(ses|xes|zes|ches|shes|ces)$/.test(token) && token.length > 4) return token.slice(0, -2);
    if (token.endsWith('s') && !/(ss|us|is|news)$/.test(token) && token.length > 3) return token.slice(0, -1);
    return token;
  }

  function tokenize(normalized) {
    if (!normalized) return [];
    const raw = normalized.split(' ').filter(Boolean);
    return raw.filter((w) => !STOPWORDS.has(w) || /^\d+$/.test(w));
  }

  function levenshtein(a, b) {
    const m = a.length;
    const n = b.length;
    if (Math.abs(m - n) > 2) return 99;
    if (m === 0) return n;
    if (n === 0) return m;
    const prev = new Array(n + 1);
    const curr = new Array(n + 1);
    for (let j = 0; j <= n; j++) prev[j] = j;
    for (let i = 1; i <= m; i++) {
      curr[0] = i;
      for (let j = 1; j <= n; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
      }
      for (let j = 0; j <= n; j++) prev[j] = curr[j];
    }
    return prev[n];
  }

  function fuzzyMatchToken(queryTok, queryStem, kw) {
    if (queryTok === kw || queryStem === kw) return 'exact';
    const kwStem = stemToken(kw);
    if (queryStem === kwStem && queryStem.length >= 3) return 'stem';
    // Never fuzzy match numbers or short tokens
    if (/^\d+$/.test(queryTok) || /^\d+$/.test(kw)) return null;
    if (queryTok.length < 4 || kw.length < 4) return null;

    // Require matching first letter on 4-char words to avoid false hits like wall/call
    const minLen = Math.min(queryTok.length, kw.length);
    if (minLen === 4 && queryTok[0] !== kw[0]) return null;
    if (Math.abs(queryTok.length - kw.length) > (minLen >= 7 ? 2 : 1)) return null;

    const allowed = minLen >= 7 ? 2 : 1;
    const d = Math.min(levenshtein(queryTok, kw), levenshtein(queryStem, kwStem));
    if (d <= allowed) return 'fuzzy';
    return null;
  }

  function disambiguateBook(normalized) {
    const bookingCues = ['session', 'call', 'meeting', 'fee', '501', 'slot', 'appointment', 'schedule', 'consultation', 'consult', 'hire', 'book a', 'to book', 'want to book', 'booking'];
    const authorBookCues = ['breaking', 'walls', 'legacy', 'women', 'author', 'read', 'write', 'writing', 'publish', 'upcoming', 'new book', 'the book', 'your book', 'novel'];
    let bookSessionScore = 0;
    let authorBookScore = 0;
    for (const cue of bookingCues) {
      if (normalized.includes(cue)) bookSessionScore += 1;
    }
    for (const cue of authorBookCues) {
      if (normalized.includes(cue)) authorBookScore += 1;
    }
    return { bookSessionScore, authorBookScore };
  }

  function buildResponsePayload(intentKey, extra = {}) {
    const entry = KNOWLEDGE_BASE[intentKey];
    if (!entry) return null;
    return {
      topic: intentKey,
      reply: entry.reply,
      sectionId: extra.sectionId || entry.sectionId || null,
      sectionLabel: extra.sectionLabel || entry.sectionLabel || null,
      showBookingForm: Boolean(extra.showBookingForm || entry.showBookingForm),
      showCTA: Boolean(extra.showCTA || entry.showCTA),
      prefillChallenge: extra.prefillChallenge || entry.prefillChallenge || '',
      chips: extra.chips || entry.chips || DEFAULT_CHIPS
    };
  }

  function retrieveResponse(rawQuery, context = {}) {
    const rawTrim = String(rawQuery || '').trim();
    const lowerRaw = rawTrim.toLowerCase();
    const normalized = normalizeText(rawTrim);
    const lastTopic = context.lastTopic || null;

    if (!normalized) {
      return buildResponsePayload('greeting');
    }

    // 1. Exact triage option shortcut
    if (TRIAGE_MAP[lowerRaw]) {
      return { ...TRIAGE_MAP[lowerRaw] };
    }

    // 2. Follow-up & context rules
    if (/\b(other rule|next rule|second rule|another rule|other one)\b/.test(normalized)) {
      if (lastTopic === 'rule_78') return buildResponsePayload('rule_80');
      if (lastTopic === 'rule_80') return buildResponsePayload('rule_78');
      return buildResponsePayload('buddhi_rules');
    }

    if (/^(tell me more|more|details|more details|go on|elaborate|explain more|what else)$/.test(normalized)) {
      if (lastTopic && EXPAND_BY_TOPIC[lastTopic]) {
        return { topic: lastTopic, ...EXPAND_BY_TOPIC[lastTopic] };
      }
      if (lastTopic && KNOWLEDGE_BASE[lastTopic]) {
        const base = buildResponsePayload(lastTopic);
        base.showBookingForm = true;
        base.prefillChallenge = CHALLENGE_BY_TOPIC[lastTopic] || '';
        return base;
      }
      return buildResponsePayload('services');
    }

    if (/^(book it|yes|sure|lets talk|let s talk|go ahead|yes please|book now|okay book|ok book)$/.test(normalized)) {
      const challenge = (lastTopic && CHALLENGE_BY_TOPIC[lastTopic]) || 'Initial strategy session';
      return {
        topic: 'booking',
        reply: `Happy to set that up. Fill in your details below for the **\u20B9501/-** initial 1-on-1 session and Deepak Jain\u2019s office will confirm your slot.`,
        showBookingForm: true,
        showCTA: true,
        prefillChallenge: challenge,
        chips: ['Find the right service', 'Rule 78', 'Contact details']
      };
    }

    if (/^(how much|what is the cost|whats the cost|cost|fee|fees|price|charges)$/.test(normalized)) {
      return buildResponsePayload('booking', {
        prefillChallenge: (lastTopic && CHALLENGE_BY_TOPIC[lastTopic]) || ''
      });
    }

    if (/^(contact|reach out|how do i reach|how to reach)$/.test(normalized)) {
      return buildResponsePayload('contact');
    }

    // Also catch "rule" followed by "other" when context is rule
    if (lastTopic === 'rule_78' && /\brule\b/.test(normalized) && /\b(other|next|80)\b/.test(normalized)) {
      return buildResponsePayload('rule_80');
    }
    if (lastTopic === 'rule_80' && /\brule\b/.test(normalized) && /\b(other|next|78)\b/.test(normalized)) {
      return buildResponsePayload('rule_78');
    }

    // 3. Score all intents using phrases + tokenized stems + fuzzy Levenshtein
    const tokens = tokenize(normalized);
    const tokenSet = tokens.map((t) => ({ raw: t, stem: stemToken(t) }));
    const { bookSessionScore, authorBookScore } = disambiguateBook(normalized);

    const scored = [];
    for (const [key, entry] of Object.entries(KNOWLEDGE_BASE)) {
      let score = 0;
      let exactOrStemCount = 0;
      const matchedTokens = new Set();

      // Phrase matches
      if (entry.phrases) {
        for (const phrase of entry.phrases) {
          const normPhrase = normalizeText(phrase);
          if (!normPhrase) continue;
          const re = new RegExp(`\\b${normPhrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`);
          if (re.test(normalized)) {
            const wordCount = normPhrase.split(' ').length;
            score += wordCount >= 2 ? 12 + wordCount * 2 : 9;
            exactOrStemCount += 1;
            normPhrase.split(' ').forEach((w) => {
              if (!STOPWORDS.has(w) || /^\d+$/.test(w)) matchedTokens.add(stemToken(w));
            });
          }
        }
      }

      // Token + fuzzy matches
      if (entry.tokens) {
        const kwList = entry.tokens.map((k) => normalizeText(k)).filter(Boolean);
        for (const tok of tokenSet) {
          let bestKind = null;
          for (const kw of kwList) {
            const kind = fuzzyMatchToken(tok.raw, tok.stem, kw);
            if (kind === 'exact') {
              bestKind = 'exact';
              break;
            }
            if (kind === 'stem' && bestKind !== 'exact') bestKind = 'stem';
            if (kind === 'fuzzy' && !bestKind) bestKind = 'fuzzy';
          }
          if (bestKind) {
            // Avoid letting bare "book" double-trigger both booking and book
            if (tok.stem === 'book' && key === 'book' && bookSessionScore > authorBookScore) {
              continue;
            }
            if (tok.stem === 'book' && key === 'booking' && authorBookScore > bookSessionScore) {
              continue;
            }
            if (key === 'it_ai' && tok.stem === 'website' && /\b(who made|who built|this website|this site)\b/.test(normalized)) {
              continue;
            }
            if (bestKind === 'exact') {
              score += 8;
              exactOrStemCount += 1;
            } else if (bestKind === 'stem') {
              score += 7;
              exactOrStemCount += 1;
            } else {
              score += 5;
            }
            matchedTokens.add(tok.stem);
          }
        }
      }

      if (score > 0) {
        // Explicit disambiguation tie-breaker between booking and book
        if (key === 'booking' && normalized.includes('book') && authorBookScore === 0) {
          score += 2;
        }
        if (key === 'book' && authorBookScore > 0) {
          score += 4;
        }
        scored.push({ key, score, priority: entry.priority || 1, matchedTokens, exactOrStemCount });
      }
    }

    if (scored.length === 0) {
      return {
        topic: lastTopic,
        reply: 'I did not catch a specific topic there. I can help with **Finance & debt**, **Marketing & funding**, **8 MW solar**, **IT & AI**, **Rule 78 / Rule 80**, **Case Study 001**, or booking the **\u20B9501/-** session.',
        chips: ['Find the right service', 'Services', 'Book \u20B9501 session', 'Rule 78']
      };
    }

    scored.sort((a, b) => (b.score - a.score) || (b.priority - a.priority));

    // Drop greeting if any real intent matched
    const nonGreeting = scored.filter((item) => item.key !== 'greeting');
    const pool = nonGreeting.length > 0 ? nonGreeting : scored;

    // Suppress redundant parent intents only when the narrower intent scored at least as strongly
    const topPool = pool.slice(0, 4);
    const filtered = pool.filter((item) => {
      for (const activeItem of topPool) {
        if (activeItem.key === item.key) continue;
        const suppressed = SUPPRESS_WHEN_PRESENT[activeItem.key];
        if (suppressed && suppressed.includes(item.key) && activeItem.score >= item.score) {
          return false;
        }
      }
      return true;
    });

    const primary = filtered[0] || pool[0];

    // Check for genuine multi-intent query (two distinct topics with disjoint matched tokens)
    const secondary = filtered.find((candidate) => {
      if (candidate.key === primary.key) return false;
      if (candidate.key === 'greeting' || candidate.key === 'triage') return false;
      if (primary.key === 'greeting' || primary.key === 'triage') return false;
      if (candidate.score < 8 || candidate.exactOrStemCount < 1) return false;

      // Ensure at least one matched token is unique to secondary
      let uniqueCount = 0;
      for (const tok of candidate.matchedTokens) {
        if (!primary.matchedTokens.has(tok)) uniqueCount += 1;
      }
      return uniqueCount >= 1;
    });

    if (secondary) {
      const p1 = buildResponsePayload(primary.key);
      const p2 = buildResponsePayload(secondary.key);
      return {
        topic: primary.key,
        topics: [primary.key, secondary.key],
        reply: `${p1.reply}\n\n${p2.reply}`,
        sectionId: p1.sectionId || p2.sectionId || null,
        sectionLabel: p1.sectionId ? p1.sectionLabel : p2.sectionLabel,
        showBookingForm: Boolean(p1.showBookingForm || p2.showBookingForm),
        showCTA: Boolean(p1.showCTA || p2.showCTA),
        prefillChallenge: p1.prefillChallenge || p2.prefillChallenge || '',
        chips: p1.chips || DEFAULT_CHIPS
      };
    }

    return buildResponsePayload(primary.key);
  }

  /* ---------------------------------------------------------
     Safe HTML Escaping & Markdown Formatting
     --------------------------------------------------------- */
  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function isSafeUrl(url) {
    return /^(https?:\/\/|mailto:|#)/i.test(String(url || '').trim());
  }

  function formatInline(escapedText) {
    let out = escapedText;
    // Links restricted to safe schemes
    out = out.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (match, label, rawUrl) => {
      const decoded = rawUrl.replace(/&amp;/g, '&');
      if (!isSafeUrl(decoded)) return label;
      const safeHref = escapeHtml(decoded);
      const isExternal = /^https?:\/\//i.test(decoded);
      const attrs = isExternal ? ' target="_blank" rel="noopener noreferrer"' : '';
      return `<a href="${safeHref}"${attrs}>${label}</a>`;
    });
    // Bold then italic
    out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    out = out.replace(/\*([^*]+)\*/g, '<em>$1</em>');
    return out;
  }

  function formatMarkdown(rawText) {
    const escaped = escapeHtml(rawText);
    const lines = escaped.split('\n');
    const html = [];
    let listType = null;

    const closeList = () => {
      if (listType) {
        html.push(`</${listType}>`);
        listType = null;
      }
    };

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) {
        closeList();
        continue;
      }
      if (/^-\s+/.test(line)) {
        if (listType !== 'ul') {
          closeList();
          html.push('<ul>');
          listType = 'ul';
        }
        html.push(`<li>${formatInline(line.replace(/^-\s+/, ''))}</li>`);
      } else if (/^\d+\.\s+/.test(line)) {
        if (listType !== 'ol') {
          closeList();
          html.push('<ol>');
          listType = 'ol';
        }
        html.push(`<li>${formatInline(line.replace(/^\d+\.\s+/, ''))}</li>`);
      } else {
        closeList();
        html.push(`<p>${formatInline(line)}</p>`);
      }
    }

    closeList();
    return html.join('');
  }

  /* ---------------------------------------------------------
     Widget Controller
     --------------------------------------------------------- */
  class BuddhiChatbot {
    constructor() {
      this.soundEnabled = false;
      this.isTyping = false;
      this.hasUserSentMessage = false;
      this.lastTopic = null;
      this.lastTriggerEl = null;
      this.resetConfirmTimer = null;
      this.recognition = null;
      this.speakingBtn = null;

      this.initSpeechRecognition();
      this.buildDOM();
      this.bindEvents();
      this.loadSession();
      this.initSectionObserver();
      this.exposeBridge();
    }

    initSpeechRecognition() {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SpeechRecognition) return;
      try {
        this.recognition = new SpeechRecognition();
        this.recognition.continuous = false;
        this.recognition.interimResults = false;
        this.recognition.lang = 'en-IN';
      } catch (err) {
        this.recognition = null;
      }
    }

    monogramMarkup(extraClass) {
      return `<span class="buddhi-monogram ${extraClass}" aria-hidden="true">B</span>`;
    }

    buildDOM() {
      // Bottom-right pill launcher
      const launcher = document.createElement('button');
      launcher.id = 'buddhi-chat-launcher';
      launcher.type = 'button';
      launcher.setAttribute('aria-label', 'Ask Buddhi');
      launcher.setAttribute('aria-expanded', 'false');
      launcher.setAttribute('aria-controls', 'buddhi-chat-window');
      launcher.innerHTML = `
        <span class="buddhi-launcher-avatar-wrap">
          ${this.monogramMarkup('buddhi-launcher-avatar')}
          <span class="buddhi-status-dot" aria-hidden="true"></span>
        </span>
        <span class="buddhi-launcher-close-badge">${ICONS.close}</span>
        <span class="buddhi-launcher-label">Ask Buddhi</span>
      `;
      document.body.appendChild(launcher);

      // Chat dialog
      const dialog = document.createElement('div');
      dialog.id = 'buddhi-chat-window';
      dialog.setAttribute('role', 'dialog');
      dialog.setAttribute('aria-label', 'Buddhi assistant');
      dialog.setAttribute('aria-modal', 'false');
      dialog.setAttribute('aria-hidden', 'true');
      dialog.innerHTML = `
        <header class="buddhi-header">
          <div class="buddhi-header-info">
            <div class="buddhi-header-avatar-wrap">
              ${this.monogramMarkup('buddhi-header-avatar')}
              <span class="buddhi-header-status" aria-hidden="true"></span>
            </div>
            <div class="buddhi-header-text">
              <h2 class="buddhi-header-title">Buddhi</h2>
              <p class="buddhi-header-subtitle">Deepak Jain\u2019s office</p>
            </div>
          </div>
          <div class="buddhi-header-actions">
            <button type="button" class="buddhi-icon-btn" id="buddhi-sound-btn" aria-label="Toggle notification sound" aria-pressed="false" title="Sound off">
              ${ICONS.soundOff}
            </button>
            <button type="button" class="buddhi-icon-btn" id="buddhi-reset-btn" aria-label="Reset conversation" title="Reset chat">
              ${ICONS.reset}
            </button>
            <button type="button" class="buddhi-icon-btn" id="buddhi-close-btn" aria-label="Close Buddhi assistant" title="Close">
              ${ICONS.close}
            </button>
          </div>
        </header>

        <div class="buddhi-messages" id="buddhi-messages" role="log" aria-live="polite" aria-relevant="additions"></div>

        <div class="buddhi-suggestions" id="buddhi-suggestions" role="group" aria-label="Suggested prompts"></div>

        <form class="buddhi-input-area" id="buddhi-form" novalidate>
          <button type="button" class="buddhi-mic-btn" id="buddhi-mic-btn" aria-label="Voice input" title="Speak a question">
            ${ICONS.mic}
          </button>
          <input type="text" class="buddhi-input" id="buddhi-input" placeholder="Ask about fees, rules, or solar" autocomplete="off" aria-label="Message Buddhi" />
          <button type="submit" class="buddhi-send-btn" id="buddhi-send-btn" aria-label="Send message">
            ${ICONS.send}
          </button>
        </form>
        <div class="buddhi-footer-note">Initial 1-on-1 session: \u20B9501/- &middot; WhatsApp +91 85912 50348</div>
      `;
      document.body.appendChild(dialog);

      this.launcher = launcher;
      this.launcherLabel = launcher.querySelector('.buddhi-launcher-label');
      this.dialog = dialog;
      this.messagesEl = dialog.querySelector('#buddhi-messages');
      this.suggestionsEl = dialog.querySelector('#buddhi-suggestions');
      this.form = dialog.querySelector('#buddhi-form');
      this.input = dialog.querySelector('#buddhi-input');
      this.sendBtn = dialog.querySelector('#buddhi-send-btn');
      this.soundBtn = dialog.querySelector('#buddhi-sound-btn');
      this.resetBtn = dialog.querySelector('#buddhi-reset-btn');
      this.closeBtn = dialog.querySelector('#buddhi-close-btn');
      this.micBtn = dialog.querySelector('#buddhi-mic-btn');

      if (!this.recognition && this.micBtn) {
        this.micBtn.style.display = 'none';
      }
    }

    bindEvents() {
      this.launcher.addEventListener('click', () => {
        if (this.isOpen()) {
          this.close();
        } else {
          this.open(this.launcher);
        }
      });

      this.closeBtn.addEventListener('click', () => this.close());

      this.soundBtn.addEventListener('click', () => {
        this.soundEnabled = !this.soundEnabled;
        this.soundBtn.setAttribute('aria-pressed', String(this.soundEnabled));
        this.soundBtn.title = this.soundEnabled ? 'Sound on' : 'Sound off';
        this.soundBtn.innerHTML = this.soundEnabled ? ICONS.soundOn : ICONS.soundOff;
        if (this.soundEnabled) this.playChime();
      });

      this.resetBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.handleResetTap();
      });

      this.form.addEventListener('submit', (e) => {
        e.preventDefault();
        const text = this.input.value.trim();
        if (!text || this.isTyping) return;
        this.input.value = '';
        this.submitUserMessage(text);
      });

      this.suggestionsEl.addEventListener('click', (e) => {
        const chip = e.target.closest('.buddhi-chip');
        if (!chip || this.isTyping) return;
        const prompt = chip.getAttribute('data-prompt') || chip.textContent.trim();
        if (prompt) this.submitUserMessage(prompt);
      });

      if (this.recognition && this.micBtn) {
        this.recognition.onstart = () => {
          this.micBtn.classList.add('is-listening');
          this.micBtn.setAttribute('aria-label', 'Stop voice input');
          this.input.placeholder = 'Listening...';
        };
        this.recognition.onend = () => {
          this.micBtn.classList.remove('is-listening');
          this.micBtn.setAttribute('aria-label', 'Voice input');
          this.input.placeholder = 'Ask about services, rules, solar, or booking';
        };
        this.recognition.onresult = (event) => {
          const transcript = event.results && event.results[0] && event.results[0][0]
            ? event.results[0][0].transcript
            : '';
          if (transcript) {
            this.submitUserMessage(transcript);
          }
        };
        this.recognition.onerror = () => {
          this.micBtn.classList.remove('is-listening');
          this.input.placeholder = 'Ask about services, rules, solar, or booking';
        };
        this.micBtn.addEventListener('click', () => {
          try {
            if (this.micBtn.classList.contains('is-listening')) {
              this.recognition.stop();
            } else {
              this.recognition.start();
            }
          } catch (err) {
            this.micBtn.classList.remove('is-listening');
          }
        });
      }

      // Cancel inline reset confirmation when clicking outside the reset button
      document.addEventListener('click', (e) => {
        if (this.resetBtn.getAttribute('data-confirm') === 'true' && !this.resetBtn.contains(e.target)) {
          this.clearResetConfirm();
        }
      });

      // Delegated triggers across the page
      document.addEventListener('click', (e) => {
        const promptEl = e.target.closest('[data-buddhi-prompt]');
        if (promptEl) {
          e.preventDefault();
          const promptText = promptEl.getAttribute('data-buddhi-prompt');
          if (promptText) {
            this.ask(promptText, promptEl);
          } else {
            this.open(promptEl);
          }
          return;
        }
        const openEl = e.target.closest('[data-buddhi-open]');
        if (openEl) {
          e.preventDefault();
          this.open(openEl);
        }
      });

      // Escape key closes chat and restores focus
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && this.isOpen()) {
          e.preventDefault();
          this.close();
        }
      });
    }

    exposeBridge() {
      window.BuddhiChat = {
        open: () => this.open(document.activeElement),
        close: () => this.close(),
        ask: (promptText) => this.ask(promptText, document.activeElement)
      };
    }

    isOpen() {
      return this.dialog.classList.contains('is-open');
    }

    open(triggerEl) {
      if (triggerEl && triggerEl instanceof HTMLElement && triggerEl !== document.body) {
        this.lastTriggerEl = triggerEl;
      } else if (!this.lastTriggerEl) {
        this.lastTriggerEl = this.launcher;
      }
      this.dialog.classList.add('is-open');
      this.dialog.setAttribute('aria-hidden', 'false');
      this.launcher.classList.add('is-active');
      this.launcher.setAttribute('aria-expanded', 'true');
      this.launcher.setAttribute('aria-label', 'Close Buddhi');
      this.launcherLabel.textContent = 'Close';
      window.setTimeout(() => {
        if (this.isOpen()) this.input.focus();
      }, 60);
    }

    close() {
      this.clearResetConfirm();
      if (typeof window.speechSynthesis !== 'undefined') {
        window.speechSynthesis.cancel();
      }
      this.dialog.classList.remove('is-open');
      this.dialog.setAttribute('aria-hidden', 'true');
      this.launcher.classList.remove('is-active');
      this.launcher.setAttribute('aria-expanded', 'false');
      this.launcher.setAttribute('aria-label', 'Ask Buddhi');
      this.launcherLabel.textContent = 'Ask Buddhi';

      const target = (this.lastTriggerEl && document.contains(this.lastTriggerEl))
        ? this.lastTriggerEl
        : this.launcher;
      target.focus();
    }

    ask(promptText, triggerEl) {
      const clean = String(promptText || '').trim();
      this.open(triggerEl);
      if (!clean) return;
      if (this.isTyping) {
        window.setTimeout(() => this.submitUserMessage(clean), 200);
      } else {
        this.submitUserMessage(clean);
      }
    }

    handleResetTap() {
      if (this.resetBtn.getAttribute('data-confirm') !== 'true') {
        this.resetBtn.setAttribute('data-confirm', 'true');
        this.resetBtn.classList.add('is-confirm');
        this.resetBtn.textContent = 'Clear?';
        this.resetBtn.setAttribute('aria-label', 'Tap again to clear conversation');
        window.clearTimeout(this.resetConfirmTimer);
        this.resetConfirmTimer = window.setTimeout(() => this.clearResetConfirm(), 4000);
        return;
      }

      this.clearResetConfirm();
      if (typeof window.speechSynthesis !== 'undefined') {
        window.speechSynthesis.cancel();
      }
      try {
        sessionStorage.removeItem(SESSION_HISTORY_KEY);
        sessionStorage.removeItem(SESSION_CONTEXT_KEY);
      } catch (err) {
        // Ignore storage errors in restricted contexts
      }
      this.hasUserSentMessage = false;
      this.lastTopic = null;
      this.messagesEl.innerHTML = '';
      this.sendGreeting(true);
    }

    clearResetConfirm() {
      window.clearTimeout(this.resetConfirmTimer);
      this.resetBtn.removeAttribute('data-confirm');
      this.resetBtn.classList.remove('is-confirm');
      this.resetBtn.innerHTML = ICONS.reset;
      this.resetBtn.setAttribute('aria-label', 'Reset conversation');
    }

    playChime() {
      if (!this.soundEnabled) return;
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(587.33, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(783.99, ctx.currentTime + 0.11);
        gain.gain.setValueAtTime(0.05, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.24);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.25);
      } catch (err) {
        // Ignore autoplay or Web Audio restrictions
      }
    }

    toggleSpeech(text, btn) {
      if (!('speechSynthesis' in window)) return;
      if (this.speakingBtn === btn && window.speechSynthesis.speaking) {
        window.speechSynthesis.cancel();
        btn.classList.remove('is-speaking');
        this.speakingBtn = null;
        return;
      }
      window.speechSynthesis.cancel();
      if (this.speakingBtn) {
        this.speakingBtn.classList.remove('is-speaking');
      }
      const plain = String(text || '')
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
        .replace(/[*_`#>]/g, '');
      const utterance = new SpeechSynthesisUtterance(plain);
      utterance.lang = 'en-IN';
      utterance.rate = 0.98;
      utterance.onend = () => {
        btn.classList.remove('is-speaking');
        if (this.speakingBtn === btn) this.speakingBtn = null;
      };
      utterance.onerror = () => {
        btn.classList.remove('is-speaking');
        if (this.speakingBtn === btn) this.speakingBtn = null;
      };
      this.speakingBtn = btn;
      btn.classList.add('is-speaking');
      window.speechSynthesis.speak(utterance);
    }

    initSectionObserver() {
      if (!('IntersectionObserver' in window)) return;
      const observer = new IntersectionObserver((entries) => {
        if (this.hasUserSentMessage || this.isTyping) return;
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const chips = SECTION_CHIPS[entry.target.id];
          if (chips) {
            this.renderChips(chips);
            break;
          }
        }
      }, { threshold: 0.35 });

      Object.keys(SECTION_CHIPS).forEach((id) => {
        const el = document.getElementById(id);
        if (el) observer.observe(el);
      });
    }

    loadSession() {
      let messages = [];
      try {
        const rawHistory = sessionStorage.getItem(SESSION_HISTORY_KEY);
        if (rawHistory) {
          const parsed = JSON.parse(rawHistory);
          if (Array.isArray(parsed)) messages = parsed;
        }
        const rawContext = sessionStorage.getItem(SESSION_CONTEXT_KEY);
        if (rawContext) {
          const ctx = JSON.parse(rawContext);
          if (ctx && typeof ctx === 'object') {
            this.lastTopic = typeof ctx.lastTopic === 'string' ? ctx.lastTopic : null;
            this.hasUserSentMessage = Boolean(ctx.hasUserSentMessage);
          }
        }
      } catch (err) {
        messages = [];
      }

      if (messages.length === 0) {
        this.sendGreeting(false);
        return;
      }

      let lastChips = DEFAULT_CHIPS;
      for (const msg of messages) {
        if (!msg || typeof msg.text !== 'string') continue;
        this.renderMessage(msg.sender === 'user' ? 'user' : 'bot', msg.text, msg.meta || {}, msg.time);
        if (msg.sender === 'bot' && msg.meta && Array.isArray(msg.meta.chips) && msg.meta.chips.length > 0) {
          lastChips = msg.meta.chips;
        }
      }
      this.renderChips(lastChips);
      this.scrollToBottom();
    }

    persistMessage(sender, text, meta, timeIso) {
      try {
        const raw = sessionStorage.getItem(SESSION_HISTORY_KEY);
        const list = raw ? JSON.parse(raw) : [];
        const safeList = Array.isArray(list) ? list : [];
        safeList.push({ sender, text, meta, time: timeIso });
        // Keep session storage bounded
        const trimmed = safeList.slice(-60);
        sessionStorage.setItem(SESSION_HISTORY_KEY, JSON.stringify(trimmed));
        sessionStorage.setItem(SESSION_CONTEXT_KEY, JSON.stringify({
          lastTopic: this.lastTopic,
          hasUserSentMessage: this.hasUserSentMessage
        }));
      } catch (err) {
        // Ignore storage errors
      }
    }

    sendGreeting(persist) {
      const greeting = buildResponsePayload('greeting');
      const nowIso = new Date().toISOString();
      this.renderMessage('bot', greeting.reply, greeting, nowIso);
      this.renderChips(DEFAULT_CHIPS);
      if (persist) {
        this.persistMessage('bot', greeting.reply, greeting, nowIso);
      }
      this.scrollToBottom();
    }

    submitUserMessage(text) {
      const clean = String(text || '').trim();
      if (!clean || this.isTyping) return;

      this.hasUserSentMessage = true;
      const userTime = new Date().toISOString();
      this.renderMessage('user', clean, {}, userTime);
      this.persistMessage('user', clean, {}, userTime);
      this.scrollToBottom();

      const typingRow = this.appendTypingIndicator();
      this.isTyping = true;
      this.sendBtn.disabled = true;

      window.setTimeout(() => {
        typingRow.remove();
        const response = retrieveResponse(clean, { lastTopic: this.lastTopic });
        if (response.topic) {
          this.lastTopic = response.topic;
        }
        const botTime = new Date().toISOString();
        this.renderMessage('bot', response.reply, response, botTime);
        this.persistMessage('bot', response.reply, response, botTime);
        if (response.chips && response.chips.length > 0) {
          this.renderChips(response.chips);
        }
        this.isTyping = false;
        this.sendBtn.disabled = false;
        this.playChime();
        this.scrollToBottom();
      }, 360);
    }

    renderChips(chips) {
      if (!Array.isArray(chips) || chips.length === 0) return;
      this.suggestionsEl.innerHTML = '';
      for (const label of chips) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'buddhi-chip';
        btn.setAttribute('data-prompt', label);
        btn.textContent = label;
        this.suggestionsEl.appendChild(btn);
      }
    }

    formatTime(isoString) {
      const date = isoString ? new Date(isoString) : new Date();
      if (Number.isNaN(date.getTime())) return '';
      const hh = String(date.getHours()).padStart(2, '0');
      const mm = String(date.getMinutes()).padStart(2, '0');
      return `${hh}:${mm}`;
    }

    appendTypingIndicator() {
      const row = document.createElement('div');
      row.className = 'buddhi-msg-row is-bot';
      row.setAttribute('aria-label', 'Buddhi is typing');
      row.innerHTML = `
        ${this.monogramMarkup('buddhi-msg-avatar')}
        <div class="buddhi-typing">
          <span class="buddhi-typing-dot"></span>
          <span class="buddhi-typing-dot"></span>
          <span class="buddhi-typing-dot"></span>
        </div>
      `;
      this.messagesEl.appendChild(row);
      this.scrollToBottom();
      return row;
    }

    renderMessage(sender, text, meta = {}, timeIso) {
      const isBot = sender === 'bot';
      const row = document.createElement('div');
      row.className = `buddhi-msg-row ${isBot ? 'is-bot' : 'is-user'}`;

      const avatarHtml = isBot ? this.monogramMarkup('buddhi-msg-avatar') : '';
      const bubbleHtml = isBot
        ? formatMarkdown(text)
        : `<p>${escapeHtml(text)}</p>`;

      row.innerHTML = `
        ${avatarHtml}
        <div class="buddhi-msg-body">
          <div class="buddhi-msg-bubble">${bubbleHtml}</div>
          <div class="buddhi-msg-meta">
            <span class="buddhi-msg-time">${this.formatTime(timeIso)}</span>
          </div>
        </div>
      `;

      const bubble = row.querySelector('.buddhi-msg-bubble');
      const metaRow = row.querySelector('.buddhi-msg-meta');

      if (isBot && 'speechSynthesis' in window) {
        const listenBtn = document.createElement('button');
        listenBtn.type = 'button';
        listenBtn.className = 'buddhi-listen-btn';
        listenBtn.innerHTML = `${ICONS.listen}<span>Listen</span>`;
        listenBtn.addEventListener('click', () => this.toggleSpeech(text, listenBtn));
        metaRow.appendChild(listenBtn);
      }

      if (isBot) {
        if (meta.sectionId) {
          bubble.appendChild(this.createSectionLink(meta.sectionId, meta.sectionLabel));
        }
        if (meta.showBookingForm) {
          bubble.appendChild(this.createBookingCard(meta.prefillChallenge || ''));
        }
        if (meta.showCTA) {
          bubble.appendChild(this.createDirectActions());
        }
      }

      this.messagesEl.appendChild(row);
    }

    createSectionLink(sectionId, label) {
      const link = document.createElement('a');
      link.className = 'buddhi-section-link';
      link.href = `#${sectionId}`;
      link.innerHTML = `<span>${escapeHtml(label || 'Go to section')}</span>${ICONS.arrowUpRight}`;
      link.addEventListener('click', (e) => {
        const target = document.getElementById(sectionId);
        if (target) {
          e.preventDefault();
          const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
          if (window.innerWidth <= 520) {
            this.close();
          }
        }
      });
      return link;
    }

    createDirectActions() {
      const group = document.createElement('div');
      group.className = 'buddhi-cta-group';

      const wa = document.createElement('a');
      wa.className = 'buddhi-action-btn is-primary';
      wa.href = `${WHATSAPP_BASE}?text=${encodeURIComponent('Hello Deepak ji, I would like to discuss a business challenge.')}`;
      wa.target = '_blank';
      wa.rel = 'noopener noreferrer';
      wa.innerHTML = `${ICONS.message}<span>WhatsApp</span>`;

      const mail = document.createElement('a');
      mail.className = 'buddhi-action-btn';
      mail.href = `mailto:${EMAIL_ADDRESS}?subject=${encodeURIComponent('Inquiry via Buddhi')}`;
      mail.innerHTML = `${ICONS.mail}<span>Email</span>`;

      const cat = document.createElement('a');
      cat.className = 'buddhi-action-btn';
      cat.href = CATALOGUE_URL;
      cat.target = '_blank';
      cat.rel = 'noopener noreferrer';
      cat.innerHTML = `<span>Catalogue</span>${ICONS.arrowUpRight}`;

      group.appendChild(wa);
      group.appendChild(mail);
      group.appendChild(cat);
      return group;
    }

    createBookingCard(prefillChallenge) {
      const card = document.createElement('div');
      card.className = 'buddhi-booking-card';
      const uid = `b-${Math.random().toString(36).slice(2, 8)}`;

      card.innerHTML = `
        <div class="buddhi-booking-head">
          <h3 class="buddhi-booking-title">Book initial 1-on-1 session</h3>
          <p class="buddhi-booking-note">Fee: \u20B9501/- &middot; Sent directly to Deepak Jain\u2019s office</p>
        </div>
        <div class="buddhi-field-group">
          <label for="${uid}-name">Name</label>
          <input id="${uid}-name" type="text" class="buddhi-field-input" data-field="name" placeholder="Your full name" autocomplete="name" />
          <span class="buddhi-field-error" data-error="name" hidden></span>
        </div>
        <div class="buddhi-field-group">
          <label for="${uid}-challenge">Challenge</label>
          <input id="${uid}-challenge" type="text" class="buddhi-field-input" data-field="challenge" placeholder="e.g. Debt restructuring, brand funding, solar" />
          <span class="buddhi-field-error" data-error="challenge" hidden></span>
        </div>
        <div class="buddhi-field-group">
          <label for="${uid}-email">Email (optional)</label>
          <input id="${uid}-email" type="email" class="buddhi-field-input" data-field="email" placeholder="you@company.com" autocomplete="email" />
          <span class="buddhi-field-error" data-error="email" hidden></span>
        </div>
        <div class="buddhi-field-group">
          <label for="${uid}-phone">Phone or WhatsApp</label>
          <input id="${uid}-phone" type="tel" class="buddhi-field-input" data-field="phone" placeholder="+91 98765 43210" autocomplete="tel" />
          <span class="buddhi-field-error" data-error="phone" hidden></span>
        </div>
        <div class="buddhi-hp" aria-hidden="true">
          <input type="text" data-field="website" tabindex="-1" autocomplete="off" />
        </div>
        <button type="button" class="buddhi-booking-primary" data-action="whatsapp">
          ${ICONS.message}<span>Send on WhatsApp</span>
        </button>
        <div class="buddhi-booking-secondary-row">
          <button type="button" class="buddhi-action-btn" data-action="send-email">
            ${ICONS.mail}<span>Send email</span>
          </button>
          <button type="button" class="buddhi-action-btn" data-action="copy">
            ${ICONS.copy}<span>Copy message</span>
          </button>
        </div>
        <div class="buddhi-booking-feedback" data-feedback role="status" aria-live="polite" hidden></div>
      `;

      const nameInput = card.querySelector('[data-field="name"]');
      const challengeInput = card.querySelector('[data-field="challenge"]');
      const emailInput = card.querySelector('[data-field="email"]');
      const phoneInput = card.querySelector('[data-field="phone"]');
      const websiteInput = card.querySelector('[data-field="website"]');
      const nameErr = card.querySelector('[data-error="name"]');
      const challengeErr = card.querySelector('[data-error="challenge"]');
      const emailErr = card.querySelector('[data-error="email"]');
      const phoneErr = card.querySelector('[data-error="phone"]');
      const waBtn = card.querySelector('[data-action="whatsapp"]');
      const sendEmailBtn = card.querySelector('[data-action="send-email"]');
      const copyBtn = card.querySelector('[data-action="copy"]');
      const feedbackEl = card.querySelector('[data-feedback]');
      const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

      if (prefillChallenge) {
        challengeInput.value = prefillChallenge;
      }

      const buildDraft = () => {
        const name = nameInput.value.trim();
        const challenge = challengeInput.value.trim();
        const email = emailInput.value.trim();
        const phone = phoneInput.value.trim();
        const website = websiteInput ? websiteInput.value : '';
        const body = `Hello Deepak ji, I am ${name || '[Your Name]'}. My challenge: ${challenge || '[Your Challenge]'}.${email ? ` Email: ${email}.` : ''} Phone/WhatsApp: ${phone || '[Your Phone]'}. I would like to book the initial Rs 501/- 1-on-1 session.`;
        const subject = `Initial \u20B9501 Session Request${name ? ` - ${name}` : ''}`;
        const mailtoHref = `mailto:${EMAIL_ADDRESS}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
        return { name, challenge, email, phone, website, body, mailtoHref };
      };

      const clearFieldError = (input, errEl) => {
        input.classList.remove('is-error');
        input.removeAttribute('aria-invalid');
        errEl.hidden = true;
        errEl.textContent = '';
      };

      const setFieldError = (input, errEl, message) => {
        input.classList.add('is-error');
        input.setAttribute('aria-invalid', 'true');
        errEl.hidden = false;
        errEl.textContent = message;
      };

      const validate = () => {
        let valid = true;
        let firstInvalid = null;
        const { name, challenge, email, phone } = buildDraft();

        if (name.length < 2) {
          setFieldError(nameInput, nameErr, 'Enter your name.');
          valid = false;
          if (!firstInvalid) firstInvalid = nameInput;
        } else {
          clearFieldError(nameInput, nameErr);
        }

        if (challenge.length < 3) {
          setFieldError(challengeInput, challengeErr, 'Describe your challenge briefly.');
          valid = false;
          if (!firstInvalid) firstInvalid = challengeInput;
        } else {
          clearFieldError(challengeInput, challengeErr);
        }

        if (email && !emailRe.test(email)) {
          setFieldError(emailInput, emailErr, 'Enter a valid email address.');
          valid = false;
          if (!firstInvalid) firstInvalid = emailInput;
        } else {
          clearFieldError(emailInput, emailErr);
        }

        const digits = phone.replace(/\D/g, '');
        if (!phone) {
          setFieldError(phoneInput, phoneErr, 'Enter your phone or WhatsApp number.');
          valid = false;
          if (!firstInvalid) firstInvalid = phoneInput;
        } else if (digits.length < 7 || digits.length > 15) {
          setFieldError(phoneInput, phoneErr, 'Enter a valid phone number.');
          valid = false;
          if (!firstInvalid) firstInvalid = phoneInput;
        } else {
          clearFieldError(phoneInput, phoneErr);
        }

        if (firstInvalid) firstInvalid.focus();
        return valid;
      };

      const showFeedback = (kind, html) => {
        feedbackEl.className = `buddhi-booking-feedback is-${kind}`;
        feedbackEl.innerHTML = html;
        feedbackEl.hidden = false;
      };

      [
        [nameInput, nameErr],
        [challengeInput, challengeErr],
        [emailInput, emailErr],
        [phoneInput, phoneErr]
      ].forEach(([input, errEl]) => {
        input.addEventListener('input', () => {
          clearFieldError(input, errEl);
          if (!feedbackEl.hidden) feedbackEl.hidden = true;
        });
      });

      waBtn.addEventListener('click', () => {
        if (!validate()) return;
        const draft = buildDraft();
        const waUrl = `${WHATSAPP_BASE}?text=${encodeURIComponent(draft.body)}`;
        window.open(waUrl, '_blank', 'noopener,noreferrer');

        const confirm = document.createElement('div');
        confirm.className = 'buddhi-booking-confirm';
        confirm.innerHTML = `
          <div class="buddhi-booking-confirm-title">${ICONS.check}<span>Ready in WhatsApp</span></div>
          <p>Your inquiry for the \u20B9501/- session opened in a new tab. If it did not open, use the links below.</p>
          <div class="buddhi-booking-secondary-row">
            <a class="buddhi-action-btn is-primary" href="${escapeHtml(waUrl)}" target="_blank" rel="noopener noreferrer">${ICONS.message}<span>Open WhatsApp</span></a>
            <a class="buddhi-action-btn" href="${escapeHtml(draft.mailtoHref)}">${ICONS.mail}<span>Email</span></a>
          </div>
        `;
        card.innerHTML = '';
        card.appendChild(confirm);
        this.scrollToBottom();
      });

      const getChatSummary = () => {
        try {
          const raw = sessionStorage.getItem(SESSION_HISTORY_KEY);
          const list = raw ? JSON.parse(raw) : [];
          if (!Array.isArray(list) || !list.length) return '';
          return list
            .slice(-6)
            .map((item) => {
              const who = item.sender === 'user' ? 'Visitor' : 'Buddhi';
              const clean = String(item.text || '').replace(/\*\*/g, '').replace(/\s+/g, ' ').trim().slice(0, 260);
              return `${who}: ${clean}`;
            })
            .join('\n')
            .slice(0, 2000);
        } catch {
          return '';
        }
      };

      sendEmailBtn.addEventListener('click', async () => {
        if (!validate()) return;
        const draft = buildDraft();
        const waUrl = `${WHATSAPP_BASE}?text=${encodeURIComponent(draft.body)}`;
        feedbackEl.hidden = true;
        sendEmailBtn.disabled = true;
        waBtn.disabled = true;
        sendEmailBtn.innerHTML = '<span>Sending...</span>';

        try {
          const res = await fetch('/api/contact', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              name: draft.name,
              email: draft.email,
              phone: draft.phone,
              challenge: draft.challenge,
              website: draft.website,
              chatSummary: getChatSummary(),
              source: 'buddhi-chatbot'
            })
          });
          const payload = await res.json().catch(() => ({}));
          if (res.ok && payload.ok) {
            const refTag = payload.refCode ? ` (${escapeHtml(payload.refCode)})` : '';
            const title = payload.emailed ? 'Email sent' : 'Inquiry saved';
            const detail = payload.savedToCrm && payload.emailed
              ? `Saved to CRM and emailed to Deepak Jain\u2019s office${refTag}.`
              : payload.savedToCrm
                ? `Saved to Deepak Jain\u2019s inquiry log${refTag}.`
                : `Your inquiry for the \u20B9501/- session has been sent to Deepak Jain\u2019s office${refTag}.`;
            const confirm = document.createElement('div');
            confirm.className = 'buddhi-booking-confirm';
            confirm.innerHTML = `
              <div class="buddhi-booking-confirm-title">${ICONS.check}<span>${title}</span></div>
              <p>${detail}</p>
              <div class="buddhi-booking-secondary-row">
                <a class="buddhi-action-btn" href="${escapeHtml(waUrl)}" target="_blank" rel="noopener noreferrer">${ICONS.message}<span>Also message on WhatsApp</span></a>
              </div>
            `;
            card.innerHTML = '';
            card.appendChild(confirm);
            this.scrollToBottom();
            return;
          }
          showFeedback(
            'error',
            `Server email is unavailable right now. You can <a href="${escapeHtml(draft.mailtoHref)}">open your email app</a> or send on WhatsApp.`
          );
        } catch {
          showFeedback(
            'error',
            `Server email is not configured yet. You can <a href="${escapeHtml(draft.mailtoHref)}">open your email app</a> or send on WhatsApp.`
          );
        } finally {
          sendEmailBtn.disabled = false;
          waBtn.disabled = false;
          sendEmailBtn.innerHTML = `${ICONS.mail}<span>Send email</span>`;
        }
      });

      copyBtn.addEventListener('click', async () => {
        const draft = buildDraft();
        const ok = await copyText(draft.body);
        if (ok) {
          copyBtn.classList.add('is-copied');
          copyBtn.innerHTML = `${ICONS.check}<span>Copied</span>`;
          window.setTimeout(() => {
            copyBtn.classList.remove('is-copied');
            copyBtn.innerHTML = `${ICONS.copy}<span>Copy message</span>`;
          }, 2000);
        }
      });

      return card;
    }

    scrollToBottom() {
      this.messagesEl.scrollTop = this.messagesEl.scrollHeight;
    }
  }

  async function copyText(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (err) {
        // Fallback below
      }
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const copied = document.execCommand('copy');
      ta.remove();
      return copied;
    } catch (err) {
      return false;
    }
  }

  // Export engine for headless Node testing without affecting browser runtime
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      retrieveResponse,
      normalizeText,
      stemToken,
      levenshtein,
      formatMarkdown,
      KNOWLEDGE_BASE,
      DEFAULT_CHIPS,
      TRIAGE_CHIPS
    };
  }

  // Mount widget in browser
  if (typeof document !== 'undefined') {
    const start = () => new BuddhiChatbot();
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', start);
    } else {
      start();
    }
  }
})();
