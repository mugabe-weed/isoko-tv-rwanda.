import type { CommunityComment } from '../types';

/**
 * Demonstration community comments for frontend UI preview.
 * Explicitly marked with `isDemoData: true` so they are never presented
 * as real audience feedback until a backend database is connected.
 */
export const DEMO_COMMENTS: CommunityComment[] = [
  {
    id: 'demo-c1',
    videoId: '4f6rX-SOAfs',
    videoTitle: "DUTUNGUYE MUCUNYI AHO ATUYE INKURU Y'UBUZIMA BWA MUCUNYI",
    categorySlug: 'documentaries',
    authorName: 'Jean Claude Habimana',
    authorLocation: 'Kigali, Rwanda',
    content:
      'Sample preview comment: Seeing the real-life story behind Mucunyi gave me a whole new appreciation for the work your production team puts in.',
    createdAt: '2026-11-16T10:15:00+00:00',
    likesCount: 18,
    status: 'approved',
    isDemoData: true,
  },
  {
    id: 'demo-c2',
    videoId: 'SZF3De5mFDE',
    videoTitle: 'MANZERE NA KAMPIRE BARADUSEKEJE MURI BIRTHDAY YA #MUCUNYI - IKIGANIRO KIRAMBUYE',
    categorySlug: 'interviews',
    authorName: 'Aline Uwase',
    authorLocation: 'Musanze, Rwanda',
    content:
      'Sample preview comment: Manzere and Kampire bring natural warmth to every conversation. Looking forward to more extended interviews.',
    createdAt: '2026-11-21T14:40:00+00:00',
    likesCount: 12,
    status: 'approved',
    isDemoData: true,
  },
  {
    id: 'demo-c3',
    videoId: 'Uy1h5xXuoCk',
    videoTitle: 'MISS BIGOGWE : Ninde utsindira Imodoka',
    categorySlug: 'culture',
    authorName: 'Patrick Ndayisenga',
    authorLocation: 'Rubavu, Rwanda',
    content:
      'Sample preview comment: Bigogwe landscapes and community energy always shine on screen. Great storytelling from the crew.',
    createdAt: '2026-10-05T09:20:00+00:00',
    likesCount: 9,
    status: 'approved',
    isDemoData: true,
  },
  {
    id: 'demo-c4',
    videoId: 'bHn-aiGAuJQ',
    videoTitle: 'GASONGO NANYINA PART 2: MANZERE BARAMUKUBISE KAMPIRE BAMUTESHEJE UMUTWE',
    categorySlug: 'entertainment',
    authorName: 'Clarisse Mukamana',
    authorLocation: 'Huye, Rwanda',
    content:
      'Sample preview comment: Isoko Comedy keeps family evenings lively. Hoping to see Part 3 soon!',
    createdAt: '2026-11-02T19:05:00+00:00',
    likesCount: 14,
    status: 'pending',
    isDemoData: true,
  },
];
