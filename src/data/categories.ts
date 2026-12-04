import type { Category } from '../types';

export const CATEGORIES: Category[] = [
  {
    id: 'cat-news',
    slug: 'news',
    accentTone: 'red',
    name: {
      en: 'News',
      rw: 'Amakuru',
      fr: 'Actualités',
    },
    description: {
      en: 'Current events, civic updates, and community developments across Rwanda.',
      rw: 'Amakuru agezweho, ibikorwa rusange n’ibyabereye mu Rwanda.',
      fr: 'Actualités nationales, événements civiques et informations des communautés au Rwanda.',
    },
  },
  {
    id: 'cat-entertainment',
    slug: 'entertainment',
    accentTone: 'gold',
    name: {
      en: 'Entertainment',
      rw: 'Imyidagaduro',
      fr: 'Divertissement',
    },
    description: {
      en: 'Original Rwandan comedy sketches, drama stories, and popular Isoko Comedy episodes.',
      rw: 'Urwenya nyarwanda, amakinamico n’ibice bya Isoko Comedy bikunzwe.',
      fr: 'Comédies rwandaises originales, sketchs et épisodes populaires d’Isoko Comedy.',
    },
  },
  {
    id: 'cat-interviews',
    slug: 'interviews',
    accentTone: 'red',
    name: {
      en: 'Interviews',
      rw: 'Ibiganiro',
      fr: 'Entretiens',
    },
    description: {
      en: 'In-depth conversations with creators, performers, and community voices.',
      rw: 'Ibiganiro birambuye n’abahanzi, abakinnyi ba sinema n’abandi batanga ibitekerezo.',
      fr: 'Entretiens approfondis avec des créateurs, acteurs et personnalités locales.',
    },
  },
  {
    id: 'cat-music',
    slug: 'music',
    accentTone: 'gold',
    name: {
      en: 'Music',
      rw: 'Umuziki',
      fr: 'Musique',
    },
    description: {
      en: 'Rwandan artists, acoustic sessions, and contemporary sound stories.',
      rw: 'Abahanzi nyarwanda, indirimbo n’inkuru z’umuziki ugezweho.',
      fr: 'Artistes rwandais, sessions musicales et actualités de la scène musicale.',
    },
  },
  {
    id: 'cat-culture',
    slug: 'culture',
    accentTone: 'gold',
    name: {
      en: 'Culture',
      rw: 'Umuco',
      fr: 'Culture',
    },
    description: {
      en: 'Traditions, social storytelling, regional life, and heritage from across Rwanda.',
      rw: 'Umuco nyarwanda, imibereho y’abaturage n’inkuru z’ahantu nyaburanga.',
      fr: 'Traditions, récits sociaux, vie régionale et patrimoine culturel du Rwanda.',
    },
  },
  {
    id: 'cat-lifestyle',
    slug: 'lifestyle',
    accentTone: 'red',
    name: {
      en: 'Lifestyle',
      rw: 'Imibereho',
      fr: 'Art de vivre',
    },
    description: {
      en: 'Everyday life, urban and rural experiences, relationships, and modern living.',
      rw: 'Ubuzima bwa buri munsi, imibanire n’imibereho mu mijyi no mu cyaro.',
      fr: 'Vie quotidienne, relations sociales et réalités contemporaines au Rwanda.',
    },
  },
  {
    id: 'cat-sports',
    slug: 'sports',
    accentTone: 'red',
    name: {
      en: 'Sports',
      rw: 'Imikino',
      fr: 'Sports',
    },
    description: {
      en: 'Athletic challenges, traditional games like urukiramende, and sporting moments.',
      rw: 'Amarushanwa, imikino gakondo nko gusimbuka urukiramende n’indi mikino.',
      fr: 'Compétitions, sports traditionnels comme l’urukiramende et défis sportifs.',
    },
  },
  {
    id: 'cat-education',
    slug: 'education',
    accentTone: 'gold',
    name: {
      en: 'Education',
      rw: 'Uburezi',
      fr: 'Éducation',
    },
    description: {
      en: 'School life, exam moments, youth guidance, and informative social themes.',
      rw: 'Ubuzima bw’ishuri, amanota y’ibizamini bya Leta n’inyigisho ku rubyiruko.',
      fr: 'Vie scolaire, résultats d’examens, orientation des jeunes et récits éducatifs.',
    },
  },
  {
    id: 'cat-documentaries',
    slug: 'documentaries',
    accentTone: 'gold',
    name: {
      en: 'Documentaries',
      rw: 'Inkuru Mbarankuru',
      fr: 'Documentaires',
    },
    description: {
      en: 'Personal life stories, behind-the-scenes portraits, and long-form features.',
      rw: 'Inkuru z’ubuzima bwite bw’abantu n’imibereho yabo mu buzima busanzwe.',
      fr: 'Portraits de vie, récits documentaires et reportages immersifs.',
    },
  },
  {
    id: 'cat-special-reports',
    slug: 'special-reports',
    accentTone: 'red',
    name: {
      en: 'Special Reports',
      rw: 'Icyegeranyo',
      fr: 'Dossiers Spéciaux',
    },
    description: {
      en: 'Focused special coverage and on-location dispatches from ISOKO TV RWANDA.',
      rw: 'Inkuru zihariye n’ibiganiro byafatiwe aho ibikorwa bibera.',
      fr: 'Reportages spéciaux et couvertures sur le terrain par ISOKO TV RWANDA.',
    },
  },
];
