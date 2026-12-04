import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  ExternalLink,
  Flag,
  Info,
  LogOut,
  MessageSquare,
  Share2,
  ThumbsUp,
  X,
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { AuthPanel } from '../components/auth/AuthPanel';
import { VideoCard } from '../components/videos/VideoCard';
import { YouTubePlayer } from '../components/videos/YouTubePlayer';
import { getYouTubeWatchUrl, YOUTUBE_CONFIG } from '../config/youtubeConfig';
import { useAuth } from '../contexts/AuthContext';
import { useContentStore } from '../contexts/ContentStoreContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { formatPublishDate } from '../utils/formatters';

interface ToastState {
  visible: boolean;
  message: string;
  url?: string;
  type: 'success' | 'error';
}

export function Watch() {
  const { videoId } = useParams<{ videoId: string }>();
  const { user, isAuthenticated, logout } = useAuth();
  const {
    videos,
    categories,
    comments,
    addComment,
    likeComment,
    reportComment,
  } = useContentStore();
  const { language, t } = useLanguage();

  const video = videos.find((v) => v.youtubeId === videoId || v.id === videoId);
  const [copied, setCopied] = useState(false);
  const [toast, setToast] = useState<ToastState>({ visible: false, message: '', type: 'success' });
  const [commentText, setCommentText] = useState('');
  const [commentError, setCommentError] = useState<string | null>(null);
  const [commentSaved, setCommentSaved] = useState(false);
  const [replyTargetId, setReplyTargetId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [reportedIds, setReportedIds] = useState<Record<string, boolean>>({});
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  useDocumentMeta(
    video ? video.title : t.video.watchVideo,
    video ? video.description : t.video.channelDescription
  );

  if (!video) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-24 text-center space-y-5">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#171717]">
          {t.videosPage.emptyTitle}
        </h1>
        <p className="text-sm text-[#525252] leading-relaxed">{t.video.embedNotice}</p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/videos"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-sm bg-[#FFFFFF] border border-[#171717]/20 text-[#171717] text-sm font-semibold transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t.video.backToVideos}</span>
          </Link>
          <a
            href={videoId ? getYouTubeWatchUrl(videoId) : YOUTUBE_CONFIG.channelUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-sm bg-[#171717] hover:bg-[#292929] text-[#F5F3EF] text-sm font-semibold transition-colors"
          >
            <span>{t.video.openExternal}</span>
            <ExternalLink className="w-4 h-4" />
          </a>
        </div>
      </div>
    );
  }

  const category = categories.find((c) => c.slug === video.categorySlug);
  const relatedVideos = videos
    .filter((v) => v.youtubeId !== video.youtubeId)
    .sort((a, b) => {
      const aMatch = a.categorySlug === video.categorySlug ? 1 : 0;
      const bMatch = b.categorySlug === video.categorySlug ? 1 : 0;
      return bMatch - aMatch;
    })
    .slice(0, 4);

  const topLevelComments = comments.filter(
    (c) => c.status === 'approved' && !c.parentId && c.videoId === video.youtubeId
  );
  const repliesFor = (parentId: string) =>
    comments.filter((c) => c.status === 'approved' && c.parentId === parentId);

  const showToast = (next: Omit<ToastState, 'visible'>) => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast({ ...next, visible: true });
    toastTimerRef.current = window.setTimeout(() => {
      setToast((prev) => ({ ...prev, visible: false }));
    }, 3500);
  };

  const copyTextToClipboard = async (text: string): Promise<boolean> => {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        // Fall back to execCommand below
      }
    }
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.left = '-9999px';
      document.body.appendChild(textarea);
      textarea.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(textarea);
      return ok;
    } catch {
      return false;
    }
  };

  const handleShare = async () => {
    const shareUrl = window.location.href;
    const ok = await copyTextToClipboard(shareUrl);
    if (ok) {
      setCopied(true);
      showToast({
        type: 'success',
        message: t.video.shareToastTitle,
        url: shareUrl,
      });
      window.setTimeout(() => setCopied(false), 2500);
    } else {
      setCopied(false);
      showToast({
        type: 'error',
        message: t.video.shareToastError,
      });
    }
  };

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (commentText.trim().length < 2) return;
    setCommentError(null);
    try {
      await addComment({
        categorySlug: video.categorySlug,
        content: commentText.trim(),
        videoId: video.youtubeId,
      });
      setCommentText('');
      setCommentSaved(true);
      setTimeout(() => setCommentSaved(false), 3000);
    } catch (err) {
      setCommentError(err instanceof Error ? err.message : t.auth.authFailed);
    }
  };

  const handleReplySubmit = async (parentId: string) => {
    if (replyText.trim().length < 2) return;
    setCommentError(null);
    try {
      await addComment({
        categorySlug: video.categorySlug,
        content: replyText.trim(),
        videoId: video.youtubeId,
        parentId,
      });
      setReplyTargetId(null);
      setReplyText('');
    } catch (err) {
      setCommentError(err instanceof Error ? err.message : t.auth.authFailed);
    }
  };

  const handleLike = async (id: string) => {
    if (!isAuthenticated) {
      showToast({ type: 'error', message: t.auth.signInToComment });
      return;
    }
    await likeComment(id);
  };

  const handleReport = async (id: string) => {
    if (!isAuthenticated) {
      showToast({ type: 'error', message: t.auth.signInToComment });
      return;
    }
    await reportComment(id);
    setReportedIds((prev) => ({ ...prev, [id]: true }));
    showToast({ type: 'success', message: t.fullstack.reportedNotice });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
      <Link
        to="/videos"
        className="inline-flex items-center gap-2 text-xs font-medium text-[#525252] hover:text-[#171717] mb-6 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>{t.video.backToVideos}</span>
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
        {/* Primary Player Column */}
        <div className="lg:col-span-8 space-y-6">
          <YouTubePlayer videoId={video.youtubeId} title={video.title} />

          <div className="space-y-4 pb-6 border-b border-[#171717]/12">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#525252]">
              <span className="text-[#8C6A2B] font-semibold">
                {category ? category.name[language] : video.categorySlug}
              </span>
              <span aria-hidden="true">·</span>
              <time dateTime={video.publishedAt} className="tabular-nums">
                {formatPublishDate(video.publishedAt, language)}
              </time>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{video.duration}</span>
              <span aria-hidden="true">·</span>
              <span>{t.video.verifiedBadge}</span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#171717] leading-snug">
              {video.title}
            </h1>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-sm bg-[#171717] flex items-center justify-center font-display font-bold text-sm text-[#B08B45] shrink-0">
                  IT
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#171717]">ISOKO TV RWANDA</p>
                  <p className="text-xs text-[#525252]">{YOUTUBE_CONFIG.channelHandle}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleShare}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-sm bg-[#FFFFFF] hover:bg-[#ECE8E1] border border-[#171717]/20 text-xs font-medium text-[#171717] transition-colors cursor-pointer"
                >
                  {copied ? (
                    <Check className="w-3.5 h-3.5 text-emerald-700" />
                  ) : (
                    <Share2 className="w-3.5 h-3.5" />
                  )}
                  <span>{copied ? t.video.copied : t.video.share}</span>
                </button>

                <a
                  href={getYouTubeWatchUrl(video.youtubeId)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-sm bg-[#FFFFFF] hover:bg-[#ECE8E1] border border-[#171717]/20 text-xs font-medium text-[#171717] transition-colors"
                >
                  <span>{t.video.openExternal}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>

                <a
                  href={YOUTUBE_CONFIG.subscribeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-sm bg-[#171717] hover:bg-[#292929] text-xs font-semibold text-[#F5F3EF] transition-colors"
                >
                  <span>{t.nav.subscribe}</span>
                </a>
              </div>
            </div>
          </div>

          <div className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-6 space-y-3">
            <p className="text-sm text-[#292929] leading-relaxed">{video.description}</p>
            <p className="flex items-center gap-2 text-xs text-[#525252] pt-2 border-t border-[#171717]/10">
              <Info className="w-4 h-4 text-[#8C6A2B] shrink-0" />
              <span>
                {video.statistics.source === 'youtube_api_v3' && video.statistics.viewCount !== null
                  ? `${video.statistics.viewCount.toLocaleString()} ${t.video.viewsSuffix}`
                  : t.video.viewsUnavailable}
              </span>
            </p>
          </div>

          {/* Authenticated Viewer Comments */}
          <div className="pt-4 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h2 className="font-display text-2xl font-semibold text-[#171717]">
                {t.communityPage.title} ({topLevelComments.length})
              </h2>
              <Link
                to="/community"
                className="text-xs font-semibold text-[#8C6A2B] hover:underline"
              >
                {t.sections.openCommunity}
              </Link>
            </div>

            {isAuthenticated && user ? (
              <form
                onSubmit={handleCommentSubmit}
                className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-5 space-y-3"
              >
                <div className="flex items-center justify-between gap-2 text-xs text-[#525252]">
                  <span>
                    {t.auth.signedInAs}{' '}
                    <strong className="text-[#171717]">{user.fullName}</strong> ({user.location})
                  </span>
                  <button
                    type="button"
                    onClick={() => void logout()}
                    className="inline-flex items-center gap-1 text-[#525252] hover:text-[#171717] cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>{t.auth.signOutBtn}</span>
                  </button>
                </div>
                <textarea
                  rows={2}
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder={t.communityPage.commentLabel}
                  required
                  minLength={2}
                  className="w-full px-3.5 py-2 rounded-sm bg-[#F5F3EF] border border-[#171717]/20 text-sm text-[#171717] placeholder-[#737373] focus:outline-none focus:border-[#B08B45]"
                />
                {commentError && <p className="text-xs text-red-700">{commentError}</p>}
                <div className="flex items-center justify-between gap-3">
                  {commentSaved ? (
                    <span className="text-xs text-emerald-800">{t.communityPage.submittedSuccess}</span>
                  ) : (
                    <span />
                  )}
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-sm bg-[#171717] hover:bg-[#292929] text-xs font-semibold text-[#F5F3EF] transition-colors cursor-pointer"
                  >
                    {t.communityPage.submitComment}
                  </button>
                </div>
              </form>
            ) : (
              <AuthPanel
                mode="community"
                title={t.auth.loginTitle}
                subtitle={t.auth.signInToComment}
              />
            )}

            <div className="space-y-3">
              {topLevelComments.length === 0 ? (
                <div className="p-6 rounded-sm bg-[#FFFFFF] border border-[#171717]/12 text-xs sm:text-sm text-[#525252]">
                  {t.fullstack.commentsRealEmpty}
                </div>
              ) : (
                topLevelComments.map((comment) => {
                  const replies = repliesFor(comment.id);
                  return (
                    <div
                      key={comment.id}
                      className="p-5 rounded-sm bg-[#FFFFFF] border border-[#171717]/12 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs text-[#525252]">
                        <span className="font-semibold text-[#171717]">
                          {comment.authorName} ·{' '}
                          <span className="font-normal text-[#525252]">{comment.authorLocation}</span>
                        </span>
                        <span className="tabular-nums">
                          {formatPublishDate(comment.createdAt, language)}
                        </span>
                      </div>
                      <p className="text-sm text-[#292929] leading-relaxed">{comment.content}</p>
                      <div className="flex items-center gap-4 text-xs text-[#525252]">
                        <button
                          type="button"
                          onClick={() => void handleLike(comment.id)}
                          className={`inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                            comment.viewerHasLiked ? 'text-[#8C6A2B] font-semibold' : 'hover:text-[#171717]'
                          }`}
                        >
                          <ThumbsUp className="w-3.5 h-3.5" />
                          <span className="tabular-nums">{comment.likesCount}</span>
                        </button>
                        {isAuthenticated && (
                          <button
                            type="button"
                            onClick={() =>
                              setReplyTargetId(replyTargetId === comment.id ? null : comment.id)
                            }
                            className="inline-flex items-center gap-1 hover:text-[#171717] cursor-pointer"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            <span>{t.fullstack.replyBtn}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void handleReport(comment.id)}
                          disabled={reportedIds[comment.id]}
                          className="inline-flex items-center gap-1 hover:text-red-700 disabled:opacity-50 cursor-pointer ml-auto"
                        >
                          <Flag className="w-3.5 h-3.5" />
                          <span>{t.fullstack.reportBtn}</span>
                        </button>
                      </div>

                      {replyTargetId === comment.id && (
                        <div className="pl-4 border-l border-[#171717]/15 space-y-2 pt-1">
                          <textarea
                            rows={2}
                            value={replyText}
                            onChange={(e) => setReplyText(e.target.value)}
                            placeholder={t.fullstack.replyPlaceholder}
                            className="w-full px-3 py-2 rounded-sm bg-[#F5F3EF] border border-[#171717]/20 text-xs text-[#171717]"
                          />
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => void handleReplySubmit(comment.id)}
                              className="px-3 py-1.5 rounded-sm bg-[#171717] text-xs font-semibold text-[#F5F3EF] cursor-pointer"
                            >
                              {t.fullstack.sendReplyBtn}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setReplyTargetId(null);
                                setReplyText('');
                              }}
                              className="px-3 py-1.5 rounded-sm bg-[#F5F3EF] text-xs text-[#292929] cursor-pointer"
                            >
                              {t.fullstack.cancelBtn}
                            </button>
                          </div>
                        </div>
                      )}

                      {replies.length > 0 && (
                        <div className="pl-4 border-l border-[#171717]/15 space-y-2.5 pt-1">
                          {replies.map((rep) => (
                            <div key={rep.id} className="bg-[#F5F3EF] rounded-sm p-3 space-y-1">
                              <div className="flex items-center justify-between text-[11px] text-[#525252]">
                                <span className="font-semibold text-[#171717]">{rep.authorName}</span>
                                <span className="tabular-nums">
                                  {formatPublishDate(rep.createdAt, language)}
                                </span>
                              </div>
                              <p className="text-xs text-[#292929]">{rep.content}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Related Videos Sidebar */}
        <aside className="lg:col-span-4 space-y-5">
          <h2 className="font-display text-2xl font-semibold text-[#171717]">
            {t.video.relatedVideos}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-6">
            {relatedVideos.map((rel) => (
              <VideoCard key={rel.id} video={rel} />
            ))}
          </div>
        </aside>
      </div>

      {/* Clipboard Share & Action Toast Notification */}
      {toast.visible && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-50 max-w-sm w-[calc(100vw-2.5rem)] sm:w-auto rounded-sm border p-4 shadow-xl flex items-start gap-3 transition-opacity duration-200 ${
            toast.type === 'success'
              ? 'bg-[#FFFFFF] border-emerald-700/35 text-[#171717]'
              : 'bg-[#FFFFFF] border-red-700/35 text-[#171717]'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
          ) : (
            <AlertCircle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
          )}
          <div className="min-w-0 flex-1 space-y-1">
            <p className="text-xs sm:text-sm font-semibold text-[#171717]">{toast.message}</p>
            {toast.url && (
              <p className="text-xs text-[#525252] truncate font-mono">{toast.url}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => setToast((prev) => ({ ...prev, visible: false }))}
            aria-label={t.common.close}
            className="p-1 text-[#525252] hover:text-[#171717] rounded-sm transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
