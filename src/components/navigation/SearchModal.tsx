import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Play, Search, X } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useContentStore } from '../../contexts/ContentStoreContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { formatPublishDate } from '../../utils/formatters';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function SearchModal({ isOpen, onClose }: SearchModalProps) {
  const { videos, categories } = useContentStore();
  const { language, t } = useLanguage();
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      const timer = setTimeout(() => inputRef.current?.focus(), 40);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const suggestions = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return videos.slice(0, 5);
    return videos
      .filter((v) => {
        const cat = categories.find((c) => c.slug === v.categorySlug);
        const catName = cat ? cat.name[language].toLowerCase() : '';
        return (
          v.title.toLowerCase().includes(trimmed) ||
          v.description.toLowerCase().includes(trimmed) ||
          catName.includes(trimmed)
        );
      })
      .slice(0, 6);
  }, [query, videos, categories, language]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    onClose();
    navigate(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : '/search');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-[#171717]/75 backdrop-blur-sm px-4 pt-20 sm:pt-24"
      role="dialog"
      aria-modal="true"
      aria-label={t.videosPage.searchLabel}
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-[#FFFFFF] border border-[#171717]/15 rounded-sm shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <form onSubmit={handleSubmit} className="flex items-center gap-3 px-4 py-3.5 border-b border-[#171717]/12">
          <Search className="w-5 h-5 text-[#525252] shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.nav.searchPlaceholder}
            className="w-full bg-transparent text-[#171717] placeholder-[#737373] text-sm sm:text-base focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label={t.common.close}
            className="p-2 text-[#525252] hover:text-[#171717] rounded-sm transition-colors min-w-[40px] min-h-[40px] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </form>

        <div className="max-h-[60vh] overflow-y-auto divide-y divide-[#171717]/10">
          {suggestions.length === 0 ? (
            <div className="px-5 py-8 text-center">
              <p className="text-sm text-[#171717] font-medium">{t.videosPage.emptyTitle}</p>
              <p className="text-xs text-[#525252] mt-1">{t.videosPage.emptyDescription}</p>
            </div>
          ) : (
            suggestions.map((video) => {
              const cat = categories.find((c) => c.slug === video.categorySlug);
              return (
                <Link
                  key={video.id}
                  to={`/watch/${video.youtubeId}`}
                  onClick={onClose}
                  className="flex items-center gap-3.5 px-4 py-3 hover:bg-[#F5F3EF] transition-colors group"
                >
                  <div className="relative w-24 aspect-video rounded-sm overflow-hidden bg-[#171717] shrink-0">
                    <img
                      src={video.thumbnailUrl}
                      alt={video.title}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute bottom-1 right-1 bg-[#171717]/90 text-[#F5F3EF] font-mono text-[10px] px-1 rounded-sm tabular-nums">
                      {video.duration}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-[#171717] group-hover:text-[#8C6A2B] line-clamp-1 transition-colors">
                      {video.title}
                    </p>
                    <p className="text-xs text-[#525252] mt-1 flex items-center gap-1.5">
                      <span>{cat ? cat.name[language] : video.categorySlug}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{formatPublishDate(video.publishedAt, language)}</span>
                    </p>
                  </div>
                  <Play className="w-4 h-4 text-[#737373] group-hover:text-[#171717] shrink-0" />
                </Link>
              );
            })
          )}
        </div>

        <div className="px-4 py-3 bg-[#F5F3EF] border-t border-[#171717]/12 flex items-center justify-between">
          <span className="text-xs text-[#525252]">{t.video.verifiedBadge}</span>
          <button
            type="button"
            onClick={() => {
              onClose();
              navigate(query.trim() ? `/search?q=${encodeURIComponent(query.trim())}` : '/search');
            }}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#171717] hover:text-[#8C6A2B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>{t.sections.viewAll}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
