import { useState } from 'react';
import {
  Flag,
  Info,
  LogOut,
  MessageSquare,
  ShieldCheck,
  ThumbsUp,
  Trash2,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { AuthPanel } from '../components/auth/AuthPanel';
import { useAuth } from '../contexts/AuthContext';
import { useContentStore } from '../contexts/ContentStoreContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import type { CategorySlug } from '../types';
import { formatPublishDate } from '../utils/formatters';

export function Community() {
  const { user, isAuthenticated, hasRole, logout } = useAuth();
  const {
    comments,
    communityPosts,
    categories,
    health,
    addComment,
    likeComment,
    reportComment,
    addCommunityPost,
    likeCommunityPost,
    deleteCommunityPost,
  } = useContentStore();
  const { language, t } = useLanguage();

  const [viewMode, setViewMode] = useState<'discussions' | 'comments'>('discussions');
  const [selectedTopic, setSelectedTopic] = useState<string>('all');
  const [authorLocation, setAuthorLocation] = useState('');
  const [categorySlug, setCategorySlug] = useState<CategorySlug>('entertainment');
  const [postTitle, setPostTitle] = useState('');
  const [content, setContent] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [replyTargetId, setReplyTargetId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [reportedIds, setReportedIds] = useState<Record<string, boolean>>({});
  const [visibleCount, setVisibleCount] = useState(12);

  useDocumentMeta(t.communityPage.title, t.communityPage.subtitle);

  const isModerator = hasRole('SUPER_ADMIN', 'ADMIN', 'MODERATOR');

  const approvedPosts = communityPosts.filter(
    (p) =>
      p.status === 'approved' && (selectedTopic === 'all' || p.categorySlug === selectedTopic)
  );

  const approvedTopLevelComments = comments.filter(
    (c) =>
      c.status === 'approved' &&
      !c.parentId &&
      (selectedTopic === 'all' || c.categorySlug === selectedTopic)
  );
  const repliesFor = (parentId: string) =>
    comments.filter((c) => c.status === 'approved' && c.parentId === parentId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (content.trim().length < 2) return;
    setError(null);
    try {
      if (viewMode === 'discussions') {
        if (postTitle.trim().length < 3) {
          setError('Discussion title must be at least 3 characters.');
          return;
        }
        await addCommunityPost({
          title: postTitle.trim(),
          content: content.trim(),
          categorySlug,
          authorLocation: authorLocation.trim() || undefined,
        });
        setPostTitle('');
        setAuthorLocation('');
        setContent('');
        setFeedback(t.fullstack.postSubmittedSuccess);
      } else {
        await addComment({
          authorLocation: authorLocation.trim() || undefined,
          categorySlug,
          content: content.trim(),
        });
        setAuthorLocation('');
        setContent('');
        setFeedback(t.communityPage.submittedSuccess);
      }
      setTimeout(() => setFeedback(null), 3500);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.auth.authFailed);
    }
  };

  const handleReplySubmit = async (parentId: string, catSlug: CategorySlug, videoId?: string) => {
    if (replyText.trim().length < 2) return;
    setError(null);
    try {
      await addComment({
        categorySlug: catSlug,
        content: replyText.trim(),
        parentId,
        videoId,
      });
      setReplyTargetId(null);
      setReplyText('');
    } catch (err) {
      setError(err instanceof Error ? err.message : t.auth.authFailed);
    }
  };

  const handleLikeComment = async (id: string) => {
    if (!isAuthenticated) {
      setError(t.auth.signInToComment);
      return;
    }
    await likeComment(id);
  };

  const handleLikePost = async (id: string) => {
    if (!isAuthenticated) {
      setError(t.auth.signInToComment);
      return;
    }
    await likeCommunityPost(id);
  };

  const handleDeletePost = async (id: string) => {
    setError(null);
    try {
      await deleteCommunityPost(id);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.auth.authFailed);
    }
  };

  const handleReport = async (id: string) => {
    if (!isAuthenticated) {
      setError(t.auth.signInToComment);
      return;
    }
    await reportComment(id);
    setReportedIds((prev) => ({ ...prev, [id]: true }));
    setFeedback(t.fullstack.reportedNotice);
    setTimeout(() => setFeedback(null), 3500);
  };

  const isMysql = health?.database.connected;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 space-y-8">
      <div className="max-w-2xl space-y-2">
        <p className="editorial-kicker text-[#8C6A2B]">Viewer Forum · @ISOKOTVRW</p>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#171717] tracking-tight">
          {t.communityPage.title}
        </h1>
        <p className="text-sm sm:text-base text-[#292929] leading-relaxed">
          {t.communityPage.subtitle}
        </p>
      </div>

      {/* Honest Database / Runtime Disclosure */}
      <div className="p-4 rounded-sm bg-[#FFFFFF] border border-[#B08B45]/45 flex items-start gap-3 text-xs sm:text-sm text-[#292929] leading-relaxed">
        <Info className="w-5 h-5 text-[#8C6A2B] shrink-0 mt-0.5" />
        <span>
          {isMysql ? t.fullstack.mysqlConnectedBanner : t.fullstack.previewModeBanner}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
        {/* Discussions & Comments Feed */}
        <div className="lg:col-span-8 space-y-6">
          {/* Discussions vs Comments Switcher */}
          <div className="flex items-center gap-2 border-b border-[#171717]/12 pb-3">
            <button
              type="button"
              onClick={() => {
                setViewMode('discussions');
                setVisibleCount(12);
              }}
              className={`px-4 py-2 rounded-sm text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                viewMode === 'discussions'
                  ? 'bg-[#171717] text-[#F5F3EF]'
                  : 'bg-[#FFFFFF] text-[#292929] hover:text-[#171717] border border-[#171717]/15'
              }`}
            >
              {t.fullstack.discussionsTab} ({approvedPosts.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setViewMode('comments');
                setVisibleCount(12);
              }}
              className={`px-4 py-2 rounded-sm text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                viewMode === 'comments'
                  ? 'bg-[#171717] text-[#F5F3EF]'
                  : 'bg-[#FFFFFF] text-[#292929] hover:text-[#171717] border border-[#171717]/15'
              }`}
            >
              {t.fullstack.commentsTab} ({approvedTopLevelComments.length})
            </button>
          </div>

          {/* Topic Filter */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setSelectedTopic('all')}
              className={`px-3.5 py-2 text-xs font-semibold rounded-sm border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedTopic === 'all'
                  ? 'bg-[#171717] text-[#F5F3EF] border-[#171717]'
                  : 'bg-[#FFFFFF] text-[#292929] border-[#171717]/15 hover:border-[#B08B45]'
              }`}
            >
              {t.communityPage.allTopics}
            </button>
            {categories.slice(0, 7).map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedTopic(cat.slug)}
                className={`px-3.5 py-2 text-xs font-semibold rounded-sm border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedTopic === cat.slug
                    ? 'bg-[#171717] text-[#F5F3EF] border-[#171717]'
                    : 'bg-[#FFFFFF] text-[#292929] border-[#171717]/15 hover:border-[#B08B45]'
                }`}
              >
                {cat.name[language]}
              </button>
            ))}
          </div>

          {error && (
            <p className="p-3 rounded-sm bg-red-50 border border-red-300 text-xs text-red-800">
              {error}
            </p>
          )}
          {feedback && (
            <p className="p-3 rounded-sm bg-emerald-50 border border-emerald-300 text-xs text-emerald-800">
              {feedback}
            </p>
          )}

          {viewMode === 'discussions' ? (
            <div className="space-y-4">
              {approvedPosts.length === 0 ? (
                <div className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-8 text-center text-sm text-[#525252]">
                  {t.fullstack.postsRealEmpty}
                </div>
              ) : (
                approvedPosts.slice(0, visibleCount).map((post) => {
                  const cat = categories.find((c) => c.slug === post.categorySlug);
                  const canDelete = Boolean(user && (isModerator || post.userId === user.id));
                  return (
                    <article
                      key={post.id}
                      className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-6 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#525252]">
                        <div>
                          <span className="font-semibold text-[#171717]">{post.authorName}</span>
                          <span className="mx-1.5" aria-hidden="true">·</span>
                          <span>{post.authorLocation}</span>
                          <span className="mx-1.5" aria-hidden="true">·</span>
                          <span className="text-[#8C6A2B] font-semibold">
                            {cat ? cat.name[language] : post.categorySlug}
                          </span>
                        </div>
                        <time dateTime={post.createdAt} className="tabular-nums">
                          {formatPublishDate(post.createdAt, language)}
                        </time>
                      </div>

                      <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#171717]">
                        {post.title}
                      </h2>
                      <p className="text-sm text-[#292929] leading-relaxed whitespace-pre-line">
                        {post.content}
                      </p>

                      <div className="pt-1 flex items-center gap-4 text-xs text-[#525252]">
                        <button
                          type="button"
                          onClick={() => void handleLikePost(post.id)}
                          className={`inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                            post.viewerHasLiked ? 'text-[#8C6A2B] font-semibold' : 'hover:text-[#171717]'
                          }`}
                        >
                          <ThumbsUp className="w-3.5 h-3.5" />
                          <span className="tabular-nums">{post.likesCount}</span>
                        </button>

                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => void handleDeletePost(post.id)}
                            className="inline-flex items-center gap-1 hover:text-red-700 cursor-pointer ml-auto"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>{t.admin.deleteBtn}</span>
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })
              )}

              {approvedPosts.length > visibleCount && (
                <button
                  type="button"
                  onClick={() => setVisibleCount((prev) => prev + 12)}
                  className="w-full py-2.5 rounded-sm bg-[#FFFFFF] hover:bg-[#ECE8E1] border border-[#171717]/15 text-xs font-semibold text-[#171717] cursor-pointer"
                >
                  {t.videosPage.loadMore}
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {approvedTopLevelComments.length === 0 ? (
                <div className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-8 text-center text-sm text-[#525252]">
                  {t.fullstack.commentsRealEmpty}
                </div>
              ) : (
                approvedTopLevelComments.slice(0, visibleCount).map((comment) => {
                  const cat = categories.find((c) => c.slug === comment.categorySlug);
                  const replies = repliesFor(comment.id);
                  return (
                    <article
                      key={comment.id}
                      className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-6 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#525252]">
                        <div>
                          <span className="font-semibold text-[#171717]">{comment.authorName}</span>
                          <span className="mx-1.5" aria-hidden="true">·</span>
                          <span>{comment.authorLocation}</span>
                          <span className="mx-1.5" aria-hidden="true">·</span>
                          <span className="text-[#8C6A2B] font-semibold">
                            {cat ? cat.name[language] : comment.categorySlug}
                          </span>
                        </div>
                        <time dateTime={comment.createdAt} className="tabular-nums">
                          {formatPublishDate(comment.createdAt, language)}
                        </time>
                      </div>

                      <p className="text-sm text-[#292929] leading-relaxed">{comment.content}</p>

                      {comment.videoId && comment.videoTitle && (
                        <p className="text-xs text-[#525252]">
                          Re:{' '}
                          <Link
                            to={`/watch/${comment.videoId}`}
                            className="text-[#171717] hover:text-[#8C6A2B] underline underline-offset-4"
                          >
                            {comment.videoTitle}
                          </Link>
                        </p>
                      )}

                      <div className="pt-1 flex items-center gap-4 text-xs text-[#525252]">
                        <button
                          type="button"
                          onClick={() => void handleLikeComment(comment.id)}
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
                        <div className="pl-4 border-l border-[#171717]/15 space-y-2 pt-2">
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
                              onClick={() =>
                                void handleReplySubmit(
                                  comment.id,
                                  comment.categorySlug,
                                  comment.videoId
                                )
                              }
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
                        <div className="pl-4 border-l border-[#171717]/15 space-y-2 pt-2">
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
                    </article>
                  );
                })
              )}

              {approvedTopLevelComments.length > visibleCount && (
                <button
                  type="button"
                  onClick={() => setVisibleCount((prev) => prev + 12)}
                  className="w-full py-2.5 rounded-sm bg-[#FFFFFF] hover:bg-[#ECE8E1] border border-[#171717]/15 text-xs font-semibold text-[#171717] cursor-pointer"
                >
                  {t.videosPage.loadMore}
                </button>
              )}
            </div>
          )}
        </div>

        {/* Submission Form / Auth Gate & Guidelines */}
        <aside className="lg:col-span-4 space-y-6">
          {isAuthenticated && user ? (
            <form
              onSubmit={handleSubmit}
              className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-6 space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-2xl font-semibold text-[#171717]">
                  {viewMode === 'discussions'
                    ? t.fullstack.newPostTitle
                    : t.communityPage.addCommentTitle}
                </h2>
                <button
                  type="button"
                  onClick={() => void logout()}
                  className="inline-flex items-center gap-1 text-xs text-[#525252] hover:text-[#171717] cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>{t.auth.signOutBtn}</span>
                </button>
              </div>

              <p className="text-xs text-[#525252]">
                {t.auth.signedInAs} <strong className="text-[#171717]">{user.fullName}</strong>
              </p>

              {viewMode === 'discussions' && (
                <div>
                  <label htmlFor="post-title" className="block text-xs font-medium text-[#292929] mb-1">
                    {t.fullstack.postTitleLabel}
                  </label>
                  <input
                    id="post-title"
                    type="text"
                    required
                    minLength={3}
                    value={postTitle}
                    onChange={(e) => setPostTitle(e.target.value)}
                    placeholder={t.fullstack.postTitlePlaceholder}
                    className="w-full min-h-[40px] px-3.5 py-2 rounded-sm bg-[#F5F3EF] border border-[#171717]/20 text-sm text-[#171717] focus:outline-none focus:border-[#B08B45]"
                  />
                </div>
              )}

              <div>
                <label htmlFor="comm-loc" className="block text-xs font-medium text-[#292929] mb-1">
                  {t.communityPage.locationLabel}
                </label>
                <input
                  id="comm-loc"
                  type="text"
                  value={authorLocation}
                  onChange={(e) => setAuthorLocation(e.target.value)}
                  placeholder={user.location}
                  className="w-full min-h-[40px] px-3.5 py-2 rounded-sm bg-[#F5F3EF] border border-[#171717]/20 text-sm text-[#171717] focus:outline-none focus:border-[#B08B45]"
                />
              </div>

              <div>
                <label htmlFor="comm-cat" className="block text-xs font-medium text-[#292929] mb-1">
                  {t.communityPage.categoryLabel}
                </label>
                <select
                  id="comm-cat"
                  value={categorySlug}
                  onChange={(e) => setCategorySlug(e.target.value as CategorySlug)}
                  className="w-full min-h-[40px] px-3.5 py-2 rounded-sm bg-[#F5F3EF] border border-[#171717]/20 text-sm text-[#171717] focus:outline-none focus:border-[#B08B45]"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.slug}>
                      {cat.name[language]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="comm-body" className="block text-xs font-medium text-[#292929] mb-1">
                  {viewMode === 'discussions'
                    ? t.fullstack.postBodyLabel
                    : t.communityPage.commentLabel}
                </label>
                <textarea
                  id="comm-body"
                  rows={4}
                  required
                  minLength={viewMode === 'discussions' ? 5 : 2}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-sm bg-[#F5F3EF] border border-[#171717]/20 text-sm text-[#171717] focus:outline-none focus:border-[#B08B45]"
                />
              </div>

              <button
                type="submit"
                className="w-full min-h-[44px] px-4 py-2.5 rounded-sm bg-[#171717] hover:bg-[#292929] text-[#F5F3EF] text-xs font-semibold transition-colors cursor-pointer"
              >
                {viewMode === 'discussions'
                  ? t.fullstack.submitPostBtn
                  : t.communityPage.submitComment}
              </button>
            </form>
          ) : (
            <AuthPanel
              mode="community"
              title={t.auth.loginTitle}
              subtitle={t.auth.signInToComment}
            />
          )}

          <div className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-6 space-y-3">
            <div className="flex items-center gap-2 text-[#171717]">
              <ShieldCheck className="w-5 h-5 text-[#8C6A2B]" />
              <h2 className="font-display text-xl font-semibold">
                {t.communityPage.guidelinesTitle}
              </h2>
            </div>
            <ul className="space-y-2.5 text-xs sm:text-sm text-[#292929] leading-relaxed list-disc pl-4">
              {t.communityPage.guidelines.map((rule, i) => (
                <li key={i}>{rule}</li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
