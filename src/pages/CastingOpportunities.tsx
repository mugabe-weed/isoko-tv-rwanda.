import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, MapPin, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useContentStore } from '../contexts/ContentStoreContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { interpolate } from '../i18n';
import { apiRequest } from '../services/apiClient';
import type { ApplicationStatus } from '../types';
import { formatPublishDate } from '../utils/formatters';
import { getLocalizedSpecialty } from '../utils/localizedData';

const ROLE_FILTERS = ['all', 'actor', 'model', 'photographer', 'filmmaker', 'voice_talent', 'crew'] as const;

export function CastingOpportunities() {
  const { castingOpportunities } = useContentStore();
  const { t, language } = useLanguage();
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [query, setQuery] = useState('');

  // Safe application status tracker state
  const [trackCode, setTrackCode] = useState('');
  const [trackEmail, setTrackEmail] = useState('');
  const [trackLoading, setTrackLoading] = useState(false);
  const [trackError, setTrackError] = useState<string | null>(null);
  const [trackResult, setTrackResult] = useState<{
    trackingCode: string;
    status: ApplicationStatus;
    opportunityTitle?: string;
    createdAt: string;
  } | null>(null);

  useDocumentMeta(t.castingOpportunitiesPage.metaTitle, t.castingOpportunitiesPage.metaDesc);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return castingOpportunities.filter((opp) => {
      if (roleFilter !== 'all' && opp.roleType !== roleFilter) return false;
      if (!q) return true;
      return (
        opp.title.toLowerCase().includes(q) ||
        opp.description.toLowerCase().includes(q) ||
        opp.category.toLowerCase().includes(q)
      );
    });
  }, [castingOpportunities, roleFilter, query]);

  const handleTrackLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setTrackError(null);
    setTrackResult(null);
    if (!trackCode.trim() || !trackEmail.trim()) {
      setTrackError(t.castingOpportunitiesPage.errMissingFields);
      return;
    }
    setTrackLoading(true);
    try {
      const res = await apiRequest<{
        trackingCode: string;
        status: ApplicationStatus;
        opportunityTitle?: string;
        createdAt: string;
      }>(
        `/api/casting/applications/track?code=${encodeURIComponent(trackCode.trim())}&email=${encodeURIComponent(trackEmail.trim())}`,
        { skipAuthRetry: true }
      );
      setTrackResult(res.data);
    } catch (err) {
      setTrackError(
        err instanceof Error
          ? err.message
          : t.castingOpportunitiesPage.errNotFound
      );
    } finally {
      setTrackLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 space-y-12">
      <div className="space-y-4 border-b border-[#171717]/12 pb-8">
        <Link
          to="/casting"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#525252] hover:text-[#171717] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{t.castingOpportunitiesPage.backOverview}</span>
        </Link>
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2 max-w-3xl">
            <p className="editorial-kicker text-[#8C6A2B]">{t.castingOpportunitiesPage.kicker}</p>
            <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#171717] tracking-tight">
              {t.castingOpportunitiesPage.title}
            </h1>
            <p className="text-sm sm:text-base text-[#292929] leading-relaxed">
              {t.castingOpportunitiesPage.subtitle}
            </p>
          </div>
          <Link
            to="/casting/register"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-sm bg-[#171717] hover:bg-[#292929] text-[#F5F3EF] text-xs font-semibold whitespace-nowrap self-start lg:self-auto"
          >
            <span>{t.castingOpportunitiesPage.generalRegistration}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="space-y-4">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-[#525252] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.castingOpportunitiesPage.searchPlaceholder}
            aria-label={t.castingOpportunitiesPage.searchAria}
            className="w-full min-h-[42px] pl-10 pr-4 py-2 rounded-sm bg-[#FFFFFF] border border-[#171717]/20 text-sm text-[#171717] placeholder-[#737373] focus:outline-none focus:border-[#B08B45]"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {ROLE_FILTERS.map((role) => (
            <button
              key={role}
              type="button"
              onClick={() => setRoleFilter(role)}
              className={`px-3.5 py-2 rounded-sm text-xs font-semibold whitespace-nowrap cursor-pointer ${
                roleFilter === role
                  ? 'bg-[#171717] text-[#F5F3EF]'
                  : 'bg-[#FFFFFF] border border-[#171717]/15 text-[#292929] hover:text-[#171717]'
              }`}
            >
              {role === 'all'
                ? t.castingOpportunitiesPage.allRoleTypes
                : getLocalizedSpecialty(role, language)}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Listings */}
        <div className="lg:col-span-8 space-y-5">
          {filtered.length === 0 ? (
            <div className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-10 text-center text-sm text-[#525252]">
              {t.castingOpportunitiesPage.emptyListings}
            </div>
          ) : (
            filtered.map((opp) => (
              <article
                key={opp.id}
                className="bg-[#FFFFFF] border border-[#171717]/12 hover:border-[#B08B45] rounded-sm p-6 sm:p-7 space-y-4 transition-colors"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2 text-[#525252]">
                    <span className="text-[#8C6A2B] font-semibold">
                      {getLocalizedSpecialty(opp.roleType, language)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{opp.category}</span>
                    {opp.isPlaceholder && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{t.castingOpportunitiesPage.sampleListing}</span>
                      </>
                    )}
                  </div>
                  <span
                    className={`font-mono uppercase text-[11px] font-semibold ${
                      opp.status === 'open' ? 'text-emerald-800' : 'text-[#525252]'
                    }`}
                  >
                    {opp.status === 'open'
                      ? t.castingOpportunitiesPage.statusOpen
                      : t.castingOpportunitiesPage.statusClosed}
                  </span>
                </div>

                <h2 className="font-display text-2xl font-semibold text-[#171717]">{opp.title}</h2>
                <p className="text-sm text-[#292929] leading-relaxed">{opp.description}</p>

                <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-[#171717]/10 text-xs">
                  <div className="flex flex-wrap items-center gap-4 text-[#525252]">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#737373]" />
                      {opp.location}
                    </span>
                    {opp.deadline && (
                      <span className="tabular-nums">
                        {interpolate(t.castingOpportunitiesPage.deadlineLabel, {
                          date: formatPublishDate(opp.deadline, language),
                        })}
                      </span>
                    )}
                  </div>
                  <Link
                    to={`/casting/opportunities/${opp.slug}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-sm bg-[#171717] text-[#F5F3EF] hover:bg-[#292929] font-semibold whitespace-nowrap"
                  >
                    <span>{t.castingOpportunitiesPage.viewDetailsApply}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </article>
            ))
          )}
        </div>

        {/* Application Status Tracker */}
        <aside className="lg:col-span-4 bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-6 space-y-4">
          <div className="space-y-1">
            <p className="editorial-kicker text-[#8C6A2B]">
              {t.castingOpportunitiesPage.trackerKicker}
            </p>
            <h2 className="font-display text-2xl font-semibold text-[#171717]">
              {t.castingOpportunitiesPage.trackerTitle}
            </h2>
            <p className="text-xs text-[#525252] leading-relaxed">
              {t.castingOpportunitiesPage.trackerDesc}
            </p>
          </div>

          <form onSubmit={handleTrackLookup} className="space-y-3">
            <div>
              <label htmlFor="track-code" className="block text-xs font-medium text-[#292929] mb-1">
                {t.castingOpportunitiesPage.trackingCodeLabel}
              </label>
              <input
                id="track-code"
                type="text"
                value={trackCode}
                onChange={(e) => setTrackCode(e.target.value)}
                placeholder="ISOKO-XXXXXXXX"
                className="w-full min-h-[40px] px-3.5 py-2 rounded-sm bg-[#F5F3EF] border border-[#171717]/20 text-xs font-mono text-[#171717] placeholder-[#737373] focus:outline-none focus:border-[#B08B45]"
              />
            </div>
            <div>
              <label htmlFor="track-email" className="block text-xs font-medium text-[#292929] mb-1">
                {t.castingOpportunitiesPage.applicantEmailLabel}
              </label>
              <input
                id="track-email"
                type="email"
                value={trackEmail}
                onChange={(e) => setTrackEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full min-h-[40px] px-3.5 py-2 rounded-sm bg-[#F5F3EF] border border-[#171717]/20 text-xs text-[#171717] placeholder-[#737373] focus:outline-none focus:border-[#B08B45]"
              />
            </div>
            {trackError && <p className="text-xs text-red-700">{trackError}</p>}
            <button
              type="submit"
              disabled={trackLoading}
              className="w-full min-h-[40px] px-4 py-2 rounded-sm bg-[#171717] hover:bg-[#292929] disabled:opacity-50 text-xs font-semibold text-[#F5F3EF] cursor-pointer"
            >
              {trackLoading
                ? t.castingOpportunitiesPage.checking
                : t.castingOpportunitiesPage.checkStatus}
            </button>
          </form>

          {trackResult && (
            <div className="p-4 rounded-sm bg-[#F5F3EF] border border-emerald-700/30 space-y-2 text-xs">
              <div className="flex items-center gap-2 text-emerald-800 font-semibold">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span className="font-mono">{trackResult.trackingCode}</span>
              </div>
              {trackResult.opportunityTitle && (
                <p className="text-[#171717] font-medium">{trackResult.opportunityTitle}</p>
              )}
              <p className="text-[#525252]">
                {t.castingOpportunitiesPage.currentStatus}{' '}
                <strong className="uppercase text-[#8C6A2B]">{trackResult.status}</strong>
              </p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
