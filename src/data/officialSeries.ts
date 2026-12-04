import { getYouTubeThumbnailUrl } from '../config/youtubeConfig';
import type { Series } from '../types';
import { OFFICIAL_VIDEOS } from './officialVideos';

const byId = (id: string) => OFFICIAL_VIDEOS.find((v) => v.youtubeId === id);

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

const isokoVIds = ['4f6rX-SOAfs'];

export const OFFICIAL_SERIES: Series[] = [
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
    thumbnailUrl: getYouTubeThumbnailUrl('bHn-aiGAuJQ', 'hqdefault'),
    isOfficialPlaylist: true,
    isFeatured: true,
    categorySlug: 'entertainment',
    episodes: comedyIds
      .map((vid, idx, arr) => {
        const video = byId(vid);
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
    thumbnailUrl: getYouTubeThumbnailUrl('4f6rX-SOAfs', 'hqdefault'),
    isOfficialPlaylist: true,
    isFeatured: true,
    categorySlug: 'documentaries',
    episodes: isokoVIds
      .map((vid, idx, arr) => {
        const video = byId(vid);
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
