import {
  SAMPLE_DEVICE_DISTRIBUTION,
  SAMPLE_TRAFFIC_30D,
  SAMPLE_TRAFFIC_7D,
  SAMPLE_TRAFFIC_90D,
} from '../data/sampleAnalytics';
import type { AnalyticsDeviceSplit, AnalyticsTrafficPoint, Category, Video } from '../types';
import { ApiError, apiRequest } from './apiClient';

export type DateRangeOption = '7d' | '30d' | '90d';

export interface AnalyticsSnapshot {
  isSampleData: boolean;
  requiresAuth?: boolean;
  storageMode?: 'mysql' | 'preview_memory';
  ga4Configured?: boolean;
  youtubeApiConfigured?: boolean;
  sourceLabel: string;
  summary: {
    totalEvents: number;
    uniqueVisitors: number;
    pageViews: number;
    videoClicks: number;
    subscribeClicks: number;
    searchQueries: number;
  };
  trafficSeries: AnalyticsTrafficPoint[];
  deviceDistribution: AnalyticsDeviceSplit[];
  categoryBreakdown: { name: string; count: number; visits?: number }[];
  topCatalogVideos: {
    title: string;
    youtubeId: string;
    duration: string;
    siteClicks?: number;
    youtubeViews?: number | null;
  }[];
}

export async function trackAnalyticsEvent(input: {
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
}): Promise<void> {
  try {
    await apiRequest('/api/analytics/event', {
      method: 'POST',
      body: JSON.stringify(input),
      skipAuthRetry: true,
    });
  } catch {
    // Non-blocking analytics beacon
  }
}

export async function fetchAnalyticsOverview(
  range: DateRangeOption,
  videos: Video[],
  categories: Category[],
  lang: 'en' | 'rw' | 'fr'
): Promise<AnalyticsSnapshot> {
  try {
    const res = await apiRequest<{
      range: DateRangeOption;
      isFirstPartyRealData: boolean;
      storageMode: 'mysql' | 'preview_memory';
      integrations: {
        ga4Configured: boolean;
        youtubeApiConfigured: boolean;
      };
      summary: {
        totalEvents: number;
        uniqueVisitors: number;
        pageViews: number;
        videoClicks: number;
        subscribeClicks: number;
        searchQueries: number;
      };
      trafficSeries: AnalyticsTrafficPoint[];
      deviceDistribution: AnalyticsDeviceSplit[];
      topVideos: {
        title: string;
        youtubeId: string;
        duration: string;
        siteClicks: number;
        youtubeViews: number | null;
      }[];
      categoryBreakdown: {
        slug: string;
        name: { en: string; rw: string; fr: string };
        videoCount: number;
        visits: number;
      }[];
    }>(`/api/analytics/overview?range=${range}`);

    const data = res.data;
    return {
      isSampleData: false,
      requiresAuth: false,
      storageMode: data.storageMode,
      ga4Configured: data.integrations.ga4Configured,
      youtubeApiConfigured: data.integrations.youtubeApiConfigured,
      sourceLabel:
        data.storageMode === 'mysql'
          ? 'Live First-Party MySQL Analytics'
          : 'Live First-Party Session Analytics (Preview Memory Store)',
      summary: data.summary,
      trafficSeries: data.trafficSeries,
      deviceDistribution: data.deviceDistribution,
      categoryBreakdown: data.categoryBreakdown.map((c) => ({
        name: c.name[lang] || c.name.en,
        count: c.videoCount,
        visits: c.visits,
      })),
      topCatalogVideos: data.topVideos,
    };
  } catch (err) {
    const requiresAuth = err instanceof ApiError && (err.status === 401 || err.status === 403);
    return getSampleAnalyticsSnapshot(range, videos, categories, lang, requiresAuth);
  }
}

export function getSampleAnalyticsSnapshot(
  range: DateRangeOption,
  videos: Video[],
  categories: Category[],
  lang: 'en' | 'rw' | 'fr',
  requiresAuth = false
): AnalyticsSnapshot {
  const trafficSeries =
    range === '7d' ? SAMPLE_TRAFFIC_7D : range === '30d' ? SAMPLE_TRAFFIC_30D : SAMPLE_TRAFFIC_90D;

  const categoryBreakdown = categories
    .map((cat) => ({
      name: cat.name[lang],
      count: videos.filter(
        (v) => v.categorySlug === cat.slug || v.secondaryCategorySlug === cat.slug
      ).length,
    }))
    .filter((item) => item.count > 0)
    .sort((a, b) => b.count - a.count);

  const topCatalogVideos = videos.slice(0, 5).map((v) => ({
    title: v.title,
    youtubeId: v.youtubeId,
    duration: v.duration,
  }));

  const uniqueVisitors = trafficSeries.reduce((s, p) => s + p.visitors, 0);
  const pageViews = trafficSeries.reduce((s, p) => s + p.pageViews, 0);
  const videoClicks = trafficSeries.reduce((s, p) => s + p.videoClicks, 0);

  return {
    isSampleData: true,
    requiresAuth,
    sourceLabel: requiresAuth
      ? 'Studio Staff Sign-In Required for Live Backend Analytics'
      : 'Sample Fallback (Backend API unreachable)',
    summary: {
      totalEvents: pageViews,
      uniqueVisitors,
      pageViews,
      videoClicks,
      subscribeClicks: 0,
      searchQueries: 0,
    },
    trafficSeries,
    deviceDistribution: SAMPLE_DEVICE_DISTRIBUTION,
    categoryBreakdown,
    topCatalogVideos,
  };
}
