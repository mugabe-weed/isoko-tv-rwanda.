import { useEffect, useState } from 'react';
import { ArrowRight, BarChart3, Info, Lock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AnalyticsCharts } from '../components/charts/AnalyticsCharts';
import { useAuth } from '../contexts/AuthContext';
import { useContentStore } from '../contexts/ContentStoreContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import {
  fetchAnalyticsOverview,
  getSampleAnalyticsSnapshot,
  type AnalyticsSnapshot,
  type DateRangeOption,
} from '../services/analyticsService';

export function Analytics() {
  const { user } = useAuth();
  const { videos, categories } = useContentStore();
  const { language, t } = useLanguage();
  const [dateRange, setDateRange] = useState<DateRangeOption>('30d');
  const [snapshot, setSnapshot] = useState<AnalyticsSnapshot>(() =>
    getSampleAnalyticsSnapshot('30d', videos, categories, language, !user)
  );

  useDocumentMeta(t.analyticsPage.title, t.analyticsPage.subtitle);

  useEffect(() => {
    let active = true;
    fetchAnalyticsOverview(dateRange, videos, categories, language).then((next) => {
      if (active) setSnapshot(next);
    });
    return () => {
      active = false;
    };
  }, [dateRange, videos, categories, language, user]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#171717]/12">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 editorial-kicker text-[#8C6A2B] mb-2">
            <BarChart3 className="w-4 h-4" />
            <span>ISOKO TV RWANDA</span>
          </div>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#171717] tracking-tight">
            {t.analyticsPage.title}
          </h1>
          <p className="text-sm sm:text-base text-[#292929] mt-2 leading-relaxed">
            {t.analyticsPage.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="flex items-center gap-1 bg-[#FFFFFF] border border-[#171717]/15 rounded-sm p-1">
            {(['7d', '30d', '90d'] as DateRangeOption[]).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setDateRange(r)}
                className={`px-3 py-1.5 rounded-sm text-xs font-medium transition-colors cursor-pointer ${
                  dateRange === r ? 'bg-[#171717] text-[#F5F3EF]' : 'text-[#292929] hover:text-[#171717]'
                }`}
              >
                {r.toUpperCase()}
              </button>
            ))}
          </div>

          <Link
            to="/admin"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-sm bg-[#FFFFFF] hover:bg-[#ECE8E1] border border-[#171717]/20 text-xs font-semibold text-[#171717] transition-colors"
          >
            <span>{t.analyticsPage.openAdmin}</span>
            <ArrowRight className="w-3.5 h-3.5 text-[#8C6A2B]" />
          </Link>
        </div>
      </div>

      {/* Truthful Analytics Data Source Notice */}
      <div className="p-4 rounded-sm bg-[#FFFFFF] border border-[#B08B45]/45 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-sm text-[#292929] leading-relaxed">
        <div className="flex items-start gap-3">
          {snapshot.requiresAuth ? (
            <Lock className="w-5 h-5 text-[#8C6A2B] shrink-0 mt-0.5" />
          ) : (
            <Info className="w-5 h-5 text-[#8C6A2B] shrink-0 mt-0.5" />
          )}
          <span>
            {snapshot.requiresAuth
              ? `${t.fullstack.analyticsAuthRequired} ${t.analyticsPage.disclaimer}`
              : snapshot.isSampleData
                ? t.analyticsPage.disclaimer
                : `${t.fullstack.liveAnalyticsBanner} (${snapshot.sourceLabel})`}
          </span>
        </div>
        {snapshot.requiresAuth && (
          <Link
            to="/admin"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-sm bg-[#171717] hover:bg-[#292929] text-xs font-semibold text-[#F5F3EF] whitespace-nowrap shrink-0"
          >
            <span>{t.auth.signInBtn}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        )}
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-6">
          <p className="text-xs text-[#525252]">{t.analyticsPage.visitorsLabel}</p>
          <p className="font-display text-4xl font-semibold text-[#171717] mt-1 tabular-nums">
            {snapshot.summary.uniqueVisitors.toLocaleString()}
          </p>
          <p className="text-xs text-[#525252] mt-1">
            {dateRange.toUpperCase()} · {snapshot.summary.totalEvents} {t.fullstack.eventsRecordedLabel}
          </p>
        </div>

        <div className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-6">
          <p className="text-xs text-[#525252]">{t.analyticsPage.pageViewsLabel}</p>
          <p className="font-display text-4xl font-semibold text-[#171717] mt-1 tabular-nums">
            {snapshot.summary.pageViews.toLocaleString()}
          </p>
          <p className="text-xs text-[#525252] mt-1">
            {dateRange.toUpperCase()} · {snapshot.storageMode || 'preview'}
          </p>
        </div>

        <div className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-6">
          <p className="text-xs text-[#525252]">{t.analyticsPage.videoClicksLabel}</p>
          <p className="font-display text-4xl font-semibold text-[#171717] mt-1 tabular-nums">
            {snapshot.summary.videoClicks.toLocaleString()}
          </p>
          <p className="text-xs text-[#525252] mt-1">
            {dateRange.toUpperCase()} · YouTube API:{' '}
            {snapshot.youtubeApiConfigured
              ? t.analyticsPage.connectedStatus
              : t.analyticsPage.unconfiguredStatus}
          </p>
        </div>
      </div>

      <AnalyticsCharts snapshot={snapshot} />

      {/* Top Verified Catalog Reference Table */}
      <div className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm overflow-hidden">
        <div className="p-5 border-b border-[#171717]/12">
          <h2 className="font-display text-2xl font-semibold text-[#171717]">
            {t.analyticsPage.topContentTitle}
          </h2>
          <p className="text-xs text-[#525252] mt-1">{t.analyticsPage.topContentSubtitle}</p>
        </div>
        <div className="divide-y divide-[#171717]/10">
          {snapshot.topCatalogVideos.map((item, idx) => (
            <div
              key={item.youtubeId}
              className="px-5 py-3.5 flex items-center justify-between gap-4 text-sm"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="font-mono text-xs text-[#8C6A2B] font-semibold tabular-nums shrink-0">
                  {String(idx + 1).padStart(2, '0')}.
                </span>
                <Link
                  to={`/watch/${item.youtubeId}`}
                  className="font-medium text-[#171717] hover:text-[#8C6A2B] truncate"
                >
                  {item.title}
                </Link>
              </div>
              <div className="flex items-center gap-4 shrink-0">
                {typeof item.siteClicks === 'number' && (
                  <span className="text-xs text-[#525252] tabular-nums">
                    {item.siteClicks} clicks
                  </span>
                )}
                <span className="font-mono text-xs text-[#525252] tabular-nums">
                  {item.duration}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
