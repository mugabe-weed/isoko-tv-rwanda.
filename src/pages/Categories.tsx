import { ExternalLink, Tv } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { VideoCard } from '../components/videos/VideoCard';
import { YOUTUBE_CONFIG } from '../config/youtubeConfig';
import { useContentStore } from '../contexts/ContentStoreContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { interpolate } from '../i18n';
import type { CategorySlug } from '../types';

export function Categories() {
  const { categories, videos } = useContentStore();
  const { language, t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();

  const deskParam = searchParams.get('desk') as CategorySlug | null;
  const activeCategory =
    categories.find((c) => c.slug === deskParam) ?? categories[1] ?? categories[0];

  useDocumentMeta(t.categoriesPage.title, t.categoriesPage.subtitle);

  const categoryVideos = videos
    .filter(
      (v) =>
        v.categorySlug === activeCategory.slug ||
        v.secondaryCategorySlug === activeCategory.slug
    )
    .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());

  const handleSelect = (slug: string) => {
    setSearchParams({ desk: slug }, { replace: true });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
      <div className="max-w-2xl mb-10 space-y-2">
        <p className="editorial-kicker text-[#8C6A2B]">Program Desks · @ISOKOTVRW</p>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#171717] tracking-tight">
          {t.categoriesPage.title}
        </h1>
        <p className="text-sm sm:text-base text-[#292929] leading-relaxed">
          {t.categoriesPage.subtitle}
        </p>
      </div>

      {/* Category Desk Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 mb-10">
        {categories.map((cat) => {
          const count = videos.filter(
            (v) => v.categorySlug === cat.slug || v.secondaryCategorySlug === cat.slug
          ).length;
          const active = cat.slug === activeCategory.slug;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => handleSelect(cat.slug)}
              className={`p-3.5 rounded-sm border text-left transition-colors cursor-pointer ${
                active
                  ? 'bg-[#171717] border-[#171717] text-[#F5F3EF]'
                  : 'bg-[#FFFFFF] border-[#171717]/15 text-[#171717] hover:border-[#B08B45]'
              }`}
            >
              <p className="text-sm font-semibold truncate">{cat.name[language]}</p>
              <p
                className={`text-xs mt-1 font-mono tabular-nums ${
                  active ? 'text-[#D6B16A]' : 'text-[#525252]'
                }`}
              >
                {count}
              </p>
            </button>
          );
        })}
      </div>

      {/* Selected Category Header */}
      <div className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-6 sm:p-8 mb-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-semibold text-[#171717]">
            {activeCategory.name[language]}
          </h2>
          <p className="text-sm text-[#292929] mt-1.5 max-w-2xl leading-relaxed">
            {activeCategory.description[language]}
          </p>
        </div>
        <p className="text-xs font-mono text-[#8C6A2B] font-semibold tabular-nums shrink-0">
          {interpolate(t.categoriesPage.videosAvailable, { count: categoryVideos.length })}
        </p>
      </div>

      {/* Category Videos or Authentic Empty State */}
      {categoryVideos.length === 0 ? (
        <div className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-10 text-center max-w-xl mx-auto space-y-4">
          <Tv className="w-10 h-10 text-[#8C6A2B] mx-auto" />
          <h3 className="font-display text-2xl font-semibold text-[#171717]">
            {t.categoriesPage.noVideosYet}
          </h3>
          <p className="text-sm text-[#525252] leading-relaxed">
            {t.categoriesPage.emptyCategoryDesc}
          </p>
          <a
            href={YOUTUBE_CONFIG.channelUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-sm bg-[#171717] hover:bg-[#292929] text-[#F5F3EF] text-xs font-semibold transition-colors"
          >
            <span>{t.categoriesPage.visitChannel}</span>
            <ExternalLink className="w-4 h-4" />
          </a>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
          {categoryVideos.map((video) => (
            <VideoCard key={video.id} video={video} />
          ))}
        </div>
      )}
    </div>
  );
}
