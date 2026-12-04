import type { RowDataPacket } from 'mysql2/promise';
import { dbExecute, dbQuery, isDatabaseReady } from '../../config/database.ts';
import { previewStore } from '../../services/previewStore.ts';
import type { VideoRecord } from '../../types/index.ts';
import { generateId } from '../../utils/crypto.ts';

interface VideoRow extends RowDataPacket {
  id: string;
  youtube_id: string;
  youtube_title: string;
  editorial_title: string | null;
  youtube_description: string;
  editorial_description: string | null;
  published_at: Date | string;
  duration: string;
  thumbnail_url: string;
  primary_category_slug: string;
  secondary_category_slug: string | null;
  playlist_id: string | null;
  playlist_title: string | null;
  is_featured: number;
  is_trending: number;
  is_published: number;
  verified_official: number;
  view_count: number | null;
  like_count: number | null;
  comment_count: number | null;
  stats_source: 'youtube_api_v3' | 'unavailable';
  last_synced_at: Date | string | null;
}

function mapRowToVideo(row: VideoRow): VideoRecord {
  const youtubeTitle = row.youtube_title;
  const editorialTitle = row.editorial_title ?? undefined;
  const youtubeDescription = row.youtube_description;
  const editorialDescription = row.editorial_description ?? undefined;

  return {
    id: row.id,
    youtubeId: row.youtube_id,
    youtubeTitle,
    editorialTitle,
    title: editorialTitle || youtubeTitle,
    youtubeDescription,
    editorialDescription,
    description: editorialDescription || youtubeDescription,
    publishedAt: new Date(row.published_at).toISOString(),
    duration: row.duration,
    thumbnailUrl: row.thumbnail_url,
    categorySlug: row.primary_category_slug,
    secondaryCategorySlug: row.secondary_category_slug ?? undefined,
    playlistId: row.playlist_id ?? undefined,
    playlistTitle: row.playlist_title ?? undefined,
    isFeatured: Boolean(row.is_featured),
    isTrending: Boolean(row.is_trending),
    isPublished: Boolean(row.is_published),
    verifiedOfficial: Boolean(row.verified_official),
    lastSyncedAt: row.last_synced_at ? new Date(row.last_synced_at).toISOString() : null,
    statistics: {
      viewCount: row.view_count !== null ? Number(row.view_count) : null,
      likeCount: row.like_count !== null ? Number(row.like_count) : null,
      commentCount: row.comment_count !== null ? Number(row.comment_count) : null,
      source: row.stats_source,
    },
  };
}

function parseDurationSeconds(duration: string): number {
  const parts = duration.split(':').map((p) => Number(p) || 0);
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return parts[0] || 0;
}

function toMysqlDatetime(iso: string): string {
  const d = new Date(iso);
  return (Number.isNaN(d.getTime()) ? new Date() : d).toISOString().slice(0, 19).replace('T', ' ');
}

export interface VideoFilterOptions {
  category?: string;
  search?: string;
  featured?: boolean;
  trending?: boolean;
  playlistId?: string;
  sort?: 'latest' | 'featured' | 'duration';
  includeUnpublished?: boolean;
  page?: number;
  limit?: number;
}

interface CountRow extends RowDataPacket {
  total: number;
}

export const videosRepository = {
  async list(filters: VideoFilterOptions = {}): Promise<{ items: VideoRecord[]; total: number }> {
    const page = Math.max(1, Math.floor(Number(filters.page ?? 1) || 1));
    const limit = Math.min(Math.max(1, Math.floor(Number(filters.limit ?? 50) || 50)), 100);
    const offset = (page - 1) * limit;

    if (isDatabaseReady()) {
      const clauses: string[] = [];
      const params: unknown[] = [];

      if (!filters.includeUnpublished) {
        clauses.push('is_published = 1');
      }
      if (filters.category && filters.category !== 'all') {
        clauses.push('(primary_category_slug = ? OR secondary_category_slug = ?)');
        params.push(filters.category, filters.category);
      }
      if (filters.featured !== undefined) {
        clauses.push('is_featured = ?');
        params.push(filters.featured ? 1 : 0);
      }
      if (filters.trending !== undefined) {
        clauses.push('is_trending = ?');
        params.push(filters.trending ? 1 : 0);
      }
      if (filters.playlistId) {
        clauses.push('playlist_id = ?');
        params.push(filters.playlistId);
      }
      if (filters.search && filters.search.trim()) {
        const likePattern = `%${filters.search.trim().toLowerCase()}%`;
        clauses.push(
          `(LOWER(COALESCE(editorial_title, youtube_title)) LIKE ?
            OR LOWER(youtube_title) LIKE ?
            OR LOWER(COALESCE(editorial_description, youtube_description)) LIKE ?
            OR LOWER(youtube_description) LIKE ?
            OR LOWER(primary_category_slug) LIKE ?
            OR LOWER(COALESCE(playlist_title, '')) LIKE ?
            OR LOWER(youtube_id) LIKE ?)`
        );
        params.push(
          likePattern,
          likePattern,
          likePattern,
          likePattern,
          likePattern,
          likePattern,
          likePattern
        );
      }

      const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
      let orderSql = 'ORDER BY published_at DESC';
      if (filters.sort === 'featured') {
        orderSql = 'ORDER BY is_featured DESC, published_at DESC';
      } else if (filters.sort === 'duration') {
        orderSql =
          "ORDER BY (CASE WHEN LENGTH(duration) - LENGTH(REPLACE(duration, ':', '')) = 2 THEN CAST(SUBSTRING_INDEX(duration, ':', 1) AS UNSIGNED) * 3600 + CAST(SUBSTRING_INDEX(SUBSTRING_INDEX(duration, ':', 2), ':', -1) AS UNSIGNED) * 60 + CAST(SUBSTRING_INDEX(duration, ':', -1) AS UNSIGNED) ELSE CAST(SUBSTRING_INDEX(duration, ':', 1) AS UNSIGNED) * 60 + CAST(SUBSTRING_INDEX(duration, ':', -1) AS UNSIGNED) END) DESC, published_at DESC";
      }

      const countRows = await dbQuery<CountRow[]>(
        `SELECT COUNT(*) AS total FROM videos ${whereSql}`,
        params
      );
      const total = Number(countRows[0]?.total ?? 0);

      const rows = await dbQuery<VideoRow[]>(
        `SELECT * FROM videos ${whereSql} ${orderSql} LIMIT ${limit} OFFSET ${offset}`,
        params
      );
      return { items: rows.map(mapRowToVideo), total };
    }

    let items = [...previewStore.videos];

    if (!filters.includeUnpublished) {
      items = items.filter((v) => v.isPublished);
    }
    if (filters.category && filters.category !== 'all') {
      items = items.filter(
        (v) =>
          v.categorySlug === filters.category || v.secondaryCategorySlug === filters.category
      );
    }
    if (filters.featured !== undefined) {
      items = items.filter((v) => v.isFeatured === filters.featured);
    }
    if (filters.trending !== undefined) {
      items = items.filter((v) => v.isTrending === filters.trending);
    }
    if (filters.playlistId) {
      items = items.filter((v) => v.playlistId === filters.playlistId);
    }
    if (filters.search) {
      const q = filters.search.trim().toLowerCase();
      items = items.filter(
        (v) =>
          v.title.toLowerCase().includes(q) ||
          v.description.toLowerCase().includes(q) ||
          v.categorySlug.toLowerCase().includes(q) ||
          (v.playlistTitle?.toLowerCase().includes(q) ?? false) ||
          v.youtubeId.toLowerCase().includes(q)
      );
    }

    if (filters.sort === 'featured') {
      items.sort(
        (a, b) =>
          Number(b.isFeatured) - Number(a.isFeatured) ||
          new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
      );
    } else if (filters.sort === 'duration') {
      items.sort((a, b) => parseDurationSeconds(b.duration) - parseDurationSeconds(a.duration));
    } else {
      items.sort(
        (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
      );
    }

    const total = items.length;
    return { items: items.slice(offset, offset + limit), total };
  },

  async findByIdOrYoutubeId(idOrYt: string): Promise<VideoRecord | null> {
    if (isDatabaseReady()) {
      const rows = await dbQuery<VideoRow[]>(
        'SELECT * FROM videos WHERE id = ? OR youtube_id = ? LIMIT 1',
        [idOrYt, idOrYt]
      );
      return rows[0] ? mapRowToVideo(rows[0]) : null;
    }

    return (
      previewStore.videos.find((v) => v.id === idOrYt || v.youtubeId === idOrYt) ?? null
    );
  },

  async create(input: {
    youtubeId: string;
    title: string;
    description: string;
    publishedAt?: string;
    duration: string;
    thumbnailUrl?: string;
    categorySlug: string;
    secondaryCategorySlug?: string;
    playlistId?: string;
    playlistTitle?: string;
    isFeatured?: boolean;
    isTrending?: boolean;
    isPublished?: boolean;
    verifiedOfficial?: boolean;
  }): Promise<VideoRecord> {
    const id = generateId('vid');
    const publishedAt = input.publishedAt || new Date().toISOString();
    const thumbnailUrl =
      input.thumbnailUrl ||
      `https://i.ytimg.com/vi/${encodeURIComponent(input.youtubeId)}/hqdefault.jpg`;

    if (isDatabaseReady()) {
      await dbExecute(
        `INSERT INTO videos
          (id, youtube_id, youtube_title, editorial_title, youtube_description, editorial_description,
           published_at, duration, thumbnail_url, primary_category_slug, secondary_category_slug,
           playlist_id, playlist_title, is_featured, is_trending, is_published, verified_official, stats_source)
         VALUES (?, ?, ?, NULL, ?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'unavailable')`,
        [
          id,
          input.youtubeId,
          input.title,
          input.description,
          toMysqlDatetime(publishedAt),
          input.duration,
          thumbnailUrl,
          input.categorySlug,
          input.secondaryCategorySlug ?? null,
          input.playlistId ?? null,
          input.playlistTitle ?? null,
          input.isFeatured ? 1 : 0,
          input.isTrending ? 1 : 0,
          input.isPublished === false ? 0 : 1,
          input.verifiedOfficial ? 1 : 0,
        ]
      );
      const created = await this.findByIdOrYoutubeId(id);
      if (!created) throw new Error('Failed to load created video');
      return created;
    }

    if (previewStore.videos.some((v) => v.youtubeId === input.youtubeId)) {
      const err = new Error('Video with this YouTube ID already exists') as Error & { code?: string };
      err.code = 'ER_DUP_ENTRY';
      throw err;
    }

    const record: VideoRecord = {
      id,
      youtubeId: input.youtubeId,
      youtubeTitle: input.title,
      title: input.title,
      youtubeDescription: input.description,
      description: input.description,
      publishedAt,
      duration: input.duration,
      thumbnailUrl,
      categorySlug: input.categorySlug,
      secondaryCategorySlug: input.secondaryCategorySlug,
      playlistId: input.playlistId,
      playlistTitle: input.playlistTitle,
      isFeatured: Boolean(input.isFeatured),
      isTrending: Boolean(input.isTrending),
      isPublished: input.isPublished !== false,
      verifiedOfficial: Boolean(input.verifiedOfficial),
      lastSyncedAt: null,
      statistics: {
        viewCount: null,
        likeCount: null,
        commentCount: null,
        source: 'unavailable',
      },
    };
    previewStore.videos.unshift(record);
    return record;
  },

  async update(
    idOrYt: string,
    patch: {
      editorialTitle?: string | null;
      editorialDescription?: string | null;
      categorySlug?: string;
      secondaryCategorySlug?: string | null;
      duration?: string;
      isFeatured?: boolean;
      isTrending?: boolean;
      isPublished?: boolean;
      playlistId?: string | null;
      playlistTitle?: string | null;
    }
  ): Promise<VideoRecord | null> {
    const existing = await this.findByIdOrYoutubeId(idOrYt);
    if (!existing) return null;

    const nextEditorialTitle =
      patch.editorialTitle !== undefined
        ? patch.editorialTitle?.trim() || null
        : existing.editorialTitle ?? null;
    const nextEditorialDesc =
      patch.editorialDescription !== undefined
        ? patch.editorialDescription?.trim() || null
        : existing.editorialDescription ?? null;

    if (isDatabaseReady()) {
      await dbExecute(
        `UPDATE videos SET
          editorial_title = ?,
          editorial_description = ?,
          primary_category_slug = COALESCE(?, primary_category_slug),
          secondary_category_slug = ?,
          duration = COALESCE(?, duration),
          is_featured = COALESCE(?, is_featured),
          is_trending = COALESCE(?, is_trending),
          is_published = COALESCE(?, is_published),
          playlist_id = ?,
          playlist_title = ?
         WHERE id = ?`,
        [
          nextEditorialTitle,
          nextEditorialDesc,
          patch.categorySlug ?? null,
          patch.secondaryCategorySlug !== undefined
            ? patch.secondaryCategorySlug
            : existing.secondaryCategorySlug ?? null,
          patch.duration ?? null,
          patch.isFeatured !== undefined ? (patch.isFeatured ? 1 : 0) : null,
          patch.isTrending !== undefined ? (patch.isTrending ? 1 : 0) : null,
          patch.isPublished !== undefined ? (patch.isPublished ? 1 : 0) : null,
          patch.playlistId !== undefined ? patch.playlistId : existing.playlistId ?? null,
          patch.playlistTitle !== undefined ? patch.playlistTitle : existing.playlistTitle ?? null,
          existing.id,
        ]
      );
      return this.findByIdOrYoutubeId(existing.id);
    }

    if (patch.editorialTitle !== undefined) {
      existing.editorialTitle = nextEditorialTitle ?? undefined;
      existing.title = existing.editorialTitle || existing.youtubeTitle;
    }
    if (patch.editorialDescription !== undefined) {
      existing.editorialDescription = nextEditorialDesc ?? undefined;
      existing.description = existing.editorialDescription || existing.youtubeDescription;
    }
    if (patch.categorySlug !== undefined) existing.categorySlug = patch.categorySlug;
    if (patch.secondaryCategorySlug !== undefined) {
      existing.secondaryCategorySlug = patch.secondaryCategorySlug ?? undefined;
    }
    if (patch.duration !== undefined) existing.duration = patch.duration;
    if (patch.isFeatured !== undefined) existing.isFeatured = patch.isFeatured;
    if (patch.isTrending !== undefined) existing.isTrending = patch.isTrending;
    if (patch.isPublished !== undefined) existing.isPublished = patch.isPublished;
    if (patch.playlistId !== undefined) existing.playlistId = patch.playlistId ?? undefined;
    if (patch.playlistTitle !== undefined) existing.playlistTitle = patch.playlistTitle ?? undefined;

    return existing;
  },

  async remove(idOrYt: string): Promise<boolean> {
    const existing = await this.findByIdOrYoutubeId(idOrYt);
    if (!existing) return false;

    if (isDatabaseReady()) {
      const res = await dbExecute('DELETE FROM videos WHERE id = ?', [existing.id]);
      return res.affectedRows > 0;
    }

    const idx = previewStore.videos.findIndex((v) => v.id === existing.id);
    if (idx === -1) return false;
    previewStore.videos.splice(idx, 1);
    return true;
  },

  async upsertSyncedFromYouTube(items: {
    youtubeId: string;
    youtubeTitle: string;
    youtubeDescription: string;
    publishedAt: string;
    duration: string;
    thumbnailUrl: string;
    viewCount: number | null;
    likeCount: number | null;
    commentCount: number | null;
  }[]): Promise<number> {
    let syncedCount = 0;
    const nowIso = new Date().toISOString();

    for (const item of items) {
      const statsSource = item.viewCount !== null ? 'youtube_api_v3' : 'unavailable';
      if (isDatabaseReady()) {
        await dbExecute(
          `INSERT INTO videos
            (id, youtube_id, youtube_title, youtube_description, published_at, duration, thumbnail_url,
             primary_category_slug, is_featured, is_trending, is_published, verified_official,
             view_count, like_count, comment_count, stats_source, last_synced_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'entertainment', 0, 0, 1, 1, ?, ?, ?, ?, NOW())
           ON DUPLICATE KEY UPDATE
             youtube_title = VALUES(youtube_title),
             youtube_description = VALUES(youtube_description),
             duration = VALUES(duration),
             thumbnail_url = VALUES(thumbnail_url),
             view_count = VALUES(view_count),
             like_count = VALUES(like_count),
             comment_count = VALUES(comment_count),
             stats_source = VALUES(stats_source),
             last_synced_at = NOW(),
             verified_official = 1`,
          [
            item.youtubeId,
            item.youtubeId,
            item.youtubeTitle,
            item.youtubeDescription,
            toMysqlDatetime(item.publishedAt),
            item.duration,
            item.thumbnailUrl,
            item.viewCount,
            item.likeCount,
            item.commentCount,
            statsSource,
          ]
        );
        syncedCount += 1;
      } else {
        const existing = previewStore.videos.find((v) => v.youtubeId === item.youtubeId);
        if (existing) {
          existing.youtubeTitle = item.youtubeTitle;
          existing.title = existing.editorialTitle || item.youtubeTitle;
          existing.youtubeDescription = item.youtubeDescription;
          existing.description = existing.editorialDescription || item.youtubeDescription;
          existing.duration = item.duration;
          existing.thumbnailUrl = item.thumbnailUrl;
          existing.lastSyncedAt = nowIso;
          existing.verifiedOfficial = true;
          existing.statistics = {
            viewCount: item.viewCount,
            likeCount: item.likeCount,
            commentCount: item.commentCount,
            source: statsSource,
          };
        } else {
          previewStore.videos.push({
            id: item.youtubeId,
            youtubeId: item.youtubeId,
            youtubeTitle: item.youtubeTitle,
            title: item.youtubeTitle,
            youtubeDescription: item.youtubeDescription,
            description: item.youtubeDescription,
            publishedAt: item.publishedAt,
            duration: item.duration,
            thumbnailUrl: item.thumbnailUrl,
            categorySlug: 'entertainment',
            isFeatured: false,
            isTrending: false,
            isPublished: true,
            verifiedOfficial: true,
            lastSyncedAt: nowIso,
            statistics: {
              viewCount: item.viewCount,
              likeCount: item.likeCount,
              commentCount: item.commentCount,
              source: statsSource,
            },
          });
        }
        syncedCount += 1;
      }
    }
    return syncedCount;
  },
};
