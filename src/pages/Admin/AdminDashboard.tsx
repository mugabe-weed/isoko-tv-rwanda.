import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Briefcase,
  Building2,
  Clapperboard,
  ClipboardList,
  Database,
  Download,
  Edit3,
  Film,
  FolderTree,
  History,
  Image as ImageIcon,
  LayoutDashboard,
  Layers,
  LogOut,
  Mail,
  MessageSquare,
  Newspaper,
  Plus,
  RefreshCw,
  Save,
  Search,
  Settings,
  Shield,
  Sparkles,
  Star,
  Trash2,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { AuthPanel } from '../../components/auth/AuthPanel';
import { AnalyticsCharts } from '../../components/charts/AnalyticsCharts';
import { YOUTUBE_CONFIG } from '../../config/youtubeConfig';
import { useAuth } from '../../contexts/AuthContext';
import { useContentStore } from '../../contexts/ContentStoreContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { useDocumentMeta } from '../../hooks/useDocumentMeta';
import {
  fetchAnalyticsOverview,
  getSampleAnalyticsSnapshot,
  type AnalyticsSnapshot,
  type DateRangeOption,
} from '../../services/analyticsService';
import { getAccessToken } from '../../services/apiClient';
import type { CategorySlug, RoleName, Video } from '../../types';
import { extractYouTubeVideoId, formatPublishDate } from '../../utils/formatters';
import {
  AdminCastingPanel,
  AdminCompanyTeamPanel,
  AdminMediaPanel,
  AdminNewsroomPanel,
  AdminPortfolioPanel,
  AdminServicesPanel,
} from './CorporateAdminPanels';
import { ServiceInquiriesPanel } from './ServiceInquiriesPanel';

type AdminTab =
  | 'overview'
  | 'company'
  | 'services'
  | 'inquiries'
  | 'portfolio'
  | 'newsroom'
  | 'casting'
  | 'media'
  | 'videos'
  | 'categories'
  | 'series'
  | 'featured'
  | 'comments'
  | 'messages'
  | 'subscribers'
  | 'analytics'
  | 'users'
  | 'audit'
  | 'settings';

type ModerationFilter = 'all' | 'approved' | 'pending' | 'flagged' | 'rejected';

const FIELD_CLS =
  'min-h-[40px] px-3.5 py-2 rounded-sm bg-[#F5F3EF] border border-[#171717]/20 text-sm text-[#171717] placeholder-[#737373] focus:outline-none focus:border-[#B08B45]';

export function AdminDashboard() {
  const { user, isAuthenticated, loading: authLoading, hasRole, logout } = useAuth();
  const {
    videos,
    adminVideos,
    categories,
    series,
    playlists,
    comments,
    communityPosts,
    messages,
    subscribers,
    auditLogs,
    adminUsers,
    siteSettings,
    dbDiagnostics,
    health,
    refreshAdminData,
    refreshDbDiagnostics,
    addVideo,
    updateVideo,
    deleteVideo,
    toggleFeaturedVideo,
    addCategory,
    deleteCategory,
    addSeries,
    updateSeries,
    deleteSeries,
    assignSeriesEpisode,
    removeSeriesEpisode,
    updateCommentStatus,
    deleteComment,
    updateCommunityPostStatus,
    deleteCommunityPost,
    updateMessageStatus,
    deleteContactMessage,
    removeSubscriber,
    syncYouTubeNow,
    setUserBlocked,
    updateUserRole,
    updateSiteSettings,
  } = useContentStore();

  const { language, t } = useLanguage();
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [dateRange, setDateRange] = useState<DateRangeOption>('30d');
  const [analyticsSnapshot, setAnalyticsSnapshot] = useState<AnalyticsSnapshot>(() =>
    getSampleAnalyticsSnapshot('30d', videos, categories, language)
  );
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [actionErr, setActionErr] = useState<string | null>(null);

  // Video form & editorial override state
  const [vidInput, setVidInput] = useState('');
  const [vidTitle, setVidTitle] = useState('');
  const [vidDuration, setVidDuration] = useState('12:00');
  const [vidCat, setVidCat] = useState<CategorySlug>('entertainment');
  const [vidError, setVidError] = useState<string | null>(null);
  const [editingVideoId, setEditingVideoId] = useState<string | null>(null);
  const [editEditorialTitle, setEditEditorialTitle] = useState('');
  const [editEditorialDesc, setEditEditorialDesc] = useState('');
  const [editCategory, setEditCategory] = useState<CategorySlug>('entertainment');
  const [editTrending, setEditTrending] = useState(false);
  const [editPublished, setEditPublished] = useState(true);

  // Category form state
  const [catNameEn, setCatNameEn] = useState('');
  const [catNameRw, setCatNameRw] = useState('');
  const [catNameFr, setCatNameFr] = useState('');

  // Series & episode assignment state
  const [seriesTitle, setSeriesTitle] = useState('');
  const [seriesPlaylistId, setSeriesPlaylistId] = useState('');
  const [seriesDesc, setSeriesDesc] = useState('');
  const [episodeVideoBySeries, setEpisodeVideoBySeries] = useState<Record<string, string>>({});
  const [episodeNumBySeries, setEpisodeNumBySeries] = useState<Record<string, string>>({});

  // Moderation sub-tab & filter state
  const [moderationSubTab, setModerationSubTab] = useState<'comments' | 'posts'>('comments');
  const [moderationFilter, setModerationFilter] = useState<ModerationFilter>('all');

  // Contact inbox search/filter state
  const [msgFilter, setMsgFilter] = useState<'all' | 'unread' | 'read' | 'archived'>('all');
  const [msgQuery, setMsgQuery] = useState('');

  // Site settings form state
  const [settingsForm, setSettingsForm] = useState({
    brand_name: 'ISOKO TV RWANDA LTD',
    default_language: 'en',
    contact_phone: '+250 788 366 317',
    contact_email: '',
    office_address: 'Kigali, Rwanda',
    editorial_notice: '',
    instagram_url: YOUTUBE_CONFIG.instagramUrl,
    tiktok_url: YOUTUBE_CONFIG.tiktokUrl,
  });
  const [savingSettings, setSavingSettings] = useState(false);
  const [refreshingDiag, setRefreshingDiag] = useState(false);

  // Sync state
  const [syncing, setSyncing] = useState(false);

  useDocumentMeta(t.admin.title, t.admin.previewBanner);

  const isPrivileged = hasRole('SUPER_ADMIN', 'ADMIN', 'EDITOR', 'MODERATOR');
  const isAdmin = hasRole('SUPER_ADMIN', 'ADMIN');
  const isModerator = hasRole('SUPER_ADMIN', 'ADMIN', 'MODERATOR');
  const isSuperAdmin = hasRole('SUPER_ADMIN');

  useEffect(() => {
    let active = true;
    fetchAnalyticsOverview(dateRange, videos, categories, language).then((next) => {
      if (active) setAnalyticsSnapshot(next);
    });
    return () => {
      active = false;
    };
  }, [dateRange, videos, categories, language, user?.id]);

  useEffect(() => {
    if (Object.keys(siteSettings).length === 0) return;
    setSettingsForm((prev) => ({
      brand_name: siteSettings.brand_name ?? prev.brand_name,
      default_language: siteSettings.default_language ?? prev.default_language,
      contact_phone:
        siteSettings.contact_phone &&
        !/780\s*000\s*000|788\s*000\s*000|\(Placeholder\)/i.test(siteSettings.contact_phone)
          ? siteSettings.contact_phone
          : '+250 788 366 317',
      contact_email: siteSettings.contact_email ?? '',
      office_address: siteSettings.office_address ?? prev.office_address,
      editorial_notice: siteSettings.editorial_notice ?? prev.editorial_notice,
      instagram_url: siteSettings.instagram_url ?? prev.instagram_url,
      tiktok_url: siteSettings.tiktok_url ?? prev.tiktok_url,
    }));
  }, [siteSettings]);

  const notifySuccess = (msg: string) => {
    setActionErr(null);
    setActionMsg(msg);
    setTimeout(() => setActionMsg(null), 4000);
  };

  const notifyError = (err: unknown) => {
    setActionMsg(null);
    setActionErr(err instanceof Error ? err.message : t.auth.authFailed);
  };

  if (authLoading) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center text-sm text-[#525252]">
        {t.common.loading}
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return (
      <div className="max-w-lg mx-auto px-4 sm:px-6 py-12 lg:py-20 space-y-6">
        <AuthPanel mode="admin" />
      </div>
    );
  }

  if (!isPrivileged) {
    return (
      <div className="max-w-lg mx-auto px-4 sm:px-6 py-16 space-y-5 text-center">
        <div className="bg-[#FFFFFF] border border-red-700/25 rounded-sm p-8 space-y-4">
          <Shield className="w-8 h-8 text-red-700 mx-auto" />
          <h1 className="font-display text-2xl font-semibold text-[#171717]">{t.admin.title}</h1>
          <p className="text-sm text-[#292929]">{t.auth.accessDenied}</p>
          <p className="text-xs font-mono text-[#525252]">
            {user.email} ({user.roles.join(', ')})
          </p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => void logout()}
              className="px-4 py-2 rounded-sm bg-[#171717] hover:bg-[#292929] text-xs font-semibold text-[#F5F3EF] cursor-pointer whitespace-nowrap"
            >
              {t.auth.signOutBtn}
            </button>
            <Link
              to="/"
              className="px-4 py-2 rounded-sm border border-[#171717]/20 text-xs font-semibold text-[#171717] hover:bg-[#F5F3EF] whitespace-nowrap"
            >
              {t.common.returnHome}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const navTabs: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'overview', label: t.admin.overview, icon: LayoutDashboard },
    { id: 'company', label: 'Company & Team', icon: Building2 },
    { id: 'services', label: 'Services', icon: Briefcase },
    { id: 'inquiries', label: 'Service Inquiries', icon: ClipboardList },
    { id: 'portfolio', label: 'Portfolio', icon: Clapperboard },
    { id: 'newsroom', label: 'News & BTS', icon: Newspaper },
    { id: 'casting', label: 'Casting & Talent', icon: Sparkles },
    { id: 'media', label: 'Media Library', icon: ImageIcon },
    { id: 'videos', label: t.admin.videos, icon: Film },
    { id: 'categories', label: t.admin.categories, icon: FolderTree },
    { id: 'series', label: t.admin.series, icon: Layers },
    { id: 'featured', label: t.admin.featured, icon: Star },
    { id: 'comments', label: t.admin.comments, icon: MessageSquare },
    { id: 'messages', label: t.admin.messages, icon: Mail },
    { id: 'subscribers', label: t.admin.subscribers, icon: Users },
    { id: 'analytics', label: t.admin.analytics, icon: BarChart3 },
    ...(isAdmin
      ? [
          { id: 'users' as const, label: t.fullstack.usersTab, icon: UserCog },
          { id: 'audit' as const, label: t.fullstack.auditTab, icon: History },
        ]
      : []),
    { id: 'settings', label: t.admin.settings, icon: Settings },
  ];

  const handleCreateVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    const extracted = extractYouTubeVideoId(vidInput);
    if (!extracted) {
      setVidError(t.admin.errInvalidYoutubeId);
      return;
    }
    if (vidTitle.trim().length < 3) {
      setVidError(t.admin.errVideoTitle);
      return;
    }
    setVidError(null);
    try {
      await addVideo({
        youtubeId: extracted,
        title: vidTitle.trim(),
        description: `Published on ISOKO TV RWANDA (${extracted}).`,
        duration: vidDuration.trim() || '10:00',
        categorySlug: vidCat,
      });
      setVidInput('');
      setVidTitle('');
      notifySuccess(`Video ${extracted} saved.`);
      void refreshAdminData();
    } catch (err) {
      setVidError(err instanceof Error ? err.message : t.auth.authFailed);
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catNameEn.trim()) return;
    const slug = catNameEn
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    try {
      await addCategory({
        slug,
        accentTone: 'gold',
        name: {
          en: catNameEn.trim(),
          rw: catNameRw.trim() || catNameEn.trim(),
          fr: catNameFr.trim() || catNameEn.trim(),
        },
        description: {
          en: `${catNameEn.trim()} stories and coverage on ISOKO TV RWANDA.`,
          rw: `Inkuru za ${catNameRw.trim() || catNameEn.trim()} kuri ISOKO TV RWANDA.`,
          fr: `Programmes et récits ${catNameFr.trim() || catNameEn.trim()} sur ISOKO TV RWANDA.`,
        },
      });
      setCatNameEn('');
      setCatNameRw('');
      setCatNameFr('');
      notifySuccess(`Category "${slug}" created.`);
    } catch (err) {
      notifyError(err);
    }
  };

  const handleCreateSeries = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!seriesTitle.trim()) return;
    const slug = seriesTitle
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    try {
      await addSeries({
        slug,
        youtubePlaylistId: seriesPlaylistId.trim() || 'PLLnY8o2sYX4A',
        title: seriesTitle.trim(),
        description: {
          en: seriesDesc.trim() || 'ISOKO TV RWANDA curated series.',
          rw: seriesDesc.trim() || 'Urutonde rw’ibiganiro bya ISOKO TV RWANDA.',
          fr: seriesDesc.trim() || 'Série officielle ISOKO TV RWANDA.',
        },
        categorySlug: 'entertainment',
      });
      setSeriesTitle('');
      setSeriesPlaylistId('');
      setSeriesDesc('');
      notifySuccess(`Series "${seriesTitle.trim()}" created.`);
    } catch (err) {
      notifyError(err);
    }
  };

  const handleExportCsv = async () => {
    try {
      const token = getAccessToken();
      const res = await fetch('/api/newsletter/export.csv', {
        credentials: 'include',
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          'X-Requested-With': 'XMLHttpRequest',
        },
      });
      if (!res.ok) throw new Error('Failed to export CSV');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'isoko-tv-rwanda-subscribers.csv';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      notifyError(err);
    }
  };

  const handleSyncYouTube = async () => {
    setSyncing(true);
    try {
      const res = await syncYouTubeNow();
      notifySuccess(res.message || `${t.fullstack.syncSuccess} (${res.syncedCount})`);
    } catch (err) {
      notifyError(err);
    } finally {
      setSyncing(false);
    }
  };

  const startEditVideo = (v: Video) => {
    setEditingVideoId(v.id);
    setEditEditorialTitle(v.editorialTitle ?? '');
    setEditEditorialDesc(v.editorialDescription ?? '');
    setEditCategory(v.categorySlug);
    setEditTrending(Boolean(v.isTrending));
    setEditPublished(v.isPublished !== false);
  };

  const handleSaveVideoEditorial = async (e: React.FormEvent, videoId: string) => {
    e.preventDefault();
    try {
      await updateVideo(videoId, {
        editorialTitle: editEditorialTitle.trim() || null,
        editorialDescription: editEditorialDesc.trim() || null,
        categorySlug: editCategory,
        isTrending: editTrending,
        isPublished: editPublished,
      });
      setEditingVideoId(null);
      notifySuccess('Editorial metadata updated.');
    } catch (err) {
      notifyError(err);
    }
  };

  const handleAssignEpisode = async (e: React.FormEvent, seriesId: string) => {
    e.preventDefault();
    const targetVideoId = episodeVideoBySeries[seriesId] || adminVideos[0]?.id;
    const epNum = Math.max(1, Number(episodeNumBySeries[seriesId] || 1));
    if (!targetVideoId) return;
    try {
      await assignSeriesEpisode(seriesId, targetVideoId, epNum);
      setEpisodeNumBySeries((prev) => ({ ...prev, [seriesId]: String(epNum + 1) }));
      notifySuccess('Episode assigned to series.');
    } catch (err) {
      notifyError(err);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await updateSiteSettings(settingsForm);
      notifySuccess('Site settings updated.');
    } catch (err) {
      notifyError(err);
    } finally {
      setSavingSettings(false);
    }
  };

  const handleRefreshDiagnostics = async () => {
    setRefreshingDiag(true);
    try {
      await refreshDbDiagnostics();
      notifySuccess('Database diagnostics refreshed.');
    } catch (err) {
      notifyError(err);
    } finally {
      setRefreshingDiag(false);
    }
  };

  const statusLabel = (status: 'approved' | 'pending' | 'flagged' | 'rejected') => {
    if (status === 'approved') return t.admin.statusApproved;
    if (status === 'pending') return t.admin.statusPending;
    if (status === 'flagged') return t.admin.statusFlagged;
    return 'rejected';
  };

  const filteredComments = comments.filter(
    (c) => moderationFilter === 'all' || c.status === moderationFilter
  );

  const filteredPosts = communityPosts.filter(
    (p) => moderationFilter === 'all' || p.status === moderationFilter
  );

  const filteredMessages = messages.filter((m) => {
    if (msgFilter !== 'all' && m.status !== msgFilter) return false;
    if (!msgQuery.trim()) return true;
    const q = msgQuery.toLowerCase();
    return (
      m.name.toLowerCase().includes(q) ||
      m.email.toLowerCase().includes(q) ||
      m.subject.toLowerCase().includes(q) ||
      m.message.toLowerCase().includes(q)
    );
  });

  const isMysqlConnected = health?.database.connected;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12 space-y-6">
      {/* Status & Identity Header */}
      <div className="p-5 rounded-sm bg-[#FFFFFF] border border-[#B08B45]/40 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs sm:text-sm leading-relaxed">
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-[#B08B45] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold text-[#171717] flex flex-wrap items-center gap-2">
              <span className="font-display text-lg font-semibold">
                {t.admin.title} · {user.fullName}
              </span>
              <span className="px-2 py-0.5 rounded-sm bg-[#B08B45]/15 border border-[#B08B45]/35 text-[#8C6A2B] font-mono text-[11px]">
                {user.roles.join(', ')}
              </span>
            </p>
            <p className="text-[#525252]">
              {isMysqlConnected
                ? t.fullstack.mysqlConnectedBanner
                : t.fullstack.previewModeBanner}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link
            to="/analytics"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-sm bg-[#F5F3EF] hover:bg-[#EAE6DF] border border-[#171717]/15 text-xs font-semibold text-[#171717] whitespace-nowrap"
          >
            <span>{t.admin.openFullAnalytics}</span>
            <ArrowRight className="w-3.5 h-3.5 text-[#8C6A2B]" />
          </Link>
          <button
            type="button"
            onClick={() => void logout()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-sm border border-[#171717]/15 hover:border-red-700/40 hover:text-red-700 text-xs font-semibold text-[#292929] cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{t.auth.signOutBtn}</span>
          </button>
        </div>
      </div>

      {actionMsg && (
        <div className="p-3.5 rounded-sm bg-emerald-50 border border-emerald-700/25 text-xs font-medium text-emerald-800">
          {actionMsg}
        </div>
      )}
      {actionErr && (
        <div className="p-3.5 rounded-sm bg-red-50 border border-red-700/25 text-xs font-medium text-red-800">
          {actionErr}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Sidebar Navigation */}
        <aside className="lg:col-span-3 bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-3 space-y-1">
          {navTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-sm text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#171717] text-[#F5F3EF]'
                    : 'text-[#292929] hover:bg-[#F5F3EF] hover:text-[#171717]'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#B08B45]' : 'text-[#8C6A2B]'}`} />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}

          <div className="pt-3 mt-3 border-t border-[#171717]/12">
            <button
              type="button"
              disabled={syncing}
              onClick={() => void handleSyncYouTube()}
              className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-sm bg-[#F5F3EF] hover:bg-[#EAE6DF] border border-[#B08B45]/40 text-xs font-semibold text-[#8C6A2B] transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
              <span>{t.fullstack.syncYoutubeBtn}</span>
            </button>
          </div>
        </aside>

        {/* Main Admin Content */}
        <div className="lg:col-span-9 space-y-6">
          {/* Overview */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {[
                  {
                    label: t.admin.statTotalVideos,
                    value: videos.length,
                    note: t.admin.noteVerifiedCatalog,
                  },
                  {
                    label: t.admin.statCategories,
                    value: categories.length,
                    note: t.admin.noteEditorialDesks,
                  },
                  {
                    label: t.admin.statSeries,
                    value: series.length,
                    note: t.admin.noteOfficialPlaylists,
                  },
                  {
                    label: t.admin.statComments,
                    value: comments.length,
                    note: health?.database.mode || 'preview',
                  },
                  {
                    label: t.admin.statVisitors,
                    value: analyticsSnapshot.summary.uniqueVisitors.toLocaleString(),
                    note: `${analyticsSnapshot.summary.totalEvents} events`,
                  },
                  {
                    label: t.admin.statClicks,
                    value: analyticsSnapshot.summary.videoClicks.toLocaleString(),
                    note: dateRange.toUpperCase(),
                  },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-4 sm:p-5"
                  >
                    <p className="text-xs text-[#525252]">{stat.label}</p>
                    <p className="font-display text-3xl font-semibold text-[#171717] mt-1 tabular-nums">
                      {stat.value}
                    </p>
                    <p className="text-[11px] font-mono text-[#8C6A2B] mt-1">{stat.note}</p>
                  </div>
                ))}
              </div>

              <AnalyticsCharts snapshot={analyticsSnapshot} />
            </div>
          )}

          {/* Video Management CRUD */}
          {activeTab === 'videos' && (
            <div className="space-y-6">
              <form
                onSubmit={handleCreateVideo}
                className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-5 space-y-4"
              >
                <h2 className="font-display text-xl font-semibold text-[#171717] flex items-center gap-2">
                  <Plus className="w-4 h-4 text-[#B08B45]" />
                  <span>{t.admin.addVideoTitle}</span>
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={vidInput}
                    onChange={(e) => setVidInput(e.target.value)}
                    placeholder={t.admin.videoIdPlaceholder}
                    className={FIELD_CLS}
                  />
                  <input
                    type="text"
                    value={vidTitle}
                    onChange={(e) => setVidTitle(e.target.value)}
                    placeholder={t.admin.videoTitlePlaceholder}
                    className={FIELD_CLS}
                  />
                  <select
                    value={vidCat}
                    onChange={(e) => setVidCat(e.target.value as CategorySlug)}
                    className={FIELD_CLS}
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.slug}>
                        {c.name[language]}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={vidDuration}
                    onChange={(e) => setVidDuration(e.target.value)}
                    placeholder={t.admin.durationPlaceholder}
                    className={FIELD_CLS}
                  />
                </div>
                {vidError && <p className="text-xs text-red-700 font-medium">{vidError}</p>}
                <button
                  type="submit"
                  className="px-4 py-2 rounded-sm bg-[#171717] hover:bg-[#292929] text-xs font-semibold text-[#F5F3EF] cursor-pointer whitespace-nowrap"
                >
                  {t.admin.addVideoBtn}
                </button>
              </form>

              <div className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead className="border-b border-[#171717]/12 text-[#525252] bg-[#F5F3EF]">
                      <tr>
                        <th className="py-3 px-4 font-semibold">{t.admin.colVideo}</th>
                        <th className="py-3 px-4 font-semibold">{t.admin.colCategory}</th>
                        <th className="py-3 px-4 font-semibold">{t.admin.colDuration}</th>
                        <th className="py-3 px-4 font-semibold text-right">{t.admin.colActions}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#171717]/10">
                      {adminVideos.map((v) => {
                        const catObj = categories.find((c) => c.slug === v.categorySlug);
                        const isEditing = editingVideoId === v.id;
                        return (
                          <tr key={v.id} className="hover:bg-[#F5F3EF]/60 align-top">
                            <td className="py-3 px-4" colSpan={isEditing ? 4 : 1}>
                              {!isEditing ? (
                                <div>
                                  <Link
                                    to={`/watch/${v.youtubeId}`}
                                    className="font-medium text-[#171717] hover:text-[#8C6A2B] line-clamp-1"
                                  >
                                    {v.title}
                                  </Link>
                                  <div className="flex flex-wrap items-center gap-2 mt-0.5 text-[11px] font-mono text-[#525252]">
                                    <span>{v.youtubeId}</span>
                                    {v.editorialTitle && (
                                      <span className="text-[#8C6A2B]">
                                        {t.fullstack.youtubeOriginalTitle}: {v.youtubeTitle || v.title}
                                      </span>
                                    )}
                                    {v.isTrending && (
                                      <span className="px-1.5 py-0.5 rounded-sm bg-[#B08B45]/15 text-[#8C6A2B] border border-[#B08B45]/35">
                                        {t.fullstack.trendingLabel}
                                      </span>
                                    )}
                                    {v.isPublished === false && (
                                      <span className="px-1.5 py-0.5 rounded-sm bg-[#F5F3EF] border border-[#171717]/15 text-[#525252]">
                                        Draft / Hidden
                                      </span>
                                    )}
                                  </div>
                                </div>
                              ) : (
                                <form
                                  onSubmit={(e) => void handleSaveVideoEditorial(e, v.id)}
                                  className="p-4 rounded-sm bg-[#F5F3EF] border border-[#171717]/15 space-y-3"
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <p className="text-xs font-semibold text-[#8C6A2B]">
                                      {t.fullstack.youtubeOriginalTitle}: {v.youtubeTitle || v.title}
                                    </p>
                                    <button
                                      type="button"
                                      onClick={() => setEditingVideoId(null)}
                                      className="p-1 text-[#525252] hover:text-[#171717] cursor-pointer"
                                      aria-label={t.common.close}
                                    >
                                      <X className="w-4 h-4" />
                                    </button>
                                  </div>
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div>
                                      <label className="block text-[11px] font-medium text-[#525252] mb-1">
                                        {t.fullstack.editorialTitleLabel}
                                      </label>
                                      <input
                                        type="text"
                                        value={editEditorialTitle}
                                        onChange={(e) => setEditEditorialTitle(e.target.value)}
                                        placeholder={v.youtubeTitle || v.title}
                                        className="w-full min-h-[38px] px-3 py-1.5 rounded-sm bg-[#FFFFFF] border border-[#171717]/20 text-xs text-[#171717]"
                                      />
                                    </div>
                                    <div>
                                      <label className="block text-[11px] font-medium text-[#525252] mb-1">
                                        {t.admin.colCategory}
                                      </label>
                                      <select
                                        value={editCategory}
                                        onChange={(e) =>
                                          setEditCategory(e.target.value as CategorySlug)
                                        }
                                        className="w-full min-h-[38px] px-3 py-1.5 rounded-sm bg-[#FFFFFF] border border-[#171717]/20 text-xs text-[#171717]"
                                      >
                                        {categories.map((c) => (
                                          <option key={c.id} value={c.slug}>
                                            {c.name[language]}
                                          </option>
                                        ))}
                                      </select>
                                    </div>
                                  </div>
                                  <div>
                                    <label className="block text-[11px] font-medium text-[#525252] mb-1">
                                      {t.fullstack.editorialDescLabel}
                                    </label>
                                    <textarea
                                      rows={2}
                                      value={editEditorialDesc}
                                      onChange={(e) => setEditEditorialDesc(e.target.value)}
                                      placeholder={v.youtubeDescription || v.description}
                                      className="w-full px-3 py-1.5 rounded-sm bg-[#FFFFFF] border border-[#171717]/20 text-xs text-[#171717]"
                                    />
                                  </div>
                                  <div className="flex flex-wrap items-center justify-between gap-3">
                                    <div className="flex items-center gap-4 text-xs text-[#292929]">
                                      <label className="inline-flex items-center gap-2 cursor-pointer">
                                        <input
                                          type="checkbox"
                                          checked={editTrending}
                                          onChange={(e) => setEditTrending(e.target.checked)}
                                          className="accent-[#171717]"
                                        />
                                        <span>{t.fullstack.trendingLabel}</span>
                                      </label>
                                      <label className="inline-flex items-center gap-2 cursor-pointer">
                                        <input
                                          type="checkbox"
                                          checked={editPublished}
                                          onChange={(e) => setEditPublished(e.target.checked)}
                                          className="accent-[#B08B45]"
                                        />
                                        <span>{t.fullstack.publishedLabel}</span>
                                      </label>
                                    </div>
                                    <div className="flex items-center gap-2">
                                      <button
                                        type="button"
                                        onClick={() => setEditingVideoId(null)}
                                        className="px-3 py-1.5 rounded-sm border border-[#171717]/15 bg-[#FFFFFF] text-xs text-[#292929] cursor-pointer"
                                      >
                                        {t.fullstack.cancelBtn}
                                      </button>
                                      <button
                                        type="submit"
                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-[#171717] hover:bg-[#292929] text-xs font-semibold text-[#F5F3EF] cursor-pointer whitespace-nowrap"
                                      >
                                        <Save className="w-3.5 h-3.5" />
                                        <span>{t.fullstack.saveChangesBtn}</span>
                                      </button>
                                    </div>
                                  </div>
                                </form>
                              )}
                            </td>
                            {!isEditing && (
                              <>
                                <td className="py-3 px-4 text-[#292929]">
                                  {catObj ? catObj.name[language] : v.categorySlug}
                                </td>
                                <td className="py-3 px-4 font-mono text-[#525252] tabular-nums">
                                  {v.duration}
                                </td>
                                <td className="py-3 px-4 text-right whitespace-nowrap">
                                  <button
                                    type="button"
                                    onClick={() => startEditVideo(v)}
                                    className="mr-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-sm bg-[#F5F3EF] hover:bg-[#EAE6DF] border border-[#171717]/12 text-xs text-[#171717] cursor-pointer"
                                  >
                                    <Edit3 className="w-3 h-3 text-[#8C6A2B]" />
                                    <span>{t.fullstack.editVideoBtn}</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void toggleFeaturedVideo(v.id).catch(notifyError)
                                    }
                                    className={`mr-2 px-2.5 py-1 rounded-sm text-xs font-medium cursor-pointer ${
                                      v.isFeatured
                                        ? 'bg-[#B08B45]/15 text-[#8C6A2B] border border-[#B08B45]/40'
                                        : 'bg-[#F5F3EF] text-[#525252] hover:text-[#171717] border border-[#171717]/10'
                                    }`}
                                  >
                                    {v.isFeatured ? t.admin.featuredBadge : t.admin.featureBtn}
                                  </button>
                                  {isAdmin && (
                                    <button
                                      type="button"
                                      onClick={() => void deleteVideo(v.id).catch(notifyError)}
                                      aria-label={`${t.admin.deleteBtn} ${v.title}`}
                                      className="p-1.5 text-[#525252] hover:text-red-700 cursor-pointer"
                                    >
                                      <Trash2 className="w-4 h-4 inline" />
                                    </button>
                                  )}
                                </td>
                              </>
                            )}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* Categories CRUD */}
          {activeTab === 'categories' && (
            <div className="space-y-6">
              <form
                onSubmit={handleCreateCategory}
                className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-5 space-y-4"
              >
                <h2 className="font-display text-xl font-semibold text-[#171717]">
                  {t.admin.addCategoryTitle}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    required
                    value={catNameEn}
                    onChange={(e) => setCatNameEn(e.target.value)}
                    placeholder={t.admin.catNameEn}
                    className={FIELD_CLS}
                  />
                  <input
                    type="text"
                    value={catNameRw}
                    onChange={(e) => setCatNameRw(e.target.value)}
                    placeholder={t.admin.catNameRw}
                    className={FIELD_CLS}
                  />
                  <input
                    type="text"
                    value={catNameFr}
                    onChange={(e) => setCatNameFr(e.target.value)}
                    placeholder={t.admin.catNameFr}
                    className={FIELD_CLS}
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-sm bg-[#171717] hover:bg-[#292929] text-xs font-semibold text-[#F5F3EF] cursor-pointer whitespace-nowrap"
                >
                  {t.admin.createCategoryBtn}
                </button>
              </form>

              <div className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm divide-y divide-[#171717]/10">
                {categories.map((cat) => {
                  const count = videos.filter((v) => v.categorySlug === cat.slug).length;
                  return (
                    <div
                      key={cat.id}
                      className="p-4 flex items-center justify-between gap-4 text-sm"
                    >
                      <div>
                        <p className="font-semibold text-[#171717]">
                          {cat.name.en} · {cat.name.rw} · {cat.name.fr}
                        </p>
                        <p className="text-xs text-[#525252] mt-0.5 tabular-nums">
                          {count} {t.analyticsPage.videosLabel.toLowerCase()}
                        </p>
                      </div>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => void deleteCategory(cat.id).catch(notifyError)}
                          className="p-2 text-[#525252] hover:text-red-700 cursor-pointer"
                          aria-label={`${t.admin.deleteBtn} ${cat.name.en}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Series & Episodes */}
          {activeTab === 'series' && (
            <div className="space-y-6">
              <form
                onSubmit={handleCreateSeries}
                className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-5 space-y-4"
              >
                <h2 className="font-display text-xl font-semibold text-[#171717]">
                  {t.admin.addSeriesTitle}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    value={seriesTitle}
                    onChange={(e) => setSeriesTitle(e.target.value)}
                    placeholder={t.admin.seriesTitlePlaceholder}
                    className={FIELD_CLS}
                  />
                  <input
                    type="text"
                    value={seriesPlaylistId}
                    onChange={(e) => setSeriesPlaylistId(e.target.value)}
                    placeholder={t.admin.seriesPlaylistPlaceholder}
                    className={FIELD_CLS}
                  />
                </div>
                <textarea
                  rows={2}
                  value={seriesDesc}
                  onChange={(e) => setSeriesDesc(e.target.value)}
                  placeholder={t.admin.seriesDescPlaceholder}
                  className="w-full px-3.5 py-2 rounded-sm bg-[#F5F3EF] border border-[#171717]/20 text-sm text-[#171717] placeholder-[#737373] focus:outline-none focus:border-[#B08B45]"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-sm bg-[#171717] hover:bg-[#292929] text-xs font-semibold text-[#F5F3EF] cursor-pointer whitespace-nowrap"
                >
                  {t.admin.saveSeriesBtn}
                </button>
              </form>

              <div className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm divide-y divide-[#171717]/10">
                {series.map((s) => {
                  const selectedVidId = episodeVideoBySeries[s.id] ?? adminVideos[0]?.id ?? '';
                  const nextEpNum =
                    episodeNumBySeries[s.id] ?? String((s.episodes?.length ?? 0) + 1);
                  return (
                    <div key={s.id} className="p-5 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="font-semibold text-[#171717]">{s.title}</p>
                          <p className="text-xs text-[#525252] mt-0.5 tabular-nums">
                            {s.youtubePlaylistId} · {s.episodes.length} {t.admin.episodesLabel}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              void updateSeries(s.id, { isFeatured: !s.isFeatured })
                                .then(() => notifySuccess('Series updated.'))
                                .catch(notifyError)
                            }
                            className={`px-2.5 py-1 rounded-sm text-xs font-medium cursor-pointer ${
                              s.isFeatured
                                ? 'bg-[#B08B45]/15 text-[#8C6A2B] border border-[#B08B45]/40'
                                : 'bg-[#F5F3EF] text-[#525252] hover:text-[#171717] border border-[#171717]/10'
                            }`}
                          >
                            {s.isFeatured ? t.admin.featuredBadge : t.admin.featureBtn}
                          </button>
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => void deleteSeries(s.id).catch(notifyError)}
                              className="p-2 text-[#525252] hover:text-red-700 cursor-pointer"
                              aria-label={`${t.admin.deleteBtn} ${s.title}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>

                      {s.episodes.length > 0 && (
                        <div className="rounded-sm bg-[#F5F3EF] border border-[#171717]/12 divide-y divide-[#171717]/10">
                          {s.episodes.map((ep) => (
                            <div
                              key={`${s.id}-${ep.videoId}`}
                              className="px-3 py-2 flex items-center justify-between gap-3 text-xs"
                            >
                              <span className="text-[#171717] truncate">
                                <span className="font-mono text-[#8C6A2B] mr-2 font-semibold">
                                  EP {ep.episodeNumber}
                                </span>
                                {ep.title}
                              </span>
                              <div className="flex items-center gap-3 shrink-0">
                                <span className="font-mono text-[#525252]">{ep.duration}</span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    void removeSeriesEpisode(s.id, ep.videoId)
                                      .then(() => notifySuccess('Episode removed.'))
                                      .catch(notifyError)
                                  }
                                  className="text-red-700 hover:text-red-800 cursor-pointer"
                                  aria-label={`Remove episode ${ep.episodeNumber}`}
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      <form
                        onSubmit={(e) => void handleAssignEpisode(e, s.id)}
                        className="flex flex-col sm:flex-row gap-2 pt-1"
                      >
                        <select
                          value={selectedVidId}
                          onChange={(e) =>
                            setEpisodeVideoBySeries((prev) => ({
                              ...prev,
                              [s.id]: e.target.value,
                            }))
                          }
                          aria-label={t.fullstack.assignEpisodeTitle}
                          className="flex-1 min-h-[36px] px-3 py-1.5 rounded-sm bg-[#F5F3EF] border border-[#171717]/20 text-xs text-[#171717]"
                        >
                          {adminVideos.map((v) => (
                            <option key={v.id} value={v.id}>
                              {v.title} ({v.youtubeId})
                            </option>
                          ))}
                        </select>
                        <input
                          type="number"
                          min={1}
                          value={nextEpNum}
                          onChange={(e) =>
                            setEpisodeNumBySeries((prev) => ({
                              ...prev,
                              [s.id]: e.target.value,
                            }))
                          }
                          placeholder={t.fullstack.episodeNumberPlaceholder}
                          className="w-24 min-h-[36px] px-3 py-1.5 rounded-sm bg-[#F5F3EF] border border-[#171717]/20 text-xs text-[#171717] tabular-nums"
                        />
                        <button
                          type="submit"
                          className="px-3.5 py-1.5 rounded-sm bg-[#171717] hover:bg-[#292929] text-xs font-semibold text-[#F5F3EF] cursor-pointer whitespace-nowrap"
                        >
                          {t.fullstack.assignBtn}
                        </button>
                      </form>
                    </div>
                  );
                })}
              </div>

              {playlists.length > 0 && (
                <div className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-5 space-y-3">
                  <h3 className="font-display text-lg font-semibold text-[#171717]">
                    {t.fullstack.officialPlaylistsTitle}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {playlists.map((pl) => (
                      <div
                        key={pl.youtubePlaylistId}
                        className="p-3.5 rounded-sm bg-[#F5F3EF] border border-[#171717]/12 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-[#171717] truncate">{pl.title}</p>
                          <p className="font-mono text-[#525252] mt-0.5">{pl.youtubePlaylistId}</p>
                        </div>
                        <span className="px-2 py-0.5 rounded-sm bg-[#FFFFFF] border border-[#171717]/12 text-[#292929] font-mono shrink-0">
                          {pl.itemCount} {t.admin.episodesLabel}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Featured Content */}
          {activeTab === 'featured' && (
            <div className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm divide-y divide-[#171717]/10">
              {videos.map((v) => (
                <div key={v.id} className="p-4 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#171717] truncate">{v.title}</p>
                    <p className="text-xs text-[#525252] tabular-nums">
                      {formatPublishDate(v.publishedAt, language)} · {v.duration}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void toggleFeaturedVideo(v.id).catch(notifyError)}
                    className={`px-3 py-1.5 rounded-sm text-xs font-semibold cursor-pointer shrink-0 whitespace-nowrap ${
                      v.isFeatured
                        ? 'bg-[#B08B45] text-[#FFFFFF]'
                        : 'bg-[#F5F3EF] text-[#292929] hover:bg-[#EAE6DF] border border-[#171717]/15'
                    }`}
                  >
                    {v.isFeatured ? t.admin.featuredOnHome : t.admin.setFeatured}
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Comments & Community Discussions Moderation */}
          {activeTab === 'comments' && (
            <div className="space-y-4">
              <div className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setModerationSubTab('comments')}
                    className={`px-3 py-1.5 rounded-sm text-xs font-semibold cursor-pointer whitespace-nowrap ${
                      moderationSubTab === 'comments'
                        ? 'bg-[#171717] text-[#F5F3EF]'
                        : 'bg-[#F5F3EF] text-[#292929] hover:text-[#171717]'
                    }`}
                  >
                    {t.fullstack.commentsTab} ({comments.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setModerationSubTab('posts')}
                    className={`px-3 py-1.5 rounded-sm text-xs font-semibold cursor-pointer whitespace-nowrap ${
                      moderationSubTab === 'posts'
                        ? 'bg-[#171717] text-[#F5F3EF]'
                        : 'bg-[#F5F3EF] text-[#292929] hover:text-[#171717]'
                    }`}
                  >
                    {t.fullstack.communityModerationTitle} ({communityPosts.length})
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-1">
                  {(['all', 'approved', 'pending', 'flagged', 'rejected'] as const).map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setModerationFilter(status)}
                      className={`px-2.5 py-1 rounded-sm text-xs capitalize cursor-pointer ${
                        moderationFilter === status
                          ? 'bg-[#B08B45] text-[#FFFFFF] font-semibold'
                          : 'bg-[#F5F3EF] text-[#525252] hover:text-[#171717]'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>

              {moderationSubTab === 'comments' ? (
                <div className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm divide-y divide-[#171717]/10">
                  {filteredComments.length === 0 ? (
                    <div className="p-8 text-center text-sm text-[#525252]">
                      {t.fullstack.commentsRealEmpty}
                    </div>
                  ) : (
                    filteredComments.map((c) => (
                      <div key={c.id} className="p-4 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#525252]">
                          <span>
                            <strong className="text-[#171717]">{c.authorName}</strong> ·{' '}
                            {c.authorLocation}
                            {typeof c.reportsCount === 'number' && c.reportsCount > 0 && (
                              <span className="ml-2 text-red-700 font-medium">
                                ({c.reportsCount} reports)
                              </span>
                            )}
                          </span>
                          <span className="font-mono uppercase text-[#8C6A2B] font-semibold">
                            {statusLabel(c.status)}
                          </span>
                        </div>
                        <p className="text-sm text-[#292929]">{c.content}</p>
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          {(['approved', 'pending', 'flagged', 'rejected'] as const).map(
                            (status) => (
                              <button
                                key={status}
                                type="button"
                                onClick={() =>
                                  void updateCommentStatus(c.id, status).catch(notifyError)
                                }
                                className={`px-2.5 py-1 rounded-sm text-xs cursor-pointer ${
                                  c.status === status
                                    ? 'bg-[#171717] text-[#F5F3EF] font-semibold'
                                    : 'bg-[#F5F3EF] text-[#292929] hover:bg-[#EAE6DF]'
                                }`}
                              >
                                {statusLabel(status)}
                              </button>
                            )
                          )}
                          <button
                            type="button"
                            onClick={() => void deleteComment(c.id).catch(notifyError)}
                            className="ml-auto text-xs text-red-700 hover:text-red-800 font-medium cursor-pointer"
                          >
                            {t.admin.deleteBtn}
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              ) : (
                <div className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm divide-y divide-[#171717]/10">
                  {filteredPosts.length === 0 ? (
                    <div className="p-8 text-center text-sm text-[#525252]">
                      {t.fullstack.postsRealEmpty}
                    </div>
                  ) : (
                    filteredPosts.map((post) => (
                      <div key={post.id} className="p-4 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#525252]">
                          <span>
                            <strong className="text-[#171717]">{post.authorName}</strong> ·{' '}
                            {post.authorLocation} · {post.categorySlug}
                          </span>
                          <span className="font-mono uppercase text-[#8C6A2B] font-semibold">
                            {statusLabel(post.status)}
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-[#171717]">{post.title}</p>
                        <p className="text-sm text-[#292929]">{post.content}</p>
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          {(['approved', 'pending', 'flagged', 'rejected'] as const).map(
                            (status) => (
                              <button
                                key={status}
                                type="button"
                                onClick={() =>
                                  void updateCommunityPostStatus(post.id, status).catch(notifyError)
                                }
                                className={`px-2.5 py-1 rounded-sm text-xs cursor-pointer ${
                                  post.status === status
                                    ? 'bg-[#171717] text-[#F5F3EF] font-semibold'
                                    : 'bg-[#F5F3EF] text-[#292929] hover:bg-[#EAE6DF]'
                                }`}
                              >
                                {statusLabel(status)}
                              </button>
                            )
                          )}
                          <button
                            type="button"
                            onClick={() => void deleteCommunityPost(post.id).catch(notifyError)}
                            className="ml-auto text-xs text-red-700 hover:text-red-800 font-medium cursor-pointer"
                          >
                            {t.admin.deleteBtn}
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          )}

          {/* Contact Messages Inbox */}
          {activeTab === 'messages' && (
            <div className="space-y-4">
              <div className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-4 flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[#737373] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={msgQuery}
                    onChange={(e) => setMsgQuery(e.target.value)}
                    placeholder={t.fullstack.searchInboxPlaceholder}
                    className="w-full min-h-[38px] pl-9 pr-3 py-1.5 rounded-sm bg-[#F5F3EF] border border-[#171717]/20 text-xs text-[#171717] placeholder-[#737373]"
                  />
                </div>
                <div className="flex items-center gap-1">
                  {(['all', 'unread', 'read', 'archived'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setMsgFilter(f)}
                      className={`px-2.5 py-1.5 rounded-sm text-xs capitalize cursor-pointer ${
                        msgFilter === f
                          ? 'bg-[#171717] text-[#F5F3EF] font-semibold'
                          : 'bg-[#F5F3EF] text-[#525252] hover:text-[#171717]'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm divide-y divide-[#171717]/10">
                {filteredMessages.length === 0 ? (
                  <div className="p-8 text-center text-sm text-[#525252]">{t.admin.noMessages}</div>
                ) : (
                  filteredMessages.map((m) => (
                    <div key={m.id} className="p-4 space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs text-[#525252]">
                        <span>
                          <strong className="text-[#171717]">{m.name}</strong> ({m.email})
                        </span>
                        <span className="tabular-nums">
                          {formatPublishDate(m.createdAt || m.submittedAt || '', language)} ·{' '}
                          <span className="uppercase text-[#8C6A2B] font-semibold">{m.status}</span>
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-[#8C6A2B]">{m.subject}</p>
                      {(m.inquiryType || m.organization || m.serviceSlug || m.budgetRange || m.timeline || m.phone) && (
                        <p className="text-xs text-[#525252]">
                          {[
                            m.inquiryType ? `Type: ${m.inquiryType}` : null,
                            m.organization ? `Org: ${m.organization}` : null,
                            m.phone ? `Phone: ${m.phone}` : null,
                            m.serviceSlug ? `Service: ${m.serviceSlug}` : null,
                            m.budgetRange ? `Budget: ${m.budgetRange}` : null,
                            m.timeline ? `Timeline: ${m.timeline}` : null,
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      )}
                      <p className="text-sm text-[#292929]">{m.message}</p>
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => void updateMessageStatus(m.id, 'read').catch(notifyError)}
                          className="px-2.5 py-1 rounded-sm bg-[#171717] text-xs font-semibold text-[#F5F3EF] cursor-pointer"
                        >
                          {t.fullstack.markReadBtn}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void updateMessageStatus(m.id, 'archived').catch(notifyError)
                          }
                          className="px-2.5 py-1 rounded-sm bg-[#F5F3EF] border border-[#171717]/15 text-xs text-[#292929] cursor-pointer"
                        >
                          {t.fullstack.archiveBtn}
                        </button>
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => void deleteContactMessage(m.id).catch(notifyError)}
                            className="ml-auto text-xs text-red-700 hover:text-red-800 font-medium cursor-pointer"
                          >
                            {t.admin.deleteBtn}
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Newsletter Subscribers */}
          {activeTab === 'subscribers' && (
            <div className="space-y-4">
              {isAdmin && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => void handleExportCsv()}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-sm bg-[#FFFFFF] hover:bg-[#EAE6DF] border border-[#171717]/20 text-xs font-semibold text-[#171717] cursor-pointer whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5 text-[#8C6A2B]" />
                    <span>{t.fullstack.exportCsvBtn}</span>
                  </button>
                </div>
              )}

              <div className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm divide-y divide-[#171717]/10">
                {subscribers.length === 0 ? (
                  <div className="p-8 text-center text-sm text-[#525252]">
                    {t.admin.noSubscribers}
                  </div>
                ) : (
                  subscribers.map((sub) => (
                    <div key={sub.id} className="p-4 flex items-center justify-between gap-4 text-sm">
                      <div>
                        <p className="text-[#171717] font-medium">{sub.email}</p>
                        <p className="text-xs text-[#525252] tabular-nums">
                          {sub.language.toUpperCase()} · {sub.source} · {sub.status || 'subscribed'} ·{' '}
                          {formatPublishDate(
                            sub.consentedAt || sub.subscribedAt || '',
                            language
                          )}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void removeSubscriber(sub.id).catch(notifyError)}
                        className="text-xs text-red-700 hover:text-red-800 font-medium cursor-pointer"
                      >
                        {t.admin.removeBtn}
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Website Analytics */}
          {activeTab === 'analytics' && (
            <div className="space-y-6">
              <div className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-[#525252]">{analyticsSnapshot.sourceLabel}</p>
                <div className="flex items-center gap-1 bg-[#F5F3EF] border border-[#171717]/12 rounded-sm p-1">
                  {(['7d', '30d', '90d'] as DateRangeOption[]).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setDateRange(r)}
                      className={`px-3 py-1 rounded-sm text-xs font-medium cursor-pointer ${
                        dateRange === r
                          ? 'bg-[#171717] text-[#F5F3EF]'
                          : 'text-[#525252] hover:text-[#171717]'
                      }`}
                    >
                      {r.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>

              <AnalyticsCharts snapshot={analyticsSnapshot} />
            </div>
          )}

          {/* Users & RBAC (Admin / Super Admin) */}
          {activeTab === 'users' && isAdmin && (
            <div className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm divide-y divide-[#171717]/10">
              {adminUsers.map((u) => (
                <div
                  key={u.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-sm"
                >
                  <div className="space-y-1.5">
                    <p className="font-semibold text-[#171717]">
                      {u.fullName}{' '}
                      {u.isBlocked && (
                        <span className="ml-2 px-2 py-0.5 rounded-sm bg-red-50 border border-red-700/25 text-red-700 text-[11px]">
                          {t.fullstack.blockedBadge}
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-[#525252]">
                      {u.email} · {u.location} · {u.roles.join(', ')}
                    </p>
                    {u.permissions.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1 pt-0.5">
                        <span className="text-[11px] text-[#525252] mr-1">
                          {t.fullstack.permissionsLabel}:
                        </span>
                        {u.permissions.map((perm) => (
                          <span
                            key={perm}
                            className="px-1.5 py-0.5 rounded-sm bg-[#F5F3EF] border border-[#171717]/12 font-mono text-[10px] text-[#292929]"
                          >
                            {perm}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {isSuperAdmin && u.id !== user.id && (
                      <select
                        value={u.roles[0] || 'VIEWER'}
                        onChange={(e) =>
                          void updateUserRole(u.id, e.target.value as RoleName)
                            .then(() => notifySuccess('Role updated'))
                            .catch(notifyError)
                        }
                        className="px-2.5 py-1.5 rounded-sm bg-[#F5F3EF] border border-[#171717]/20 text-xs text-[#171717]"
                      >
                        <option value="VIEWER">VIEWER</option>
                        <option value="MODERATOR">MODERATOR</option>
                        <option value="EDITOR">EDITOR</option>
                        <option value="ADMIN">ADMIN</option>
                        <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                      </select>
                    )}
                    {u.id !== user.id && (
                      <button
                        type="button"
                        onClick={() =>
                          void setUserBlocked(u.id, !u.isBlocked)
                            .then(() => notifySuccess('User moderation status updated'))
                            .catch(notifyError)
                        }
                        className="px-3 py-1.5 rounded-sm bg-[#F5F3EF] hover:bg-[#EAE6DF] border border-[#171717]/15 text-xs text-[#171717] cursor-pointer whitespace-nowrap"
                      >
                        {u.isBlocked ? t.fullstack.unblockUserBtn : t.fullstack.blockUserBtn}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Audit Logs */}
          {activeTab === 'audit' && isAdmin && (
            <div className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm divide-y divide-[#171717]/10">
              {auditLogs.length === 0 ? (
                <div className="p-8 text-center text-sm text-[#525252]">No audit events recorded yet.</div>
              ) : (
                auditLogs.map((log) => (
                  <div key={log.id} className="p-4 flex items-center justify-between gap-4 text-xs">
                    <div>
                      <p className="font-mono font-semibold text-[#8C6A2B]">{log.action}</p>
                      <p className="text-[#292929] mt-0.5">
                        {log.actorEmail || log.actorUserId || 'system'} → {log.resourceType}:{log.resourceId}
                      </p>
                    </div>
                    <span className="text-[#525252] tabular-nums shrink-0">
                      {formatPublishDate(log.createdAt, language)}
                    </span>
                  </div>
                ))
              )}
            </div>
          )}

          {/* Settings, Site Configuration & Live Database Diagnostics */}
          {activeTab === 'settings' && (
            <div className="space-y-6">
              <div className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-display text-xl font-semibold text-[#171717]">
                    {t.admin.apiSettingsTitle}
                  </h2>
                  <button
                    type="button"
                    disabled={syncing}
                    onClick={() => void handleSyncYouTube()}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-sm bg-[#171717] hover:bg-[#292929] text-xs font-semibold text-[#F5F3EF] cursor-pointer disabled:opacity-50 whitespace-nowrap"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
                    <span>{t.fullstack.syncYoutubeBtn}</span>
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm">
                  <div className="p-4 rounded-sm bg-[#F5F3EF] border border-[#171717]/12 space-y-1">
                    <p className="text-[#525252]">{t.admin.handleLabel}</p>
                    <p className="font-mono text-[#171717]">{YOUTUBE_CONFIG.channelHandle}</p>
                  </div>
                  <div className="p-4 rounded-sm bg-[#F5F3EF] border border-[#171717]/12 space-y-1">
                    <p className="text-[#525252]">{t.admin.channelIdLabel}</p>
                    <p className="font-mono text-[#171717]">{YOUTUBE_CONFIG.channelId}</p>
                  </div>
                  <div className="p-4 rounded-sm bg-[#F5F3EF] border border-[#171717]/12 space-y-1">
                    <p className="text-[#525252]">Database Mode</p>
                    <p className="font-mono font-semibold text-[#8C6A2B]">
                      {health?.database.connected ? 'MySQL 8 Connected' : 'Preview Memory Mode'}
                    </p>
                  </div>
                  <div className="p-4 rounded-sm bg-[#F5F3EF] border border-[#171717]/12 space-y-1">
                    <p className="text-[#525252]">YouTube Data API v3 / SMTP / GA4</p>
                    <p className="font-mono text-[#171717]">
                      YouTube: {health?.integrations.youtubeApiConfigured ? 'Active' : 'Unconfigured'} ·
                      SMTP: {health?.integrations.smtpConfigured ? 'Active' : 'Unconfigured'} ·
                      GA4: {health?.integrations.ga4Configured ? 'Active' : 'Unconfigured'}
                    </p>
                  </div>
                </div>
                <p className="text-xs text-[#525252] leading-relaxed">{t.admin.securityNote}</p>
              </div>

              {isAdmin && (
                <form
                  onSubmit={(e) => void handleSaveSettings(e)}
                  className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-6 space-y-4"
                >
                  <h3 className="font-display text-xl font-semibold text-[#171717]">
                    {t.fullstack.siteSettingsTitle}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div>
                      <label className="block font-medium text-[#525252] mb-1">
                        {t.fullstack.brandNameLabel}
                      </label>
                      <input
                        type="text"
                        value={settingsForm.brand_name}
                        onChange={(e) =>
                          setSettingsForm((prev) => ({ ...prev, brand_name: e.target.value }))
                        }
                        className="w-full min-h-[38px] px-3 py-1.5 rounded-sm bg-[#F5F3EF] border border-[#171717]/20 text-sm text-[#171717]"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-[#525252] mb-1">
                        {t.fullstack.defaultLangLabel}
                      </label>
                      <select
                        value={settingsForm.default_language}
                        onChange={(e) =>
                          setSettingsForm((prev) => ({
                            ...prev,
                            default_language: e.target.value,
                          }))
                        }
                        className="w-full min-h-[38px] px-3 py-1.5 rounded-sm bg-[#F5F3EF] border border-[#171717]/20 text-sm text-[#171717]"
                      >
                        <option value="en">English (en)</option>
                        <option value="rw">Kinyarwanda (rw)</option>
                        <option value="fr">Français (fr)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-medium text-[#525252] mb-1">
                        Official Company Phone
                      </label>
                      <input
                        type="tel"
                        value={settingsForm.contact_phone}
                        onChange={(e) =>
                          setSettingsForm((prev) => ({ ...prev, contact_phone: e.target.value }))
                        }
                        placeholder="+250 788 366 317"
                        className="w-full min-h-[38px] px-3 py-1.5 rounded-sm bg-[#F5F3EF] border border-[#171717]/20 text-sm text-[#171717] tabular-nums"
                      />
                      <p className="text-[11px] text-[#525252] mt-1">
                        Click-to-call &amp; WhatsApp link (
                        <span className="font-mono">
                          wa.me/{settingsForm.contact_phone.replace(/\D/g, '') || '250788366317'}
                        </span>
                        )
                      </p>
                    </div>
                    <div>
                      <label className="block font-medium text-[#525252] mb-1">
                        Official Company Email
                      </label>
                      <input
                        type="email"
                        value={settingsForm.contact_email}
                        onChange={(e) =>
                          setSettingsForm((prev) => ({ ...prev, contact_email: e.target.value }))
                        }
                        placeholder="Enter official email when ready"
                        className="w-full min-h-[38px] px-3 py-1.5 rounded-sm bg-[#F5F3EF] border border-[#171717]/20 text-sm text-[#171717]"
                      />
                      <p className="text-[11px] text-[#525252] mt-1">
                        Displayed across Header, Footer, Contact, Service &amp; Project inquiry pages once supplied.
                      </p>
                    </div>
                    <div>
                      <label className="block font-medium text-[#525252] mb-1">
                        Office Address
                      </label>
                      <input
                        type="text"
                        value={settingsForm.office_address}
                        onChange={(e) =>
                          setSettingsForm((prev) => ({ ...prev, office_address: e.target.value }))
                        }
                        placeholder="Kigali, Rwanda"
                        className="w-full min-h-[38px] px-3 py-1.5 rounded-sm bg-[#F5F3EF] border border-[#171717]/20 text-sm text-[#171717]"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-[#525252] mb-1">
                        {t.fullstack.instagramUrlLabel}
                      </label>
                      <input
                        type="url"
                        value={settingsForm.instagram_url}
                        onChange={(e) =>
                          setSettingsForm((prev) => ({ ...prev, instagram_url: e.target.value }))
                        }
                        className="w-full min-h-[38px] px-3 py-1.5 rounded-sm bg-[#F5F3EF] border border-[#171717]/20 text-sm text-[#171717]"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block font-medium text-[#525252] mb-1">
                        {t.fullstack.tiktokUrlLabel}
                      </label>
                      <input
                        type="url"
                        value={settingsForm.tiktok_url}
                        onChange={(e) =>
                          setSettingsForm((prev) => ({ ...prev, tiktok_url: e.target.value }))
                        }
                        className="w-full min-h-[38px] px-3 py-1.5 rounded-sm bg-[#F5F3EF] border border-[#171717]/20 text-sm text-[#171717]"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block font-medium text-[#525252] mb-1">
                        {t.fullstack.editorialNoticeLabel}
                      </label>
                      <textarea
                        rows={2}
                        value={settingsForm.editorial_notice}
                        onChange={(e) =>
                          setSettingsForm((prev) => ({
                            ...prev,
                            editorial_notice: e.target.value,
                          }))
                        }
                        className="w-full px-3 py-2 rounded-sm bg-[#F5F3EF] border border-[#171717]/20 text-sm text-[#171717]"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={savingSettings}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-sm bg-[#171717] hover:bg-[#292929] text-xs font-semibold text-[#F5F3EF] cursor-pointer disabled:opacity-50 whitespace-nowrap"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{t.fullstack.saveSettingsBtn}</span>
                  </button>
                </form>
              )}

              {isAdmin && (
                <div className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h3 className="font-display text-xl font-semibold text-[#171717] flex items-center gap-2">
                      <Database className="w-4 h-4 text-[#B08B45]" />
                      <span>{t.fullstack.dbDiagnosticsTitle}</span>
                    </h3>
                    <button
                      type="button"
                      disabled={refreshingDiag}
                      onClick={() => void handleRefreshDiagnostics()}
                      className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-sm bg-[#F5F3EF] hover:bg-[#EAE6DF] border border-[#171717]/20 text-xs font-semibold text-[#171717] cursor-pointer disabled:opacity-50 whitespace-nowrap"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${refreshingDiag ? 'animate-spin' : ''}`}
                      />
                      <span>{t.fullstack.refreshDiagnosticsBtn}</span>
                    </button>
                  </div>

                  {dbDiagnostics ? (
                    <div className="space-y-4 text-xs">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="p-3.5 rounded-sm bg-[#F5F3EF] border border-[#171717]/12 space-y-1">
                          <p className="text-[#525252]">Connection & Database</p>
                          <p className="font-mono text-[#171717]">
                            {dbDiagnostics.connected ? 'CONNECTED' : 'PREVIEW'} ·{' '}
                            {dbDiagnostics.currentDatabase || dbDiagnostics.mode}
                          </p>
                        </div>
                        <div className="p-3.5 rounded-sm bg-[#F5F3EF] border border-[#171717]/12 space-y-1">
                          <p className="text-[#525252]">TLS / Cipher</p>
                          <p className="font-mono font-semibold text-[#8C6A2B]">
                            {dbDiagnostics.tls.protocol || (dbDiagnostics.tls.enabled ? 'TLS' : 'None')}{' '}
                            {dbDiagnostics.tls.cipher ? `· ${dbDiagnostics.tls.cipher}` : ''}
                          </p>
                        </div>
                        <div className="p-3.5 rounded-sm bg-[#F5F3EF] border border-[#171717]/12 space-y-1">
                          <p className="text-[#525252]">Tables & Migrations</p>
                          <p className="font-mono text-[#171717]">
                            {dbDiagnostics.tableCount} tables · {dbDiagnostics.migrations.count}{' '}
                            migrations
                          </p>
                        </div>
                      </div>

                      {dbDiagnostics.migrations.applied.length > 0 && (
                        <div className="p-3.5 rounded-sm bg-[#F5F3EF] border border-[#171717]/12 space-y-2">
                          <p className="text-[#292929] font-semibold">Applied Migrations</p>
                          <div className="flex flex-wrap gap-2">
                            {dbDiagnostics.migrations.applied.map((m) => (
                              <span
                                key={m.version}
                                className="px-2.5 py-1 rounded-sm bg-emerald-50 border border-emerald-700/25 font-mono text-emerald-800"
                              >
                                {m.version}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {dbDiagnostics.tables.length > 0 && (
                        <div className="p-3.5 rounded-sm bg-[#F5F3EF] border border-[#171717]/12 space-y-2">
                          <p className="text-[#292929] font-semibold">
                            Database Tables ({dbDiagnostics.tableCount})
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {dbDiagnostics.tables.map((tbl) => (
                              <span
                                key={tbl}
                                className="px-2 py-0.5 rounded-sm bg-[#FFFFFF] border border-[#171717]/12 font-mono text-[11px] text-[#292929]"
                              >
                                {tbl}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="text-xs text-[#525252]">{t.common.loading}</p>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Corporate Platform Management Modules */}
          {activeTab === 'company' && (
            <AdminCompanyTeamPanel
              isAdmin={isAdmin}
              isModerator={isModerator}
              notifySuccess={notifySuccess}
              notifyError={notifyError}
            />
          )}
          {activeTab === 'services' && (
            <AdminServicesPanel
              isAdmin={isAdmin}
              isModerator={isModerator}
              notifySuccess={notifySuccess}
              notifyError={notifyError}
            />
          )}
          {activeTab === 'inquiries' && (
            <ServiceInquiriesPanel
              isModerator={isModerator}
              notifySuccess={notifySuccess}
              notifyError={notifyError}
            />
          )}
          {activeTab === 'portfolio' && (
            <AdminPortfolioPanel
              isAdmin={isAdmin}
              isModerator={isModerator}
              notifySuccess={notifySuccess}
              notifyError={notifyError}
            />
          )}
          {activeTab === 'newsroom' && (
            <AdminNewsroomPanel
              isAdmin={isAdmin}
              isModerator={isModerator}
              notifySuccess={notifySuccess}
              notifyError={notifyError}
            />
          )}
          {activeTab === 'casting' && (
            <AdminCastingPanel
              isAdmin={isAdmin}
              isModerator={isModerator}
              notifySuccess={notifySuccess}
              notifyError={notifyError}
            />
          )}
          {activeTab === 'media' && (
            <AdminMediaPanel
              isAdmin={isAdmin}
              isModerator={isModerator}
              notifySuccess={notifySuccess}
              notifyError={notifyError}
            />
          )}
        </div>
      </div>
    </div>
  );
}
