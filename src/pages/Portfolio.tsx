import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Play, Search } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { MediaFrame } from '../components/ui/MediaFrame';
import { useContentStore } from '../contexts/ContentStoreContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { interpolate } from '../i18n';
import { apiRequest } from '../services/apiClient';
import type { PortfolioProject } from '../types';
import {
  getLocalizedPortfolioCategories,
  getLocalizedPortfolioCategoryLabel,
} from '../utils/localizedData';

const PAGE_SIZE = 9;

export function Portfolio() {
  const { portfolioProjects, videos } = useContentStore();
  const { t, language } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();

  const localizedCategories = useMemo(
    () => getLocalizedPortfolioCategories(language),
    [language]
  );

  const activeCategory = searchParams.get('category') || 'all';
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [page, setPage] = useState(1);
  const [serverItems, setServerItems] = useState<PortfolioProject[] | null>(null);
  const [serverTotalPages, setServerTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);

  useDocumentMeta(t.portfolioPage.metaTitle, t.portfolioPage.metaDesc);

  useEffect(() => {
    setPage(1);
  }, [activeCategory, query]);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams();
    params.set('page', String(page));
    params.set('limit', String(PAGE_SIZE));
    if (activeCategory !== 'all') params.set('category', activeCategory);
    if (query.trim()) params.set('q', query.trim());

    setLoading(true);
    apiRequest<PortfolioProject[]>(`/api/portfolio?${params.toString()}`, { skipAuthRetry: true })
      .then((res) => {
        if (!active) return;
        setServerItems(res.data);
        setServerTotalPages(Number(res.meta?.totalPages || 1));
      })
      .catch(() => {
        if (!active) return;
        setServerItems(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [activeCategory, query, page]);

  const fallbackFiltered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return portfolioProjects.filter((p) => {
      if (activeCategory !== 'all' && p.categorySlug !== activeCategory) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q) ||
        (p.clientName?.toLowerCase().includes(q) ?? false) ||
        p.location.toLowerCase().includes(q)
      );
    });
  }, [portfolioProjects, activeCategory, query]);

  const displayedProjects =
    serverItems ?? fallbackFiltered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const totalPages = serverItems
    ? serverTotalPages
    : Math.max(1, Math.ceil(fallbackFiltered.length / PAGE_SIZE));

  const selectCategory = (slug: string) => {
    const next = new URLSearchParams(searchParams);
    if (slug === 'all') next.delete('category');
    else next.set('category', slug);
    setSearchParams(next);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 space-y-12">
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-[#171717]/12 pb-10">
        <div className="space-y-3 max-w-3xl">
          <p className="editorial-kicker text-[#8C6A2B]">{t.portfolioPage.kicker}</p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#171717] tracking-tight text-balance">
            {t.portfolioPage.headline}
          </h1>
          <p className="text-sm sm:text-base text-[#292929] leading-relaxed max-w-prose">
            {t.portfolioPage.subtitle}
          </p>
        </div>
        <Link
          to="/start-project"
          className="inline-flex items-center gap-2 px-5 py-3 rounded-sm bg-[#171717] hover:bg-[#292929] text-[#F5F3EF] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 self-start lg:self-auto"
        >
          <span>{t.portfolioPage.commissionBtn}</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </header>

      {/* Filter Toolbar */}
      <section className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#525252] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.portfolioPage.searchPlaceholder}
              aria-label={t.portfolioPage.searchAria}
              className="w-full min-h-[42px] pl-10 pr-4 py-2 rounded-sm bg-[#FFFFFF] border border-[#171717]/20 text-sm text-[#171717] placeholder-[#737373] focus:outline-none focus:border-[#B08B45]"
            />
          </div>
          <Link
            to="/videos"
            className="inline-flex items-center gap-2 text-xs font-semibold text-[#171717] hover:text-[#8C6A2B] transition-colors whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5 text-[#8C6A2B]" />
            <span>{interpolate(t.portfolioPage.watchVerifiedCount, { count: videos.length })}</span>
          </Link>
        </div>

        <div className="flex flex-wrap gap-2" role="tablist" aria-label={t.portfolioPage.allCategories}>
          <button
            type="button"
            onClick={() => selectCategory('all')}
            className={`px-3.5 py-2 rounded-sm text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              activeCategory === 'all'
                ? 'bg-[#171717] text-[#F5F3EF]'
                : 'bg-[#FFFFFF] border border-[#171717]/15 text-[#292929] hover:text-[#171717]'
            }`}
          >
            {t.portfolioPage.allCategories}
          </button>
          {localizedCategories.map((cat) => (
            <button
              key={cat.slug}
              type="button"
              onClick={() => selectCategory(cat.slug)}
              className={`px-3.5 py-2 rounded-sm text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                activeCategory === cat.slug
                  ? 'bg-[#171717] text-[#F5F3EF]'
                  : 'bg-[#FFFFFF] border border-[#171717]/15 text-[#292929] hover:text-[#171717]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </section>

      {/* Portfolio Grid */}
      {loading && displayedProjects.length === 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-80 rounded-sm bg-[#FFFFFF] border border-[#171717]/12 animate-pulse"
            />
          ))}
        </div>
      ) : displayedProjects.length === 0 ? (
        <div className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-12 text-center space-y-4">
          <h2 className="font-display text-2xl font-semibold text-[#171717]">
            {t.portfolioPage.noMatchTitle}
          </h2>
          <p className="text-sm text-[#525252]">
            {t.portfolioPage.noMatchDesc}
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              selectCategory('all');
            }}
            className="px-4 py-2 rounded-sm bg-[#171717] text-xs font-semibold text-[#F5F3EF] cursor-pointer"
          >
            {t.portfolioPage.resetFilters}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {displayedProjects.map((project) => {
            const categoryLabel = getLocalizedPortfolioCategoryLabel(project.categorySlug, language);
            return (
              <article
                key={project.id}
                className="group bg-[#FFFFFF] border border-[#171717]/12 hover:border-[#B08B45] rounded-sm overflow-hidden flex flex-col transition-colors"
              >
                <Link
                  to={`/portfolio/${project.slug}`}
                  className="block relative aspect-video bg-[#171717] overflow-hidden"
                >
                  <MediaFrame
                    src={project.coverImageUrl}
                    alt={project.title}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                    fallbackTitle={project.title}
                  />
                  {project.youtubeId && (
                    <span className="absolute bottom-3 right-3 w-9 h-9 rounded-full bg-[#171717]/90 border border-white/25 flex items-center justify-center text-white">
                      <Play className="w-4 h-4 fill-white ml-0.5" />
                    </span>
                  )}
                </Link>

                <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium text-[#525252]">
                      <span className="text-[#8C6A2B] font-semibold">
                        {categoryLabel}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{project.location}</span>
                      {project.isPlaceholder && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{t.portfolioPage.sampleShowcase}</span>
                        </>
                      )}
                    </div>
                    <Link to={`/portfolio/${project.slug}`} className="block">
                      <h2 className="font-display text-xl font-semibold text-[#171717] group-hover:text-[#8C6A2B] transition-colors line-clamp-2">
                        {project.title}
                      </h2>
                    </Link>
                    <p className="text-xs sm:text-sm text-[#292929] line-clamp-3 leading-relaxed">
                      {project.summary}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-3 border-t border-[#171717]/10 text-xs">
                    <span className="text-[#525252] truncate">
                      {project.clientName || 'ISOKO TV RWANDA LTD'}
                    </span>
                    <Link
                      to={`/portfolio/${project.slug}`}
                      className="inline-flex items-center gap-1 font-semibold text-[#171717] hover:text-[#8C6A2B] whitespace-nowrap shrink-0"
                    >
                      <span>{t.portfolioPage.viewCase}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-sm bg-[#FFFFFF] border border-[#171717]/15 text-xs font-semibold text-[#171717] disabled:opacity-40 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>{t.portfolioPage.previous}</span>
          </button>
          <span className="text-xs text-[#525252] tabular-nums">
            {interpolate(t.portfolioPage.pageOf, { page, total: totalPages })}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-sm bg-[#FFFFFF] border border-[#171717]/15 text-xs font-semibold text-[#171717] disabled:opacity-40 cursor-pointer"
          >
            <span>{t.portfolioPage.next}</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
