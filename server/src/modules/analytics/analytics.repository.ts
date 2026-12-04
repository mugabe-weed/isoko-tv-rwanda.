import type { RowDataPacket } from 'mysql2/promise';
import { dbExecute, dbQuery, isDatabaseReady } from '../../config/database.ts';
import { previewStore, type StoredAnalyticsEvent } from '../../services/previewStore.ts';
import { generateId } from '../../utils/crypto.ts';

interface AnalyticsRow extends RowDataPacket {
  id: string;
  event_type: StoredAnalyticsEvent['eventType'];
  path: string;
  video_youtube_id: string | null;
  category_slug: string | null;
  search_query: string | null;
  device_type: 'Mobile' | 'Desktop' | 'Tablet';
  session_hash: string;
  referrer: string | null;
  created_at: Date | string;
}

export const analyticsRepository = {
  async recordEvent(input: Omit<StoredAnalyticsEvent, 'id' | 'createdAt'>): Promise<void> {
    const id = generateId('evt');
    const createdAt = new Date().toISOString();

    if (isDatabaseReady()) {
      await dbExecute(
        `INSERT INTO analytics_events
          (id, event_type, path, video_youtube_id, category_slug, search_query, device_type, session_hash, referrer)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id,
          input.eventType,
          input.path,
          input.videoYoutubeId ?? null,
          input.categorySlug ?? null,
          input.searchQuery ?? null,
          input.deviceType,
          input.sessionHash,
          input.referrer ?? null,
        ]
      );
      return;
    }

    previewStore.analyticsEvents.push({
      id,
      ...input,
      createdAt,
    });
    if (previewStore.analyticsEvents.length > 5000) {
      previewStore.analyticsEvents.shift();
    }
  },

  async listSince(days: number): Promise<StoredAnalyticsEvent[]> {
    const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    if (isDatabaseReady()) {
      const mysqlCutoff = cutoff.toISOString().slice(0, 19).replace('T', ' ');
      const rows = await dbQuery<AnalyticsRow[]>(
        'SELECT * FROM analytics_events WHERE created_at >= ? ORDER BY created_at ASC',
        [mysqlCutoff]
      );
      return rows.map((r) => ({
        id: r.id,
        eventType: r.event_type,
        path: r.path,
        videoYoutubeId: r.video_youtube_id ?? undefined,
        categorySlug: r.category_slug ?? undefined,
        searchQuery: r.search_query ?? undefined,
        deviceType: r.device_type,
        sessionHash: r.session_hash,
        referrer: r.referrer ?? undefined,
        createdAt: new Date(r.created_at).toISOString(),
      }));
    }

    const cutoffMs = cutoff.getTime();
    return previewStore.analyticsEvents.filter(
      (e) => new Date(e.createdAt).getTime() >= cutoffMs
    );
  },
};
