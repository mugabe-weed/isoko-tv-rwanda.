import type { PortfolioCategorySlug } from '../types';

export const CORPORATE_MEDIA = {
  heroCinema: '/src/assets/images/hero_cinema_production_1795603032475.jpg',
  filmDocumentary: '/src/assets/images/service_film_documentary_1795603033783.jpg',
  photographyStudio: '/src/assets/images/service_photography_studio_1795603034303.jpg',
  motionBranding: '/src/assets/images/service_motion_branding_1795603034357.jpg',
  btsDirectorSet: '/src/assets/images/bts_director_set_1795603035144.jpg',
  kigaliBackdrop: '/src/assets/images/kigali_broadcast_backdrop_1795425977301.jpg',
  studioControl: '/src/assets/images/studio_production_control_1795425978130.jpg',
};

export const PORTFOLIO_CATEGORY_META: {
  slug: PortfolioCategorySlug;
  label: string;
  description: string;
}[] = [
  {
    slug: 'documentary-films',
    label: 'Documentary Films',
    description: 'Long-form and short-form non-fiction storytelling rooted in Rwanda.',
  },
  {
    slug: 'corporate-videos',
    label: 'Corporate Videos',
    description: 'Executive profiles, company stories, and enterprise communications.',
  },
  {
    slug: 'institutional-productions',
    label: 'Institutional Productions',
    description: 'Public-interest films, development impact reports, and civic broadcasts.',
  },
  {
    slug: 'television-productions',
    label: 'Television Productions',
    description: 'Original broadcast episodes, interviews, and serialized digital television.',
  },
  {
    slug: 'event-coverage',
    label: 'Event Coverage',
    description: 'Multi-camera live capture, summit recaps, and cultural event documentation.',
  },
  {
    slug: 'photography',
    label: 'Photography',
    description: 'Editorial, commercial, corporate portrait, and documentary still photography.',
  },
  {
    slug: 'promotional-campaigns',
    label: 'Promotional Campaigns',
    description: 'Integrated commercial video spots and multi-channel launch assets.',
  },
  {
    slug: 'creative-projects',
    label: 'Creative Projects',
    description: 'Comedy, culture, animation, and original Rwandan narrative productions.',
  },
];

export const SPECIALTY_LABELS: Record<string, string> = {
  actor: 'Actor / Performer',
  model: 'Commercial / Editorial Model',
  photographer: 'Photographer',
  filmmaker: 'Filmmaker / Cinematographer',
  editor: 'Video Editor / Colorist',
  animator: 'Animator / Motion Designer',
  voice_talent: 'Voice Talent',
  crew: 'Production Crew',
};

export interface ServiceEditorialDetail {
  portfolioCategories: PortfolioCategorySlug[];
  approachSteps: { step: string; title: string; description: string }[];
  faqs: { question: string; answer: string }[];
}

export const SERVICE_EDITORIAL_DETAILS: Record<string, ServiceEditorialDetail> = {
  'video-production': {
    portfolioCategories: ['corporate-videos', 'institutional-productions', 'event-coverage', 'television-productions'],
    approachSteps: [
      {
        step: '01',
        title: 'Creative Discovery & Briefing',
        description: 'We align on audience, core messaging, filming locations, language versions, and distribution channels before scripting.',
      },
      {
        step: '02',
        title: 'Pre-Production & Scheduling',
        description: 'Location scouting across Kigali and provinces, storyboarding, talent & crew coordination, and detailed shoot call sheets.',
      },
      {
        step: '03',
        title: 'Cinema Production Capture',
        description: 'Multi-camera 4K capture, professional lighting packages, stabilized motion, and broadcast-grade dual-system audio.',
      },
      {
        step: '04',
        title: 'Editorial Cut, Color & Delivery',
        description: 'Structured narrative assembly, DaVinci Resolve color grading, sound mixing, subtitles (EN/RW/FR), and platform masters.',
      },
    ],
    faqs: [
      {
        question: 'How far in advance should we book video production in Kigali or upcountry?',
        answer: 'For standard corporate or institutional shoots, 1–3 weeks allows thorough pre-production and location permits. Urgent event coverage can be mobilized faster subject to crew availability.',
      },
      {
        question: 'Can you deliver multilingual versions in Kinyarwanda, English, and French?',
        answer: 'Yes. We regularly master primary edits with translated subtitles, localized graphics, and separate voiceover tracks across EN, RW, and FR.',
      },
      {
        question: 'Do you handle scriptwriting and interview preparation?',
        answer: 'Our producers draft treatments, interview question frameworks, and teleprompter or voiceover scripts tailored to your leadership and beneficiaries.',
      },
    ],
  },
  photography: {
    portfolioCategories: ['photography', 'event-coverage', 'corporate-videos'],
    approachSteps: [
      {
        step: '01',
        title: 'Visual Brief & Shot List',
        description: 'We define tone, framing references, wardrobe or set styling notes, and a prioritized shot list for every location.',
      },
      {
        step: '02',
        title: 'Lighting & Set Direction',
        description: 'Controlled studio strobes or balanced natural-light modifiers tailored for executives, products, architecture, or live summits.',
      },
      {
        step: '03',
        title: 'Tethered & Documentary Capture',
        description: 'High-resolution capture with live frame review for portraits and commercial shoots, or unobtrusive coverage for live events.',
      },
      {
        step: '04',
        title: 'Curation, Retouching & Licensing',
        description: 'Color-calibrated editorial grading, skin-natural retouching, print-ready TIFF/JPEG exports, and web-optimized galleries.',
      },
    ],
    faqs: [
      {
        question: 'How quickly do we receive edited photographs after an event or portrait session?',
        answer: 'We can deliver an express press selection within 24 hours for conferences and launches, with the full curated gallery delivered within 3–5 working days.',
      },
      {
        question: 'Can ISOKO TV set up a mobile portrait studio at our office or summit venue?',
        answer: 'Yes. Our photography team brings portable backdrops, studio lighting, and tethered preview screens directly to your premises.',
      },
      {
        question: 'What file formats and usage rights are included?',
        answer: 'Clients receive full high-resolution print files alongside compressed web/social crops, licensed for your organisation’s editorial, corporate, and digital communications.',
      },
    ],
  },
  'film-documentary': {
    portfolioCategories: ['documentary-films', 'institutional-productions', 'creative-projects'],
    approachSteps: [
      {
        step: '01',
        title: 'Research & Narrative Treatment',
        description: 'Field research, ethical contributor consent, archival scouting, and thematic treatment development anchored in authentic voices.',
      },
      {
        step: '02',
        title: 'Casting, Locations & Pre-Production',
        description: 'Crew assembly, permit coordination across Rwanda, production scheduling, and visual lookbook design.',
      },
      {
        step: '03',
        title: 'Principal Cinematography & Field Sound',
        description: 'Intimate documentary lensing, narrative camera movement, and clean location sound recording in Kinyarwanda, English, or French.',
      },
      {
        step: '04',
        title: 'Long-Form Edit, Score & Mastering',
        description: 'Paper edits, rough/fine assembly reviews, original music or licensed scoring, theatrical color grading, and DCP/broadcast delivery.',
      },
    ],
    faqs: [
      {
        question: 'Can we hire ISOKO TV for a specific phase like post-production or cinematography only?',
        answer: 'Yes. In the inquiry form below, you can select exactly which production phases you require—from end-to-end filmmaking to editing, sound, or field crew support.',
      },
      {
        question: 'How do you manage informed consent and sensitive community storytelling?',
        answer: 'Our documentary producers follow strict ethical storytelling protocols, briefing contributors clearly in their preferred language and securing signed appearance releases.',
      },
      {
        question: 'What is a typical timeline for a 10–30 minute documentary?',
        answer: 'Most short-to-mid-length documentaries span 4–8 weeks from research and field filming through final color, mix, and multilingual subtitling.',
      },
    ],
  },
  'animation-motion-graphics': {
    portfolioCategories: ['promotional-campaigns', 'creative-projects', 'television-productions'],
    approachSteps: [
      {
        step: '01',
        title: 'Script & Concept Simplification',
        description: 'Distilling complex policy, technical, or brand ideas into clear visual metaphors and timed voiceover scripts.',
      },
      {
        step: '02',
        title: 'Style Frames & Storyboarding',
        description: 'Custom illustration panels matching your typography and palette so you approve the exact visual direction before animation begins.',
      },
      {
        step: '03',
        title: '2D Animation & Motion Compositing',
        description: 'Fluid keyframe animation, kinetic typography, data visualization, broadcast lower-thirds, and logo reveals.',
      },
      {
        step: '04',
        title: 'Sound Design, Voiceover & Multi-Aspect Masters',
        description: 'Studio voiceover sync, subtle SFX design, and exports formatted for 16:9 broadcast, 9:16 social reels, and web embeds.',
      },
    ],
    faqs: [
      {
        question: 'Do you provide voiceover recording alongside animation?',
        answer: 'Yes. We cast and record studio voice talent in English, Kinyarwanda, and French, and deliver clean narration synced to every motion scene.',
      },
      {
        question: 'Can you animate using our existing brand guidelines and vector assets?',
        answer: 'Absolutely. You can attach your brand book, vector logos, or reference slides directly in the HIRE ISOKO TV form below.',
      },
      {
        question: 'How many revision rounds are included?',
        answer: 'Every motion project includes structured checkpoints at script, storyboard/style frames, and animation preview so revisions stay smooth and predictable.',
      },
    ],
  },
  'graphic-design-branding': {
    portfolioCategories: ['promotional-campaigns', 'creative-projects', 'corporate-videos'],
    approachSteps: [
      {
        step: '01',
        title: 'Brand Audit & Positioning',
        description: 'Reviewing your organisation’s mission, audience expectations, competitive landscape, and visual heritage.',
      },
      {
        step: '02',
        title: 'Identity Exploration & Concept Routes',
        description: 'Developing cohesive typography, color systems, logomarks, and graphic motifs grounded in real-world applications.',
      },
      {
        step: '03',
        title: 'System Refinement & Guidelines',
        description: 'Stress-testing across print, digital, broadcast, and signage, culminating in an actionable brand guidelines manual.',
      },
      {
        step: '04',
        title: 'Production Artwork & Templates',
        description: 'Print-ready PDFs, editable social media templates, event branding kits, and packaged vector source files.',
      },
    ],
    faqs: [
      {
        question: 'What deliverables come with a full brand identity project?',
        answer: 'Primary and secondary logo lockups, color and typography specifications, brand usage guidelines, stationery, and ready-to-use digital/social templates.',
      },
      {
        question: 'Can you refresh an existing logo or design campaign materials for an upcoming conference?',
        answer: 'Yes—whether you need a ground-up identity, a thoughtful brand evolution, or summit banners, programs, and publication layouts, we tailor the scope to your deadline.',
      },
      {
        question: 'Will we receive editable source files upon completion?',
        answer: 'Yes. Final handover includes organized vector source files (AI/SVG/EPS), print PDFs, and web-ready PNG exports.',
      },
    ],
  },
  'digital-media-communication': {
    portfolioCategories: ['promotional-campaigns', 'television-productions', 'event-coverage'],
    approachSteps: [
      {
        step: '01',
        title: 'Audience & Channel Audit',
        description: 'Evaluating your current digital presence, content cadence, messaging clarity, and regional audience behavior.',
      },
      {
        step: '02',
        title: 'Editorial Calendar & Campaign Architecture',
        description: 'Structuring thematic content pillars, launch milestones, and platform-native formats across YouTube, Instagram, X, LinkedIn, and TikTok.',
      },
      {
        step: '03',
        title: 'Visual Content & Copy Production',
        description: 'Coordinating short-form reels, carousels, press announcements, and community conversation prompts aligned to your brand voice.',
      },
      {
        step: '04',
        title: 'Distribution, Optimization & Reporting',
        description: 'Scheduled rollout, thumbnail/hook optimization, audience engagement monitoring, and transparent performance summaries.',
      },
    ],
    faqs: [
      {
        question: 'Does digital communication include content creation as well as strategy?',
        answer: 'Yes. Our studio uniquely pairs communications strategy with in-house video, photography, design, and motion teams under one roof.',
      },
      {
        question: 'Can ISOKO TV help grow and structure an institutional YouTube or social channel?',
        answer: 'We advise on channel architecture, playlist programming, episodic formats, metadata optimization, and consistent editorial publishing workflows.',
      },
      {
        question: 'Do you work on both short-term campaign launches and multi-month retainers?',
        answer: 'Yes—both focused launch campaigns (such as summits, reports, or product rollouts) and ongoing monthly communications retainers are available.',
      },
    ],
  },
};

export function getServiceEditorialDetails(slug: string): ServiceEditorialDetail {
  return (
    SERVICE_EDITORIAL_DETAILS[slug] ?? {
      portfolioCategories: ['corporate-videos', 'documentary-films', 'promotional-campaigns'],
      approachSteps: [
        {
          step: '01',
          title: 'Briefing & Discovery',
          description: 'Clarifying your goals, audience, timeline, and required visual deliverables.',
        },
        {
          step: '02',
          title: 'Creative Planning',
          description: 'Structuring scripts, schedules, crew, and aesthetic direction.',
        },
        {
          step: '03',
          title: 'Production Execution',
          description: 'Disciplined capture and design led by experienced studio specialists.',
        },
        {
          step: '04',
          title: 'Review & Final Handover',
          description: 'Structured review cycles and broadcast-grade multi-platform mastering.',
        },
      ],
      faqs: [
        {
          question: 'How soon can ISOKO TV respond to a project inquiry?',
          answer: 'Our producers review every submission and respond within 1–2 business days with clarifying questions or scoping options.',
        },
        {
          question: 'Do you serve organisations outside Kigali?',
          answer: 'Yes, our crews regularly produce across all provinces of Rwanda and support regional East African assignments.',
        },
      ],
    }
  );
}

