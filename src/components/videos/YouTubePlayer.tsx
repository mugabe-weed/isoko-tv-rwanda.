import { useState } from 'react';
import { AlertCircle, ExternalLink } from 'lucide-react';
import { getYouTubeEmbedUrl, getYouTubeWatchUrl } from '../../config/youtubeConfig';
import { useLanguage } from '../../contexts/LanguageContext';

interface YouTubePlayerProps {
  videoId: string;
  title: string;
  autoplay?: boolean;
}

export function YouTubePlayer({ videoId, title, autoplay = false }: YouTubePlayerProps) {
  const { t } = useLanguage();
  const [hasError, setHasError] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const isValidId = /^[a-zA-Z0-9_-]{11}$/.test(videoId);

  if (!isValidId || hasError) {
    return (
      <div className="w-full aspect-video rounded-sm bg-[#171717] border border-[#292929] flex flex-col items-center justify-center p-6 text-center">
        <AlertCircle className="w-10 h-10 text-[#B08B45] mb-3" />
        <p className="font-display text-xl font-semibold text-white mb-1">{title}</p>
        <p className="text-sm text-stone-300 max-w-md mb-5">{t.video.embedNotice}</p>
        <a
          href={getYouTubeWatchUrl(videoId)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#B08B45] hover:bg-[#C29B52] text-[#171717] text-sm font-semibold rounded-sm transition-colors"
        >
          <span>{t.video.openExternal}</span>
          <ExternalLink className="w-4 h-4" />
        </a>
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      <div className="relative w-full aspect-video rounded-sm overflow-hidden bg-[#171717] border border-[#171717]/20">
        {!isLoaded && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#171717] text-xs text-stone-300">
            <span>{t.video.loadingPlayer}</span>
          </div>
        )}
        <iframe
          src={getYouTubeEmbedUrl(videoId, autoplay)}
          title={title}
          className="relative z-10 w-full h-full border-0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          onLoad={() => setIsLoaded(true)}
          onError={() => setHasError(true)}
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#525252]">
        <span>{t.video.embedNotice}</span>
        <a
          href={getYouTubeWatchUrl(videoId)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-[#171717] hover:text-[#8C6A2B] underline underline-offset-4"
        >
          <span>{t.video.openExternal}</span>
          <ExternalLink className="w-3 h-3" />
        </a>
      </div>
    </div>
  );
}
