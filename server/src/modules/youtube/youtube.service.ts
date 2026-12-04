import { dbExecute, dbQuery, isDatabaseReady } from '../../config/database.ts';
import { env, hasYoutubeApiKey } from '../../config/environment.ts';
import { INITIAL_SERIES, INITIAL_VIDEOS, OFFICIAL_YOUTUBE_CHANNEL } from '../../data/officialCatalog.ts';
import { BadRequestError } from '../../middleware/errorHandler.ts';
import { recordAuditLog } from '../../services/auditService.ts';
import type { AuthUser } from '../../types/index.ts';
import { generateId } from '../../utils/crypto.ts';
import { videosRepository } from '../videos/videos.repository.ts';

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const cache = new Map<string, CacheEntry<unknown>>();

let lastSyncTimestamp: string | null = null;
let lastSyncCount = 0;

function getCached<T>(key: string): T | null {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return null;
  }
  return entry.value as T;
}

function setCached<T>(key: string, value: T): void {
  cache.set(key, {
    value,
    expiresAt: Date.now() + env.youtube.cacheTtlMs,
  });
}

export function clearYouTubeCache(): void {
  cache.clear();
}

export function parseIso8601Duration(isoDuration: string): string {
  const match = isoDuration.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/);
  if (!match) return '0:00';
  const hours = Number(match[1] || 0);
  const mins = Number(match[2] || 0);
  const secs = Number(match[3] || 0);
  const pad = (n: number) => String(n).padStart(2, '0');
  if (hours > 0) {
    return `${hours}:${pad(mins)}:${pad(secs)}`;
  }
  return `${mins}:${pad(secs)}`;
}

async function fetchYouTubeApi<T>(endpoint: string, params: Record<string, string>): Promise<T> {
  const url = new URL(`https://www.googleapis.com/youtube/v3/${endpoint}`);
  for (const [k, v] of Object.entries(params)) {
    if (v) url.searchParams.set(k, v);
  }
  url.searchParams.set('key', env.youtube.apiKey);

  const response = await fetch(url.toString(), {
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) {
    // Never include API key or raw URL in error messages
    throw new Error(`YouTube Data API v3 returned HTTP ${response.status} on ${endpoint}`);
  }
  return (await response.json()) as T;
}

export const youtubeService = {
  getSyncStatus() {
    return {
      apiKeyConfigured: hasYoutubeApiKey(),
      channelHandle: env.youtube.channelHandle,
      channelId: env.youtube.channelId,
      uploadsPlaylistId: env.youtube.uploadsPlaylistId,
      lastSyncedAt: lastSyncTimestamp,
      lastSyncedCount: lastSyncCount,
    };
  },

  async getChannelInfo() {
    const cacheKey = `channel:${env.youtube.channelId}`;
    const cached = getCached<Record<string, unknown>>(cacheKey);
    if (cached) return { ...cached, cached: true };

    if (!hasYoutubeApiKey()) {
      const { items } = await videosRepository.list({ limit: 100 });
      return {
        channelId: OFFICIAL_YOUTUBE_CHANNEL.channelId,
        handle: OFFICIAL_YOUTUBE_CHANNEL.handle,
        title: OFFICIAL_YOUTUBE_CHANNEL.title,
        channelUrl: OFFICIAL_YOUTUBE_CHANNEL.channelUrl,
        subscribeUrl: OFFICIAL_YOUTUBE_CHANNEL.subscribeUrl,
        instagramUrl: OFFICIAL_YOUTUBE_CHANNEL.instagramUrl,
        tiktokUrl: OFFICIAL_YOUTUBE_CHANNEL.tiktokUrl,
        subscriberCount: null,
        videoCount: items.length,
        statisticsStatus: 'unavailable_without_api_proxy' as const,
        source: 'verified_catalog' as const,
        cached: false,
      };
    }

    const payload = await fetchYouTubeApi<{
      items?: Array<{
        id: string;
        snippet?: { title?: string; customUrl?: string; description?: string };
        statistics?: { subscriberCount?: string; videoCount?: string; viewCount?: string };
        contentDetails?: { relatedPlaylists?: { uploads?: string } };
      }>;
    }>('channels', {
      part: 'snippet,statistics,contentDetails',
      id: env.youtube.channelId,
    });

    const item = payload.items?.[0];
    if (!item) {
      throw new Error('Official ISOKO TV RWANDA channel could not be resolved');
    }

    const result = {
      channelId: item.id,
      handle: item.snippet?.customUrl || OFFICIAL_YOUTUBE_CHANNEL.handle,
      title: item.snippet?.title || OFFICIAL_YOUTUBE_CHANNEL.title,
      description: item.snippet?.description || '',
      channelUrl: OFFICIAL_YOUTUBE_CHANNEL.channelUrl,
      subscribeUrl: OFFICIAL_YOUTUBE_CHANNEL.subscribeUrl,
      instagramUrl: OFFICIAL_YOUTUBE_CHANNEL.instagramUrl,
      tiktokUrl: OFFICIAL_YOUTUBE_CHANNEL.tiktokUrl,
      uploadsPlaylistId:
        item.contentDetails?.relatedPlaylists?.uploads || env.youtube.uploadsPlaylistId,
      subscriberCount: item.statistics?.subscriberCount
        ? Number(item.statistics.subscriberCount)
        : null,
      videoCount: item.statistics?.videoCount ? Number(item.statistics.videoCount) : null,
      viewCount: item.statistics?.viewCount ? Number(item.statistics.viewCount) : null,
      statisticsStatus: 'connected' as const,
      source: 'youtube_api_v3' as const,
    };
    setCached(cacheKey, result);
    return { ...result, cached: false };
  },

  async getVideos(options: {
    playlistId?: string;
    pageToken?: string;
    maxResults?: number;
  }) {
    const playlistId = options.playlistId || env.youtube.uploadsPlaylistId;
    const maxResults = Math.min(Math.max(1, options.maxResults ?? 24), 50);

    if (!hasYoutubeApiKey()) {
      const { items } = await videosRepository.list({
        playlistId:
          playlistId === env.youtube.uploadsPlaylistId ? undefined : playlistId,
        limit: maxResults,
      });
      return {
        items,
        nextPageToken: null,
        source: 'verified_catalog' as const,
      };
    }

    const cacheKey = `videos:${playlistId}:${options.pageToken || ''}:${maxResults}`;
    const cached = getCached<{ items: unknown[]; nextPageToken: string | null; source: 'youtube_api_v3' }>(cacheKey);
    if (cached) return cached;

    const playlistPayload = await fetchYouTubeApi<{
      nextPageToken?: string;
      items?: Array<{
        contentDetails?: { videoId?: string; videoPublishedAt?: string };
        snippet?: {
          title?: string;
          description?: string;
          publishedAt?: string;
          thumbnails?: { high?: { url?: string }; medium?: { url?: string } };
        };
      }>;
    }>('playlistItems', {
      part: 'snippet,contentDetails',
      playlistId,
      maxResults: String(maxResults),
      pageToken: options.pageToken || '',
    });

    const videoIds = (playlistPayload.items ?? [])
      .map((i) => i.contentDetails?.videoId)
      .filter((id): id is string => Boolean(id));

    if (videoIds.length === 0) {
      return { items: [], nextPageToken: null, source: 'youtube_api_v3' as const };
    }

    const detailsPayload = await fetchYouTubeApi<{
      items?: Array<{
        id: string;
        snippet?: {
          channelId?: string;
          title?: string;
          description?: string;
          publishedAt?: string;
          thumbnails?: { high?: { url?: string } };
        };
        contentDetails?: { duration?: string };
        statistics?: { viewCount?: string; likeCount?: string; commentCount?: string };
      }>;
    }>('videos', {
      part: 'snippet,contentDetails,statistics',
      id: videoIds.join(','),
    });

    const mapped = (detailsPayload.items ?? [])
      .filter((item) => item.snippet?.channelId === env.youtube.channelId)
      .map((item) => ({
        youtubeId: item.id,
        youtubeTitle: item.snippet?.title || '',
        youtubeDescription: item.snippet?.description || '',
        publishedAt: item.snippet?.publishedAt || new Date().toISOString(),
        duration: parseIso8601Duration(item.contentDetails?.duration || ''),
        thumbnailUrl:
          item.snippet?.thumbnails?.high?.url ||
          `https://i.ytimg.com/vi/${encodeURIComponent(item.id)}/hqdefault.jpg`,
        viewCount: item.statistics?.viewCount ? Number(item.statistics.viewCount) : null,
        likeCount: item.statistics?.likeCount ? Number(item.statistics.likeCount) : null,
        commentCount: item.statistics?.commentCount
          ? Number(item.statistics.commentCount)
          : null,
      }));

    await videosRepository.upsertSyncedFromYouTube(mapped);

    const { items: storedVideos } = await videosRepository.list({ limit: 100 });
    const byYt = new Map(storedVideos.map((v) => [v.youtubeId, v]));
    const ordered = mapped.map((m) => byYt.get(m.youtubeId)).filter(Boolean);

    const result = {
      items: ordered,
      nextPageToken: playlistPayload.nextPageToken ?? null,
      source: 'youtube_api_v3' as const,
    };
    setCached(cacheKey, result);
    return result;
  },

  async getVideoById(videoId: string) {
    if (!/^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
      throw new BadRequestError('Invalid YouTube video ID format');
    }

    if (!hasYoutubeApiKey()) {
      const local = await videosRepository.findByIdOrYoutubeId(videoId);
      return { item: local, source: 'verified_catalog' as const };
    }

    const detailsPayload = await fetchYouTubeApi<{
      items?: Array<{
        id: string;
        snippet?: {
          channelId?: string;
          title?: string;
          description?: string;
          publishedAt?: string;
          thumbnails?: { high?: { url?: string } };
        };
        contentDetails?: { duration?: string };
        statistics?: { viewCount?: string; likeCount?: string; commentCount?: string };
      }>;
    }>('videos', {
      part: 'snippet,contentDetails,statistics',
      id: videoId,
    });

    const item = detailsPayload.items?.[0];
    if (!item || item.snippet?.channelId !== env.youtube.channelId) {
      return { item: null, source: 'youtube_api_v3' as const };
    }

    await videosRepository.upsertSyncedFromYouTube([
      {
        youtubeId: item.id,
        youtubeTitle: item.snippet?.title || '',
        youtubeDescription: item.snippet?.description || '',
        publishedAt: item.snippet?.publishedAt || new Date().toISOString(),
        duration: parseIso8601Duration(item.contentDetails?.duration || ''),
        thumbnailUrl:
          item.snippet?.thumbnails?.high?.url ||
          `https://i.ytimg.com/vi/${encodeURIComponent(item.id)}/hqdefault.jpg`,
        viewCount: item.statistics?.viewCount ? Number(item.statistics.viewCount) : null,
        likeCount: item.statistics?.likeCount ? Number(item.statistics.likeCount) : null,
        commentCount: item.statistics?.commentCount
          ? Number(item.statistics.commentCount)
          : null,
      },
    ]);

    const updated = await videosRepository.findByIdOrYoutubeId(videoId);
    return { item: updated, source: 'youtube_api_v3' as const };
  },

  async getPlaylists() {
    if (!hasYoutubeApiKey()) {
      if (isDatabaseReady()) {
        const rows = await dbQuery<
          Array<{
            youtube_playlist_id: string;
            title: string;
            description: string | null;
            thumbnail_url: string | null;
            item_count: number;
          } & import('mysql2/promise').RowDataPacket>
        >('SELECT youtube_playlist_id, title, description, thumbnail_url, item_count FROM playlists ORDER BY created_at DESC');
        if (rows.length > 0) {
          return {
            items: rows.map((p) => ({
              youtubePlaylistId: p.youtube_playlist_id,
              title: p.title,
              description: p.description || '',
              thumbnailUrl: p.thumbnail_url || '',
              itemCount: Number(p.item_count ?? 0),
            })),
            source: 'verified_catalog' as const,
          };
        }
      }
      return {
        items: INITIAL_SERIES.map((s) => ({
          youtubePlaylistId: s.youtubePlaylistId,
          title: s.title,
          description: s.description.en,
          thumbnailUrl: s.thumbnailUrl,
          itemCount: s.episodes.length,
        })),
        source: 'verified_catalog' as const,
      };
    }

    const cacheKey = `playlists:${env.youtube.channelId}`;
    const cached = getCached<{ items: unknown[]; source: 'youtube_api_v3' }>(cacheKey);
    if (cached) return cached;

    const payload = await fetchYouTubeApi<{
      items?: Array<{
        id: string;
        snippet?: {
          title?: string;
          description?: string;
          thumbnails?: { high?: { url?: string } };
        };
        contentDetails?: { itemCount?: number };
      }>;
    }>('playlists', {
      part: 'snippet,contentDetails',
      channelId: env.youtube.channelId,
      maxResults: '25',
    });

    const items = (payload.items ?? []).map((p) => ({
      youtubePlaylistId: p.id,
      title: p.snippet?.title || '',
      description: p.snippet?.description || '',
      thumbnailUrl: p.snippet?.thumbnails?.high?.url || '',
      itemCount: p.contentDetails?.itemCount ?? 0,
    }));

    if (isDatabaseReady()) {
      for (const pl of items) {
        await dbExecute(
          `INSERT INTO playlists (id, youtube_playlist_id, title, description, thumbnail_url, item_count, last_synced_at)
           VALUES (?, ?, ?, ?, ?, ?, NOW())
           ON DUPLICATE KEY UPDATE
             title = VALUES(title),
             description = VALUES(description),
             thumbnail_url = VALUES(thumbnail_url),
             item_count = VALUES(item_count),
             last_synced_at = NOW()`,
          [
            generateId('pl'),
            pl.youtubePlaylistId,
            pl.title,
            pl.description,
            pl.thumbnailUrl,
            pl.itemCount,
          ]
        );
      }
    }

    const result = { items, source: 'youtube_api_v3' as const };
    setCached(cacheKey, result);
    return result;
  },

  async getStatistics(ids: string[]) {
    const cleanIds = ids.filter((id) => /^[a-zA-Z0-9_-]{11}$/.test(id)).slice(0, 50);
    if (cleanIds.length === 0) {
      return { items: {}, source: 'unavailable' as const };
    }

    if (!hasYoutubeApiKey()) {
      const items: Record<
        string,
        { viewCount: number | null; likeCount: number | null; commentCount: number | null; source: 'unavailable' }
      > = {};
      for (const id of cleanIds) {
        items[id] = {
          viewCount: null,
          likeCount: null,
          commentCount: null,
          source: 'unavailable',
        };
      }
      return { items, source: 'unavailable' as const };
    }

    const detailsPayload = await fetchYouTubeApi<{
      items?: Array<{
        id: string;
        snippet?: { channelId?: string };
        statistics?: { viewCount?: string; likeCount?: string; commentCount?: string };
      }>;
    }>('videos', {
      part: 'snippet,statistics',
      id: cleanIds.join(','),
    });

    const items: Record<
      string,
      { viewCount: number | null; likeCount: number | null; commentCount: number | null; source: 'youtube_api_v3' }
    > = {};

    for (const v of detailsPayload.items ?? []) {
      if (v.snippet?.channelId !== env.youtube.channelId) continue;
      items[v.id] = {
        viewCount: v.statistics?.viewCount ? Number(v.statistics.viewCount) : null,
        likeCount: v.statistics?.likeCount ? Number(v.statistics.likeCount) : null,
        commentCount: v.statistics?.commentCount ? Number(v.statistics.commentCount) : null,
        source: 'youtube_api_v3',
      };
    }

    return { items, source: 'youtube_api_v3' as const };
  },

  async syncChannelNow(actor?: AuthUser, ipAddress?: string) {
    clearYouTubeCache();
    if (!hasYoutubeApiKey()) {
      lastSyncTimestamp = new Date().toISOString();
      lastSyncCount = INITIAL_VIDEOS.length;
      if (actor) {
        await recordAuditLog({
          actorUserId: actor.id,
          actorEmail: actor.email,
          action: 'YOUTUBE_SYNC_CATALOG_CHECK',
          resourceType: 'youtube',
          resourceId: env.youtube.channelId,
          metadata: { mode: 'verified_catalog_no_api_key', count: INITIAL_VIDEOS.length },
          ipAddress,
        });
      }
      return {
        synced: false,
        mode: 'verified_catalog',
        message: 'YOUTUBE_API_KEY is not configured on the server; verified catalog remains active.',
        syncedCount: 0,
        lastSyncedAt: lastSyncTimestamp,
      };
    }

    const res = await this.getVideos({
      playlistId: env.youtube.uploadsPlaylistId,
      maxResults: 50,
    });
    lastSyncTimestamp = new Date().toISOString();
    lastSyncCount = res.items.length;

    if (actor) {
      await recordAuditLog({
        actorUserId: actor.id,
        actorEmail: actor.email,
        action: 'YOUTUBE_SYNC_LIVE',
        resourceType: 'youtube',
        resourceId: env.youtube.channelId,
        metadata: { count: res.items.length },
        ipAddress,
      });
    }

    return {
      synced: true,
      mode: 'youtube_api_v3',
      syncedCount: res.items.length,
      lastSyncedAt: lastSyncTimestamp,
    };
  },
};
