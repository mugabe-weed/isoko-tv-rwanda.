import type { RowDataPacket } from 'mysql2/promise';
import { dbExecute, dbQuery, isDatabaseReady } from '../../config/database.ts';
import { previewStore } from '../../services/previewStore.ts';
import type { SeriesEpisodeRecord, SeriesRecord } from '../../types/index.ts';
import { generateId } from '../../utils/crypto.ts';
import { videosRepository } from '../videos/videos.repository.ts';

interface SeriesRow extends RowDataPacket {
  id: string;
  slug: string;
  youtube_playlist_id: string;
  title: string;
  description_en: string;
  description_rw: string;
  description_fr: string;
  thumbnail_url: string;
  category_slug: string;
  is_official_playlist: number;
  is_featured: number;
  is_published: number;
}

interface EpisodeRow extends RowDataPacket {
  series_id: string;
  episode_number: number;
  video_id: string;
  youtube_id: string;
  youtube_title: string;
  editorial_title: string | null;
  published_at: Date | string;
  duration: string;
  thumbnail_url: string;
}

export const seriesRepository = {
  async list(includeUnpublished = false): Promise<SeriesRecord[]> {
    if (isDatabaseReady()) {
      const seriesRows = await dbQuery<SeriesRow[]>(
        `SELECT * FROM series ${includeUnpublished ? '' : 'WHERE is_published = 1'} ORDER BY is_featured DESC, created_at DESC`
      );
      const episodeRows = await dbQuery<EpisodeRow[]>(
        `SELECT e.series_id, e.episode_number, e.video_id, v.youtube_id, v.youtube_title, v.editorial_title,
                v.published_at, v.duration, v.thumbnail_url
         FROM episodes e
         INNER JOIN videos v ON v.id = e.video_id
         WHERE v.is_published = 1
         ORDER BY e.episode_number DESC`
      );

      const epMap = new Map<string, SeriesEpisodeRecord[]>();
      for (const ep of episodeRows) {
        const list = epMap.get(ep.series_id) ?? [];
        list.push({
          episodeNumber: Number(ep.episode_number),
          videoId: ep.video_id,
          youtubeId: ep.youtube_id,
          title: ep.editorial_title || ep.youtube_title,
          publishedAt: new Date(ep.published_at).toISOString(),
          duration: ep.duration,
          thumbnailUrl: ep.thumbnail_url,
        });
        epMap.set(ep.series_id, list);
      }

      return seriesRows.map((row) => ({
        id: row.id,
        slug: row.slug,
        youtubePlaylistId: row.youtube_playlist_id,
        title: row.title,
        description: {
          en: row.description_en,
          rw: row.description_rw,
          fr: row.description_fr,
        },
        thumbnailUrl: row.thumbnail_url,
        isOfficialPlaylist: Boolean(row.is_official_playlist),
        isFeatured: Boolean(row.is_featured),
        isPublished: Boolean(row.is_published),
        categorySlug: row.category_slug,
        episodes: epMap.get(row.id) ?? [],
      }));
    }

    return previewStore.series.filter((s) => includeUnpublished || s.isPublished);
  },

  async findByIdOrSlug(idOrSlug: string): Promise<SeriesRecord | null> {
    const all = await this.list(true);
    return all.find((s) => s.id === idOrSlug || s.slug === idOrSlug) ?? null;
  },

  async create(input: {
    slug: string;
    youtubePlaylistId: string;
    title: string;
    description: { en: string; rw: string; fr: string };
    thumbnailUrl?: string;
    categorySlug: string;
    isOfficialPlaylist?: boolean;
    isFeatured?: boolean;
    isPublished?: boolean;
  }): Promise<SeriesRecord> {
    const id = generateId('series');
    const thumbnailUrl =
      input.thumbnailUrl || 'https://i.ytimg.com/vi/4f6rX-SOAfs/hqdefault.jpg';

    if (isDatabaseReady()) {
      await dbExecute(
        `INSERT INTO series
          (id, slug, youtube_playlist_id, title, description_en, description_rw, description_fr,
           thumbnail_url, category_slug, is_official_playlist, is_featured, is_published)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id,
          input.slug,
          input.youtubePlaylistId,
          input.title,
          input.description.en,
          input.description.rw,
          input.description.fr,
          thumbnailUrl,
          input.categorySlug,
          input.isOfficialPlaylist ? 1 : 0,
          input.isFeatured ? 1 : 0,
          input.isPublished === false ? 0 : 1,
        ]
      );
      const created = await this.findByIdOrSlug(id);
      if (!created) throw new Error('Failed to load created series');
      return created;
    }

    if (previewStore.series.some((s) => s.slug === input.slug)) {
      const err = new Error('Series slug already exists') as Error & { code?: string };
      err.code = 'ER_DUP_ENTRY';
      throw err;
    }

    const record: SeriesRecord = {
      id,
      slug: input.slug,
      youtubePlaylistId: input.youtubePlaylistId,
      title: input.title,
      description: input.description,
      thumbnailUrl,
      isOfficialPlaylist: Boolean(input.isOfficialPlaylist),
      isFeatured: Boolean(input.isFeatured),
      isPublished: input.isPublished !== false,
      categorySlug: input.categorySlug,
      episodes: [],
    };
    previewStore.series.unshift(record);
    return record;
  },

  async update(
    idOrSlug: string,
    patch: Partial<
      Pick<
        SeriesRecord,
        'title' | 'youtubePlaylistId' | 'description' | 'thumbnailUrl' | 'categorySlug' | 'isFeatured' | 'isPublished'
      >
    >
  ): Promise<SeriesRecord | null> {
    const existing = await this.findByIdOrSlug(idOrSlug);
    if (!existing) return null;

    if (isDatabaseReady()) {
      await dbExecute(
        `UPDATE series SET
          title = ?, youtube_playlist_id = ?,
          description_en = ?, description_rw = ?, description_fr = ?,
          thumbnail_url = ?, category_slug = ?, is_featured = ?, is_published = ?
         WHERE id = ?`,
        [
          patch.title ?? existing.title,
          patch.youtubePlaylistId ?? existing.youtubePlaylistId,
          patch.description?.en ?? existing.description.en,
          patch.description?.rw ?? existing.description.rw,
          patch.description?.fr ?? existing.description.fr,
          patch.thumbnailUrl ?? existing.thumbnailUrl,
          patch.categorySlug ?? existing.categorySlug,
          patch.isFeatured !== undefined ? (patch.isFeatured ? 1 : 0) : existing.isFeatured ? 1 : 0,
          patch.isPublished !== undefined ? (patch.isPublished ? 1 : 0) : existing.isPublished ? 1 : 0,
          existing.id,
        ]
      );
      return this.findByIdOrSlug(existing.id);
    }

    Object.assign(existing, {
      ...patch,
      description: patch.description ? { ...existing.description, ...patch.description } : existing.description,
    });
    return existing;
  },

  async remove(idOrSlug: string): Promise<boolean> {
    const existing = await this.findByIdOrSlug(idOrSlug);
    if (!existing) return false;

    if (isDatabaseReady()) {
      const res = await dbExecute('DELETE FROM series WHERE id = ?', [existing.id]);
      return res.affectedRows > 0;
    }

    const idx = previewStore.series.findIndex((s) => s.id === existing.id);
    if (idx === -1) return false;
    previewStore.series.splice(idx, 1);
    return true;
  },

  async addEpisode(
    seriesIdOrSlug: string,
    videoIdOrYoutubeId: string,
    episodeNumber: number
  ): Promise<SeriesRecord | null> {
    const ser = await this.findByIdOrSlug(seriesIdOrSlug);
    const vid = await videosRepository.findByIdOrYoutubeId(videoIdOrYoutubeId);
    if (!ser || !vid) return null;

    if (isDatabaseReady()) {
      await dbExecute(
        `INSERT INTO episodes (id, series_id, video_id, episode_number)
         VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE episode_number = VALUES(episode_number)`,
        [generateId('ep'), ser.id, vid.id, episodeNumber]
      );
      return this.findByIdOrSlug(ser.id);
    }

    ser.episodes = ser.episodes.filter((e) => e.videoId !== vid.id);
    ser.episodes.push({
      episodeNumber,
      videoId: vid.id,
      youtubeId: vid.youtubeId,
      title: vid.title,
      publishedAt: vid.publishedAt,
      duration: vid.duration,
      thumbnailUrl: vid.thumbnailUrl,
    });
    ser.episodes.sort((a, b) => b.episodeNumber - a.episodeNumber);
    return ser;
  },

  async removeEpisode(seriesIdOrSlug: string, videoIdOrYoutubeId: string): Promise<SeriesRecord | null> {
    const ser = await this.findByIdOrSlug(seriesIdOrSlug);
    if (!ser) return null;
    const vid = await videosRepository.findByIdOrYoutubeId(videoIdOrYoutubeId);

    if (isDatabaseReady()) {
      await dbExecute(
        'DELETE FROM episodes WHERE series_id = ? AND (video_id = ? OR video_id = ?)',
        [ser.id, videoIdOrYoutubeId, vid?.id ?? videoIdOrYoutubeId]
      );
      return this.findByIdOrSlug(ser.id);
    }

    ser.episodes = ser.episodes.filter(
      (e) => e.videoId !== videoIdOrYoutubeId && e.youtubeId !== videoIdOrYoutubeId
    );
    return ser;
  },
};
