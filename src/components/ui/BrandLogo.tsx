export const OFFICIAL_LOGO_URL = '/assets/aistudio/ISOKO_LOGO-black_png_e377bb5a.png';

interface BrandLogoProps {
  compact?: boolean;
  tone?: 'dark' | 'light';
  size?: 'sm' | 'md' | 'lg';
  variant?: 'header' | 'footer' | 'card';
}

/**
 * Official brand mark for ISOKO TV RWANDA LTD using the verified company logo asset.
 * Maintains the 1536x1423 natural proportions without stretching and places a warm
 * editorial paper plate behind the mark on dark #171717 surfaces for crisp legibility.
 */
export function BrandLogo({
  compact = false,
  tone = 'dark',
  size = 'md',
  variant,
}: BrandLogoProps) {
  let heightClass = 'h-14 sm:h-16 w-auto';

  if (variant === 'header') {
    heightClass = 'h-[52px] sm:h-[60px] lg:h-[74px] w-auto max-h-full';
  } else if (variant === 'footer') {
    heightClass = 'h-20 sm:h-24 w-auto';
  } else if (size === 'lg') {
    heightClass = 'h-20 sm:h-24 w-auto';
  } else if (compact || size === 'sm') {
    heightClass = 'h-12 w-auto';
  }

  if (tone === 'light') {
    return (
      <span className="inline-flex items-center bg-[#F5F3EF] px-5 py-3.5 rounded-sm border border-[#B08B45]/55 shrink-0 select-none">
        <img
          src={OFFICIAL_LOGO_URL}
          alt="ISOKO TV RWANDA LTD"
          width={1536}
          height={1423}
          className={`${variant === 'footer' ? 'h-20 sm:h-24 w-auto' : heightClass} object-contain`}
        />
      </span>
    );
  }

  return (
    <span className="inline-flex items-center shrink-0 select-none">
      <img
        src={OFFICIAL_LOGO_URL}
        alt="ISOKO TV RWANDA LTD"
        width={1536}
        height={1423}
        className={`${heightClass} object-contain`}
      />
    </span>
  );
}
