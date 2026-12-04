import { ytThumb } from './officialCatalog.ts';
import type {
  CastingOpportunityRecord,
  ClientPartnerRecord,
  CompanyProfileSectionRecord,
  NewsArticleRecord,
  PortfolioCategorySlug,
  PortfolioProjectRecord,
  ServiceRecord,
  TalentProfileRecord,
  TeamMemberRecord,
} from '../types/index.ts';

export const CORPORATE_ASSETS = {
  heroCinema: '/src/assets/images/hero_cinema_production_1795603032475.jpg',
  filmDocumentary: '/src/assets/images/service_film_documentary_1795603033783.jpg',
  photographyStudio: '/src/assets/images/service_photography_studio_1795603034303.jpg',
  motionBranding: '/src/assets/images/service_motion_branding_1795603034357.jpg',
  btsDirectorSet: '/src/assets/images/bts_director_set_1795603035144.jpg',
  kigaliBackdrop: '/src/assets/images/kigali_broadcast_backdrop_1795425977301.jpg',
  studioControl: '/src/assets/images/studio_production_control_1795425978130.jpg',
};

export const PORTFOLIO_CATEGORIES: {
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

export const INITIAL_COMPANY_PROFILE: CompanyProfileSectionRecord[] = [
  {
    id: 'cp-overview',
    sectionKey: 'overview',
    title: 'ISOKO TV RWANDA LTD',
    subtitle: 'Stories. Creativity. Impact.',
    content:
      'ISOKO TV RWANDA LTD is a Kigali-based media production and creative communications company uniting broadcast storytelling, cinema production, photography, motion design, branding, and digital media strategy under one creative roof. Operating alongside our verified digital channel @ISOKOTVRW, we serve institutions, brands, cultural initiatives, and audiences across Rwanda and the diaspora.',
    metadata: {
      legalName: 'ISOKO TV RWANDA LTD',
      tagline: 'Stories. Creativity. Impact.',
      heroHeadline: 'WE CREATE STORIES THAT MATTER.',
      headquarters: 'Kigali, Rwanda',
      youtubeHandle: '@ISOKOTVRW',
    },
    sortOrder: 1,
    isPublished: true,
    updatedAt: '2026-11-25T00:00:00.000Z',
  },
  {
    id: 'cp-vision',
    sectionKey: 'vision',
    title: 'Our Vision',
    subtitle: 'Setting a lasting benchmark for African visual storytelling',
    content:
      'To be a leading East African media production and creative communications house recognized for authentic storytelling, disciplined craft, and visual work that informs, connects, and moves audiences globally.',
    sortOrder: 2,
    isPublished: true,
    updatedAt: '2026-11-25T00:00:00.000Z',
  },
  {
    id: 'cp-mission',
    sectionKey: 'mission',
    title: 'Our Mission',
    subtitle: 'Crafting purposeful narratives with cinema-grade precision',
    content:
      'We partner with organizations, institutions, creators, and communities to produce documentaries, commercial films, photography, motion graphics, brand systems, and digital campaigns built on editorial integrity and Rwandan creative talent.',
    sortOrder: 3,
    isPublished: true,
    updatedAt: '2026-11-25T00:00:00.000Z',
  },
  {
    id: 'cp-values',
    sectionKey: 'values',
    title: 'Core Values',
    subtitle: 'Principles guiding every frame and client engagement',
    content:
      'Editorial Authenticity · Visual Craft & Technical Discipline · Transparent Collaboration · Cultural Respect · Measurable Communication Clarity.',
    metadata: {
      items: [
        {
          name: 'Editorial Authenticity',
          detail: 'Truthful stories grounded in real voices, communities, and verified context.',
        },
        {
          name: 'Technical Discipline',
          detail: 'Cinema lighting, calibrated color grading, clean audio, and structured delivery.',
        },
        {
          name: 'Collaborative Accountability',
          detail: 'Clear pre-production planning, transparent milestones, and reliable turnarounds.',
        },
        {
          name: 'Creative Ownership',
          detail: 'Developing Rwandan filmmakers, photographers, designers, and on-screen talent.',
        },
      ],
    },
    sortOrder: 4,
    isPublished: true,
    updatedAt: '2026-11-25T00:00:00.000Z',
  },
  {
    id: 'cp-capabilities',
    sectionKey: 'capabilities',
    title: 'Production Capabilities',
    subtitle: 'End-to-end execution from concept brief to final master delivery',
    content:
      'Full-cycle creative development covering scripting, location scouting, casting, cinema camera & multi-cam production, location sound, aerial/gimbal capture, offline/online editing, color grading, 2D/3D motion graphics, studio photography, graphic identity, and digital distribution.',
    sortOrder: 5,
    isPublished: true,
    updatedAt: '2026-11-25T00:00:00.000Z',
  },
  {
    id: 'cp-approach',
    sectionKey: 'approach',
    title: 'Production Approach',
    subtitle: 'A structured four-stage creative workflow',
    content:
      '1. Discovery & Editorial Brief — aligning message, audience, and deliverables.\n2. Pre-Production & Casting — scripting, storyboards, talent selection, and scheduling.\n3. Principal Production — disciplined studio or on-location capture across Rwanda.\n4. Post-Production & Distribution — editing, sound mix, color, and multi-format release.',
    sortOrder: 6,
    isPublished: true,
    updatedAt: '2026-11-25T00:00:00.000Z',
  },
  {
    id: 'cp-history',
    sectionKey: 'history',
    title: 'Company History & Registration',
    subtitle: 'Placeholder section awaiting official corporate milestone records',
    content:
      'Placeholder Notice: Official corporate incorporation dates, broadcast registration numbers, and historical milestones of ISOKO TV RWANDA LTD will be published in this section once supplied by company leadership through the Admin Dashboard. Our verified digital channel @ISOKOTVRW remains active for original programming and documentary series.',
    metadata: {
      isPlaceholder: true,
    },
    sortOrder: 7,
    isPublished: true,
    updatedAt: '2026-11-25T00:00:00.000Z',
  },
];

export const INITIAL_SERVICES: ServiceRecord[] = [
  {
    id: 'srv-video-production',
    slug: 'video-production',
    title: 'Video Production',
    subtitle: 'Commercial, corporate, and broadcast-ready video storytelling',
    summary:
      'End-to-end corporate films, commercial spots, television features, and multi-camera event coverage delivered for broadcast and digital platforms.',
    description:
      'ISOKO TV RWANDA LTD manages the complete video production pipeline from creative treatment and scriptwriting to principal cinematography, multi-track audio mixing, and color finishing. Whether producing executive leadership films, institutional campaigns, or multi-camera event coverage in Kigali and across Rwanda, every project is structured around clarity of message and broadcast-standard finishing.',
    deliverables: [
      'Creative concept development & scriptwriting',
      'Commercial brand films & product launch spots',
      'Corporate profile & stakeholder communication videos',
      'Multi-camera live event & conference coverage',
      'Broadcast 4K finishing, color grading & sound design',
    ],
    categoryLabel: '01 · Core Production',
    heroImageUrl: CORPORATE_ASSETS.heroCinema,
    iconName: 'Video',
    sortOrder: 1,
    isFeatured: true,
    isPublished: true,
    createdAt: '2026-11-25T00:00:00.000Z',
  },
  {
    id: 'srv-photography',
    slug: 'photography',
    title: 'Photography',
    subtitle: 'Editorial, commercial, portrait, and documentary photography',
    summary:
      'Precision-lit studio portraits, corporate headshots, institutional field photography, and high-resolution event documentation.',
    description:
      'Our photography practice captures organizations, leaders, creative campaigns, and cultural stories with deliberate lighting and editorial discipline. We execute controlled studio sessions as well as field assignments across Rwanda, delivering print-ready and digital-ready curated galleries.',
    deliverables: [
      'Executive & corporate leadership portraits',
      'Commercial campaign & fashion lookbook shoots',
      'Institutional field & documentary photo essays',
      'Summit, launch & cultural event photography',
      'Color-calibrated retouching & curated digital archive',
    ],
    categoryLabel: '02 · Visual Still Craft',
    heroImageUrl: CORPORATE_ASSETS.photographyStudio,
    iconName: 'Camera',
    sortOrder: 2,
    isFeatured: true,
    isPublished: true,
    createdAt: '2026-11-25T00:00:00.000Z',
  },
  {
    id: 'srv-film-documentary',
    slug: 'film-documentary',
    title: 'Film and Documentary Production',
    subtitle: 'Long-form non-fiction, impact documentaries, and narrative cinema',
    summary:
      'Research-driven documentary filmmaking and original narrative cinema bringing human stories and social impact to screen.',
    description:
      'Building on our verified storytelling heritage, ISOKO TV RWANDA LTD produces independent documentaries, NGO and institutional impact films, and original narrative scripts. Our team oversees field research, ethical interviewing, location sound, archival integration, and festival-ready mastering.',
    deliverables: [
      'Editorial field research & interview direction',
      'Short & feature-length documentary production',
      'Original narrative drama & cultural programming',
      'Location sound recording & score supervision',
      'Subtitling (Kinyarwanda, English, French) & mastering',
    ],
    categoryLabel: '03 · Cinema & Non-Fiction',
    heroImageUrl: CORPORATE_ASSETS.filmDocumentary,
    iconName: 'Film',
    sortOrder: 3,
    isFeatured: true,
    isPublished: true,
    createdAt: '2026-11-25T00:00:00.000Z',
  },
  {
    id: 'srv-animation-motion',
    slug: 'animation-motion-graphics',
    title: 'Animation and Motion Graphics',
    subtitle: '2D/3D motion systems, broadcast packages, and explainer films',
    summary:
      'Dynamic title sequences, data-driven explainers, television lower-thirds packages, and brand motion identities.',
    description:
      'Motion graphics turn complex policy, financial, or product narratives into clear visual sequences. We design custom broadcast graphics packages, logo animations, kinetic typography, and 2D/3D explainer videos tailored to modern screens.',
    deliverables: [
      'Broadcast channel identity & lower-thirds toolkits',
      '2D & 3D explainer videos and visual storytelling',
      'Title sequences & documentary infographic overlays',
      'Logo motion marks & social reel templates',
      'Sound-synced kinetic typography packages',
    ],
    categoryLabel: '04 · Motion & Post',
    heroImageUrl: CORPORATE_ASSETS.motionBranding,
    iconName: 'Sparkles',
    sortOrder: 4,
    isFeatured: true,
    isPublished: true,
    createdAt: '2026-11-25T00:00:00.000Z',
  },
  {
    id: 'srv-graphic-branding',
    slug: 'graphic-design-branding',
    title: 'Graphic Design and Branding',
    subtitle: 'Visual identity systems, editorial publications, and campaign art direction',
    summary:
      'Comprehensive brand identity design, institutional report layouts, event key visuals, and digital design systems.',
    description:
      'We craft enduring visual identities for companies, programs, and cultural productions. From logotype architecture and typography standards to multi-page annual reports and exhibition signage, our design team ensures visual coherence across print and screen.',
    deliverables: [
      'Brand identity architecture & usage guidelines',
      'Annual reports, company profiles & editorial print design',
      'Campaign key visuals, posters & outdoor media assets',
      'Event stage graphics & institutional branding suites',
      'Digital pitch decks & presentation systems',
    ],
    categoryLabel: '05 · Identity & Print',
    heroImageUrl: CORPORATE_ASSETS.studioControl,
    iconName: 'Palette',
    sortOrder: 5,
    isFeatured: false,
    isPublished: true,
    createdAt: '2026-11-25T00:00:00.000Z',
  },
  {
    id: 'srv-digital-media',
    slug: 'digital-media-communication',
    title: 'Digital Media and Communication',
    subtitle: 'Multi-platform editorial strategy, channel growth, and campaign management',
    summary:
      'Audience-focused digital communication strategies, social storytelling calendars, YouTube channel architecture, and press campaigns.',
    description:
      'Great production deserves strategic distribution. Our digital media communication unit aligns visual content with audience behavior across YouTube, Instagram, TikTok, LinkedIn, and web platforms—helping institutions and brands reach audiences across Rwanda and the diaspora.',
    deliverables: [
      'Digital communication & campaign strategy',
      'YouTube channel optimization & serialized release planning',
      'Cross-platform short-form editorial adaptation',
      'Corporate PR storytelling & media distribution kits',
      'First-party campaign analytics & audience reporting',
    ],
    categoryLabel: '06 · Strategy & Reach',
    heroImageUrl: CORPORATE_ASSETS.kigaliBackdrop,
    iconName: 'Megaphone',
    sortOrder: 6,
    isFeatured: false,
    isPublished: true,
    createdAt: '2026-11-25T00:00:00.000Z',
  },
];

export const INITIAL_PORTFOLIO_PROJECTS: PortfolioProjectRecord[] = [
  {
    id: 'proj-isoko-v-mucunyi',
    slug: 'isoko-v-mucunyi-documentary-portrait',
    title: "Isoko V: Inside Mucunyi's Life Story",
    categorySlug: 'documentary-films',
    clientName: 'ISOKO TV RWANDA Original (@ISOKOTVRW)',
    summary:
      'Verified documentary feature from our Isoko V series exploring everyday resilience, humor, and real-life community moments.',
    description:
      'An intimate documentary visit filmed on location in Rwanda under the ISOKO V strand. Combining candid conversation with observational camera work, this verified production connects audiences directly with one of @ISOKOTVRW’s most recognizable storytellers.',
    credits: [
      { role: 'Production Company', name: 'ISOKO TV RWANDA LTD' },
      { role: 'Series Strand', name: 'ISOKO V' },
      { role: 'Distribution', name: 'Official Channel @ISOKOTVRW' },
    ],
    youtubeId: '4f6rX-SOAfs',
    coverImageUrl: ytThumb('4f6rX-SOAfs'),
    gallery: [ytThumb('4f6rX-SOAfs'), CORPORATE_ASSETS.filmDocumentary],
    productionDate: '2026-11-14',
    location: 'Rwanda',
    isPlaceholder: false,
    isFeatured: true,
    isPublished: true,
    createdAt: '2026-11-14T17:20:29.000Z',
  },
  {
    id: 'proj-isoko-interviews-manzere',
    slug: 'isoko-interviews-manzere-kampire-special',
    title: 'Long-Form Conversation: Manzere & Kampire Special',
    categorySlug: 'television-productions',
    clientName: 'ISOKO TV RWANDA Original (@ISOKOTVRW)',
    summary:
      'Verified studio-style interview bringing together cast personalities for unscripted conversation and cultural commentary.',
    description:
      'Part of our verified television and digital interview programming on @ISOKOTVRW, highlighting Rwandan comedy voices in long-form conversation.',
    credits: [
      { role: 'Production Company', name: 'ISOKO TV RWANDA LTD' },
      { role: 'Format', name: 'Studio / On-Location Interview' },
    ],
    youtubeId: 'SZF3De5mFDE',
    coverImageUrl: ytThumb('SZF3De5mFDE'),
    gallery: [ytThumb('SZF3De5mFDE'), CORPORATE_ASSETS.heroCinema],
    productionDate: '2026-11-20',
    location: 'Kigali, Rwanda',
    isPlaceholder: false,
    isFeatured: true,
    isPublished: true,
    createdAt: '2026-11-20T17:28:25.000Z',
  },
  {
    id: 'proj-isoko-comedy-series',
    slug: 'isoko-comedy-narrative-anthology',
    title: 'Isoko Comedy: Gasongo, Kampire & Manzere Anthology',
    categorySlug: 'creative-projects',
    clientName: 'ISOKO TV RWANDA Original (@ISOKOTVRW)',
    summary:
      'Verified narrative comedy series reflecting Rwandan family dynamics, neighborhood stories, and contemporary humor.',
    description:
      'One of ISOKO TV RWANDA’s flagship creative entertainment series, scripted and produced for multi-generational Rwandan audiences at home and abroad.',
    credits: [
      { role: 'Producer', name: 'ISOKO TV RWANDA LTD' },
      { role: 'Series', name: 'ISOKO COMEDY' },
    ],
    youtubeId: 'bHn-aiGAuJQ',
    coverImageUrl: ytThumb('bHn-aiGAuJQ'),
    gallery: [ytThumb('bHn-aiGAuJQ'), CORPORATE_ASSETS.btsDirectorSet],
    productionDate: '2026-10-30',
    location: 'Kigali, Rwanda',
    isPlaceholder: false,
    isFeatured: true,
    isPublished: true,
    createdAt: '2026-10-30T17:08:49.000Z',
  },
  {
    id: 'proj-placeholder-corporate',
    slug: 'sample-corporate-profile-showcase',
    title: 'Corporate Brand Documentary Template (Sample Placeholder)',
    categorySlug: 'corporate-videos',
    clientName: 'Awaiting Official Client Case Study',
    summary:
      'Sample showcase slot demonstrating how ISOKO TV RWANDA LTD presents corporate client films, credits, and production notes.',
    description:
      'Placeholder Production Note: This entry illustrates the structured case-study layout for corporate video clients. Replace or publish verified client work directly from the Admin Dashboard once approved client assets and release permissions are added.',
    credits: [
      { role: 'Production House', name: 'ISOKO TV RWANDA LTD' },
      { role: 'Status', name: 'Sample Showcase Placeholder' },
    ],
    coverImageUrl: CORPORATE_ASSETS.heroCinema,
    gallery: [CORPORATE_ASSETS.heroCinema, CORPORATE_ASSETS.studioControl],
    productionDate: 'Template',
    location: 'Kigali, Rwanda',
    isPlaceholder: true,
    isFeatured: true,
    isPublished: true,
    createdAt: '2026-11-10T09:00:00.000Z',
  },
  {
    id: 'proj-placeholder-photography',
    slug: 'sample-editorial-portrait-gallery',
    title: 'Studio & Editorial Portrait Showcase (Sample Placeholder)',
    categorySlug: 'photography',
    clientName: 'Awaiting Official Photography Commission',
    summary:
      'Sample gallery slot showcasing dark-studio portraiture and multi-frame editorial layouts available for client photography commissions.',
    description:
      'Placeholder Production Note: Upload verified studio photography galleries and commercial portrait sets through the Admin Media Library and Portfolio manager to replace this demonstration entry.',
    credits: [
      { role: 'Department', name: 'ISOKO Photography Unit' },
      { role: 'Status', name: 'Sample Showcase Placeholder' },
    ],
    coverImageUrl: CORPORATE_ASSETS.photographyStudio,
    gallery: [CORPORATE_ASSETS.photographyStudio, CORPORATE_ASSETS.btsDirectorSet],
    productionDate: 'Template',
    location: 'Kigali, Rwanda',
    isPlaceholder: true,
    isFeatured: false,
    isPublished: true,
    createdAt: '2026-11-08T09:00:00.000Z',
  },
  {
    id: 'proj-placeholder-institutional',
    slug: 'sample-institutional-impact-film',
    title: 'Institutional Impact & Field Report (Sample Placeholder)',
    categorySlug: 'institutional-productions',
    clientName: 'Awaiting Institutional Partner Release',
    summary:
      'Sample showcase entry demonstrating institutional documentary formatting for public agencies and NGO partners.',
    description:
      'Placeholder Production Note: Designed to present field impact films, bilingual subtitling notes, and stakeholder credits once authorized partner deliverables are uploaded in Admin.',
    credits: [
      { role: 'Unit', name: 'ISOKO Film & Documentary' },
      { role: 'Status', name: 'Sample Showcase Placeholder' },
    ],
    coverImageUrl: CORPORATE_ASSETS.filmDocumentary,
    gallery: [CORPORATE_ASSETS.filmDocumentary],
    productionDate: 'Template',
    location: 'Rwanda',
    isPlaceholder: true,
    isFeatured: false,
    isPublished: true,
    createdAt: '2026-11-05T09:00:00.000Z',
  },
  {
    id: 'proj-placeholder-event',
    slug: 'sample-live-event-coverage',
    title: 'Multi-Camera Summit & Event Coverage (Sample Placeholder)',
    categorySlug: 'event-coverage',
    clientName: 'Awaiting Event Highlight Reel',
    summary:
      'Sample event coverage showcase illustrating keynote multi-cam capture and same-day highlight editing capabilities.',
    description:
      'Placeholder Production Note: Ready for real conference recaps, award ceremonies, and cultural festival video reels uploaded by the ISOKO TV RWANDA LTD production desk.',
    credits: [
      { role: 'Unit', name: 'ISOKO Broadcast & Events' },
      { role: 'Status', name: 'Sample Showcase Placeholder' },
    ],
    coverImageUrl: CORPORATE_ASSETS.studioControl,
    gallery: [CORPORATE_ASSETS.studioControl, CORPORATE_ASSETS.kigaliBackdrop],
    productionDate: 'Template',
    location: 'Kigali, Rwanda',
    isPlaceholder: true,
    isFeatured: false,
    isPublished: true,
    createdAt: '2026-11-02T09:00:00.000Z',
  },
  {
    id: 'proj-placeholder-campaign',
    slug: 'sample-promotional-motion-campaign',
    title: 'Promotional Launch & Motion Package (Sample Placeholder)',
    categorySlug: 'promotional-campaigns',
    clientName: 'Awaiting Commercial Campaign Upload',
    summary:
      'Sample showcase entry for commercial launch spots, social cutdowns, and motion graphic broadcast identities.',
    description:
      'Placeholder Production Note: Ready for official brand launch films, motion design reels, and integrated digital campaign case studies managed through Admin.',
    credits: [
      { role: 'Unit', name: 'ISOKO Motion & Branding' },
      { role: 'Status', name: 'Sample Showcase Placeholder' },
    ],
    coverImageUrl: CORPORATE_ASSETS.motionBranding,
    gallery: [CORPORATE_ASSETS.motionBranding],
    productionDate: 'Template',
    location: 'Kigali, Rwanda',
    isPlaceholder: true,
    isFeatured: false,
    isPublished: true,
    createdAt: '2026-11-01T09:00:00.000Z',
  },
];

export const INITIAL_NEWS_ARTICLES: NewsArticleRecord[] = [
  {
    id: 'news-platform-expansion',
    slug: 'isoko-tv-rwanda-ltd-expands-full-service-media-production',
    title: 'ISOKO TV RWANDA LTD Unveils Integrated Corporate & Creative Production Platform',
    excerpt:
      'Connecting our verified @ISOKOTVRW storytelling channel with full-scale video production, photography, film, motion graphics, and talent casting.',
    content:
      'ISOKO TV RWANDA LTD announces an expanded digital home bringing together our verified @ISOKOTVRW broadcast programming and our commercial media production services.\n\nClients, institutions, and brands can now explore all six core creative disciplines, browse portfolio work across eight production categories, submit tailored project briefs, and connect with emerging Rwandan creative talent through our dedicated casting and newsroom portals.\n\nOur editorial team continues to publish verified entertainment, interviews, and documentary programming on @ISOKOTVRW while opening structured channels for commercial and institutional partnerships.',
    category: 'Company Updates',
    tags: ['ISOKO TV RWANDA LTD', 'Production', 'Kigali'],
    articleType: 'news',
    coverImageUrl: CORPORATE_ASSETS.heroCinema,
    gallery: [CORPORATE_ASSETS.heroCinema, CORPORATE_ASSETS.studioControl],
    authorName: 'ISOKO Editorial Desk',
    authorRole: 'Corporate Communications',
    isPlaceholder: false,
    isFeatured: true,
    status: 'published',
    publishedAt: '2026-11-22T09:00:00.000Z',
  },
  {
    id: 'news-isoko-v-editorial',
    slug: 'documentary-storytelling-behind-isoko-v-field-features',
    title: 'How Observational Storytelling Shapes Our Documentary & Life-Story Features',
    excerpt:
      'Editorial notes on pairing respectful conversation with natural-light location cinematography across Rwanda.',
    content:
      'Authentic documentary filmmaking begins with listening. Across our verified @ISOKOTVRW features—such as the ISOKO V portrait series—our crew prioritizes natural pacing, unscripted dialogue in Kinyarwanda, and intimate framing that respects the subject and community.\n\nThese same documentary standards inform our corporate and institutional film commissions, ensuring organizations communicate human impact clearly without artificial staging.',
    category: 'Editorial & Craft',
    tags: ['Documentary', 'ISOKO V', 'Storytelling'],
    articleType: 'news',
    coverImageUrl: CORPORATE_ASSETS.filmDocumentary,
    gallery: [CORPORATE_ASSETS.filmDocumentary],
    authorName: 'ISOKO Documentary Unit',
    authorRole: 'Production Desk',
    isPlaceholder: true,
    isFeatured: false,
    status: 'published',
    publishedAt: '2026-11-15T10:30:00.000Z',
  },
  {
    id: 'bts-on-set-lighting',
    slug: 'behind-the-scenes-lighting-and-sound-preparation-on-location',
    title: 'Behind the Scenes: Location Lighting, Sound Capture & Pre-Shoot Discipline',
    excerpt:
      'Inside our crew workflow for preparing multi-camera interview and narrative sets (sample BTS feature ready for production photos).',
    content:
      'Placeholder Production Journal: Every clean frame depends on disciplined preparation before the camera rolls. This Behind-the-Scenes template highlights how our gaffers, boom operators, and camera assistants align practical lighting, sound isolation, and lens blocking.\n\nStudio administrators can publish real set diaries, production stills, and crew notes from active shoots directly in the Newsroom Admin module.',
    category: 'Set Diaries',
    tags: ['Behind the Scenes', 'Cinematography', 'Sound'],
    articleType: 'behind_the_scenes',
    coverImageUrl: CORPORATE_ASSETS.btsDirectorSet,
    gallery: [CORPORATE_ASSETS.btsDirectorSet, CORPORATE_ASSETS.filmDocumentary],
    authorName: 'ISOKO Production Crew',
    authorRole: 'Field Unit',
    isPlaceholder: true,
    isFeatured: true,
    status: 'published',
    publishedAt: '2026-11-18T14:00:00.000Z',
  },
  {
    id: 'bts-post-grading-suite',
    slug: 'behind-the-scenes-color-grading-and-motion-finishing',
    title: 'Behind the Scenes: Inside Color Grading & Motion Graphics Finishing',
    excerpt:
      'A closer look at how calibrated reference workflows unify film tone, broadcast graphics, and final sound delivery.',
    content:
      'Placeholder Production Journal: Post-production is where visual tone and editorial pacing lock into place. From calibrated color pipelines to clean broadcast lower-thirds and bilingual subtitles, our finishing suite prepares deliverables tailored for cinema screens, television broadcast, and digital feeds.',
    category: 'Post-Production',
    tags: ['Color Grading', 'Motion Graphics', 'Post-Production'],
    articleType: 'behind_the_scenes',
    coverImageUrl: CORPORATE_ASSETS.motionBranding,
    gallery: [CORPORATE_ASSETS.motionBranding, CORPORATE_ASSETS.studioControl],
    authorName: 'ISOKO Post Studio',
    authorRole: 'Finishing & Motion',
    isPlaceholder: true,
    isFeatured: false,
    status: 'published',
    publishedAt: '2026-11-12T11:00:00.000Z',
  },
];

export const INITIAL_CASTING_OPPORTUNITIES: CastingOpportunityRecord[] = [
  {
    id: 'cast-opp-actors-roster',
    slug: 'kinyarwanda-drama-and-comedy-actors-roster',
    title: 'Actors & On-Screen Performers (General Roster Call)',
    roleType: 'actor',
    category: 'Television & Narrative Film',
    location: 'Kigali, Rwanda',
    deadline: 'Rolling Submissions',
    description:
      'Open roster registration for experienced and emerging Rwandan actors fluent in Kinyarwanda (with English or French as an asset) for upcoming narrative series, comedy productions, and commercial spots.',
    requirements: [
      'Fluent Kinyarwanda delivery; English or French beneficial',
      'Recent headshot or performance reel link / CV',
      'Availability for Kigali studio & on-location shooting days',
    ],
    compensationInfo: 'Project-based talent contract (rates shared at shortlist stage)',
    isPlaceholder: true,
    isFeatured: true,
    status: 'open',
    createdAt: '2026-11-20T08:00:00.000Z',
  },
  {
    id: 'cast-opp-photographers-cinematographers',
    slug: 'freelance-photographers-and-camera-operators-kigali',
    title: 'Freelance Photographers & Cinematographers Network',
    roleType: 'photographer',
    category: 'Production Crew & Stills',
    location: 'Kigali & Nationwide, Rwanda',
    deadline: 'Rolling Submissions',
    description:
      'ISOKO TV RWANDA LTD welcomes applications from skilled editorial photographers, camera operators, drone pilots, and gaffers interested in collaborating on commercial, institutional, and event productions.',
    requirements: [
      'Portfolio link or PDF showing recent photography or cinematography work',
      'Familiarity with studio lighting or cinema camera workflows',
      'Reliable scheduling across Kigali and upcountry assignments',
    ],
    compensationInfo: 'Day-rate / project engagement based on scope',
    isPlaceholder: true,
    isFeatured: true,
    status: 'open',
    createdAt: '2026-11-19T08:00:00.000Z',
  },
  {
    id: 'cast-opp-commercial-models',
    slug: 'commercial-campaign-models-editorial-roster',
    title: 'Commercial & Editorial Campaign Models',
    roleType: 'model',
    category: 'Promotional Campaigns & Photography',
    location: 'Kigali, Rwanda',
    deadline: 'Rolling Submissions',
    description:
      'Roster call for expressive studio and lifestyle models for corporate, brand, and photography campaigns produced by ISOKO TV RWANDA LTD.',
    requirements: [
      'Natural on-camera presence for still and motion shoots',
      'Submit portfolio link or uploaded lookbook / CV',
    ],
    compensationInfo: 'Per-campaign licensing & shoot fee',
    isPlaceholder: true,
    isFeatured: false,
    status: 'open',
    createdAt: '2026-11-17T08:00:00.000Z',
  },
];

export const INITIAL_TALENT_PROFILES: TalentProfileRecord[] = [
  {
    id: 'tal-placeholder-actor',
    fullName: 'Featured Actor Slot (Sample Showcase Placeholder)',
    location: 'Kigali, Rwanda',
    specialty: 'actor',
    bio: 'Placeholder talent showcase entry demonstrating how approved actors appear in the public ISOKO TV RWANDA LTD talent directory once verified by administrators.',
    skills: ['Kinyarwanda Drama', 'Comedy Timing', 'Voiceover'],
    avatarUrl: CORPORATE_ASSETS.btsDirectorSet,
    status: 'approved',
    isPublicShowcase: true,
    isPlaceholder: true,
    createdAt: '2026-11-15T08:00:00.000Z',
  },
  {
    id: 'tal-placeholder-photographer',
    fullName: 'Featured Photographer Slot (Sample Showcase Placeholder)',
    location: 'Kigali, Rwanda',
    specialty: 'photographer',
    bio: 'Placeholder creative crew directory card showing approved photographers and cinematographers. Real applicant CVs, phone numbers, and emails remain strictly private.',
    skills: ['Editorial Portraits', 'Studio Lighting', 'Documentary Stills'],
    avatarUrl: CORPORATE_ASSETS.photographyStudio,
    status: 'approved',
    isPublicShowcase: true,
    isPlaceholder: true,
    createdAt: '2026-11-14T08:00:00.000Z',
  },
  {
    id: 'tal-placeholder-filmmaker',
    fullName: 'Featured Filmmaker Slot (Sample Showcase Placeholder)',
    location: 'Kigali, Rwanda',
    specialty: 'filmmaker',
    bio: 'Placeholder profile for directors, cinematographers, and editors approved for public directory display.',
    skills: ['Cinematography', 'Documentary Directing', 'Color Grading'],
    avatarUrl: CORPORATE_ASSETS.heroCinema,
    status: 'approved',
    isPublicShowcase: true,
    isPlaceholder: true,
    createdAt: '2026-11-13T08:00:00.000Z',
  },
];

export const INITIAL_TEAM_MEMBERS: TeamMemberRecord[] = [
  {
    id: 'team-placeholder-1',
    name: 'Executive Producer & Managing Director (Placeholder)',
    roleTitle: 'Company Leadership Profile Slot',
    department: 'Executive & Strategy',
    bio: 'Placeholder profile awaiting official name, portrait, and biography from ISOKO TV RWANDA LTD management in the Admin Dashboard.',
    photoUrl: CORPORATE_ASSETS.heroCinema,
    sortOrder: 1,
    isPlaceholder: true,
    isPublished: true,
    createdAt: '2026-11-01T00:00:00.000Z',
  },
  {
    id: 'team-placeholder-2',
    name: 'Head of Film & Production (Placeholder)',
    roleTitle: 'Creative Direction Profile Slot',
    department: 'Video, Film & Photography',
    bio: 'Placeholder profile ready to display the production lead once official team credentials are published.',
    photoUrl: CORPORATE_ASSETS.filmDocumentary,
    sortOrder: 2,
    isPlaceholder: true,
    isPublished: true,
    createdAt: '2026-11-01T00:00:00.000Z',
  },
  {
    id: 'team-placeholder-3',
    name: 'Head of Motion, Design & Digital Media (Placeholder)',
    roleTitle: 'Post-Production & Communications Slot',
    department: 'Design, Motion & Digital',
    bio: 'Placeholder profile ready to showcase design and digital strategy leadership.',
    photoUrl: CORPORATE_ASSETS.motionBranding,
    sortOrder: 3,
    isPlaceholder: true,
    isPublished: true,
    createdAt: '2026-11-01T00:00:00.000Z',
  },
];

export const INITIAL_CLIENTS_PARTNERS: ClientPartnerRecord[] = [
  {
    id: 'client-placeholder-1',
    name: 'Public & Institutional Partners (Placeholder Slot)',
    sector: 'Institutions & NGOs',
    description:
      'Placeholder partner slot awaiting authorized institutional client names and approved logos via the Admin Clients & Partners module.',
    sortOrder: 1,
    isPlaceholder: true,
    isPublished: true,
    createdAt: '2026-11-01T00:00:00.000Z',
  },
  {
    id: 'client-placeholder-2',
    name: 'Corporate & Enterprise Clients (Placeholder Slot)',
    sector: 'Private Sector & Brands',
    description:
      'Placeholder partner slot prepared for verified commercial brand clients and case study attributions.',
    sortOrder: 2,
    isPlaceholder: true,
    isPublished: true,
    createdAt: '2026-11-01T00:00:00.000Z',
  },
  {
    id: 'client-placeholder-3',
    name: 'Broadcast & Cultural Collaborators (Placeholder Slot)',
    sector: 'Media & Arts',
    description:
      'Placeholder partner slot ready for festivals, creative networks, and media distribution partners.',
    sortOrder: 3,
    isPlaceholder: true,
    isPublished: true,
    createdAt: '2026-11-01T00:00:00.000Z',
  },
];
