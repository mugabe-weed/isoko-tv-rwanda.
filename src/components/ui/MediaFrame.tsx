import { useState } from 'react';
import { Film } from 'lucide-react';

interface MediaFrameProps {
  src?: string | null;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  tone?: 'light' | 'dark';
}

/**
 * Resilient media image container adhering to the Zero-Broken-Image Policy.
 * Renders a refined editorial architectural fallback when image loading fails or URL is empty.
 */
export function MediaFrame({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallbackTitle,
  tone = 'light',
}: MediaFrameProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`w-full h-full flex flex-col items-center justify-center p-5 text-center border ${
          tone === 'dark'
            ? 'bg-gradient-to-br from-[#1F1F1F] via-[#171717] to-[#111111] border-white/10 text-stone-300'
            : 'bg-gradient-to-br from-[#ECE8E1] via-[#F5F3EF] to-[#E6E1D8] border-[#171717]/10 text-[#292929]'
        }`}
        role="img"
        aria-label={alt}
      >
        <Film className="w-6 h-6 text-[#B08B45] mb-2" aria-hidden="true" />
        <span className="text-xs font-medium line-clamp-2 max-w-[220px]">
          {fallbackTitle || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
    />
  );
}
