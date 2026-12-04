import { useState } from 'react';
import { Play } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useContentStore } from '../../contexts/ContentStoreContext';
import { useLanguage } from '../../contexts/LanguageContext';
import type { Video } from '../../types';
import { formatPublishDate } from '../../utils/formatters';

interface VideoCardProps {
  video: Video;
  priority?: boolean;
}

export function VideoCard({ video, priority = false }: VideoCardProps) {
  const { categories } = useContentStore();
  const { language } = useLanguage();
  const [imgError, setImgError] = useState(false);

  const category = categories.find((c) => c.slug === video.categorySlug);
  const categoryLabel = category ? category.name[language] : video.categorySlug;

  return (
    <article className="group flex flex-col">
      <Link
        to={`/watch/${video.youtubeId}`}
        className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B08B45] rounded-sm"
      >
        <div className="relative aspect-video w-full overflow-hidden rounded-sm bg-[#171717] border border-[#171717]/15">
          {!imgError ? (
            <img
              src={video.thumbnailUrl}
              alt={video.title}
              loading={priority ? 'eager' : 'lazy'}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center bg-[#171717] p-4 text-center">
              <Play className="w-8 h-8 text-[#B08B45] mb-2" />
              <span className="text-xs text-stone-300 line-clamp-2">{video.title}</span>
            </div>
          )}

          <div className="absolute inset-0 bg-gradient-to-t from-[#171717]/65 via-transparent to-transparent opacity-70 group-hover:opacity-90 transition-opacity" />

          <div className="absolute bottom-2.5 left-2.5 flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#F5F3EF] text-[#171717] shadow-md">
              <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
            </span>
          </div>

          <span className="absolute bottom-2.5 right-2.5 bg-[#171717]/90 text-[#F5F3EF] font-mono text-xs font-medium px-2 py-0.5 rounded-sm tabular-nums">
            {video.duration}
          </span>
        </div>

        <div className="pt-3.5 flex flex-col gap-1.5">
          <div className="flex items-center gap-1.5 text-xs text-[#525252]">
            <span className="text-[#8C6A2B] font-semibold uppercase tracking-wider">{categoryLabel}</span>
            <span aria-hidden="true">·</span>
            <time dateTime={video.publishedAt} className="tabular-nums">
              {formatPublishDate(video.publishedAt, language)}
            </time>
            {video.playlistTitle && (
              <>
                <span aria-hidden="true">·</span>
                <span className="truncate">{video.playlistTitle}</span>
              </>
            )}
          </div>

          <h3 className="font-display text-lg sm:text-xl font-semibold text-[#171717] group-hover:text-[#8C6A2B] leading-snug line-clamp-2 transition-colors">
            {video.title}
          </h3>
        </div>
      </Link>
    </article>
  );
}
