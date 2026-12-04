import { getServiceEditorialDetails, PORTFOLIO_CATEGORY_META, SPECIALTY_LABELS, type ServiceEditorialDetail } from '../data/corporateDefaults';
import type {
  CompanyProfileSection,
  CorporateService,
  Language,
  PortfolioCategorySlug,
  SiteSettings,
} from '../types';

const DEFAULT_HERO_HEADLINE = 'WE CREATE STORIES THAT MATTER.';
const DEFAULT_TAGLINE = 'Stories. Creativity. Impact.';
const DEFAULT_HERO_SUBTITLE =
  'A Rwandan media production and creative communications studio delivering commercial video, photography, documentary cinema, animation, brand design, and digital storytelling.';

export function getLocalizedHeroStrings(
  publicSettings: SiteSettings,
  fallback: { tagline: string; heroHeadline: string; heroSubtitle: string }
): { tagline: string; heroHeadline: string; heroSubtitle: string } {
  const rawTagline = (publicSettings.tagline || '').trim();
  const rawHeadline = (publicSettings.hero_headline || '').trim();
  const rawSubtitle = (publicSettings.hero_subtitle || '').trim();

  return {
    tagline:
      !rawTagline || rawTagline === DEFAULT_TAGLINE ? fallback.tagline : rawTagline,
    heroHeadline:
      !rawHeadline || rawHeadline === DEFAULT_HERO_HEADLINE
        ? fallback.heroHeadline
        : rawHeadline,
    heroSubtitle:
      !rawSubtitle || rawSubtitle === DEFAULT_HERO_SUBTITLE
        ? fallback.heroSubtitle
        : rawSubtitle,
  };
}

const PORTFOLIO_CATEGORY_TRANSLATIONS: Record<
  PortfolioCategorySlug,
  Record<Language, { label: string; description: string }>
> = {
  'documentary-films': {
    en: {
      label: 'Documentary Films',
      description: 'Long-form and short-form non-fiction storytelling rooted in Rwanda.',
    },
    rw: {
      label: 'Filimi Mbarankuru',
      description: 'Inkuru mbarankuru ndende n’ingufi zishingiye ku buzima bwo mu Rwanda.',
    },
    fr: {
      label: 'Films Documentaires',
      description: 'Récits documentaires courts et longs ancrés au Rwanda.',
    },
  },
  'corporate-videos': {
    en: {
      label: 'Corporate Videos',
      description: 'Executive profiles, company stories, and enterprise communications.',
    },
    rw: {
      label: 'Amashusho y’Ibigo',
      description: 'Amashusho y’abayobozi, amateka y’ibigo n’itumanaho ry’ubucuruzi.',
    },
    fr: {
      label: 'Vidéos Institutionnelles & Entreprises',
      description: 'Portraits de dirigeants, histoires d’entreprises et communication corporate.',
    },
  },
  'institutional-productions': {
    en: {
      label: 'Institutional Productions',
      description: 'Public-interest films, development impact reports, and civic broadcasts.',
    },
    rw: {
      label: 'Ibikorwa by’Inzego',
      description: 'Filimi z’inyungu rusange, raporo z’iterambere n’ibiganiro by’abaturage.',
    },
    fr: {
      label: 'Productions Institutionnelles',
      description: 'Films d’intérêt public, rapports d’impact et programmes civiques.',
    },
  },
  'television-productions': {
    en: {
      label: 'Television Productions',
      description: 'Original broadcast episodes, interviews, and serialized digital television.',
    },
    rw: {
      label: 'Ibiganiro bya Televiziyo',
      description: 'Ibice bya televiziyo by’umwimerere, ibiganiro n’uruhererekane rw’amashusho.',
    },
    fr: {
      label: 'Productions Télévisuelles',
      description: 'Émissions originales, entretiens et séries de télévision numérique.',
    },
  },
  'event-coverage': {
    en: {
      label: 'Event Coverage',
      description: 'Multi-camera live capture, summit recaps, and cultural event documentation.',
    },
    rw: {
      label: 'Gufata Amashusho y’Ibirori',
      description: 'Gukoresha kamera nyinshi mu nama, ibirori n’ibitaramo by’umuco.',
    },
    fr: {
      label: 'Couverture d’Événements',
      description: 'Captation multi-caméras, résumés de sommets et événements culturels.',
    },
  },
  photography: {
    en: {
      label: 'Photography',
      description: 'Editorial, commercial, corporate portrait, and documentary still photography.',
    },
    rw: {
      label: 'Gufotora',
      description: 'Amafoto y’itangazamakuru, ubucuruzi, abayobozi n’inkuru z’ubuzima.',
    },
    fr: {
      label: 'Photographie',
      description: 'Photographie éditoriale, commerciale, portraits corporate et documentaires.',
    },
  },
  'promotional-campaigns': {
    en: {
      label: 'Promotional Campaigns',
      description: 'Integrated commercial video spots and multi-channel launch assets.',
    },
    rw: {
      label: 'Ibikorwa byo Kwamamaza',
      description: 'Amashusho yo kwamamaza n’ibikoresho byo gutangiza imishinga ku mbuga zitandukanye.',
    },
    fr: {
      label: 'Campagnes Promotionnelles',
      description: 'Spots publicitaires intégrés et contenus de lancement multi-plateformes.',
    },
  },
  'creative-projects': {
    en: {
      label: 'Creative Projects',
      description: 'Comedy, culture, animation, and original Rwandan narrative productions.',
    },
    rw: {
      label: 'Imishinga y’Ubuhanzi',
      description: 'Urwenya, umuco, animation n’inkuru z’umwimerere z’Abanyarwanda.',
    },
    fr: {
      label: 'Projets Créatifs',
      description: 'Comédie, culture, animation et créations narratives rwandaises.',
    },
  },
};

export function getLocalizedPortfolioCategories(lang: Language) {
  return PORTFOLIO_CATEGORY_META.map((cat) => ({
    slug: cat.slug,
    label: PORTFOLIO_CATEGORY_TRANSLATIONS[cat.slug]?.[lang]?.label || cat.label,
    description: PORTFOLIO_CATEGORY_TRANSLATIONS[cat.slug]?.[lang]?.description || cat.description,
  }));
}

export function getLocalizedPortfolioCategoryLabel(
  slug: string,
  lang: Language
): string {
  const entry = PORTFOLIO_CATEGORY_TRANSLATIONS[slug as PortfolioCategorySlug];
  if (entry?.[lang]) return entry[lang].label;
  return PORTFOLIO_CATEGORY_META.find((c) => c.slug === slug)?.label || slug;
}

const SPECIALTY_TRANSLATIONS: Record<string, Record<Language, string>> = {
  actor: {
    en: 'Actor / Performer',
    rw: 'Umukinnyi wa Filimi / Ikiganiro',
    fr: 'Acteur / Interprète',
  },
  model: {
    en: 'Commercial / Editorial Model',
    rw: 'Umunyamideri',
    fr: 'Mannequin Commercial / Éditorial',
  },
  photographer: {
    en: 'Photographer',
    rw: 'Umufotozi',
    fr: 'Photographe',
  },
  filmmaker: {
    en: 'Filmmaker / Cinematographer',
    rw: 'Utunganya Filimi / Kamera',
    fr: 'Réalisateur / Directeur Photo',
  },
  editor: {
    en: 'Video Editor / Colorist',
    rw: 'Uteranya Amashusho / Colorist',
    fr: 'Monteur Vidéo / Étalonneur',
  },
  animator: {
    en: 'Animator / Motion Designer',
    rw: 'Ukora Animation & Motion',
    fr: 'Animateur / Motion Designer',
  },
  voice_talent: {
    en: 'Voice Talent',
    rw: 'Utanga Ijwi (Voice Talent)',
    fr: 'Voix Off / Comédien Voix',
  },
  crew: {
    en: 'Production Crew',
    rw: 'Abakozi bo ku Kibuga (Crew)',
    fr: 'Équipe Technique de Production',
  },
};

export function getLocalizedSpecialty(key: string, lang: Language): string {
  return SPECIALTY_TRANSLATIONS[key]?.[lang] || SPECIALTY_LABELS[key] || key;
}

interface LocalizedServiceCopy {
  enTitle: string;
  title: Record<Language, string>;
  subtitle: Record<Language, string>;
  summary: Record<Language, string>;
  description: Record<Language, string>;
  categoryLabel: Record<Language, string>;
  deliverables: Record<Language, string[]>;
}

const SERVICE_COPY: Record<string, LocalizedServiceCopy> = {
  'video-production': {
    enTitle: 'Video Production',
    title: {
      en: 'Video Production',
      rw: 'Gutegura no Gukora Amashusho',
      fr: 'Production Vidéo',
    },
    subtitle: {
      en: 'Commercial, corporate, and broadcast-ready video storytelling',
      rw: 'Amashusho y’ubucuruzi, ibigo n’ibiganiro byo ku rwego rwa televiziyo',
      fr: 'Récits vidéo commerciaux, corporate et prêts pour la diffusion',
    },
    summary: {
      en: 'End-to-end corporate films, commercial spots, television features, and multi-camera event coverage delivered for broadcast and digital platforms.',
      rw: 'Amashusho yuzuye y’ibigo, kwamamaza, ibiganiro bya televiziyo no gufata amashusho y’ibirori na kamera nyinshi.',
      fr: 'Films d’entreprise complets, spots publicitaires, reportages TV et captations multi-caméras pour TV et numérique.',
    },
    description: {
      en: 'ISOKO TV RWANDA LTD manages the complete video production pipeline from creative treatment and scriptwriting to principal cinematography, multi-track audio mixing, and color finishing. Whether producing executive leadership films, institutional campaigns, or multi-camera event coverage in Kigali and across Rwanda, every project is structured around clarity of message and broadcast-standard finishing.',
      rw: 'ISOKO TV RWANDA LTD ikurikirana urugendo rwose rwo gukora amashusho kuva ku gutegura inkuru no kwandika script kugeza ku gufata amashusho, gutunganya amajwi n’amabara. Yaba filimi z’ibigo, kwamamaza cyangwa ibirori i Kigali no mu ntara, buri mushinga ukorwa ku rwego mpuzamahanga.',
      fr: 'ISOKO TV RWANDA LTD gère toute la chaîne de production vidéo, du scénario et repérages au tournage principal, mixage audio et étalonnage. Films institutionnels, campagnes ou événements multi-caméras à Kigali et dans tout le Rwanda : chaque projet vise clarté et qualité broadcast.',
    },
    categoryLabel: {
      en: '01 · Core Production',
      rw: '01 · Gukora Amashusho',
      fr: '01 · Production Principale',
    },
    deliverables: {
      en: [
        'Creative concept development & scriptwriting',
        'Commercial brand films & product launch spots',
        'Corporate profile & stakeholder communication videos',
        'Multi-camera live event & conference coverage',
        'Broadcast 4K finishing, color grading & sound design',
      ],
      rw: [
        'Gutegura igitekerezo no kwandika script',
        'Amashusho yo kwamamaza no gutangiza ibicuruzwa',
        'Amashusho y’amateka y’ikigo n’ubuhamya',
        'Gufata ibirori n’inama na kamera nyinshi',
        'Gutegura mu bwiza bwa 4K, amabara n’amajwi',
      ],
      fr: [
        'Conception créative & rédaction de scénarios',
        'Films de marque & spots de lancement commercial',
        'Vidéos institutionnelles & témoignages',
        'Captation multi-caméras d’événements et conférences',
        'Finition 4K broadcast, étalonnage & design sonore',
      ],
    },
  },
  photography: {
    enTitle: 'Photography',
    title: {
      en: 'Photography',
      rw: 'Serivisi zo Gufotora',
      fr: 'Photographie',
    },
    subtitle: {
      en: 'Editorial, commercial, portrait, and documentary photography',
      rw: 'Amafoto y’ubucuruzi, abayobozi, inkuru z’ubuzima n’ibirori',
      fr: 'Photographie éditoriale, commerciale, portraits et reportages',
    },
    summary: {
      en: 'Precision-lit studio portraits, corporate headshots, institutional field photography, and high-resolution event documentation.',
      rw: 'Amafoto yo muri sitidiyo, amafoto y’abayobozi b’ibigo, inkuru zo mu mirima n’ibirori mu bwiza buhanitse.',
      fr: 'Portraits en studio éclairés avec précision, portraits corporate, reportages terrain et couverture événementielle HD.',
    },
    description: {
      en: 'Our photography practice captures organizations, leaders, creative campaigns, and cultural stories with deliberate lighting and editorial discipline. We execute controlled studio sessions as well as field assignments across Rwanda, delivering print-ready and digital-ready curated galleries.',
      rw: 'Itsinda ryacu rishinzwe gufotora rifata amafoto y’ibigo, abayobozi, kwamamaza n’umuco hifashishijwe urumuri rwabugenewe. Dukorera muri sitidiyo no mu ntara zose z’u Rwanda tugatanga amafoto yiteguye gusohorwa cyangwa gukoreshwa kuri interineti.',
      fr: 'Notre pôle photo capture institutions, dirigeants, campagnes créatives et récits culturels avec un éclairage maîtrisé et une rigueur éditoriale. En studio ou sur le terrain au Rwanda, nous livrons des galeries prêtes pour l’impression et le web.',
    },
    categoryLabel: {
      en: '02 · Visual Still Craft',
      rw: '02 · Ubuhanzi bw’Amafoto',
      fr: '02 · Art Photographique',
    },
    deliverables: {
      en: [
        'Executive & corporate leadership portraits',
        'Commercial campaign & fashion lookbook shoots',
        'Institutional field & documentary photo essays',
        'Summit, launch & cultural event photography',
        'Color-calibrated retouching & curated digital archive',
      ],
      rw: [
        'Amafoto y’abayobozi n’abakozi b’ibigo',
        'Amafoto yo kwamamaza n’imideri',
        'Inkuru z’amafoto z’ibikorwa by’iterambere',
        'Gufotora inama, imihango n’ibitaramo',
        'Kunoza amabara no gutegura ububiko bw’amafoto',
      ],
      fr: [
        'Portraits de dirigeants et équipes corporate',
        'Campagnes commerciales & lookbooks mode',
        'Reportages photo institutionnels et documentaires',
        'Couverture photo de sommets, lancements et événements',
        'Retouche calibrée & galerie numérique archivée',
      ],
    },
  },
  'film-documentary': {
    enTitle: 'Film and Documentary Production',
    title: {
      en: 'Film and Documentary Production',
      rw: 'Filimi n’Inkuru Mbarankuru',
      fr: 'Production de Films & Documentaires',
    },
    subtitle: {
      en: 'Long-form non-fiction, impact documentaries, and narrative cinema',
      rw: 'Filimi mbarankuru z’ukuri, iz’impinduka mu muryango na sinema',
      fr: 'Documentaires d’impact, longs métrages et cinéma de fiction',
    },
    summary: {
      en: 'Research-driven documentary filmmaking and original narrative cinema bringing human stories and social impact to screen.',
      rw: 'Gukora filimi mbarankuru zishingiye ku bushakashatsi na sinema y’umwimerere igaragaza inkuru z’ubuzima n’impinduka.',
      fr: 'Documentaires fondés sur la recherche et cinéma narratif original portant à l’écran récits humains et impact social.',
    },
    description: {
      en: 'Building on our verified storytelling heritage, ISOKO TV RWANDA LTD produces independent documentaries, NGO and institutional impact films, and original narrative scripts. Our team oversees field research, ethical interviewing, location sound, archival integration, and festival-ready mastering.',
      rw: 'Twubakiye ku burambe bwacu mu kubara inkuru, ISOKO TV RWANDA LTD itunganya filimi mbarankuru zigenga, iz’imiryango itegamiye kuri Leta na sinema. Tuyobora ubushakashatsi, kubaza mu buryo bwubahiriza amahame, gufata amajwi no gutegura amasubtitle.',
      fr: 'Forts de notre héritage narratif, ISOKO TV RWANDA LTD produit des documentaires indépendants, des films d’impact pour ONG et institutions, et des fictions originales. Nous assurons recherche, entretiens éthiques, son direct et mastering festival.',
    },
    categoryLabel: {
      en: '03 · Cinema & Non-Fiction',
      rw: '03 · Sinema & Mbarankuru',
      fr: '03 · Cinéma & Documentaire',
    },
    deliverables: {
      en: [
        'Editorial field research & interview direction',
        'Short & feature-length documentary production',
        'Original narrative drama & cultural programming',
        'Location sound recording & score supervision',
        'Subtitling (Kinyarwanda, English, French) & mastering',
      ],
      rw: [
        'Ubushakashatsi ku kibuga no kuyobora ibiganiro',
        'Filimi mbarankuru ngufi n’indende',
        'Filimi z’ikinamico n’ibiganiro by’umuco',
        'Gufata amajwi ku kibuga n’umuziki wa filimi',
        'Amasubtitle (IKinyarwanda, Icyongereza, Igifaransa)',
      ],
      fr: [
        'Recherche de terrain & direction d’entretiens',
        'Documentaires courts et longs métrages',
        'Fictions originales & programmes culturels',
        'Prise de son directe & supervision musicale',
        'Sous-titrage (Kinyarwanda, Anglais, Français) & mastering',
      ],
    },
  },
  'animation-motion-graphics': {
    enTitle: 'Animation and Motion Graphics',
    title: {
      en: 'Animation and Motion Graphics',
      rw: 'Animation na Motion Graphics',
      fr: 'Animation & Motion Design',
    },
    subtitle: {
      en: '2D/3D motion systems, broadcast packages, and explainer films',
      rw: 'Animation ya 2D/3D, ibirango bya televiziyo n’amashusho asobanura',
      fr: 'Systèmes motion 2D/3D, habillages TV et films explicatifs',
    },
    summary: {
      en: 'Dynamic title sequences, data-driven explainers, television lower-thirds packages, and brand motion identities.',
      rw: 'Imitwe ya filimi ikurura amaso, amashusho asobanura imibare, ibirango bya TV na animation y’ikigo.',
      fr: 'Génériques dynamiques, vidéos explicatives illustrées, habillages TV et identités animées de marque.',
    },
    description: {
      en: 'Motion graphics turn complex policy, financial, or product narratives into clear visual sequences. We design custom broadcast graphics packages, logo animations, kinetic typography, and 2D/3D explainer videos tailored to modern screens.',
      rw: 'Motion graphics ihindura ingingo zikomeye z’imari, politiki cyangwa serivisi mo amashusho asobanutse. Dukora ibirango bya televiziyo, animation ya logo, inyandiko zinyeganyega na video za 2D/3D.',
      fr: 'Le motion design transforme des sujets complexes (finance, politiques publiques, produits) en séquences visuelles limpides : habillages broadcast, logos animés, typographie cinétique et vidéos explicatives 2D/3D.',
    },
    categoryLabel: {
      en: '04 · Motion & Post',
      rw: '04 · Animation & Post-Production',
      fr: '04 · Motion & Post-Production',
    },
    deliverables: {
      en: [
        'Broadcast channel identity & lower-thirds toolkits',
        '2D & 3D explainer videos and visual storytelling',
        'Title sequences & documentary infographic overlays',
        'Logo motion marks & social reel templates',
        'Sound-synced kinetic typography packages',
      ],
      rw: [
        'Ibirango bya televiziyo na lower-thirds',
        'Video za 2D & 3D zisobanura imishinga',
        'Imitwe ya filimi n’imishushanyo y’imibare',
        'Animation ya logo n’ibikoresho bya social media',
        'Inyandiko zinyeganyega zihujwe n’amajwi',
      ],
      fr: [
        'Habillage de chaîne TV & bandeaux lower-thirds',
        'Vidéos explicatives 2D & 3D',
        'Génériques & infographies documentaires',
        'Logos animés & modèles pour reels sociaux',
        'Typographie cinétique synchronisée au son',
      ],
    },
  },
  'graphic-design-branding': {
    enTitle: 'Graphic Design and Branding',
    title: {
      en: 'Graphic Design and Branding',
      rw: 'Gushushanya no Kubaka Ibirango (Branding)',
      fr: 'Design Graphique & Image de Marque',
    },
    subtitle: {
      en: 'Visual identity systems, editorial publications, and campaign art direction',
      rw: 'Kubaka ikirango cy’ikigo, ibitabo bya raporo n’ibikoresho byo kwamamaza',
      fr: 'Identités visuelles, éditions imprimées et direction artistique',
    },
    summary: {
      en: 'Comprehensive brand identity design, institutional report layouts, event key visuals, and digital design systems.',
      rw: 'Ibirango byuzuye by’ibigo, gutegura raporo z’umwaka, ibikoresho by’inama n’imbuga nkoranyambaga.',
      fr: 'Identités de marque complètes, mise en page de rapports annuels, visuels d’événements et kits digitaux.',
    },
    description: {
      en: 'We craft enduring visual identities for companies, programs, and cultural productions. From logotype architecture and typography standards to multi-page annual reports and exhibition signage, our design team ensures visual coherence across print and screen.',
      rw: 'Duhanga ibirango biramba ku bigo, imishinga n’ibikorwa by’umuco. Guhera kuri logo n’imyandikire kugeza kuri raporo z’umwaka n’ibyapa by’inama, duhuza isura y’ikigo haba mu nyandiko no kuri ecran.',
      fr: 'Nous concevons des identités visuelles durables pour entreprises, programmes et productions culturelles : logotypes, chartes graphiques, rapports annuels et signalétique d’événements sur print et écran.',
    },
    categoryLabel: {
      en: '05 · Identity & Print',
      rw: '05 · Ikirango & Icapisho',
      fr: '05 · Identité & Print',
    },
    deliverables: {
      en: [
        'Brand identity architecture & usage guidelines',
        'Annual reports, company profiles & editorial print design',
        'Campaign key visuals, posters & outdoor media assets',
        'Event stage graphics & institutional branding suites',
        'Digital pitch decks & presentation systems',
      ],
      rw: [
        'Kubaka ikirango (logo) n’igitabo kigisobanura',
        'Gutegura raporo z’umwaka n’imbonerahamwe',
        'Ibyapa byo kwamamaza n’inyandiko zicapwa',
        'Imitako y’imanza n’ibirango by’aho inama ibera',
        'Inyandiko za presentation (pitch decks)',
      ],
      fr: [
        'Architecture de marque & charte graphique complète',
        'Rapports annuels, profils d’entreprise & édition',
        'Visuels clés de campagne, affiches & affichage',
        'Habillage de scène & kits événementiels',
        'Présentations institutionnelles & pitch decks',
      ],
    },
  },
  'digital-media-communication': {
    enTitle: 'Digital Media and Communication',
    title: {
      en: 'Digital Media and Communication',
      rw: 'Itangazamakuru ryo kuri Interineti & Itumanaho',
      fr: 'Médias Numériques & Communication',
    },
    subtitle: {
      en: 'Multi-platform editorial strategy, channel growth, and campaign management',
      rw: 'Ingamba z’itumanaho kuri interineti, guteza imbere imbuga n’imicungire y’imikangurambaga',
      fr: 'Stratégie éditoriale multi-plateformes, croissance de chaînes et campagnes',
    },
    summary: {
      en: 'Audience-focused digital communication strategies, social storytelling calendars, YouTube channel architecture, and press campaigns.',
      rw: 'Ingamba z’itumanaho zigera ku baturage, gahunda yo gutangaza amakuru kuri YouTube n’imbuga nkoranyambaga.',
      fr: 'Stratégies digitales centrées sur l’audience, calendriers éditoriaux, architecture YouTube et relations presse.',
    },
    description: {
      en: 'Great production deserves strategic distribution. Our digital media communication unit aligns visual content with audience behavior across YouTube, Instagram, TikTok, LinkedIn, and web platforms—helping institutions and brands reach audiences across Rwanda and the diaspora.',
      rw: 'Ibikorwa byiza bikenera gusakazwa neza. Ishami ryacu ry’itumanaho rihuza ibikubiye mu mashusho n’imbuga za YouTube, Instagram, TikTok, LinkedIn n’urubuga kugira ngo ubutumwa bugere mu Rwanda no muri diaspora.',
      fr: 'Une grande production mérite une diffusion stratégique. Notre pôle communication digitale aligne vos contenus sur YouTube, Instagram, TikTok, LinkedIn et le web pour toucher le Rwanda et la diaspora.',
    },
    categoryLabel: {
      en: '06 · Strategy & Reach',
      rw: '06 · Ingamba & Isakazabutumwa',
      fr: '06 · Stratégie & Diffusion',
    },
    deliverables: {
      en: [
        'Digital communication & campaign strategy',
        'YouTube channel optimization & serialized release planning',
        'Cross-platform short-form editorial adaptation',
        'Corporate PR storytelling & media distribution kits',
        'First-party campaign analytics & audience reporting',
      ],
      rw: [
        'Ingamba z’itumanaho no kwamamaza kuri interineti',
        'Gutunganya no guteza imbere umuyoboro wa YouTube',
        'Gutegura amashusho magufi ya Reels & TikTok',
        'Imikoranire n’itangazamakuru (PR) n’amafishi y’amakuru',
        'Raporo z’imibare y’abakurikiye ibikorwa',
      ],
      fr: [
        'Stratégie de communication & campagnes digitales',
        'Optimisation de chaîne YouTube & planification d’épisodes',
        'Adaptation en formats courts multi-plateformes',
        'Relations publiques éditoriales & dossiers médias',
        'Rapports analytiques d’audience propriétaires',
      ],
    },
  },
};

export function getLocalizedService(
  service: CorporateService,
  lang: Language
): CorporateService {
  if (lang === 'en') return service;
  const copy = SERVICE_COPY[service.slug];
  if (!copy) return service;

  // Preserve custom admin edits if the English title was explicitly changed from default
  const isCustomTitle = service.title !== copy.enTitle;
  return {
    ...service,
    title: isCustomTitle ? service.title : copy.title[lang],
    subtitle: copy.subtitle[lang],
    summary: copy.summary[lang],
    description: copy.description[lang],
    categoryLabel: copy.categoryLabel[lang],
    deliverables: copy.deliverables[lang],
  };
}

const EDITORIAL_APPROACH_RW: Record<string, ServiceEditorialDetail['approachSteps']> = {
  'video-production': [
    { step: '01', title: 'Kuganira & Gutegura Inyandiko', description: 'Gusobanukirwa abo ubutumwa bugenewe, ahazafatirwa amashusho, indimi n’imbuga bizanyuzwaho.' },
    { step: '02', title: 'Imyiteguro & Gahunda', description: 'Gutoranya ahantu i Kigali no mu ntara, gutegura storyboard, abakinnyi n’ikipe ya kamera.' },
    { step: '03', title: 'Gufata Amashusho ya Sinema', description: 'Kamera nyinshi za 4K, urumuri rwabugenewe, gutambagiza kamera neza n’amajwi asukuye.' },
    { step: '04', title: 'Guteranya, Amabara & Gusohora', description: 'Kunoza inkuru, amabara muri DaVinci Resolve, amajwi, amasubtitle (EN/RW/FR) na master.' },
  ],
  photography: [
    { step: '01', title: 'Intego y’Amafoto & Urutonde', description: 'Gusobanura ubwoko bw’amafoto, imyambarire n’urutonde rw’ibyihutirwa gufotorwa.' },
    { step: '02', title: 'Urumuri & Gutegura Set', description: 'Urumuri rwa sitidiyo cyangwa urusanzwe rwateguriwe abayobozi, ibicuruzwa cyangwa ibirori.' },
    { step: '03', title: 'Gufotora mu Bwiza Buhanitse', description: 'Gufotora harebwa kuri ecran mu gihe cy’ifoto ya studio cyangwa gufotora ibirori utabangamira abatumirwa.' },
    { step: '04', title: 'Guhitamo, Kunoza & Gutanga', description: 'Kunoza amabara mu buryo bw’umwimerere, gutanga amafoto yo gusohora mu nyandiko no kuri interineti.' },
  ],
  'film-documentary': [
    { step: '01', title: 'Ubushakashatsi & Inyandiko', description: 'Ubushakashatsi ku kibuga, uburenganzira bw’abatangabuhamya no kubaka umusingi w’inkuru.' },
    { step: '02', title: 'Abakinnyi, Aho Bikorera & Imyiteguro', description: 'Guhitamo ikipe, gusaba impushya mu Rwanda no gutegura ingengabihe y’ifata ry’amashusho.' },
    { step: '03', title: 'Gufata Amashusho & Amajwi', description: 'Gukoresha kamera za sinema n’amajwi asukuye mu Kinyarwanda, Icyongereza cyangwa Igifaransa.' },
    { step: '04', title: 'Guteranya, Umuziki & Master', description: 'Kunoza filimi ndende, umuziki w’umwimerere, amabara ya sinema no kuyitegurira isakazwa.' },
  ],
  'animation-motion-graphics': [
    { step: '01', title: 'Kwandika Script & Igitekerezo', description: 'Guhindura ingingo zikomeye mo imishushanyo yumvikana n’inyandiko ya voiceover.' },
    { step: '02', title: 'Imishushanyo y’Icyitegererezo', description: 'Gukora style frames zihuye n’amabara y’ikigo mbere yo gutangira animation.' },
    { step: '03', title: 'Animation ya 2D & Compositing', description: 'Imyitozo yoroshye, inyandiko zinyeganyega, imibare isobanutse na logo zirabagirana.' },
    { step: '04', title: 'Amajwi & Impande Zose (16:9 / 9:16)', description: 'Guhuza na voiceover ya sitidiyo no gutanga video za televiziyo, Reels na YouTube.' },
  ],
  'graphic-design-branding': [
    { step: '01', title: 'Isuzuma ry’Ikirango', description: 'Kureba intego y’ikigo, abakiriya bacyo n’uko ikirango gihagaze ku isoko.' },
    { step: '02', title: 'Gushaka Amabara & Imiterere', description: 'Gutegura logo, imyandikire n’amabara bishobora gukora mu buzima bwa buri munsi.' },
    { step: '03', title: 'Kunoza & Igitabo cy’Amabwiriza', description: 'Kugerageza ku nyandiko zicapwa no kuri interineti no gutegura brand guidelines.' },
    { step: '04', title: 'Amadosiye Yiteguye Gukoreshwa', description: 'Gutanga PDF zicapwa, imiterere ya social media n’amadosiye ya vector (AI/SVG).' },
  ],
  'digital-media-communication': [
    { step: '01', title: 'Isuzuma ry’Imbuga & Abakurikira', description: 'Gusuzuma uko imbuga zikoreshwa n’ubutumwa bugera ku bakiriya mu karere.' },
    { step: '02', title: 'Gahunda yo Gutangaza Amakuru', description: 'Kubaka ingengabihe kuri YouTube, Instagram, X, LinkedIn na TikTok.' },
    { step: '03', title: 'Gukora Amashusho & Inyandiko', description: 'Gutegura Reels, amafoto n’inyandiko zivuga mu ijwi ry’ikigo.' },
    { step: '04', title: 'Isakazwa & Raporo y’Imibare', description: 'Gukurikirana uko abantu bakira ubutumwa no gutanga raporo zisobanutse.' },
  ],
};

const EDITORIAL_APPROACH_FR: Record<string, ServiceEditorialDetail['approachSteps']> = {
  'video-production': [
    { step: '01', title: 'Découverte & Briefing Créatif', description: 'Alignement sur le public cible, les messages clés, les lieux de tournage et les formats linguistiques.' },
    { step: '02', title: 'Pré-Production & Planification', description: 'Repérages à Kigali et en province, storyboarding, coordination des talents et feuilles de service.' },
    { step: '03', title: 'Captation Cinéma', description: 'Tournage 4K multi-caméras, éclairage professionnel, mouvements stabilisés et prise de son broadcast.' },
    { step: '04', title: 'Montage, Étalonnage & Livraison', description: 'Montage narratif, étalonnage DaVinci Resolve, mixage audio, sous-titres (EN/RW/FR) et masters.' },
  ],
  photography: [
    { step: '01', title: 'Brief Visuel & Liste de Plans', description: 'Définition du ton, des références de cadrage, du stylisme et de la liste prioritaire de clichés.' },
    { step: '02', title: 'Éclairage & Direction Artistique', description: 'Éclairage studio maîtrisé ou lumière naturelle adaptée aux dirigeants, produits ou événements.' },
    { step: '03', title: 'Prise de Vue Haute Résolution', description: 'Contrôle en direct sur écran pour les portraits ou couverture discrète d’événements en direct.' },
    { step: '04', title: 'Sélection, Retouche & Livraison', description: 'Étalonnage chromatique calibré, retouche naturelle et exports optimisés impression et web.' },
  ],
  'film-documentary': [
    { step: '01', title: 'Recherche & Traitement Narratif', description: 'Enquête de terrain, consentement éthique des témoins et écriture d’un traitement authentique.' },
    { step: '02', title: 'Casting, Lieux & Pré-Production', description: 'Constitution de l’équipe, autorisations de tournage au Rwanda et planification détaillée.' },
    { step: '03', title: 'Tournage Principal & Son Direct', description: 'Caméra documentaire immersive et captation sonore propre en kinyarwanda, anglais ou français.' },
    { step: '04', title: 'Montage Long Format, Musique & Master', description: 'Ours, montage final, composition originale, étalonnage cinéma et livraison DCP/broadcast.' },
  ],
  'animation-motion-graphics': [
    { step: '01', title: 'Scénario & Vulgarisation', description: 'Transformation de concepts complexes en métaphores visuelles claires et textes de voix off.' },
    { step: '02', title: 'Style Frames & Storyboard', description: 'Planches illustrées respectant votre charte pour validation avant la mise en mouvement.' },
    { step: '03', title: 'Animation 2D & Compositing', description: 'Animation fluide, typographie cinétique, datavisualisation, bandeaux TV et logos animés.' },
    { step: '04', title: 'Voix Off, Sound Design & Formats', description: 'Enregistrement studio, design sonore et exports 16:9, 9:16 et web.' },
  ],
  'graphic-design-branding': [
    { step: '01', title: 'Audit de Marque & Positionnement', description: 'Analyse de votre mission, des attentes du public et de votre environnement visuel.' },
    { step: '02', title: 'Pistes Créatives & Identité', description: 'Systèmes typographiques, palettes, logotypes et motifs adaptés aux usages réels.' },
    { step: '03', title: 'Finalisation & Charte Graphique', description: 'Tests sur print, digital et signalétique, formalisés dans un guide d’utilisation complet.' },
    { step: '04', title: 'Fichiers Prêts à Produire', description: 'PDF d’impression, modèles sociaux éditables, kits événementiels et sources vectorielles.' },
  ],
  'digital-media-communication': [
    { step: '01', title: 'Audit d’Audience & Canaux', description: 'Évaluation de votre présence actuelle, rythme de publication et comportement de l’audience.' },
    { step: '02', title: 'Calendrier Éditorial & Campagne', description: 'Piliers de contenu et formats natifs pour YouTube, Instagram, X, LinkedIn et TikTok.' },
    { step: '03', title: 'Production Visuelle & Rédaction', description: 'Création de reels, carrousels, communiqués et prises de parole fidèles à votre identité.' },
    { step: '04', title: 'Diffusion, Optimisation & Bilan', description: 'Déploiement planifié, optimisation des accroches et rapports de performance clairs.' },
  ],
};

const EDITORIAL_FAQS_RW: Record<string, ServiceEditorialDetail['faqs']> = {
  'video-production': [
    { question: 'Ni ryari tugomba gutumira mbere yo gufata amashusho?', answer: 'Ku bikorwa bisanzwe by’ibigo, ibyumweru 1–3 mbere bitanga umwanya wo gutegura neza. Ibikorwa byihutirwa by’ibirori bishobora gukorwa mu gihe gito bitewe n’ikipe ihari.' },
    { question: 'Mushobora gutanga amashusho mu ndimi nyinshi (RW/EN/FR)?', answer: 'Yego. Dutegura amasubtitle, inyandiko zihinduye n’amajwi (voiceover) mu Kinyarwanda, Icyongereza n’Igifaransa.' },
    { question: 'Mudufasha kwandika script no gutegura ibiganiro?', answer: 'Yego, abanditsi n’abayobozi bacu bategura script, ibibazo by’ibiganiro n’inyandiko za teleprompter.' },
  ],
  photography: [
    { question: 'Amafoto atunganyijwe aboneka mu gihe kingana iki?', answer: 'Dutanga amafoto y’ibanze y’itangazamakuru mu masaha 24 nyuma y’igikorwa, n’amafoto yose mu minsi 3–5 y’akazi.' },
    { question: 'Mushobora kuzana sitidiyo yimukanwa ku biro byacu?', answer: 'Yego. Ikipe yacu izana ibikoresho byose by’urumuri, imyenda y’inyuma n’imashini zo kureba amafoto ako kanya.' },
    { question: 'Ni ubuhe bwoko bw’amadosiye duhabwa?', answer: 'Muhabwa amafoto manini yo gucapa mu nyandiko hamwe n’ayo gukoresha ku mbuga nkoranyambaga.' },
  ],
  'film-documentary': [
    { question: 'Dushobora kubasaba igice kimwe nko guteranya filimi gusa?', answer: 'Yego. Mu ifishi yo hasi ushobora guhitamo ibyiciro ukeneye byonyine cyangwa umushinga wose.' },
    { question: 'Mugenzura mute uburenganzira bw’abatangabuhamya?', answer: 'Dukurikiza amahame y’umwuga yo gusobanurira abantu mu rurimi rwabo no kubasinyisha impapuro z’uburenganzira.' },
    { question: 'Filimi mbarankuru y’iminota 10–30 itwara igihe kingana iki?', answer: 'Ubusanzwe bitwara ibyumweru 4–8 kuva ku bushakashatsi kugera kuri master ya nyuma.' },
  ],
  'animation-motion-graphics': [
    { question: 'Mufite n’abavuga amajwi (voiceover) muri sitidiyo?', answer: 'Yego, dufite abavuga neza Ikinyarwanda, Icyongereza n’Igifaransa kandi amajwi afatirwa muri sitidiyo.' },
    { question: 'Mushobora gukoresha ikirango cyacu gisanzwe?', answer: 'Rwose. Ushobora kohereza logo n’igitabo cy’ikirango cyawe muri iyi fomu yo hasi.' },
    { question: 'Hari ibyiciro bingahe byo gusubiramo no kunoza?', answer: 'Buri mushinga ufite ibyiciro byo kwemeza script, imishushanyo na animation mbere yo gusohora.' },
  ],
  'graphic-design-branding': [
    { question: 'Umushinga wuzuye w’ikirango utanga iki?', answer: 'Logo mu miterere yose, amabara n’imyandikire, igitabo cy’amabwiriza n’ibikoresho byo kuri social media.' },
    { question: 'Mushobora kuvugurura ikirango gisanzwe cyangwa ibyapa by’inama?', answer: 'Yego, duhanga ikirango gishya cyangwa tukavugurura igisanzwe ndetse n’ibyapa by’inama n’ibitabo.' },
    { question: 'Tuzabona amadosiye y’umwimerere (source files)?', answer: 'Yego, dutanga AI/SVG/EPS, PDF yo gucapa na PNG zo kuri interineti.' },
  ],
  'digital-media-communication': [
    { question: 'Serivisi yanyu ikubiyemo no gukora amashusho n’amafoto?', answer: 'Yego. Sitidiyo yacu ihuza ingamba z’itumanaho hamwe n’amakipe yacu y’amashusho, amafoto na design.' },
    { question: 'Mushobora kudufasha guteza imbere umuyoboro wa YouTube?', answer: 'Tubafasha gutegura ibiganiro bihoraho, izina rya playlist, thumbnails n’uburyo bwo gusohora video.' },
    { question: 'Mukora ku mishinga y’igihe gito gusa cyangwa n’amasezerano y’amezi menshi?', answer: 'Byose birashoboka — ibikorwa by’igihe gito byo gutangiza umushinga ndetse n’amasezerano y’ukwezi.' },
  ],
};

const EDITORIAL_FAQS_FR: Record<string, ServiceEditorialDetail['faqs']> = {
  'video-production': [
    { question: 'Combien de temps à l’avance faut-il réserver un tournage au Rwanda ?', answer: 'Pour un film d’entreprise ou institutionnel, 1 à 3 semaines permettent une préparation optimale. Les événements urgents peuvent être couverts plus rapidement selon disponibilité.' },
    { question: 'Livrez-vous des versions multilingues (Kinyarwanda, Anglais, Français) ?', answer: 'Oui. Nous produisons régulièrement des versions avec sous-titres, graphismes traduits et voix off séparées en EN, RW et FR.' },
    { question: 'Prenez-vous en charge l’écriture du script et des interviews ?', answer: 'Nos producteurs rédigent les traitements, grilles d’entretien et scripts voix off ou prompteur adaptés à vos intervenants.' },
  ],
  photography: [
    { question: 'Quel est le délai de livraison des photos retouchées ?', answer: 'Une sélection presse express peut être livrée sous 24 heures, et la galerie complète retouchée sous 3 à 5 jours ouvrables.' },
    { question: 'Pouvez-vous installer un studio portrait mobile dans nos bureaux ?', answer: 'Oui. Notre équipe se déplace avec fonds portables, éclairages studio et retour écran en direct sur site.' },
    { question: 'Quels formats et droits d’utilisation sont inclus ?', answer: 'Vous recevez les fichiers haute résolution pour l’impression ainsi que les formats optimisés web, licenciés pour votre organisation.' },
  ],
  'film-documentary': [
    { question: 'Pouvons-nous vous confier uniquement le montage ou la prise de vue ?', answer: 'Oui. Dans le formulaire ci-dessous, cochez uniquement les phases requises : de la réalisation complète au montage ou à l’équipe terrain.' },
    { question: 'Comment gérez-vous le consentement des intervenants ?', answer: 'Nos producteurs appliquent un protocole éthique strict, informant chaque participant dans sa langue avec autorisation signée.' },
    { question: 'Quel délai prévoir pour un documentaire de 10 à 30 minutes ?', answer: 'Comptez généralement 4 à 8 semaines de la recherche terrain au montage final, mixage, étalonnage et sous-titrage.' },
  ],
  'animation-motion-graphics': [
    { question: 'Proposez-vous l’enregistrement de voix off avec l’animation ?', answer: 'Oui. Nous enregistrons des voix professionnelles en français, anglais et kinyarwanda synchronisées à chaque scène.' },
    { question: 'Pouvez-vous animer à partir de notre charte graphique existante ?', answer: 'Absolument. Joignez votre charte, vos logos vectoriels ou documents de référence dans le formulaire ci-dessous.' },
    { question: 'Combien d’étapes de révision sont incluses ?', answer: 'Chaque projet inclut des validations structurées au script, au storyboard/style frames et à l’aperçu d’animation.' },
  ],
  'graphic-design-branding': [
    { question: 'Que comprend un projet complet d’identité de marque ?', answer: 'Déclinaisons de logos, palette et typographie, charte graphique, papeterie et modèles prêts pour les réseaux sociaux.' },
    { question: 'Pouvez-vous moderniser un logo existant ou créer les supports d’un sommet ?', answer: 'Oui : refonte d’identité, création complète ou kit complet de conférences (bannières, programmes, rapports).' },
    { question: 'Recevrons-nous les fichiers sources modifiables ?', answer: 'Oui. La livraison finale inclut les sources vectorielles (AI/SVG/EPS), PDF prêts à imprimer et PNG web.' },
  ],
  'digital-media-communication': [
    { question: 'La communication digitale inclut-elle la création des contenus ?', answer: 'Oui. Notre studio réunit stratégie éditoriale et équipes internes vidéo, photo, design et motion sous un même toit.' },
    { question: 'Pouvez-vous structurer et développer une chaîne YouTube institutionnelle ?', answer: 'Nous concevons l’architecture de chaîne, les playlists, les formats épisodiques et l’optimisation SEO/métadonnées.' },
    { question: 'Travaillez-vous par campagne ponctuelle ou par abonnement mensuel ?', answer: 'Les deux formules sont disponibles : lancements ciblés (sommets, rapports, produits) ou accompagnement continu.' },
  ],
};

export function getLocalizedServiceEditorialDetails(
  slug: string,
  lang: Language
): ServiceEditorialDetail {
  const base = getServiceEditorialDetails(slug);
  if (lang === 'en') return base;
  if (lang === 'rw') {
    return {
      portfolioCategories: base.portfolioCategories,
      approachSteps: EDITORIAL_APPROACH_RW[slug] ?? [
        { step: '01', title: 'Kumenya Intego', description: 'Gusobanukirwa intego, abagenerwabikorwa, igihe n’ibisabwa.' },
        { step: '02', title: 'Itegura ry’Ubuhanzi', description: 'Gutegura script, ingengabihe, ikipe n’icyerekezo cy’amashusho.' },
        { step: '03', title: 'Gushyira mu Bikorwa', description: 'Gufata amashusho no gushushanya mu buryo bwa kinyamwuga.' },
        { step: '04', title: 'Gusuzuma & Gutanga', description: 'Isuzuma ryimbitse no gutanga amadosiye y’urwego rwa televiziyo.' },
      ],
      faqs: EDITORIAL_FAQS_RW[slug] ?? [
        { question: 'ISOKO TV isubiza ubusabe mu gihe kingana iki?', answer: 'Abayobozi bacu basuzuma buri busabe bagasubiza mu minsi 1–2 y’akazi.' },
        { question: 'Mukorera no hanze y’Umujyi wa Kigali?', answer: 'Yego, amakipe yacu akorera mu ntara zose z’u Rwanda no mu karere ka Afurika y’Iburasirazuba.' },
      ],
    };
  }
  return {
    portfolioCategories: base.portfolioCategories,
    approachSteps: EDITORIAL_APPROACH_FR[slug] ?? [
      { step: '01', title: 'Brief & Découverte', description: 'Clarification de vos objectifs, publics, délais et livrables.' },
      { step: '02', title: 'Planification Créative', description: 'Scénarios, planning, équipes techniques et direction artistique.' },
      { step: '03', title: 'Exécution de Production', description: 'Captation et design rigoureux menés par nos spécialistes studio.' },
      { step: '04', title: 'Révision & Livraison Finale', description: 'Cycles de validation structurés et mastering multi-plateformes.' },
    ],
    faqs: EDITORIAL_FAQS_FR[slug] ?? [
      { question: 'Sous quel délai ISOKO TV répond-il à une demande de projet ?', answer: 'Nos producteurs étudient chaque dossier et répondent sous 1 à 2 jours ouvrables.' },
      { question: 'Intervenez-vous en dehors de Kigali ?', answer: 'Oui, nos équipes opèrent dans toutes les provinces du Rwanda et en Afrique de l’Est.' },
    ],
  };
}

interface LocalizedProfileCopy {
  enTitle: string;
  title: Record<Language, string>;
  subtitle: Record<Language, string>;
  content: Record<Language, string>;
  valueItems?: Record<Language, { name: string; detail: string }[]>;
}

const PROFILE_COPY: Record<string, LocalizedProfileCopy> = {
  overview: {
    enTitle: 'ISOKO TV RWANDA LTD',
    title: { en: 'ISOKO TV RWANDA LTD', rw: 'ISOKO TV RWANDA LTD', fr: 'ISOKO TV RWANDA LTD' },
    subtitle: {
      en: 'Stories. Creativity. Impact.',
      rw: 'Inkuru. Ubuhanzi. Impinduka.',
      fr: 'Histoires. Créativité. Impact.',
    },
    content: {
      en: 'ISOKO TV RWANDA LTD is a Kigali-based media production and creative communications company uniting broadcast storytelling, cinema production, photography, motion design, branding, and digital media strategy under one creative roof. Operating alongside our verified digital channel @ISOKOTVRW, we serve institutions, brands, cultural initiatives, and audiences across Rwanda and the diaspora.',
      rw: 'ISOKO TV RWANDA LTD ni ikigo cy’itangazamakuru, sinema n’itumanaho giherereye i Kigali mu Rwanda, gihuza amashusho, gufotora, animation, gushushanya ibirango n’ingamba zo kuri interineti. Dufatanyije n’umuyoboro wacu wemewe wa @ISOKOTVRW, dukorana n’inzego, ibigo by’ubucuruzi, umuco n’abanyarwanda mu gihugu no muri diaspora.',
      fr: 'ISOKO TV RWANDA LTD est une société de production audiovisuelle et de communication créative basée à Kigali, réunissant cinéma, photographie, motion design, identité de marque et stratégie digitale. Aux côtés de notre chaîne officielle @ISOKOTVRW, nous accompagnons institutions, marques et initiatives culturelles au Rwanda et dans la diaspora.',
    },
  },
  vision: {
    enTitle: 'Our Vision',
    title: { en: 'Our Vision', rw: 'Icyerekezo Cyacu', fr: 'Notre Vision' },
    subtitle: {
      en: 'Setting a lasting benchmark for African visual storytelling',
      rw: 'Kuba ikitegererezo kirambye mu kubara inkuru z’amashusho muri Afurika',
      fr: 'Établir une référence durable pour le récit visuel africain',
    },
    content: {
      en: 'To be a leading East African media production and creative communications house recognized for authentic storytelling, disciplined craft, and visual work that informs, connects, and moves audiences globally.',
      rw: 'Kuba ikigo cya mbere muri Afurika y’Iburasirazuba mu gutunganya amashusho n’itumanaho, kizwiho inkuru z’umwimerere, ubunyamwuga n’ibikorwa byigisha, bihuza kandi bikora ku mitima y’abantu ku isi.',
      fr: 'Devenir une maison de production et de communication créative de premier plan en Afrique de l’Est, reconnue pour l’authenticité de ses récits, sa rigueur technique et son impact auprès des publics du monde entier.',
    },
  },
  mission: {
    enTitle: 'Our Mission',
    title: { en: 'Our Mission', rw: 'Intego Yacu', fr: 'Notre Mission' },
    subtitle: {
      en: 'Crafting purposeful narratives with cinema-grade precision',
      rw: 'Kubaka inkuru zifite intego ku rwego rwa sinema',
      fr: 'Façonner des récits porteurs de sens avec une précision cinématographique',
    },
    content: {
      en: 'We partner with organizations, institutions, creators, and communities to produce documentaries, commercial films, photography, motion graphics, brand systems, and digital campaigns built on editorial integrity and Rwandan creative talent.',
      rw: 'Dufatanya n’ibigo, inzego, abahanzi n’abaturage mu gukora filimi mbarankuru, iz’ubucuruzi, amafoto, motion graphics, ibirango n’itumanaho rishingiye ku kuri n’impano z’Abanyarwanda.',
      fr: 'Nous collaborons avec les organisations, institutions, créateurs et communautés pour produire documentaires, films commerciaux, photographies, animations, identités de marque et campagnes digitales portés par les talents rwandais.',
    },
  },
  values: {
    enTitle: 'Core Values',
    title: { en: 'Core Values', rw: 'Indangagaciro Zacu', fr: 'Nos Valeurs Fondamentales' },
    subtitle: {
      en: 'Principles guiding every frame and client engagement',
      rw: 'Amahame ayobora buri gikorwa cyacu n’imikoranire n’abakiriya',
      fr: 'Les principes qui guident chaque image et chaque collaboration',
    },
    content: {
      en: 'Editorial Authenticity · Visual Craft & Technical Discipline · Transparent Collaboration · Cultural Respect · Measurable Communication Clarity.',
      rw: 'Ukuri mu Nkuru · Ubuhanzi & Ubunyamwuga · Ubufatanye Bunoze · Kubaha Umuco · Itumanaho Risobanutse.',
      fr: 'Authenticité Éditoriale · Maîtrise Visuelle & Discipline Technique · Collaboration Transparente · Respect Culturel · Clarté de Communication.',
    },
    valueItems: {
      en: [
        { name: 'Editorial Authenticity', detail: 'Truthful stories grounded in real voices, communities, and verified context.' },
        { name: 'Technical Discipline', detail: 'Cinema lighting, calibrated color grading, clean audio, and structured delivery.' },
        { name: 'Collaborative Accountability', detail: 'Clear pre-production planning, transparent milestones, and reliable turnarounds.' },
        { name: 'Creative Ownership', detail: 'Developing Rwandan filmmakers, photographers, designers, and on-screen talent.' },
      ],
      rw: [
        { name: 'Ukuri mu Nkuru', detail: 'Inkuru z’ukuri zishingiye ku majwi y’abaturage n’ibimenyetso bifatika.' },
        { name: 'Ubunyamwuga mu Tekiniki', detail: 'Urumuri rwa sinema, amabara anoze, amajwi asukuye n’imitangire myiza.' },
        { name: 'Ubufatanye mu Mucyo', detail: 'Imitegurire isobanutse, ibyiciro bizwi no kubahiriza igihe.' },
        { name: 'Guteza Imbere Impano', detail: 'Kuzamura abakora filimi, abafotozi, abashushanya n’abakinnyi mu Rwanda.' },
      ],
      fr: [
        { name: 'Authenticité Éditoriale', detail: 'Des récits fidèles ancrés dans les voix réelles et les communautés.' },
        { name: 'Rigueur Technique', detail: 'Éclairage cinéma, étalonnage calibré, son clair et livrables structurés.' },
        { name: 'Transparence & Fiabilité', detail: 'Pré-production claire, jalons transparents et délais respectés.' },
        { name: 'Essor des Talents', detail: 'Soutien continu aux cinéastes, photographes, designers et talents rwandais.' },
      ],
    },
  },
  capabilities: {
    enTitle: 'Production Capabilities',
    title: { en: 'Production Capabilities', rw: 'Ubushobozi bwo Gutunganya Ibikorwa', fr: 'Capacités de Production' },
    subtitle: {
      en: 'End-to-end execution from concept brief to final master delivery',
      rw: 'Imikorere yuzuye kuva ku gitekerezo kugeza ku mushinga urangiye',
      fr: 'Exécution complète, du brief créatif à la livraison du master final',
    },
    content: {
      en: 'Full-cycle creative development covering scripting, location scouting, casting, cinema camera & multi-cam production, location sound, aerial/gimbal capture, offline/online editing, color grading, 2D/3D motion graphics, studio photography, graphic identity, and digital distribution.',
      rw: 'Imirimo yose y’ubuhanzi irimo kwandika script, gushaka aho bikorerwa, gutoranya abakinnyi, kamera za sinema na multi-cam, gufata amajwi, drone na gimbal, guteranya amashusho, amabara, animation ya 2D/3D, sitidiyo y’amafoto, ibirango n’isakazabutumwa.',
      fr: 'Cycle créatif complet couvrant scénario, repérages, casting, tournage cinéma et multi-caméras, prise de son, drone/gimbal, montage, étalonnage, motion 2D/3D, photo studio, identité visuelle et diffusion digitale.',
    },
  },
  approach: {
    enTitle: 'Production Approach',
    title: { en: 'Production Approach', rw: 'Uburyo Dutunganya Imishinga', fr: 'Notre Approche de Production' },
    subtitle: {
      en: 'A structured four-stage creative workflow',
      rw: 'Imikorere isobanutse mu byiciro bine',
      fr: 'Un processus créatif structuré en quatre étapes',
    },
    content: {
      en: '1. Discovery & Editorial Brief — aligning message, audience, and deliverables.\n2. Pre-Production & Casting — scripting, storyboards, talent selection, and scheduling.\n3. Principal Production — disciplined studio or on-location capture across Rwanda.\n4. Post-Production & Distribution — editing, sound mix, color, and multi-format release.',
      rw: '1. Kumenya Intego — guhuza ubutumwa, abagenerwabikorwa n’ibikenewe.\n2. Imyiteguro & Gutoranya Abakinnyi — script, storyboard na gahunda.\n3. Gufata Amashusho — akazi muri sitidiyo cyangwa mu ntara zose z’u Rwanda.\n4. Guteranya & Gusakaza — kunoza amajwi, amabara no gutanga amadosiye yose.',
      fr: '1. Découverte & Brief Éditorial — aligner message, public et livrables.\n2. Pré-Production & Casting — scénario, storyboard, talents et planning.\n3. Tournage Principal — captation rigoureuse en studio ou sur le terrain au Rwanda.\n4. Post-Production & Diffusion — montage, mixage, étalonnage et formats multi-supports.',
    },
  },
  history: {
    enTitle: 'Company History & Registration',
    title: { en: 'Company History & Registration', rw: 'Amateka y’Ikigo & Iyandikishwa', fr: 'Histoire & Immatriculation' },
    subtitle: {
      en: 'Placeholder section awaiting official corporate milestone records',
      rw: 'Igice gitegereje inyandiko zemewe z’amateka y’ikigo',
      fr: 'Section en attente des archives officielles de l’entreprise',
    },
    content: {
      en: 'Placeholder Notice: Official corporate incorporation dates, broadcast registration numbers, and historical milestones of ISOKO TV RWANDA LTD will be published in this section once supplied by company leadership through the Admin Dashboard. Our verified digital channel @ISOKOTVRW remains active for original programming and documentary series.',
      rw: 'Icyitonderwa: Amatariki y’ishingwa ry’ikigo, nimero z’iyandikishwa n’amateka arambuye ya ISOKO TV RWANDA LTD bizashyirwa hano igihe ubuyobozi bw’ikigo buzabitanga. Umuyoboro wacu wemewe wa @ISOKOTVRW ukomeza gukora buri munsi.',
      fr: 'Note : Les dates officielles de création, numéros d’enregistrement et étapes historiques d’ISOKO TV RWANDA LTD seront publiés ici dès transmission par la direction. Notre chaîne officielle @ISOKOTVRW reste active pour nos programmes originaux.',
    },
  },
};

export function getLocalizedProfileSection(
  section: CompanyProfileSection,
  lang: Language
): {
  title: string;
  subtitle?: string;
  content: string;
  valueItems?: { name: string; detail: string }[];
} {
  const defaultValues = Array.isArray(section.metadata?.items)
    ? (section.metadata?.items as { name: string; detail: string }[])
    : undefined;

  if (lang === 'en') {
    return {
      title: section.title,
      subtitle: section.subtitle ?? undefined,
      content: section.content,
      valueItems: defaultValues,
    };
  }

  const copy = PROFILE_COPY[section.sectionKey];
  if (!copy || section.title !== copy.enTitle) {
    return {
      title: section.title,
      subtitle: section.subtitle ?? undefined,
      content: section.content,
      valueItems: defaultValues,
    };
  }

  return {
    title: copy.title[lang],
    subtitle: copy.subtitle[lang],
    content: copy.content[lang],
    valueItems: copy.valueItems?.[lang] ?? defaultValues,
  };
}
