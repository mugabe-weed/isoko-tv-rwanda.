import { useMemo, useState } from 'react';
import { ExternalLink, Search, SlidersHorizontal } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { VideoCard } from '../components/videos/VideoCard';
import { YOUTUBE_CONFIG } from '../config/youtubeConfig';
import { useContentStore } from '../contexts/ContentStoreContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { interpolate } from '../i18n';
import { parseDurationToSeconds } from '../utils/formatters';

type SortMode = 'latest' | 'popular' | 'duration';

export function Videos() {
  const { videos, categories } = useContentStore();
  const { language, t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialQuery = searchParams.get('q') ?? '';
  const initialCat = searchParams.get('category') ?? 'all';
  const initialSort = (searchParams.get('sort') as SortMode) || 'latest';

  const [query, setQuery] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCat);
  const [sortBy, setSortBy] = useState<SortMode>(initialSort);
  const [visibleCount, setVisibleCount] = useState(9);

  useDocumentMeta(t.videosPage.title, t.videosPage.subtitle);

  const filteredVideos = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = videos.filter((video) => {
      const matchesCat =
        selectedCategory === 'all' ||
        video.categorySlug === selectedCategory ||
        video.secondaryCategorySlug === selectedCategory;
      if (!matchesCat) return false;
      if (!q) return true;
      return (
        video.title.toLowerCase().includes(q) ||
        video.description.toLowerCase().includes(q) ||
        (video.playlistTitle?.toLowerCase().includes(q) ?? false)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'popular') {
        const aScore = (a.isFeatured ? 2 : 0) + (a.isTrending ? 1 : 0);
        const bScore = (b.isFeatured ? 2 : 0) + (b.isTrending ? 1 : 0);
        if (bScore !== aScore) return bScore - aScore;
      }
      if (sortBy === 'duration') {
        return parseDurationToSeconds(b.duration) - parseDurationToSeconds(a.duration);
      }
      return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
    });
  }, [videos, query, selectedCategory, sortBy]);

  const displayedVideos = filteredVideos.slice(0, visibleCount);
  const hasMore = visibleCount < filteredVideos.length;

  const handleCategoryChange = (slug: string) => {
    setSelectedCategory(slug);
    setVisibleCount(9);
    const next = new URLSearchParams(searchParams);
    if (slug === 'all') next.delete('category');
    else next.set('category', slug);
    setSearchParams(next, { replace: true });
  };

  const handleReset = () => {
    setQuery('');
    setSelectedCategory('all');
    setSortBy('latest');
    setVisibleCount(9);
    setSearchParams({}, { replace: true });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
      <div className="max-w-2xl mb-10 space-y-2">
        <p className="editorial-kicker text-[#8C6A2B]">Official Broadcast Archive · @ISOKOTVRW</p>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#171717] tracking-tight">
          {t.videosPage.title}
        </h1>
        <p className="text-sm sm:text-base text-[#292929] leading-relaxed">
          {t.videosPage.subtitle}
        </p>
      </div>

      {/* Controls Bar */}
      <div className="space-y-4 mb-10 pb-6 border-b border-[#171717]/12">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-[#525252] absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setVisibleCount(9);
              }}
              aria-label={t.videosPage.searchLabel}
              placeholder={t.nav.searchPlaceholder}
              className="w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-sm bg-[#FFFFFF] border border-[#171717]/20 text-sm text-[#171717] placeholder-[#737373] focus:outline-none focus:border-[#B08B45]"
            />
          </div>

          <div className="flex items-center gap-2 bg-[#FFFFFF] border border-[#171717]/20 rounded-sm p-1 shrink-0">
            <SlidersHorizontal className="w-4 h-4 text-[#525252] ml-2" aria-hidden="true" />
            {(
              [
                ['latest', t.videosPage.sortLatest],
                ['popular', t.videosPage.sortPopular],
                ['duration', t.videosPage.sortDuration],
              ] as [SortMode, string][]
            ).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                onClick={() => setSortBy(mode)}
                className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  sortBy === mode ? 'bg-[#171717] text-[#F5F3EF]' : 'text-[#292929] hover:text-[#171717]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Category Filter Buttons */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => handleCategoryChange('all')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-sm border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              selectedCategory === 'all'
                ? 'bg-[#171717] text-[#F5F3EF] border-[#171717]'
                : 'bg-[#FFFFFF] text-[#292929] border-[#171717]/15 hover:border-[#B08B45]'
            }`}
          >
            {t.videosPage.allCategories}
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => handleCategoryChange(cat.slug)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-sm border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedCategory === cat.slug
                  ? 'bg-[#171717] text-[#F5F3EF] border-[#171717]'
                  : 'bg-[#FFFFFF] text-[#292929] border-[#171717]/15 hover:border-[#B08B45]'
              }`}
            >
              {cat.name[language]}
            </button>
          ))}
        </div>

        <p className="text-xs text-[#525252] tabular-nums">
          {interpolate(t.videosPage.showingCount, {
            shown: displayedVideos.length,
            total: filteredVideos.length,
          })}
        </p>
      </div>

      {/* Results Grid or Empty State */}
      {displayedVideos.length === 0 ? (
        <div className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-10 text-center max-w-xl mx-auto space-y-4">
          <h2 className="font-display text-2xl font-semibold text-[#171717]">
            {t.videosPage.emptyTitle}
          </h2>
          <p className="text-sm text-[#525252] leading-relaxed">{t.videosPage.emptyDescription}</p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleReset}
              className="px-4 py-2.5 rounded-sm bg-[#F5F3EF] hover:bg-[#ECE8E1] border border-[#171717]/20 text-[#171717] text-xs font-semibold transition-colors cursor-pointer"
            >
              {t.videosPage.resetFilters}
            </button>
            <a
              href={YOUTUBE_CONFIG.channelUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-sm bg-[#171717] hover:bg-[#292929] text-[#F5F3EF] text-xs font-semibold transition-colors"
            >
              <span>{t.categoriesPage.visitChannel}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
            {displayedVideos.map((video) => (
              <VideoCard key={video.id} video={video} />
            ))}
          </div>

          {hasMore && (
            <div className="mt-12 text-center">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + 9)}
                className="px-6 py-3 rounded-sm bg-[#FFFFFF] hover:bg-[#ECE8E1] border border-[#171717]/20 text-sm font-semibold text-[#171717] transition-colors cursor-pointer"
              >
                {t.videosPage.loadMore}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
