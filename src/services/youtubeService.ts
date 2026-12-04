import { YOUTUBE_CONFIG } from '../config/youtubeConfig';
import { OFFICIAL_SERIES } from '../data/officialSeries';
import { OFFICIAL_VIDEOS } from '../data/officialVideos';
import type { ChannelInfo, Series, Video, VideoStatistics } from '../types';

/**
 * YouTube Service Layer for ISOKO TV RWANDA (@ISOKOTVRW)
 * Connects to the secure backend proxy (`/api/youtube/*`) which holds YOUTUBE_API_KEY
 * strictly on the server and falls back to the verified @ISOKOTVRW catalog when unconfigured.
 */

export interface YouTubeServiceResponse<T> {
  data: T;
  source: 'backend_proxy' | 'verified_catalog';
  error?: string;
}

interface Envelope<T> {
  ok: boolean;
  data: T;
  meta?: {
    source?: string;
    nextPageToken?: string | null;
  };
}

export async function resolveChannelIdByHandle(
  _handle = YOUTUBE_CONFIG.channelHandle
): Promise<YouTubeServiceResponse<string>> {
  const channel = await fetchChannelInfo();
  return {
    data: channel.data.channelId,
    source: channel.source,
  };
}

export async function fetchChannelInfo(): Promise<YouTubeServiceResponse<ChannelInfo>> {
  if (YOUTUBE_CONFIG.useBackendProxy) {
    try {
      const res = await fetch(`${YOUTUBE_CONFIG.backendProxyBaseUrl}/channel`);
      if (res.ok) {
        const json = (await res.json()) as Envelope<ChannelInfo & { source?: string }>;
        return {
          data: json.data,
          source:
            json.data.statisticsStatus === 'connected' ? 'backend_proxy' : 'verified_catalog',
        };
      }
    } catch {
      // Fallback below
    }
  }

  return {
    source: 'verified_catalog',
    data: {
      channelId: YOUTUBE_CONFIG.channelId,
      handle: YOUTUBE_CONFIG.channelHandle,
      title: 'ISOKO TV RWANDA',
      channelUrl: YOUTUBE_CONFIG.channelUrl,
      subscribeUrl: YOUTUBE_CONFIG.subscribeUrl,
      instagramUrl: YOUTUBE_CONFIG.instagramUrl,
      tiktokUrl: YOUTUBE_CONFIG.tiktokUrl,
      subscriberCount: null,
      videoCount: OFFICIAL_VIDEOS.length,
      statisticsStatus: 'unavailable_without_api_proxy',
    },
  };
}

export async function fetchLatestChannelVideos(
  limit = 24
): Promise<YouTubeServiceResponse<Video[]>> {
  if (YOUTUBE_CONFIG.useBackendProxy) {
    try {
      const res = await fetch(
        `${YOUTUBE_CONFIG.backendProxyBaseUrl}/videos?playlistId=${encodeURIComponent(
          YOUTUBE_CONFIG.uploadsPlaylistId
        )}&maxResults=${limit}`
      );
      if (res.ok) {
        const json = (await res.json()) as Envelope<Video[]>;
        return {
          data: json.data,
          source:
            json.meta?.source === 'youtube_api_v3' ? 'backend_proxy' : 'verified_catalog',
        };
      }
    } catch {
      // Fallback below
    }
  }

  const sorted = [...OFFICIAL_VIDEOS]
    .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime())
    .slice(0, limit);

  return {
    data: sorted,
    source: 'verified_catalog',
  };
}

export async function fetchVideoDetails(
  videoId: string
): Promise<YouTubeServiceResponse<Video | null>> {
  if (YOUTUBE_CONFIG.useBackendProxy) {
    try {
      const res = await fetch(
        `${YOUTUBE_CONFIG.backendProxyBaseUrl}/videos/${encodeURIComponent(videoId)}`
      );
      if (res.ok) {
        const json = (await res.json()) as Envelope<Video | null>;
        return {
          data: json.data,
          source:
            json.meta?.source === 'youtube_api_v3' ? 'backend_proxy' : 'verified_catalog',
        };
      }
    } catch {
      // Fallback below
    }
  }

  const match = OFFICIAL_VIDEOS.find((v) => v.youtubeId === videoId || v.id === videoId) ?? null;
  return {
    data: match,
    source: 'verified_catalog',
  };
}

export async function fetchChannelPlaylists(): Promise<YouTubeServiceResponse<Series[]>> {
  if (YOUTUBE_CONFIG.useBackendProxy) {
    try {
      const res = await fetch('/api/series');
      if (res.ok) {
        const json = (await res.json()) as Envelope<Series[]>;
        return { data: json.data, source: 'backend_proxy' };
      }
    } catch {
      // Fallback below
    }
  }

  return {
    data: OFFICIAL_SERIES,
    source: 'verified_catalog',
  };
}

export async function fetchVideoStatistics(
  videoId: string
): Promise<YouTubeServiceResponse<VideoStatistics>> {
  if (YOUTUBE_CONFIG.useBackendProxy) {
    try {
      const res = await fetch(
        `${YOUTUBE_CONFIG.backendProxyBaseUrl}/statistics?id=${encodeURIComponent(videoId)}`
      );
      if (res.ok) {
        const json = (await res.json()) as Envelope<Record<string, VideoStatistics>>;
        const stats = json.data?.[videoId];
        if (stats) {
          return {
            data: stats,
            source:
              stats.source === 'youtube_api_v3' ? 'backend_proxy' : 'verified_catalog',
          };
        }
      }
    } catch {
      // Fallback below
    }
  }

  return {
    data: {
      viewCount: null,
      likeCount: null,
      commentCount: null,
      source: 'unavailable',
    },
    source: 'verified_catalog',
  };
}
