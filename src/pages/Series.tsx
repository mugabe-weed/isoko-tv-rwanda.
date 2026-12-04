import { ArrowRight, ExternalLink, Play } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { useContentStore } from '../contexts/ContentStoreContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { interpolate } from '../i18n';
import { formatPublishDate } from '../utils/formatters';

export function Series() {
  const { series } = useContentStore();
  const { language, t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();

  const showSlug = searchParams.get('show');
  const activeSeries = series.find((s) => s.slug === showSlug) ?? series[0];

  useDocumentMeta(t.seriesPage.title, t.seriesPage.subtitle);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
      <div className="max-w-2xl mb-10 space-y-2">
        <p className="editorial-kicker text-[#8C6A2B]">Series &amp; Official Playlists</p>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#171717] tracking-tight">
          {t.seriesPage.title}
        </h1>
        <p className="text-sm sm:text-base text-[#292929] leading-relaxed">
          {t.seriesPage.subtitle}
        </p>
      </div>

      {/* Series Selector */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
        {series.map((item) => {
          const isActive = activeSeries?.id === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSearchParams({ show: item.slug }, { replace: true })}
              className={`text-left rounded-sm overflow-hidden border transition-colors grid grid-cols-1 sm:grid-cols-5 items-stretch cursor-pointer bg-[#FFFFFF] ${
                isActive
                  ? 'border-[#B08B45]'
                  : 'border-[#171717]/12 hover:border-[#171717]/30'
              }`}
            >
              <div className="sm:col-span-2 aspect-video sm:aspect-auto bg-[#171717] overflow-hidden">
                <img
                  src={item.thumbnailUrl}
                  alt={item.title}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="sm:col-span-3 p-5 flex flex-col justify-between gap-3">
                <div>
                  <p className="text-xs text-[#8C6A2B] font-semibold">
                    {t.seriesPage.officialPlaylist} ·{' '}
                    <span className="tabular-nums">
                      {interpolate(t.seriesPage.episodesCount, { count: item.episodes.length })}
                    </span>
                  </p>
                  <h2 className="font-display text-2xl font-semibold text-[#171717] mt-1.5">
                    {item.title}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#292929] mt-2 line-clamp-2 leading-relaxed">
                    {item.description[language]}
                  </p>
                </div>
                <span className="text-xs font-semibold text-[#171717]">
                  {interpolate(t.seriesPage.episodesCount, { count: item.episodes.length })}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Series Detail & Episode List */}
      {activeSeries && (
        <section className="space-y-6">
          <div className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <p className="editorial-kicker text-[#8C6A2B]">{t.seriesPage.officialPlaylist}</p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#171717]">
                {activeSeries.title}
              </h2>
              <p className="text-sm text-[#292929] leading-relaxed">
                {activeSeries.description[language]}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              {activeSeries.episodes[0] && (
                <Link
                  to={`/watch/${activeSeries.episodes[0].youtubeId}`}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-sm bg-[#171717] hover:bg-[#292929] text-[#F5F3EF] text-xs font-semibold transition-colors"
                >
                  <Play className="w-3.5 h-3.5 fill-current text-[#B08B45]" />
                  <span>{t.seriesPage.latestEpisode}</span>
                </Link>
              )}
              <a
                href={`https://www.youtube.com/playlist?list=${activeSeries.youtubePlaylistId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-sm bg-[#F5F3EF] hover:bg-[#ECE8E1] border border-[#171717]/20 text-xs font-semibold text-[#171717] transition-colors"
              >
                <span>{t.seriesPage.viewPlaylistOnYouTube}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          <div className="divide-y divide-[#171717]/12 bg-[#FFFFFF] border border-[#171717]/12 rounded-sm overflow-hidden">
            {activeSeries.episodes.map((ep, index) => (
              <Link
                key={ep.videoId}
                to={`/watch/${ep.youtubeId}`}
                className="group flex flex-col sm:flex-row sm:items-center gap-4 p-4 sm:p-5 hover:bg-[#FAF8F5] transition-colors"
              >
                <div className="relative w-full sm:w-44 aspect-video rounded-sm overflow-hidden bg-[#171717] shrink-0">
                  <img
                    src={ep.thumbnailUrl}
                    alt={ep.title}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                  />
                  <span className="absolute bottom-1.5 right-1.5 bg-[#171717]/90 text-[#F5F3EF] font-mono text-[11px] px-1.5 py-0.5 rounded-sm tabular-nums">
                    {ep.duration}
                  </span>
                </div>

                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex items-center gap-2 text-xs text-[#525252]">
                    <span className="font-mono text-[#8C6A2B] font-semibold tabular-nums">
                      {interpolate(t.seriesPage.episodeLabel, { num: ep.episodeNumber })}
                    </span>
                    {index === 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#171717] font-semibold">
                          {t.seriesPage.latestEpisode}
                        </span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <time dateTime={ep.publishedAt} className="tabular-nums">
                      {formatPublishDate(ep.publishedAt, language)}
                    </time>
                  </div>

                  <h3 className="font-display text-lg sm:text-xl font-semibold text-[#171717] group-hover:text-[#8C6A2B] transition-colors line-clamp-2">
                    {ep.title}
                  </h3>
                </div>

                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#292929] group-hover:text-[#171717] shrink-0">
                  <span>{t.seriesPage.watchEpisode}</span>
                  <ArrowRight className="w-4 h-4 text-[#8C6A2B]" />
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
