import { useEffect, useState } from 'react';
import { ArrowRight, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { MediaFrame } from '../components/ui/MediaFrame';
import { useContentStore } from '../contexts/ContentStoreContext';
import { CORPORATE_MEDIA } from '../data/corporateDefaults';
import { useLanguage } from '../contexts/LanguageContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { formatPublishDate } from '../utils/formatters';

export function BehindTheScenes() {
  const { newsArticles } = useContentStore();
  const { t, language } = useLanguage();
  const [lightboxSrc, setLightboxSrc] = useState<{ url: string; caption: string } | null>(null);

  useDocumentMeta(t.btsPage.metaTitle, t.btsPage.metaDesc);

  useEffect(() => {
    if (!lightboxSrc) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxSrc(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxSrc]);

  const btsStories = newsArticles.filter(
    (a) => a.articleType === 'behind_the_scenes' && a.status === 'published'
  );

  const galleryFrames = [
    {
      url: CORPORATE_MEDIA.btsDirectorSet,
      caption: t.btsPage.fig01,
    },
    {
      url: CORPORATE_MEDIA.studioControl,
      caption: t.btsPage.fig02,
    },
    {
      url: CORPORATE_MEDIA.photographyStudio,
      caption: t.btsPage.fig03,
    },
    {
      url: CORPORATE_MEDIA.filmDocumentary,
      caption: t.btsPage.fig04,
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 space-y-14">
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-[#171717]/12 pb-10">
        <div className="space-y-3 max-w-3xl">
          <p className="editorial-kicker text-[#8C6A2B]">{t.btsPage.kicker}</p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#171717] tracking-tight">
            {t.btsPage.headline}
          </h1>
          <p className="text-sm sm:text-base text-[#292929] leading-relaxed max-w-prose">
            {t.btsPage.subtitle}
          </p>
        </div>
        <Link
          to="/newsroom"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-sm bg-[#FFFFFF] hover:bg-[#ECE8E1] border border-[#171717]/20 text-xs font-semibold text-[#171717] whitespace-nowrap shrink-0 self-start lg:self-auto"
        >
          <span>{t.btsPage.editorialNewsroom}</span>
          <ArrowRight className="w-3.5 h-3.5 text-[#8C6A2B]" />
        </Link>
      </header>

      {/* Production Set Gallery */}
      <section className="space-y-6">
        <div className="flex items-end justify-between pb-3 border-b border-[#171717]/12">
          <div>
            <p className="editorial-kicker text-[#8C6A2B]">{t.btsPage.stillsKicker}</p>
            <h2 className="font-display text-3xl font-semibold text-[#171717] mt-1">
              {t.btsPage.onSetTitle}
            </h2>
          </div>
          <span className="text-xs text-[#525252]">{t.btsPage.clickInspect}</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {galleryFrames.map((frame, idx) => (
            <button
              key={frame.url}
              type="button"
              onClick={() => setLightboxSrc(frame)}
              className="group bg-[#FFFFFF] border border-[#171717]/12 hover:border-[#B08B45] rounded-sm overflow-hidden text-left cursor-pointer transition-colors"
            >
              <div className="aspect-[16/10] bg-[#171717] overflow-hidden">
                <MediaFrame
                  src={frame.url}
                  alt={`Production still ${idx + 1}`}
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                />
              </div>
              <p className="p-4 font-serif italic text-sm text-[#292929]">{frame.caption}</p>
            </button>
          ))}
        </div>
      </section>

      {/* BTS Stories */}
      <section className="space-y-6">
        <h2 className="font-display text-3xl font-semibold text-[#171717]">
          {t.btsPage.dispatchesTitle}
        </h2>
        {btsStories.length === 0 ? (
          <div className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-8 text-sm text-[#525252]">
            {t.btsPage.emptyDispatches}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
            {btsStories.map((story) => (
              <article
                key={story.id}
                className="group bg-[#FFFFFF] border border-[#171717]/12 hover:border-[#B08B45] rounded-sm overflow-hidden flex flex-col transition-colors"
              >
                <Link
                  to={`/newsroom/${story.slug}`}
                  className="block aspect-video bg-[#171717] overflow-hidden"
                >
                  <MediaFrame
                    src={story.coverImageUrl}
                    alt={story.title}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                  />
                </Link>
                <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#525252]">
                      <span className="text-[#8C6A2B] font-semibold">{story.category}</span>
                      <span aria-hidden="true">·</span>
                      <time dateTime={story.publishedAt} className="tabular-nums">
                        {formatPublishDate(story.publishedAt, language)}
                      </time>
                    </div>
                    <Link to={`/newsroom/${story.slug}`} className="block">
                      <h3 className="font-display text-2xl font-semibold text-[#171717] group-hover:text-[#8C6A2B] transition-colors">
                        {story.title}
                      </h3>
                    </Link>
                    <p className="text-sm text-[#292929] leading-relaxed">{story.excerpt}</p>
                  </div>
                  <div className="pt-3 border-t border-[#171717]/10 flex items-center justify-between text-xs">
                    <span className="text-[#525252]">{story.authorName}</span>
                    <Link
                      to={`/newsroom/${story.slug}`}
                      className="inline-flex items-center gap-1 font-semibold text-[#171717] hover:text-[#8C6A2B]"
                    >
                      <span>{t.btsPage.readDispatch}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {lightboxSrc && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t.btsPage.previewAria}
          className="fixed inset-0 z-50 bg-[#171717]/90 flex items-center justify-center p-4 sm:p-8"
          onClick={() => setLightboxSrc(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxSrc(null)}
            aria-label={t.btsPage.closePreviewAria}
            className="absolute top-5 right-5 p-2 rounded-sm bg-white/10 hover:bg-white/20 text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <div
            className="max-w-5xl w-full rounded-sm overflow-hidden border border-white/20 bg-[#171717]"
            onClick={(e) => e.stopPropagation()}
          >
            <MediaFrame
              src={lightboxSrc.url}
              alt={lightboxSrc.caption}
              className="w-full max-h-[75vh] object-contain bg-[#171717]"
              tone="dark"
            />
            <p className="p-4 font-serif italic text-sm text-stone-200 border-t border-white/10">
              {lightboxSrc.caption}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
