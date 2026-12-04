import { useState } from 'react';
import {
  ArrowRight,
  Camera,
  Clapperboard,
  ExternalLink,
  Film,
  Image as ImageIcon,
  Megaphone,
  Palette,
  Play,
  Sparkles,
  Video as VideoIcon,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { NewsletterForm } from '../components/forms/NewsletterForm';
import { DirectContactLinks } from '../components/ui/DirectContactLinks';
import { MediaFrame } from '../components/ui/MediaFrame';
import { VideoCard } from '../components/videos/VideoCard';
import { YouTubePlayer } from '../components/videos/YouTubePlayer';
import { YOUTUBE_CONFIG } from '../config/youtubeConfig';
import { useContentStore } from '../contexts/ContentStoreContext';
import { useLanguage } from '../contexts/LanguageContext';
import { CORPORATE_MEDIA } from '../data/corporateDefaults';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { interpolate } from '../i18n';
import { getStudioContactInfo } from '../utils/contactInfo';
import { formatPublishDate } from '../utils/formatters';
import {
  getLocalizedHeroStrings,
  getLocalizedPortfolioCategoryLabel,
  getLocalizedService,
} from '../utils/localizedData';

function serviceIcon(iconName: string) {
  switch (iconName) {
    case 'Camera':
      return Camera;
    case 'Film':
      return Film;
    case 'Sparkles':
      return Sparkles;
    case 'Palette':
      return Palette;
    case 'Megaphone':
      return Megaphone;
    default:
      return VideoIcon;
  }
}

export function Home() {
  const {
    videos,
    services,
    portfolioProjects,
    newsArticles,
    castingOpportunities,
    clientsPartners,
    publicSettings,
  } = useContentStore();
  const { language, t } = useLanguage();
  const [heroMode, setHeroMode] = useState<'cinema' | 'broadcast'>('cinema');

  const brandName = publicSettings.brand_name || 'ISOKO TV RWANDA LTD';
  const { tagline, heroHeadline, heroSubtitle } = getLocalizedHeroStrings(publicSettings, {
    tagline: t.corpHome.tagline,
    heroHeadline: t.corpHome.heroHeadline,
    heroSubtitle: t.corpHome.heroSubtitle,
  });

  useDocumentMeta(
    publicSettings.seo_default_title || `${brandName} – ${tagline}`,
    publicSettings.seo_default_description || heroSubtitle
  );

  const sortedLatestVideos = [...videos].sort(
    (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
  );
  const featuredHeroVideo =
    sortedLatestVideos.find((v) => v.youtubeId === '4f6rX-SOAfs') ??
    sortedLatestVideos.find((v) => v.isFeatured) ??
    sortedLatestVideos[0];

  const featuredPortfolio = portfolioProjects.slice(0, 6);
  const latestNews = newsArticles.filter((a) => a.articleType === 'news').slice(0, 3);
  const btsHighlights = newsArticles.filter((a) => a.articleType === 'behind_the_scenes').slice(0, 2);
  const openCasting = castingOpportunities.filter((o) => o.status === 'open').slice(0, 3);
  const officialBroadcastHighlight = sortedLatestVideos.slice(0, 4);

  return (
    <div>
      {/* PART I: CINEMATIC HERO (#171717) */}
      <section className="relative overflow-hidden bg-[#171717] text-[#FFFFFF] border-b border-[#292929]">
        <div className="absolute inset-0">
          <MediaFrame
            src={CORPORATE_MEDIA.heroCinema}
            alt={t.corpHome.heroAlt}
            className="w-full h-full object-cover opacity-35"
            tone="dark"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#171717] via-[#171717]/90 to-[#171717]/65" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#171717] via-transparent to-[#171717]/50" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-12 lg:pt-20 lg:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <p className="editorial-kicker text-[#D6B16A]">
                {brandName} · {tagline}
              </p>

              <h1 className="font-display font-semibold tracking-tight text-white text-[clamp(2.6rem,5vw,4.35rem)] leading-[0.98] text-balance">
                {heroHeadline}
              </h1>

              <p className="text-base sm:text-lg text-stone-300 leading-relaxed max-w-xl">
                {heroSubtitle}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  to="/portfolio"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-sm bg-[#B08B45] hover:bg-[#C29B52] text-[#171717] text-xs sm:text-sm font-semibold tracking-wide transition-colors whitespace-nowrap shrink-0"
                >
                  <span>{t.corpHome.exploreWork}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>

                <Link
                  to="/services"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-sm bg-transparent hover:bg-white/10 border border-white/25 text-white text-xs sm:text-sm font-semibold tracking-wide transition-colors whitespace-nowrap shrink-0"
                >
                  <span>{t.corpHome.discoverServices}</span>
                </Link>

                <Link
                  to="/start-project"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-sm bg-transparent hover:bg-white/5 border border-[#B08B45]/50 text-[#D6B16A] text-xs sm:text-sm font-semibold tracking-wide transition-colors whitespace-nowrap shrink-0"
                >
                  <span>{t.corpHome.startProject}</span>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6 space-y-3">
              <div className="bg-[#1F1F1F]/90 border border-white/12 rounded-sm p-3 sm:p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                  <span className="editorial-kicker text-[#D6B16A]">
                    {heroMode === 'cinema'
                      ? t.corpHome.showcaseCinema
                      : `${t.corpHome.showcaseBroadcast}`}
                  </span>

                  {featuredHeroVideo && (
                    <div className="inline-flex items-center border border-white/15 rounded-sm overflow-hidden">
                      <button
                        type="button"
                        onClick={() => setHeroMode('cinema')}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                          heroMode === 'cinema'
                            ? 'bg-[#B08B45] text-[#171717]'
                            : 'text-stone-300 hover:text-white'
                        }`}
                      >
                        <ImageIcon className="w-3 h-3" />
                        <span>{t.corpHome.cinemaFrame}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setHeroMode('broadcast')}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                          heroMode === 'broadcast'
                            ? 'bg-[#B08B45] text-[#171717]'
                            : 'text-stone-300 hover:text-white'
                        }`}
                      >
                        <Play className="w-3 h-3" />
                        <span>{t.corpHome.playOfficialFilm}</span>
                      </button>
                    </div>
                  )}
                </div>

                {heroMode === 'cinema' || !featuredHeroVideo ? (
                  <div className="space-y-3">
                    <div className="relative aspect-video overflow-hidden rounded-sm border border-white/10 bg-[#171717]">
                      <MediaFrame
                        src={CORPORATE_MEDIA.heroCinema}
                        alt={t.corpHome.heroAlt}
                        className="w-full h-full object-cover"
                        tone="dark"
                      />
                      {featuredHeroVideo && (
                        <button
                          type="button"
                          onClick={() => setHeroMode('broadcast')}
                          aria-label={`${t.corpHome.playOfficialFilm}: ${featuredHeroVideo.title}`}
                          className="absolute inset-0 flex items-center justify-center bg-[#171717]/25 hover:bg-[#171717]/40 transition-colors cursor-pointer group"
                        >
                          <span className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-sm bg-[#171717]/90 border border-[#B08B45]/60 text-white text-xs font-semibold tracking-wide group-hover:bg-[#B08B45] group-hover:text-[#171717] transition-colors">
                            <Play className="w-3.5 h-3.5 fill-current" />
                            <span>{t.corpHome.watchFeaturedBroadcast}</span>
                          </span>
                        </button>
                      )}
                    </div>
                    {featuredHeroVideo && (
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-1">
                        <div className="min-w-0">
                          <p className="font-display text-lg font-semibold text-white line-clamp-1">
                            {featuredHeroVideo.title}
                          </p>
                          <p className="text-xs text-stone-400">
                            {formatPublishDate(featuredHeroVideo.publishedAt, language)} · {t.corpHome.originalRelease} ({featuredHeroVideo.duration})
                          </p>
                        </div>
                        <Link
                          to={`/watch/${featuredHeroVideo.youtubeId}`}
                          className="text-xs font-semibold text-[#D6B16A] hover:text-white transition-colors whitespace-nowrap shrink-0"
                        >
                          {t.corpHome.openScreeningRoom}
                        </Link>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-2">
                    <YouTubePlayer
                      videoId={featuredHeroVideo.youtubeId}
                      title={featuredHeroVideo.title}
                      autoplay
                    />
                    <div className="flex items-center justify-between gap-2 px-1">
                      <p className="font-display text-base font-semibold text-white line-clamp-1">
                        {featuredHeroVideo.title}
                      </p>
                      <Link
                        to="/videos"
                        className="text-xs font-medium text-[#D6B16A] hover:underline whitespace-nowrap shrink-0"
                      >
                        {t.corpHome.fullLibrary}
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Operational Utility Strip */}
          <div className="mt-10 pt-6 border-t border-white/12 flex flex-wrap items-center justify-between gap-4 text-xs text-stone-400">
            <span>{t.corpHome.stripLeft}</span>
            <span className="font-mono text-stone-300">{t.corpHome.stripRight}</span>
          </div>
        </div>
      </section>

      {/* PART II: LIGHT EDITORIAL CONTENT (#F5F3EF & #FFFFFF) */}

      {/* 01. About ISOKO TV */}
      <section className="bg-[#F5F3EF] border-b border-[#171717]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            <div className="lg:col-span-6 space-y-3">
              <div className="aspect-[16/10] overflow-hidden rounded-sm border border-[#171717]/15 bg-[#FFFFFF]">
                <MediaFrame
                  src={CORPORATE_MEDIA.studioControl}
                  alt={t.corpHome.figCaption}
                  className="w-full h-full object-cover"
                />
              </div>
              <p className="font-serif italic text-xs text-[#525252]">
                {t.corpHome.figCaption}
              </p>
            </div>

            <div className="lg:col-span-6 space-y-5">
              <p className="editorial-kicker text-[#8C6A2B]">
                {t.corpHome.aboutKicker}
              </p>
              <h2 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold text-[#171717] leading-[1.08] tracking-tight text-balance">
                {t.corpHome.aboutHeadline}
              </h2>
              <p className="text-base text-[#292929] leading-relaxed max-w-prose">
                {interpolate(t.corpHome.aboutBody, { handle: YOUTUBE_CONFIG.channelHandle })}
              </p>
              <div className="flex flex-wrap items-center gap-6 pt-2">
                <Link
                  to="/about"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[#171717] hover:text-[#8C6A2B] transition-colors"
                >
                  <span>{t.corpHome.aboutCta}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/company-profile"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[#8C6A2B] hover:text-[#171717] transition-colors border-b border-[#B08B45]/50 pb-0.5"
                >
                  <span>{t.corpHome.profileCta}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 02. Our Services */}
      <section className="bg-[#FFFFFF] border-b border-[#171717]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#171717]/12">
            <div className="space-y-2">
              <p className="editorial-kicker text-[#8C6A2B]">{t.corpHome.servicesKicker}</p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#171717] tracking-tight">
                {t.corpHome.servicesHeadline}
              </h2>
            </div>
            <Link
              to="/services"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#171717] hover:text-[#8C6A2B] transition-colors shrink-0"
            >
              <span>{t.corpHome.exploreAllServices}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {services.map((rawSrv, idx) => {
              const srv = getLocalizedService(rawSrv, language);
              const Icon = serviceIcon(srv.iconName);
              const isLead = idx === 0 && services.length >= 6;
              return (
                <Link
                  key={srv.id}
                  to={`/services/${srv.slug}`}
                  className={`group bg-[#F5F3EF] border border-[#171717]/12 hover:border-[#B08B45] rounded-sm overflow-hidden flex flex-col transition-colors ${
                    isLead ? 'md:col-span-2 lg:col-span-2' : ''
                  }`}
                >
                  <div
                    className={`relative overflow-hidden bg-[#171717] ${
                      isLead ? 'aspect-[16/8]' : 'aspect-[16/10]'
                    }`}
                  >
                    <MediaFrame
                      src={srv.heroImageUrl}
                      alt={srv.title}
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                      fallbackTitle={srv.title}
                    />
                  </div>
                  <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs text-[#525252]">
                        <span className="editorial-kicker text-[#8C6A2B]">
                          0{idx + 1} · {srv.categoryLabel}
                        </span>
                        <Icon className="w-4 h-4 text-[#525252]" aria-hidden="true" />
                      </div>
                      <h3 className="font-display text-2xl font-semibold text-[#171717] group-hover:text-[#8C6A2B] transition-colors">
                        {srv.title}
                      </h3>
                      <p className="text-sm text-[#292929] leading-relaxed line-clamp-2">
                        {srv.summary}
                      </p>
                    </div>
                    <div className="flex items-center justify-between pt-3 border-t border-[#171717]/10 text-xs font-semibold text-[#171717]">
                      <span>{t.corpHome.viewDeliverables}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-[#8C6A2B]" />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 03. Featured Productions & Portfolio */}
      <section className="bg-[#F5F3EF] border-b border-[#171717]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#171717]/12">
            <div className="space-y-2">
              <p className="editorial-kicker text-[#8C6A2B]">
                {t.corpHome.portfolioKicker}
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#171717] tracking-tight">
                {t.corpHome.portfolioHeadline}
              </h2>
            </div>
            <Link
              to="/portfolio"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#171717] hover:text-[#8C6A2B] transition-colors shrink-0"
            >
              <span>{t.corpHome.openFullPortfolio}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {featuredPortfolio.map((proj) => {
              const categoryLabel = getLocalizedPortfolioCategoryLabel(proj.categorySlug, language);
              return (
                <Link
                  key={proj.id}
                  to={`/portfolio/${proj.slug}`}
                  className="group bg-[#FFFFFF] border border-[#171717]/12 hover:border-[#B08B45] rounded-sm overflow-hidden flex flex-col transition-colors"
                >
                  <div className="aspect-video overflow-hidden bg-[#171717]">
                    <MediaFrame
                      src={proj.coverImageUrl}
                      alt={proj.title}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      fallbackTitle={proj.title}
                    />
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                    <div className="space-y-2">
                      <p className="text-xs text-[#525252]">
                        <span className="font-semibold text-[#8C6A2B]">
                          {categoryLabel}
                        </span>
                        {' · '}
                        <span>{proj.location}</span>
                        {proj.isPlaceholder && ` · ${t.corpHome.sampleShowcase}`}
                      </p>
                      <h3 className="font-display text-xl font-semibold text-[#171717] group-hover:text-[#8C6A2B] transition-colors line-clamp-2">
                        {proj.title}
                      </h3>
                      <p className="text-xs text-[#292929] line-clamp-2 leading-relaxed">
                        {proj.summary}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#171717] pt-2 border-t border-[#171717]/10">
                      <span>{t.corpHome.viewProduction}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-[#8C6A2B]" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 04. Verified Broadcast Archive (@ISOKOTVRW) */}
      <section className="bg-[#FFFFFF] border-b border-[#171717]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#171717]/12">
            <div className="space-y-2">
              <p className="editorial-kicker text-[#8C6A2B]">
                {interpolate(t.corpHome.broadcastKicker, { handle: YOUTUBE_CONFIG.channelHandle })}
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#171717] tracking-tight">
                {t.corpHome.broadcastHeadline}
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <Link
                to="/videos"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#171717] hover:text-[#8C6A2B] transition-colors"
              >
                <span>{interpolate(t.corpHome.allBroadcastsCount, { count: videos.length })}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href={YOUTUBE_CONFIG.subscribeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-sm bg-[#171717] hover:bg-[#292929] text-xs font-semibold text-[#F5F3EF] transition-colors whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5 fill-current text-[#B08B45]" />
                <span>{t.corpHome.subscribeYouTube}</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {officialBroadcastHighlight.map((video) => (
              <VideoCard key={video.id} video={video} />
            ))}
          </div>
        </div>
      </section>

      {/* 05. Newsroom & Behind the Scenes */}
      <section className="bg-[#F5F3EF] border-b border-[#171717]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-7 space-y-6">
              <div className="flex items-end justify-between gap-4 pb-4 border-b border-[#171717]/12">
                <div className="space-y-1">
                  <p className="editorial-kicker text-[#8C6A2B]">{t.corpHome.newsroomKicker}</p>
                  <h2 className="font-display text-3xl font-semibold text-[#171717] tracking-tight">
                    {t.corpHome.newsroomHeadline}
                  </h2>
                </div>
                <Link
                  to="/newsroom"
                  className="text-xs font-semibold text-[#171717] hover:text-[#8C6A2B] shrink-0"
                >
                  {t.corpHome.visitNewsroom}
                </Link>
              </div>

              <div className="divide-y divide-[#171717]/12 bg-[#FFFFFF] border border-[#171717]/12 rounded-sm">
                {latestNews.map((art) => (
                  <Link
                    key={art.id}
                    to={`/newsroom/${art.slug}`}
                    className="group flex flex-col sm:flex-row gap-5 p-5 hover:bg-[#FAF8F5] transition-colors"
                  >
                    <div className="sm:w-44 aspect-video sm:aspect-[4/3] rounded-sm overflow-hidden bg-[#171717] shrink-0">
                      <MediaFrame
                        src={art.coverImageUrl}
                        alt={art.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 flex flex-col justify-center space-y-2">
                      <p className="text-xs text-[#525252]">
                        <span className="font-semibold text-[#8C6A2B]">{art.category}</span>
                        {' · '}
                        <span className="tabular-nums">{formatPublishDate(art.publishedAt, language)}</span>
                        {art.isPlaceholder && ` · ${t.corpHome.editorialTemplate}`}
                      </p>
                      <h3 className="font-display text-xl font-semibold text-[#171717] group-hover:text-[#8C6A2B] transition-colors line-clamp-2">
                        {art.title}
                      </h3>
                      <p className="text-xs text-[#292929] line-clamp-2 leading-relaxed">
                        {art.excerpt}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 space-y-6">
              <div className="flex items-end justify-between gap-4 pb-4 border-b border-[#171717]/12">
                <div className="space-y-1">
                  <p className="editorial-kicker text-[#8C6A2B]">{t.corpHome.btsKicker}</p>
                  <h2 className="font-display text-3xl font-semibold text-[#171717] tracking-tight">
                    {t.corpHome.btsHeadline}
                  </h2>
                </div>
                <Link
                  to="/behind-the-scenes"
                  className="text-xs font-semibold text-[#171717] hover:text-[#8C6A2B] shrink-0"
                >
                  {t.corpHome.allBts}
                </Link>
              </div>

              <div className="space-y-5">
                {btsHighlights.map((bts) => (
                  <Link
                    key={bts.id}
                    to={`/newsroom/${bts.slug}`}
                    className="group block bg-[#FFFFFF] border border-[#171717]/12 hover:border-[#B08B45] rounded-sm overflow-hidden transition-colors"
                  >
                    <div className="aspect-video overflow-hidden bg-[#171717]">
                      <MediaFrame
                        src={bts.coverImageUrl}
                        alt={bts.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-5 space-y-1.5">
                      <p className="text-xs text-[#525252]">
                        <span className="font-semibold text-[#8C6A2B]">{bts.category}</span>
                        {' · '}
                        <span>{bts.authorName}</span>
                      </p>
                      <h3 className="font-display text-xl font-semibold text-[#171717] group-hover:text-[#8C6A2B] transition-colors line-clamp-2">
                        {bts.title}
                      </h3>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 07. Clients & Partners + Casting & Talent */}
      <section className="bg-[#FFFFFF] border-b border-[#171717]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 space-y-14">
          <div className="space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#171717]/12">
              <div className="space-y-1">
                <p className="editorial-kicker text-[#8C6A2B]">{t.corpHome.partnersKicker}</p>
                <h2 className="font-display text-3xl font-semibold text-[#171717] tracking-tight">
                  {t.corpHome.partnersHeadline}
                </h2>
              </div>
              <Link
                to="/company-profile"
                className="text-xs font-semibold text-[#171717] hover:text-[#8C6A2B] shrink-0"
              >
                {t.corpHome.viewPartnerRoster}
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#171717]/12 border border-[#171717]/12 rounded-sm bg-[#F5F3EF]">
              {clientsPartners.slice(0, 3).map((partner) => (
                <div key={partner.id} className="p-6 space-y-2.5">
                  <p className="text-xs font-semibold text-[#8C6A2B]">
                    {partner.sector}
                    {partner.isPlaceholder && ` · ${t.corpHome.placeholderSlot}`}
                  </p>
                  <h3 className="font-display text-xl font-semibold text-[#171717]">
                    {partner.name}
                  </h3>
                  <p className="text-xs text-[#292929] leading-relaxed">{partner.description}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Casting & Talent Editorial Spread */}
          <div className="bg-[#F5F3EF] border border-[#171717]/12 rounded-sm p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <div className="inline-flex items-center gap-2 editorial-kicker text-[#8C6A2B]">
                <Clapperboard className="w-4 h-4" aria-hidden="true" />
                <span>{t.corpHome.castingKicker}</span>
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#171717] tracking-tight text-balance">
                {t.corpHome.castingHeadline}
              </h2>
              <p className="text-sm sm:text-base text-[#292929] leading-relaxed max-w-2xl">
                {t.corpHome.castingBody}
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  to="/casting/opportunities"
                  className="px-5 py-2.5 rounded-sm bg-[#171717] hover:bg-[#292929] text-xs font-semibold text-[#F5F3EF] transition-colors whitespace-nowrap"
                >
                  {interpolate(t.corpHome.browseCastingCount, { count: openCasting.length })}
                </Link>
                <Link
                  to="/casting/register"
                  className="px-5 py-2.5 rounded-sm bg-[#FFFFFF] hover:bg-[#FAF8F5] border border-[#171717]/20 text-xs font-semibold text-[#171717] transition-colors whitespace-nowrap"
                >
                  {t.corpHome.registerTalent}
                </Link>
                <Link
                  to="/casting"
                  className="text-xs font-semibold text-[#292929] hover:text-[#8C6A2B] transition-colors px-2"
                >
                  {t.corpHome.exploreTalentDir}
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5 space-y-3">
              {openCasting.map((opp) => (
                <Link
                  key={opp.id}
                  to={`/casting/opportunities/${opp.slug}`}
                  className="block bg-[#FFFFFF] border border-[#171717]/12 hover:border-[#B08B45] rounded-sm p-4 transition-colors"
                >
                  <p className="text-xs font-semibold text-[#8C6A2B]">
                    {opp.category} · {opp.location}
                  </p>
                  <p className="font-display text-lg font-semibold text-[#171717] mt-1 line-clamp-1">
                    {opp.title}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 09. Contact CTA + Newsletter */}
      <section className="bg-[#F5F3EF]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-6 sm:p-10 items-center">
            <div className="lg:col-span-6 space-y-4">
              <p className="editorial-kicker text-[#8C6A2B]">{t.corpHome.contactKicker}</p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#171717] tracking-tight text-balance">
                {t.corpHome.contactHeadline}
              </h2>
              <p className="text-sm sm:text-base text-[#292929] leading-relaxed">
                {t.corpHome.contactBody}
              </p>
              <DirectContactLinks
                contact={getStudioContactInfo(publicSettings)}
                tone="light"
                layout="inline"
                showAddress={false}
              />
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  to="/start-project"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-sm bg-[#171717] hover:bg-[#292929] text-[#F5F3EF] text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  <span>{t.corpHome.startProject}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/contact"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-sm bg-[#F5F3EF] hover:bg-[#ECE8E1] border border-[#171717]/20 text-[#171717] text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  <span>{t.corpHome.contactUsBtn}</span>
                </Link>
              </div>
            </div>
            <div className="lg:col-span-6 space-y-3 border-t lg:border-t-0 lg:border-l border-[#171717]/12 pt-6 lg:pt-0 lg:pl-8">
              <h3 className="font-display text-2xl font-semibold text-[#171717]">
                {t.sections.newsletterTitle}
              </h3>
              <p className="text-xs sm:text-sm text-[#525252]">{t.sections.newsletterSubtitle}</p>
              <NewsletterForm source="homepage" tone="light" />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

