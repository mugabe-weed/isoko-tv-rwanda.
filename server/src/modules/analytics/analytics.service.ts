import { getDatabaseStatus } from '../../config/database.ts';
import { env, hasYoutubeApiKey } from '../../config/environment.ts';
import { anonymizeSession } from '../../utils/crypto.ts';
import { categoriesRepository } from '../categories/categories.repository.ts';
import { videosRepository } from '../videos/videos.repository.ts';
import { analyticsRepository } from './analytics.repository.ts';

export type AnalyticsRange = '7d' | '30d' | '90d';

function rangeToDays(range: AnalyticsRange): number {
  if (range === '7d') return 7;
  if (range === '90d') return 90;
  return 30;
}

export function detectDeviceType(userAgent: string): 'Mobile' | 'Desktop' | 'Tablet' {
  const ua = userAgent.toLowerCase();
  if (/ipad|tablet|playbook|silk/.test(ua)) return 'Tablet';
  if (/mobile|iphone|ipod|android/.test(ua)) return 'Mobile';
  return 'Desktop';
}

export const analyticsService = {
  async trackEvent(input: {
    eventType:
      | 'page_view'
      | 'video_click'
      | 'watch_visit'
      | 'subscribe_click'
      | 'search_query'
      | 'category_visit'
      | 'contact_submit'
      | 'newsletter_subscribe';
    path: string;
    videoYoutubeId?: string;
    categorySlug?: string;
    searchQuery?: string;
    deviceType?: 'Mobile' | 'Desktop' | 'Tablet';
    referrer?: string;
    ip: string;
    userAgent: string;
  }): Promise<void> {
    await analyticsRepository.recordEvent({
      eventType: input.eventType,
      path: input.path.slice(0, 255),
      videoYoutubeId: input.videoYoutubeId,
      categorySlug: input.categorySlug,
      searchQuery: input.searchQuery?.slice(0, 255),
      deviceType: input.deviceType ?? detectDeviceType(input.userAgent),
      sessionHash: anonymizeSession(input.ip, input.userAgent),
      referrer: input.referrer?.slice(0, 255),
    });
  },

  async getTraffic(range: AnalyticsRange) {
    const days = rangeToDays(range);
    const events = await analyticsRepository.listSince(days);

    // Group by ISO date day (last min(days, 14) buckets or full daily points)
    const buckets = new Map<
      string,
      { visitorsSet: Set<string>; pageViews: number; videoClicks: number }
    >();

    for (let i = days - 1; i >= 0; i -= 1) {
      const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
      const key = d.toISOString().slice(0, 10);
      buckets.set(key, { visitorsSet: new Set(), pageViews: 0, videoClicks: 0 });
    }

    for (const evt of events) {
      const key = evt.createdAt.slice(0, 10);
      const bucket = buckets.get(key);
      if (!bucket) continue;
      bucket.visitorsSet.add(evt.sessionHash);
      if (evt.eventType === 'page_view' || evt.eventType === 'watch_visit') {
        bucket.pageViews += 1;
      }
      if (evt.eventType === 'video_click' || evt.eventType === 'watch_visit') {
        bucket.videoClicks += 1;
      }
    }

    return Array.from(buckets.entries()).map(([date, b]) => ({
      date: date.slice(5), // MM-DD
      isoDate: date,
      visitors: b.visitorsSet.size,
      pageViews: b.pageViews,
      videoClicks: b.videoClicks,
    }));
  },

  async getDevices(range: AnalyticsRange) {
    const days = rangeToDays(range);
    const events = await analyticsRepository.listSince(days);
    const total = events.length;

    const counts: Record<'Mobile' | 'Desktop' | 'Tablet', number> = {
      Mobile: 0,
      Desktop: 0,
      Tablet: 0,
    };

    for (const evt of events) {
      counts[evt.deviceType] = (counts[evt.deviceType] ?? 0) + 1;
    }

    if (total === 0) {
      return [
        { device: 'Mobile', percentage: 0, count: 0 },
        { device: 'Desktop', percentage: 0, count: 0 },
        { device: 'Tablet', percentage: 0, count: 0 },
      ];
    }

    return (['Mobile', 'Desktop', 'Tablet'] as const).map((device) => ({
      device,
      count: counts[device],
      percentage: Math.round((counts[device] / total) * 100),
    }));
  },

  async getVideoStats(range: AnalyticsRange) {
    const days = rangeToDays(range);
    const events = await analyticsRepository.listSince(days);
    const { items: videos } = await videosRepository.list({ limit: 100 });

    const clickMap = new Map<string, number>();
    for (const evt of events) {
      if (
        evt.videoYoutubeId &&
        (evt.eventType === 'video_click' || evt.eventType === 'watch_visit')
      ) {
        clickMap.set(evt.videoYoutubeId, (clickMap.get(evt.videoYoutubeId) ?? 0) + 1);
      }
    }

    return videos
      .map((v) => ({
        youtubeId: v.youtubeId,
        title: v.title,
        duration: v.duration,
        categorySlug: v.categorySlug,
        siteClicks: clickMap.get(v.youtubeId) ?? 0,
        youtubeViews: v.statistics.viewCount,
      }))
      .sort((a, b) => b.siteClicks - a.siteClicks)
      .slice(0, 10);
  },

  async getCategoryStats(range: AnalyticsRange) {
    const days = rangeToDays(range);
    const events = await analyticsRepository.listSince(days);
    const categories = await categoriesRepository.list();
    const { items: videos } = await videosRepository.list({ limit: 100 });

    const visitMap = new Map<string, number>();
    for (const evt of events) {
      if (evt.categorySlug) {
        visitMap.set(evt.categorySlug, (visitMap.get(evt.categorySlug) ?? 0) + 1);
      }
    }

    return categories
      .map((c) => ({
        slug: c.slug,
        name: c.name,
        videoCount: videos.filter(
          (v) => v.categorySlug === c.slug || v.secondaryCategorySlug === c.slug
        ).length,
        visits: visitMap.get(c.slug) ?? 0,
      }))
      .filter((c) => c.videoCount > 0 || c.visits > 0)
      .sort((a, b) => b.videoCount - a.videoCount);
  },

  async getOverview(range: AnalyticsRange) {
    const days = rangeToDays(range);
    const [events, trafficSeries, deviceDistribution, topVideos, categoryBreakdown] =
      await Promise.all([
        analyticsRepository.listSince(days),
        this.getTraffic(range),
        this.getDevices(range),
        this.getVideoStats(range),
        this.getCategoryStats(range),
      ]);

    const uniqueSessions = new Set(events.map((e) => e.sessionHash)).size;
    const totalPageViews = events.filter(
      (e) => e.eventType === 'page_view' || e.eventType === 'watch_visit'
    ).length;
    const totalVideoClicks = events.filter(
      (e) => e.eventType === 'video_click' || e.eventType === 'watch_visit'
    ).length;

    const dbStatus = getDatabaseStatus();

    return {
      range,
      isFirstPartyRealData: true,
      storageMode: dbStatus.mode,
      integrations: {
        ga4Configured: Boolean(env.ga4MeasurementId),
        youtubeApiConfigured: hasYoutubeApiKey(),
      },
      summary: {
        totalEvents: events.length,
        uniqueVisitors: uniqueSessions,
        pageViews: totalPageViews,
        videoClicks: totalVideoClicks,
        subscribeClicks: events.filter((e) => e.eventType === 'subscribe_click').length,
        searchQueries: events.filter((e) => e.eventType === 'search_query').length,
      },
      trafficSeries,
      deviceDistribution,
      topVideos,
      categoryBreakdown,
    };
  },
};
