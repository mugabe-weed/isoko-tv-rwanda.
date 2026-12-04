import type { CategoryRecord, SeriesRecord, VideoRecord } from '../types/index.ts';

export const OFFICIAL_YOUTUBE_CHANNEL = {
  handle: '@ISOKOTVRW',
  channelId: 'UClQ7x0H6ihKBGmf8yxbkdBA',
  uploadsPlaylistId: 'UUlQ7x0H6ihKBGmf8yxbkdBA',
  title: 'ISOKO TV RWANDA',
  channelUrl: 'https://www.youtube.com/@ISOKOTVRW',
  subscribeUrl: 'https://www.youtube.com/@ISOKOTVRW?sub_confirmation=1',
  instagramUrl: 'https://www.instagram.com/isokotvrwanda_official/',
  tiktokUrl: 'https://www.tiktok.com/@isokotv_rwanda',
};

export function ytThumb(videoId: string): string {
  return `https://i.ytimg.com/vi/${encodeURIComponent(videoId)}/hqdefault.jpg`;
}

export const INITIAL_CATEGORIES: CategoryRecord[] = [
  {
    id: 'cat-news',
    slug: 'news',
    accentTone: 'red',
    sortOrder: 1,
    name: { en: 'News', rw: 'Amakuru', fr: 'Actualités' },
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
    sortOrder: 2,
    name: { en: 'Entertainment', rw: 'Imyidagaduro', fr: 'Divertissement' },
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
    sortOrder: 3,
    name: { en: 'Interviews', rw: 'Ibiganiro', fr: 'Entretiens' },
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
    sortOrder: 4,
    name: { en: 'Music', rw: 'Umuziki', fr: 'Musique' },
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
    sortOrder: 5,
    name: { en: 'Culture', rw: 'Umuco', fr: 'Culture' },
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
    sortOrder: 6,
    name: { en: 'Lifestyle', rw: 'Imibereho', fr: 'Art de vivre' },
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
    sortOrder: 7,
    name: { en: 'Sports', rw: 'Imikino', fr: 'Sports' },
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
    sortOrder: 8,
    name: { en: 'Education', rw: 'Uburezi', fr: 'Éducation' },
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
    sortOrder: 9,
    name: { en: 'Documentaries', rw: 'Inkuru Mbarankuru', fr: 'Documentaires' },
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
    sortOrder: 10,
    name: { en: 'Special Reports', rw: 'Icyegeranyo', fr: 'Dossiers Spéciaux' },
    description: {
      en: 'Focused special coverage and on-location dispatches from ISOKO TV RWANDA.',
      rw: 'Inkuru zihariye n’ibiganiro byafatiwe aho ibikorwa bibera.',
      fr: 'Reportages spéciaux et couvertures sur le terrain par ISOKO TV RWANDA.',
    },
  },
];

interface RawSeedVideo {
  youtubeId: string;
  title: string;
  description: string;
  publishedAt: string;
  duration: string;
  categorySlug: string;
  secondaryCategorySlug?: string;
  playlistId?: string;
  playlistTitle?: string;
  isFeatured?: boolean;
  isTrending?: boolean;
}

const RAW_OFFICIAL_VIDEOS: RawSeedVideo[] = [
  {
    youtubeId: 'SZF3De5mFDE',
    title: 'MANZERE NA KAMPIRE BARADUSEKEJE MURI BIRTHDAY YA #MUCUNYI - IKIGANIRO KIRAMBUYE',
    description:
      'Ikiganiro kirambuye na Manzere na Kampire mu birori by’isabukuru ya Mucunyi kuri ISOKO TV RWANDA.',
    publishedAt: '2026-11-20T17:28:25+00:00',
    duration: '13:44',
    categorySlug: 'interviews',
    secondaryCategorySlug: 'entertainment',
    isFeatured: true,
    isTrending: true,
  },
  {
    youtubeId: '4f6rX-SOAfs',
    title: "DUTUNGUYE MUCUNYI AHO ATUYE INKURU Y'UBUZIMA BWA MUCUNYI",
    description:
      'Inkuru y’ubuzima bwa Mucunyi mu rugo iwe, yagaragajwe mu cyiciro cya ISOKO V kuri ISOKO TV RWANDA.',
    publishedAt: '2026-11-14T17:20:29+00:00',
    duration: '24:34',
    categorySlug: 'documentaries',
    secondaryCategorySlug: 'special-reports',
    playlistId: 'PLMvdzGYy-v44',
    playlistTitle: 'ISOKO V',
    isFeatured: true,
    isTrending: true,
  },
  {
    youtubeId: 'bHn-aiGAuJQ',
    title: 'GASONGO NANYINA PART 2: MANZERE BARAMUKUBISE KAMPIRE BAMUTESHEJE UMUTWE',
    description:
      'Igice cya kabiri cy’inkuru ya Gasongo na nyina mu rwenya rwa Isoko Comedy kuri ISOKO TV RWANDA.',
    publishedAt: '2026-10-30T17:08:49+00:00',
    duration: '18:07',
    categorySlug: 'entertainment',
    playlistId: 'PLLnY8o2sYX4A',
    playlistTitle: 'ISOKO COMEDY',
    isFeatured: true,
    isTrending: true,
  },
  {
    youtubeId: 'qzDANsaSa-Y',
    title: 'Gasongo Nakadege Mumafaranga ya Merano. ISOKO COMEDY',
    description:
      'Umukino wa Isoko Comedy ugaragaramo Gasongo na Merano mu nkuru y’amafaranga n’akadege.',
    publishedAt: '2026-10-24T16:19:52+00:00',
    duration: '15:58',
    categorySlug: 'entertainment',
    playlistId: 'PLLnY8o2sYX4A',
    playlistTitle: 'ISOKO COMEDY',
  },
  {
    youtubeId: 'ZPQrfInpgKc',
    title: 'UMURWAYI UFITE APETI: MERANO YIMYE GASONGO #Isoko Comedy',
    description:
      'Inkuru ya Isoko Comedy igaruka ku murwayi ufite apeti n’ibiganiro bisekeje hagati ya Merano na Gasongo.',
    publishedAt: '2026-10-20T16:01:23+00:00',
    duration: '18:40',
    categorySlug: 'entertainment',
  },
  {
    youtubeId: 'cBE_NjPDN2E',
    title: 'NYIRIBYONDO Gasongo Yiyiziye Kwishyuza: Isoko Comedy',
    description:
      'Gasongo yiyiziye kwishyuza Nyiribyondo mu gice gishya cya Isoko Comedy kuri ISOKO TV RWANDA.',
    publishedAt: '2026-10-18T18:01:49+00:00',
    duration: '13:53',
    categorySlug: 'entertainment',
    playlistId: 'PLLnY8o2sYX4A',
    playlistTitle: 'ISOKO COMEDY',
  },
  {
    youtubeId: 'QtXppG_Lnzg',
    title: 'KUGIRA UMUTURANYI MUBI ISOKO COMEDY',
    description:
      'Imibanire y’abaturanyi mu Rwanda mu mukino wa Isoko Comedy ugaragaza ingorane z’umuturanyi mubi.',
    publishedAt: '2026-10-14T17:00:30+00:00',
    duration: '20:23',
    categorySlug: 'entertainment',
    secondaryCategorySlug: 'culture',
    playlistId: 'PLLnY8o2sYX4A',
    playlistTitle: 'ISOKO COMEDY',
  },
  {
    youtubeId: 'lFiHq1zLJeY',
    title: 'UMUKOBWA WIKIGALI YIKUNDIYE UMUSHUMBA, PAPA MUCUNYI ISOKO COMEDY',
    description:
      'Inkuru ya Isoko Comedy ihuza umukobwa w’i Kigali n’umushumba mu rugo rwa Papa Mucunyi.',
    publishedAt: '2026-10-06T17:03:37+00:00',
    duration: '12:36',
    categorySlug: 'lifestyle',
    secondaryCategorySlug: 'entertainment',
    playlistId: 'PLLnY8o2sYX4A',
    playlistTitle: 'ISOKO COMEDY',
  },
  {
    youtubeId: 'rImV1i45-z8',
    title: 'AMARUSHANWA YO GUSIMBUKA URIKURAMENDE PART 2, Isoko Comedy.',
    description:
      'Igice cya kabiri cy’amarushanwa yo gusimbuka urukiramende mu mikino n’urwenya rwa Isoko Comedy.',
    publishedAt: '2026-09-30T18:26:05+00:00',
    duration: '9:03',
    categorySlug: 'sports',
    secondaryCategorySlug: 'entertainment',
    playlistId: 'PLLnY8o2sYX4A',
    playlistTitle: 'ISOKO COMEDY',
  },
  {
    youtubeId: 'RTAub4NM4vA',
    title: 'ISOKO COMEDY: PAPA MUCUNYI NA KAMPIRE BAKIRIYE UMUSHUMBA MUSHYA',
    description:
      'Papa Mucunyi na Kampire bakira umushumba mushya mu rugo mu nkuru isekeje ya Isoko Comedy.',
    publishedAt: '2026-09-26T17:50:20+00:00',
    duration: '13:11',
    categorySlug: 'entertainment',
    isTrending: true,
  },
  {
    youtubeId: 'CWI5VNhtvL0',
    title: 'IYO WAHUYE NUMUKUNZI MWAHURIYE KURI FACEBOOK ISOKO COMEDY',
    description:
      'Inkuru ivuga ku ihura ry’abakunzi bamenyaniye ku mbuga nkoranyambaga za Facebook mu rwenya rwa Isoko Comedy.',
    publishedAt: '2026-09-23T17:51:10+00:00',
    duration: '17:36',
    categorySlug: 'lifestyle',
    secondaryCategorySlug: 'entertainment',
    playlistId: 'PLLnY8o2sYX4A',
    playlistTitle: 'ISOKO COMEDY',
    isTrending: true,
  },
  {
    youtubeId: 'Uy1h5xXuoCk',
    title: 'MISS BIGOGWE : Ninde utsindira Imodoka',
    description:
      'Irushanwa rya Miss Bigogwe ryahuje abantu benshi mu gushakisha utsindiye imodoka kuri ISOKO TV RWANDA.',
    publishedAt: '2026-09-20T12:00:00+00:00',
    duration: '23:37',
    categorySlug: 'culture',
    secondaryCategorySlug: 'entertainment',
    isFeatured: true,
    isTrending: true,
  },
  {
    youtubeId: '7votgqRIKrE',
    title: 'PAPA MUCUNYI ABONYE UMUTI WABAGABO',
    description:
      'Igice cy’urwenya rwa Papa Mucunyi cyasohotse ku rutonde rwa Isoko Comedy.',
    publishedAt: '2026-09-16T16:50:49+00:00',
    duration: '16:17',
    categorySlug: 'entertainment',
    playlistId: 'PLLnY8o2sYX4A',
    playlistTitle: 'ISOKO COMEDY',
  },
  {
    youtubeId: 'jyiS6YUlbYU',
    title: "GASONGO NA NYINA: IYO AMANOTA Y'ICYALETA YASOHOTSE WARAKOZE.",
    description:
      'Inkuru ya Gasongo na nyina mu gihe cy’isohoka ry’amanota y’ibizamini bya Leta.',
    publishedAt: '2026-09-13T16:15:11+00:00',
    duration: '14:59',
    categorySlug: 'education',
    secondaryCategorySlug: 'entertainment',
    playlistId: 'PLLnY8o2sYX4A',
    playlistTitle: 'ISOKO COMEDY',
  },
  {
    youtubeId: 'EHXYpsslQmk',
    title: 'NINDE URUSIMBUKA: AMARUSHANWA YO GUSIMBUKA URUKIRAMENDE',
    description:
      'Amarushanwa gakondo yo gusimbuka urukiramende hamwe n’abakinnyi ba Isoko Comedy.',
    publishedAt: '2026-09-11T15:07:53+00:00',
    duration: '16:56',
    categorySlug: 'sports',
    secondaryCategorySlug: 'culture',
    playlistId: 'PLLnY8o2sYX4A',
    playlistTitle: 'ISOKO COMEDY',
  },
  {
    youtubeId: 'aZuSNalmi9o',
    title: 'MUCUNYI YIGIZE UMUKANISHI NONE ARAYIHUHUYE, PAPAWE ABIJE',
    description:
      'Mucunyi yagerageje gukora akazi k’ubukanishi ibintu bihindura isura mu rugo.',
    publishedAt: '2026-09-08T17:13:15+00:00',
    duration: '19:14',
    categorySlug: 'entertainment',
    playlistId: 'PLLnY8o2sYX4A',
    playlistTitle: 'ISOKO COMEDY',
  },
  {
    youtubeId: 'ebhnGlvCA9w',
    title: 'ISOKO COMEDY: Mabukwe wo mubigogwe, Bamuzaniye Umukwe',
    description:
      'Inkuru y’umukwe n’umubano n’ababyeyi bo mu Bigogwe mu cyiciro cya Isoko Comedy.',
    publishedAt: '2026-09-04T16:34:36+00:00',
    duration: '21:59',
    categorySlug: 'culture',
    secondaryCategorySlug: 'entertainment',
    playlistId: 'PLLnY8o2sYX4A',
    playlistTitle: 'ISOKO COMEDY',
  },
  {
    youtubeId: '-NAdV1w2RMs',
    title: 'AMASIGANWA NINDE UTWARA IGIKOMBE?',
    description:
      'Amasiganwa y’amarushanwa yo gushakisha utwara igikombe mu ikipe ya ISOKO TV RWANDA.',
    publishedAt: '2026-08-30T18:04:11+00:00',
    duration: '19:38',
    categorySlug: 'sports',
    secondaryCategorySlug: 'entertainment',
    playlistId: 'PLLnY8o2sYX4A',
    playlistTitle: 'ISOKO COMEDY',
  },
];

export const INITIAL_VIDEOS: VideoRecord[] = RAW_OFFICIAL_VIDEOS.map((item) => ({
  id: item.youtubeId,
  youtubeId: item.youtubeId,
  youtubeTitle: item.title,
  title: item.title,
  youtubeDescription: item.description,
  description: item.description,
  publishedAt: item.publishedAt,
  duration: item.duration,
  thumbnailUrl: ytThumb(item.youtubeId),
  categorySlug: item.categorySlug,
  secondaryCategorySlug: item.secondaryCategorySlug,
  playlistId: item.playlistId,
  playlistTitle: item.playlistTitle,
  isFeatured: Boolean(item.isFeatured),
  isTrending: Boolean(item.isTrending),
  isPublished: true,
  verifiedOfficial: true,
  lastSyncedAt: null,
  statistics: {
    viewCount: null,
    likeCount: null,
    commentCount: null,
    source: 'unavailable',
  },
}));

const byYt = (id: string) => INITIAL_VIDEOS.find((v) => v.youtubeId === id);

const comedyIds = [
  'bHn-aiGAuJQ',
  'qzDANsaSa-Y',
  'cBE_NjPDN2E',
  'QtXppG_Lnzg',
  'lFiHq1zLJeY',
  'rImV1i45-z8',
  'CWI5VNhtvL0',
  '7votgqRIKrE',
  'jyiS6YUlbYU',
  'EHXYpsslQmk',
  'aZuSNalmi9o',
  'ebhnGlvCA9w',
  '-NAdV1w2RMs',
];

export const INITIAL_SERIES: SeriesRecord[] = [
  {
    id: 'series-isoko-comedy',
    slug: 'isoko-comedy',
    youtubePlaylistId: 'PLLnY8o2sYX4A',
    title: 'ISOKO COMEDY',
    description: {
      en: 'Official YouTube playlist featuring Rwandan sketch comedy and community stories with Papa Mucunyi, Gasongo, Kampire, and Manzere.',
      rw: 'Urutonde rwemewe rwa YouTube ruriho imikino y’urwenya nyarwanda n’inkuru za Papa Mucunyi, Gasongo, Kampire na Manzere.',
      fr: 'Playlist officielle YouTube regroupant les comédies rwandaises et récits populaires avec Papa Mucunyi, Gasongo, Kampire et Manzere.',
    },
    thumbnailUrl: ytThumb('bHn-aiGAuJQ'),
    isOfficialPlaylist: true,
    isFeatured: true,
    isPublished: true,
    categorySlug: 'entertainment',
    episodes: comedyIds
      .map((vid, idx, arr) => {
        const video = byYt(vid);
        if (!video) return null;
        return {
          episodeNumber: arr.length - idx,
          videoId: video.id,
          youtubeId: video.youtubeId,
          title: video.title,
          publishedAt: video.publishedAt,
          duration: video.duration,
          thumbnailUrl: video.thumbnailUrl,
        };
      })
      .filter((ep): ep is NonNullable<typeof ep> => ep !== null),
  },
  {
    id: 'series-isoko-v',
    slug: 'isoko-v',
    youtubePlaylistId: 'PLMvdzGYy-v44',
    title: 'ISOKO V',
    description: {
      en: 'Official documentary and personal profile playlist spotlighting life stories and behind-the-scenes visits across Rwanda.',
      rw: 'Urutonde rwemewe ruriho inkuru z’ubuzima n’ibiganiro byihariye byafatiwe mu buzima busanzwe.',
      fr: 'Playlist officielle dédiée aux portraits de vie, documentaires et rencontres sur le terrain au Rwanda.',
    },
    thumbnailUrl: ytThumb('4f6rX-SOAfs'),
    isOfficialPlaylist: true,
    isFeatured: true,
    isPublished: true,
    categorySlug: 'documentaries',
    episodes: ['4f6rX-SOAfs']
      .map((vid, idx, arr) => {
        const video = byYt(vid);
        if (!video) return null;
        return {
          episodeNumber: arr.length - idx,
          videoId: video.id,
          youtubeId: video.youtubeId,
          title: video.title,
          publishedAt: video.publishedAt,
          duration: video.duration,
          thumbnailUrl: video.thumbnailUrl,
        };
      })
      .filter((ep): ep is NonNullable<typeof ep> => ep !== null),
  },
];
