import { useMemo, useState } from 'react';
import { ExternalLink, Search as SearchIcon, SlidersHorizontal, X } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { VideoCard } from '../components/videos/VideoCard';
import { YOUTUBE_CONFIG } from '../config/youtubeConfig';
import { useContentStore } from '../contexts/ContentStoreContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { interpolate } from '../i18n';
import { parseDurationToSeconds } from '../utils/formatters';

type SortMode = 'latest' | 'popular' | 'duration';

export function Search() {
  const { videos, categories } = useContentStore();
  const { language, t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();

  const urlQuery = searchParams.get('q') ?? '';
  const urlCategory = searchParams.get('category') ?? 'all';

  const [inputValue, setInputValue] = useState(urlQuery);
  const [selectedCategory, setSelectedCategory] = useState(urlCategory);
  const [sortBy, setSortBy] = useState<SortMode>('latest');

  useDocumentMeta(
    urlQuery ? `${t.searchPage.title}: ${urlQuery}` : t.searchPage.title,
    t.searchPage.subtitle
  );

  const results = useMemo(() => {
    const q = urlQuery.trim().toLowerCase();
    const list = videos.filter((video) => {
      const catMatch =
        selectedCategory === 'all' ||
        video.categorySlug === selectedCategory ||
        video.secondaryCategorySlug === selectedCategory;
      if (!catMatch) return false;
      if (!q) return true;
      const cat = categories.find((c) => c.slug === video.categorySlug);
      const catNames = cat
        ? `${cat.name.en} ${cat.name.rw} ${cat.name.fr}`.toLowerCase()
        : '';
      return (
        video.title.toLowerCase().includes(q) ||
        video.description.toLowerCase().includes(q) ||
        (video.playlistTitle?.toLowerCase().includes(q) ?? false) ||
        catNames.includes(q)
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
  }, [videos, categories, urlQuery, selectedCategory, sortBy]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const next = new URLSearchParams(searchParams);
    if (inputValue.trim()) next.set('q', inputValue.trim());
    else next.delete('q');
    setSearchParams(next, { replace: true });
  };

  const handleCategoryChange = (slug: string) => {
    setSelectedCategory(slug);
    const next = new URLSearchParams(searchParams);
    if (slug === 'all') next.delete('category');
    else next.set('category', slug);
    setSearchParams(next, { replace: true });
  };

  const handleClear = () => {
    setInputValue('');
    setSelectedCategory('all');
    setSortBy('latest');
    setSearchParams({}, { replace: true });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
      <div className="max-w-2xl mb-8 space-y-2">
        <p className="editorial-kicker text-[#8C6A2B]">Archive Index · @ISOKOTVRW</p>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#171717] tracking-tight">
          {t.searchPage.title}
        </h1>
        <p className="text-sm sm:text-base text-[#292929] leading-relaxed">
          {t.searchPage.subtitle}
        </p>
      </div>

      {/* Search Form & Filters */}
      <div className="space-y-4 mb-10 pb-6 border-b border-[#171717]/12">
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <SearchIcon
              className="w-4 h-4 text-[#525252] absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={inputValue}
              onChange={(e) => {
                setInputValue(e.target.value);
                const next = new URLSearchParams(searchParams);
                if (e.target.value.trim()) next.set('q', e.target.value);
                else next.delete('q');
                setSearchParams(next, { replace: true });
              }}
              aria-label={t.videosPage.searchLabel}
              placeholder={t.searchPage.inputPlaceholder}
              className="w-full min-h-[44px] pl-10 pr-10 py-2.5 rounded-sm bg-[#FFFFFF] border border-[#171717]/20 text-sm text-[#171717] placeholder-[#737373] focus:outline-none focus:border-[#B08B45]"
            />
            {inputValue && (
              <button
                type="button"
                onClick={handleClear}
                aria-label={t.searchPage.clearSearch}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-[#525252] hover:text-[#171717] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <button
            type="submit"
            className="min-h-[44px] px-6 py-2.5 rounded-sm bg-[#171717] hover:bg-[#292929] text-[#F5F3EF] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.searchPage.searchButton}
          </button>
        </form>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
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

          <div className="flex items-center gap-1.5 bg-[#FFFFFF] border border-[#171717]/20 rounded-sm p-1 self-start shrink-0">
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

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#525252]">
          <span className="font-medium text-[#171717]">
            {urlQuery.trim()
              ? interpolate(t.searchPage.resultsFor, { query: urlQuery.trim() })
              : t.searchPage.allVerified}
          </span>
          <span className="tabular-nums">
            {interpolate(t.searchPage.foundCount, { count: results.length })}
          </span>
        </div>
      </div>

      {results.length === 0 ? (
        <div className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-10 text-center max-w-xl mx-auto space-y-4">
          <h2 className="font-display text-2xl font-semibold text-[#171717]">
            {t.videosPage.emptyTitle}
          </h2>
          <p className="text-sm text-[#525252] leading-relaxed">{t.videosPage.emptyDescription}</p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleClear}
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
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
          {results.map((video) => (
            <VideoCard key={video.id} video={video} />
          ))}
        </div>
      )}
    </div>
  );
}
