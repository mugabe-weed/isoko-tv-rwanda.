import { useEffect, useState } from 'react';
import { ArrowLeft, Check, Share2 } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { MediaFrame } from '../components/ui/MediaFrame';
import { useContentStore } from '../contexts/ContentStoreContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { apiRequest } from '../services/apiClient';
import type { NewsArticle } from '../types';
import { formatPublishDate } from '../utils/formatters';

export function NewsArticleDetail() {
  const { slug } = useParams<{ slug: string }>();
  const { newsArticles } = useContentStore();
  const { t, language } = useLanguage();

  const localMatch = newsArticles.find((a) => a.slug === slug || a.id === slug);
  const [article, setArticle] = useState<NewsArticle | undefined>(localMatch);
  const [loading, setLoading] = useState(!localMatch);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    if (!slug) return;
    if (localMatch) {
      setArticle(localMatch);
      setLoading(false);
    } else {
      setLoading(true);
    }
    apiRequest<NewsArticle>(`/api/newsroom/${encodeURIComponent(slug)}`, { skipAuthRetry: true })
      .then((res) => {
        if (active) setArticle(res.data);
      })
      .catch(() => {
        // Keep local match
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug, localMatch]);

  useDocumentMeta(
    article
      ? `${article.title} – ${t.newsroomPage.kicker}`
      : t.newsArticleDetailPage.metaFallbackTitle,
    article?.excerpt || t.newsArticleDetailPage.metaFallbackDesc
  );

  const handleCopyLink = async () => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(window.location.href);
      } else {
        const ta = document.createElement('textarea');
        ta.value = window.location.href;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-24 text-center text-sm text-[#525252]">
        {t.newsArticleDetailPage.loading}
      </div>
    );
  }

  if (!article) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-24 text-center space-y-5">
        <h1 className="font-display text-4xl font-semibold text-[#171717]">
          {t.newsArticleDetailPage.notFoundTitle}
        </h1>
        <Link
          to="/newsroom"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-sm bg-[#171717] text-[#F5F3EF] text-xs font-semibold"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t.newsArticleDetailPage.backToNewsroom}</span>
        </Link>
      </div>
    );
  }

  const backTarget =
    article.articleType === 'behind_the_scenes' ? '/behind-the-scenes' : '/newsroom';
  const backLabel =
    article.articleType === 'behind_the_scenes'
      ? t.newsArticleDetailPage.backToBts
      : t.newsArticleDetailPage.backToNewsroom;
  const moreStories = newsArticles
    .filter((a) => a.id !== article.id && a.status === 'published')
    .slice(0, 3);

  return (
    <article className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 space-y-10">
      <div className="space-y-4">
        <Link
          to={backTarget}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#525252] hover:text-[#171717] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{backLabel}</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#525252]">
          <span className="text-[#8C6A2B] font-semibold">{article.category}</span>
          <span aria-hidden="true">·</span>
          <time dateTime={article.publishedAt} className="tabular-nums">
            {formatPublishDate(article.publishedAt, language)}
          </time>
          {article.isPlaceholder && (
            <>
              <span aria-hidden="true">·</span>
              <span>{t.newsArticleDetailPage.sampleEntry}</span>
            </>
          )}
        </div>

        <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#171717] tracking-tight text-balance">
          {article.title}
        </h1>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-[#171717]/12">
          <p className="text-xs sm:text-sm text-[#292929]">
            {t.newsArticleDetailPage.byAuthor}{' '}
            <strong className="text-[#171717]">{article.authorName}</strong> ·{' '}
            <span className="text-[#525252]">{article.authorRole}</span>
          </p>
          <button
            type="button"
            onClick={() => void handleCopyLink()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-sm bg-[#FFFFFF] hover:bg-[#ECE8E1] border border-[#171717]/20 text-xs font-semibold text-[#171717] cursor-pointer"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-emerald-700" />
            ) : (
              <Share2 className="w-3.5 h-3.5" />
            )}
            <span>{copied ? t.newsArticleDetailPage.linkCopied : t.newsArticleDetailPage.shareStory}</span>
          </button>
        </div>
      </div>

      <div className="aspect-[16/9] max-h-[520px] rounded-sm overflow-hidden bg-[#171717] border border-[#171717]/15">
        <MediaFrame
          src={article.coverImageUrl}
          alt={article.title}
          className="w-full h-full object-cover"
          fallbackTitle={article.title}
        />
      </div>

      <div className="max-w-prose mx-auto space-y-6">
        <p className="font-serif italic text-xl sm:text-2xl text-[#171717] leading-relaxed border-y border-[#171717]/12 py-5">
          {article.excerpt}
        </p>
        <div className="text-sm sm:text-base text-[#292929] leading-relaxed whitespace-pre-line space-y-4 first-letter:text-5xl first-letter:font-display first-letter:font-semibold first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:text-[#171717]">
          {article.content}
        </div>

        {article.tags.length > 0 && (
          <div className="pt-6 border-t border-[#171717]/12 flex flex-wrap items-center gap-4 text-xs">
            {article.tags.map((tag) => (
              <span key={tag} className="text-[#8C6A2B] font-medium">
                #{tag}
              </span>
            ))}
          </div>
        )}
      </div>

      {article.gallery.length > 1 && (
        <section className="space-y-4 pt-6 border-t border-[#171717]/12">
          <h2 className="font-display text-2xl font-semibold text-[#171717]">
            {t.newsArticleDetailPage.storyGallery}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {article.gallery.map((img, i) => (
              <div
                key={`${img}-${i}`}
                className="aspect-video rounded-sm overflow-hidden bg-[#171717] border border-[#171717]/12"
              >
                <MediaFrame
                  src={img}
                  alt={`${article.title} photo ${i + 1}`}
                  className="w-full h-full object-cover"
                />
              </div>
            ))}
          </div>
        </section>
      )}

      {moreStories.length > 0 && (
        <section className="space-y-5 pt-8 border-t border-[#171717]/12">
          <h2 className="font-display text-2xl font-semibold text-[#171717]">
            {t.newsArticleDetailPage.moreFromNewsroom}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {moreStories.map((m) => (
              <Link
                key={m.id}
                to={`/newsroom/${m.slug}`}
                className="group bg-[#FFFFFF] border border-[#171717]/12 hover:border-[#B08B45] rounded-sm overflow-hidden transition-colors"
              >
                <div className="aspect-video bg-[#171717]">
                  <MediaFrame
                    src={m.coverImageUrl}
                    alt={m.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-4 space-y-1">
                  <p className="text-[11px] font-semibold text-[#8C6A2B]">{m.category}</p>
                  <h3 className="font-display text-lg font-semibold text-[#171717] group-hover:text-[#8C6A2B] line-clamp-2 transition-colors">
                    {m.title}
                  </h3>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
