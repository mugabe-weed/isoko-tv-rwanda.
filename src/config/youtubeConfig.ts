/**
 * YouTube Data API v3 Integration Configuration for ISOKO TV RWANDA.
 *
 * SECURITY NOTICE:
 * - Never place a YouTube Data API key inside frontend VITE_* variables or browser code.
 * - In production, configure `backendProxyBaseUrl` to point to your Node.js / Express backend
 *   (e.g. /api/youtube) which holds `YOUTUBE_API_KEY` securely in server environment variables.
 */

export interface YouTubeIntegrationConfig {
  channelHandle: string;
  channelId: string;
  uploadsPlaylistId: string;
  channelUrl: string;
  subscribeUrl: string;
  instagramUrl: string;
  tiktokUrl: string;
  backendProxyBaseUrl: string;
  useBackendProxy: boolean;
  officialPlaylists: {
    id: string;
    title: string;
  }[];
}

export const YOUTUBE_CONFIG: YouTubeIntegrationConfig = {
  channelHandle: '@ISOKOTVRW',
  channelId: 'UClQ7x0H6ihKBGmf8yxbkdBA',
  // YouTube converts channel ID UC... to uploads playlist ID UU...
  uploadsPlaylistId: 'UUlQ7x0H6ihKBGmf8yxbkdBA',
  channelUrl: 'https://www.youtube.com/@ISOKOTVRW',
  subscribeUrl: 'https://www.youtube.com/@ISOKOTVRW?sub_confirmation=1',
  instagramUrl: 'https://www.instagram.com/isokotvrwanda_official/',
  tiktokUrl: 'https://www.tiktok.com/@isokotv_rwanda',
  backendProxyBaseUrl: '/api/youtube',
  useBackendProxy: true,
  officialPlaylists: [
    { id: 'PLLnY8o2sYX4A', title: 'ISOKO COMEDY' },
    { id: 'PLMvdzGYy-v44', title: 'ISOKO V' },
  ],
};

export function getYouTubeWatchUrl(videoId: string): string {
  return `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`;
}

export function getYouTubeEmbedUrl(videoId: string, autoplay = false): string {
  const params = new URLSearchParams({
    rel: '0',
    modestbranding: '1',
    playsinline: '1',
    autoplay: autoplay ? '1' : '0',
  });
  return `https://www.youtube.com/embed/${encodeURIComponent(videoId)}?${params.toString()}`;
}

export function getYouTubeThumbnailUrl(
  videoId: string,
  quality: 'hqdefault' | 'mqdefault' | 'sddefault' | 'maxresdefault' = 'hqdefault'
): string {
  return `https://i.ytimg.com/vi/${encodeURIComponent(videoId)}/${quality}.jpg`;
}
