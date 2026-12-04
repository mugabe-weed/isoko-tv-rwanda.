import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Calendar, ExternalLink, MapPin, X } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { MediaFrame } from '../components/ui/MediaFrame';
import { YouTubePlayer } from '../components/videos/YouTubePlayer';
import { useContentStore } from '../contexts/ContentStoreContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { apiRequest } from '../services/apiClient';
import type { PortfolioProject } from '../types';
import { getLocalizedPortfolioCategoryLabel } from '../utils/localizedData';

export function ProductionDetail() {
  const { slug } = useParams<{ slug: string }>();
  const { portfolioProjects } = useContentStore();
  const { t, language } = useLanguage();

  const localMatch = portfolioProjects.find((p) => p.slug === slug || p.id === slug);
  const [project, setProject] = useState<PortfolioProject | undefined>(localMatch);
  const [loading, setLoading] = useState(!localMatch);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!slug) return;
    if (localMatch) {
      setProject(localMatch);
      setLoading(false);
    } else {
      setLoading(true);
    }
    apiRequest<PortfolioProject>(`/api/portfolio/${encodeURIComponent(slug)}`, {
      skipAuthRetry: true,
    })
      .then((res) => {
        if (active) setProject(res.data);
      })
      .catch(() => {
        // Keep localMatch if present
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug, localMatch]);

  useEffect(() => {
    if (!lightboxImage) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxImage(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxImage]);

  useDocumentMeta(
    project ? `${project.title} – ISOKO TV RWANDA LTD` : t.productionDetailPage.metaFallbackTitle,
    project?.summary || t.productionDetailPage.metaFallbackDesc
  );

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-24 text-center text-sm text-[#525252]">
        {t.productionDetailPage.loading}
      </div>
    );
  }

  if (!project) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-24 text-center space-y-5">
        <h1 className="font-display text-4xl font-semibold text-[#171717]">
          {t.productionDetailPage.notFoundTitle}
        </h1>
        <p className="text-sm text-[#525252]">
          {t.productionDetailPage.notFoundDesc}
        </p>
        <Link
          to="/portfolio"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-sm bg-[#171717] text-[#F5F3EF] text-xs font-semibold"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t.productionDetailPage.backToPortfolio}</span>
        </Link>
      </div>
    );
  }

  const categoryLabel = getLocalizedPortfolioCategoryLabel(project.categorySlug, language);
  const galleryImages = Array.from(
    new Set([project.coverImageUrl, ...(project.gallery || [])].filter(Boolean))
  );
  const related = portfolioProjects.filter((p) => p.id !== project.id).slice(0, 3);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 space-y-12">
      <div className="space-y-4">
        <Link
          to="/portfolio"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#525252] hover:text-[#171717] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{t.productionDetailPage.backToPortfolio}</span>
        </Link>

        <div className="space-y-3 max-w-4xl">
          <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#525252]">
            <span className="text-[#8C6A2B] font-semibold">
              {categoryLabel}
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-[#737373]" />
              {project.location}
            </span>
            {project.productionDate && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Calendar className="w-3.5 h-3.5 text-[#737373]" />
                  {project.productionDate}
                </span>
              </>
            )}
            {project.isPlaceholder && (
              <>
                <span aria-hidden="true">·</span>
                <span>{t.productionDetailPage.sampleTemplate}</span>
              </>
            )}
          </div>

          <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#171717] tracking-tight text-balance">
            {project.title}
          </h1>
          <p className="text-base text-[#292929] leading-relaxed max-w-prose">
            {project.summary}
          </p>
        </div>
      </div>

      {/* Video Player or Cover Hero */}
      <section className="space-y-4">
        {project.youtubeId ? (
          <YouTubePlayer videoId={project.youtubeId} title={project.title} />
        ) : project.videoUrl ? (
          <div className="aspect-video rounded-sm overflow-hidden bg-[#171717] border border-[#171717]/15">
            <video
              controls
              poster={project.coverImageUrl}
              src={project.videoUrl}
              className="w-full h-full object-cover"
            />
          </div>
        ) : (
          <div className="aspect-[16/9] max-h-[540px] rounded-sm overflow-hidden bg-[#171717] border border-[#171717]/15">
            <MediaFrame
              src={project.coverImageUrl}
              alt={project.title}
              className="w-full h-full object-cover"
              fallbackTitle={project.title}
            />
          </div>
        )}
      </section>

      {/* Main Content & Credits */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
        <div className="lg:col-span-8 space-y-8">
          <div className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-7 sm:p-9 space-y-4">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#171717]">
              {t.productionDetailPage.overviewTitle}
            </h2>
            <p className="text-sm sm:text-base text-[#292929] leading-relaxed whitespace-pre-line max-w-[72ch]">
              {project.description}
            </p>
            {project.youtubeId && (
              <div className="pt-2">
                <Link
                  to={`/watch/${project.youtubeId}`}
                  className="inline-flex items-center gap-2 text-xs font-semibold text-[#8C6A2B] hover:underline"
                >
                  <span>{t.productionDetailPage.openPlayer}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              </div>
            )}
          </div>

          {galleryImages.length > 1 && (
            <div className="space-y-4">
              <h2 className="font-display text-2xl font-semibold text-[#171717]">
                {t.productionDetailPage.galleryTitle}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {galleryImages.map((imgUrl, idx) => (
                  <button
                    key={`${imgUrl}-${idx}`}
                    type="button"
                    onClick={() => setLightboxImage(imgUrl)}
                    className="group relative aspect-[16/10] rounded-sm overflow-hidden bg-[#171717] border border-[#171717]/15 hover:border-[#B08B45] cursor-pointer text-left"
                  >
                    <MediaFrame
                      src={imgUrl}
                      alt={`${project.title} still ${idx + 1}`}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <aside className="lg:col-span-4 space-y-6">
          <div className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-6 space-y-4">
            <h2 className="font-display text-2xl font-semibold text-[#171717]">
              {t.productionDetailPage.creditsTitle}
            </h2>
            <dl className="divide-y divide-[#171717]/10 text-xs sm:text-sm">
              <div className="py-2.5 flex items-center justify-between gap-4">
                <dt className="text-[#525252]">{t.productionDetailPage.clientUnit}</dt>
                <dd className="font-medium text-[#171717] text-right">
                  {project.clientName || 'ISOKO TV RWANDA LTD'}
                </dd>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-4">
                <dt className="text-[#525252]">{t.productionDetailPage.location}</dt>
                <dd className="font-medium text-[#171717] text-right">{project.location}</dd>
              </div>
              {project.productionDate && (
                <div className="py-2.5 flex items-center justify-between gap-4">
                  <dt className="text-[#525252]">{t.productionDetailPage.release}</dt>
                  <dd className="font-medium text-[#171717] tabular-nums text-right">
                    {project.productionDate}
                  </dd>
                </div>
              )}
              {project.credits.map((credit, idx) => (
                <div
                  key={`${credit.role}-${idx}`}
                  className="py-2.5 flex items-center justify-between gap-4"
                >
                  <dt className="text-[#525252]">{credit.role}</dt>
                  <dd className="font-medium text-[#171717] text-right">{credit.name}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="bg-[#FFFFFF] border border-[#B08B45]/50 rounded-sm p-6 space-y-3">
            <h3 className="font-display text-xl font-semibold text-[#171717]">
              {t.productionDetailPage.similarTitle}
            </h3>
            <p className="text-xs sm:text-sm text-[#292929] leading-relaxed">
              {t.productionDetailPage.similarDesc}
            </p>
            <Link
              to="/start-project"
              className="inline-flex w-full items-center justify-center gap-2 px-4 py-3 rounded-sm bg-[#171717] hover:bg-[#292929] text-[#F5F3EF] text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <span>{t.productionDetailPage.startProject}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </aside>
      </div>

      {related.length > 0 && (
        <section className="space-y-6 pt-6 border-t border-[#171717]/12">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-semibold text-[#171717]">
              {t.productionDetailPage.moreProductions}
            </h2>
            <Link to="/portfolio" className="text-xs font-semibold text-[#171717] hover:text-[#8C6A2B]">
              {t.productionDetailPage.fullPortfolio}
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {related.map((item) => (
              <Link
                key={item.id}
                to={`/portfolio/${item.slug}`}
                className="group bg-[#FFFFFF] border border-[#171717]/12 hover:border-[#B08B45] rounded-sm overflow-hidden transition-colors"
              >
                <div className="aspect-video bg-[#171717]">
                  <MediaFrame
                    src={item.coverImageUrl}
                    alt={item.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-4 space-y-1">
                  <p className="text-[11px] font-semibold text-[#8C6A2B]">{item.location}</p>
                  <h3 className="font-display text-lg font-semibold text-[#171717] group-hover:text-[#8C6A2B] line-clamp-1 transition-colors">
                    {item.title}
                  </h3>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Lightbox Modal */}
      {lightboxImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t.productionDetailPage.previewAria}
          className="fixed inset-0 z-50 bg-[#171717]/90 flex items-center justify-center p-4 sm:p-8"
          onClick={() => setLightboxImage(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxImage(null)}
            aria-label={t.productionDetailPage.closePreviewAria}
            className="absolute top-5 right-5 p-2 rounded-sm bg-white/10 hover:bg-white/20 text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <div
            className="max-w-5xl w-full max-h-[85vh] overflow-hidden rounded-sm border border-white/20 bg-[#171717]"
            onClick={(e) => e.stopPropagation()}
          >
            <MediaFrame
              src={lightboxImage}
              alt={project.title}
              className="w-full max-h-[85vh] object-contain"
              tone="dark"
            />
          </div>
        </div>
      )}
    </div>
  );
}
