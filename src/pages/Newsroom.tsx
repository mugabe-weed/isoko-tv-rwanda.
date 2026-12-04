import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { MediaFrame } from '../components/ui/MediaFrame';
import { useContentStore } from '../contexts/ContentStoreContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { interpolate } from '../i18n';
import { apiRequest } from '../services/apiClient';
import type { NewsArticle } from '../types';
import { formatPublishDate } from '../utils/formatters';

const PAGE_SIZE = 6;

export function Newsroom() {
  const { newsArticles } = useContentStore();
  const { t, language } = useLanguage();

  const [category, setCategory] = useState('all');
  const [selectedTag, setSelectedTag] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [serverItems, setServerItems] = useState<NewsArticle[] | null>(null);
  const [totalPages, setTotalPages] = useState(1);

  useDocumentMeta(t.newsroomPage.metaTitle, t.newsroomPage.metaDesc);

  useEffect(() => {
    setPage(1);
  }, [category, selectedTag, query]);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams();
    params.set('type', 'news');
    params.set('page', String(page));
    params.set('limit', String(PAGE_SIZE));
    if (category !== 'all') params.set('category', category);
    if (selectedTag) params.set('tag', selectedTag);
    if (query.trim()) params.set('q', query.trim());

    apiRequest<NewsArticle[]>(`/api/newsroom?${params.toString()}`, { skipAuthRetry: true })
      .then((res) => {
        if (!active) return;
        setServerItems(res.data);
        setTotalPages(Number(res.meta?.totalPages || 1));
      })
      .catch(() => {
        if (!active) return;
        setServerItems(null);
      });

    return () => {
      active = false;
    };
  }, [category, selectedTag, query, page]);

  const allNewsOnly = useMemo(
    () => newsArticles.filter((a) => a.articleType === 'news' && a.status === 'published'),
    [newsArticles]
  );

  const categories = useMemo(
    () => Array.from(new Set(allNewsOnly.map((a) => a.category))).sort(),
    [allNewsOnly]
  );

  const allTags = useMemo(
    () => Array.from(new Set(allNewsOnly.flatMap((a) => a.tags))).slice(0, 10),
    [allNewsOnly]
  );

  const fallbackFiltered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allNewsOnly.filter((a) => {
      if (category !== 'all' && a.category !== category) return false;
      if (selectedTag && !a.tags.includes(selectedTag)) return false;
      if (!q) return true;
      return (
        a.title.toLowerCase().includes(q) ||
        a.excerpt.toLowerCase().includes(q) ||
        a.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [allNewsOnly, category, selectedTag, query]);

  const items = serverItems ?? fallbackFiltered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const computedTotalPages = serverItems
    ? totalPages
    : Math.max(1, Math.ceil(fallbackFiltered.length / PAGE_SIZE));

  const featuredLead =
    page === 1 && !query && category === 'all' && !selectedTag ? items[0] : undefined;
  const gridArticles = featuredLead ? items.slice(1) : items;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 space-y-12">
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-[#171717]/12 pb-10">
        <div className="space-y-3 max-w-3xl">
          <p className="editorial-kicker text-[#8C6A2B]">{t.newsroomPage.kicker}</p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#171717] tracking-tight">
            {t.newsroomPage.headline}
          </h1>
          <p className="text-sm sm:text-base text-[#292929] leading-relaxed max-w-prose">
            {t.newsroomPage.subtitle}
          </p>
        </div>
        <Link
          to="/behind-the-scenes"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-sm bg-[#FFFFFF] hover:bg-[#ECE8E1] border border-[#171717]/20 text-xs font-semibold text-[#171717] whitespace-nowrap shrink-0 self-start lg:self-auto"
        >
          <span>{t.newsroomPage.behindScenes}</span>
          <ArrowRight className="w-3.5 h-3.5 text-[#8C6A2B]" />
        </Link>
      </header>

      {/* Filters */}
      <section className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#525252] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.newsroomPage.searchPlaceholder}
              aria-label={t.newsroomPage.searchAria}
              className="w-full min-h-[42px] pl-10 pr-4 py-2 rounded-sm bg-[#FFFFFF] border border-[#171717]/20 text-sm text-[#171717] placeholder-[#737373] focus:outline-none focus:border-[#B08B45]"
            />
          </div>
          {allTags.length > 0 && (
            <div className="flex flex-wrap items-center gap-3 text-xs text-[#525252]">
              {allTags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setSelectedTag(selectedTag === tag ? '' : tag)}
                  className={`cursor-pointer transition-colors ${
                    selectedTag === tag
                      ? 'text-[#8C6A2B] font-semibold underline underline-offset-4'
                      : 'hover:text-[#171717]'
                  }`}
                >
                  #{tag}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setCategory('all')}
            className={`px-3.5 py-2 rounded-sm text-xs font-semibold whitespace-nowrap cursor-pointer ${
              category === 'all'
                ? 'bg-[#171717] text-[#F5F3EF]'
                : 'bg-[#FFFFFF] border border-[#171717]/15 text-[#292929] hover:text-[#171717]'
            }`}
          >
            {t.newsroomPage.allStories}
          </button>
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              className={`px-3.5 py-2 rounded-sm text-xs font-semibold whitespace-nowrap cursor-pointer ${
                category === c
                  ? 'bg-[#171717] text-[#F5F3EF]'
                  : 'bg-[#FFFFFF] border border-[#171717]/15 text-[#292929] hover:text-[#171717]'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </section>

      {/* Featured Lead Story */}
      {featuredLead && (
        <article className="grid grid-cols-1 lg:grid-cols-12 bg-[#FFFFFF] border border-[#171717]/12 rounded-sm overflow-hidden items-stretch">
          <Link
            to={`/newsroom/${featuredLead.slug}`}
            className="lg:col-span-6 aspect-[16/10] lg:aspect-auto min-h-[260px] bg-[#171717] block"
          >
            <MediaFrame
              src={featuredLead.coverImageUrl}
              alt={featuredLead.title}
              className="w-full h-full object-cover"
              fallbackTitle={featuredLead.title}
            />
          </Link>
          <div className="lg:col-span-6 p-7 sm:p-9 flex flex-col justify-between space-y-5">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#525252]">
                <span className="text-[#8C6A2B] font-semibold">{featuredLead.category}</span>
                <span aria-hidden="true">·</span>
                <time dateTime={featuredLead.publishedAt} className="tabular-nums">
                  {formatPublishDate(featuredLead.publishedAt, language)}
                </time>
                {featuredLead.isPlaceholder && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{t.newsroomPage.sampleDispatch}</span>
                  </>
                )}
              </div>
              <Link to={`/newsroom/${featuredLead.slug}`} className="block">
                <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#171717] hover:text-[#8C6A2B] transition-colors">
                  {featuredLead.title}
                </h2>
              </Link>
              <p className="text-sm text-[#292929] leading-relaxed">{featuredLead.excerpt}</p>
            </div>
            <div className="flex items-center justify-between gap-4 pt-4 border-t border-[#171717]/10 text-xs">
              <span className="text-[#525252]">
                {featuredLead.authorName} · {featuredLead.authorRole}
              </span>
              <Link
                to={`/newsroom/${featuredLead.slug}`}
                className="inline-flex items-center gap-1.5 font-semibold text-[#171717] hover:text-[#8C6A2B] whitespace-nowrap"
              >
                <span>{t.newsroomPage.readStory}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </article>
      )}

      {/* Article Grid */}
      {items.length === 0 ? (
        <div className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-12 text-center space-y-3">
          <h2 className="font-display text-2xl font-semibold text-[#171717]">
            {t.newsroomPage.emptyTitle}
          </h2>
          <p className="text-sm text-[#525252]">{t.newsroomPage.emptyDesc}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {gridArticles.map((article) => (
            <article
              key={article.id}
              className="group bg-[#FFFFFF] border border-[#171717]/12 hover:border-[#B08B45] rounded-sm overflow-hidden flex flex-col transition-colors"
            >
              <Link
                to={`/newsroom/${article.slug}`}
                className="block aspect-video bg-[#171717] overflow-hidden"
              >
                <MediaFrame
                  src={article.coverImageUrl}
                  alt={article.title}
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                  fallbackTitle={article.title}
                />
              </Link>
              <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#525252]">
                    <span className="text-[#8C6A2B] font-semibold">{article.category}</span>
                    <span aria-hidden="true">·</span>
                    <time dateTime={article.publishedAt} className="tabular-nums">
                      {formatPublishDate(article.publishedAt, language)}
                    </time>
                  </div>
                  <Link to={`/newsroom/${article.slug}`} className="block">
                    <h3 className="font-display text-xl font-semibold text-[#171717] group-hover:text-[#8C6A2B] transition-colors line-clamp-2">
                      {article.title}
                    </h3>
                  </Link>
                  <p className="text-xs sm:text-sm text-[#292929] line-clamp-3 leading-relaxed">
                    {article.excerpt}
                  </p>
                </div>
                <div className="pt-3 border-t border-[#171717]/10 flex items-center justify-between text-xs text-[#525252]">
                  <span className="truncate">{article.authorName}</span>
                  <Link
                    to={`/newsroom/${article.slug}`}
                    className="inline-flex items-center gap-1 font-semibold text-[#171717] hover:text-[#8C6A2B] whitespace-nowrap shrink-0"
                  >
                    <span>{t.newsroomPage.read}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {computedTotalPages > 1 && (
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-sm bg-[#FFFFFF] border border-[#171717]/15 text-xs font-semibold text-[#171717] disabled:opacity-40 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>{t.newsroomPage.previous}</span>
          </button>
          <span className="text-xs text-[#525252] tabular-nums">
            {interpolate(t.newsroomPage.pageOf, { page, total: computedTotalPages })}
          </span>
          <button
            type="button"
            disabled={page >= computedTotalPages}
            onClick={() => setPage((p) => Math.min(computedTotalPages, p + 1))}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-sm bg-[#FFFFFF] border border-[#171717]/15 text-xs font-semibold text-[#171717] disabled:opacity-40 cursor-pointer"
          >
            <span>{t.newsroomPage.next}</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
