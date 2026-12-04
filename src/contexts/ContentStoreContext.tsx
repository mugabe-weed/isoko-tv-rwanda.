import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { CATEGORIES } from '../data/categories';
import { OFFICIAL_SERIES } from '../data/officialSeries';
import { OFFICIAL_VIDEOS } from '../data/officialVideos';
import { apiRequest } from '../services/apiClient';
import type {
  AdminAuditLog,
  AuthUser,
  BackendHealthStatus,
  CastingOpportunity,
  Category,
  CategorySlug,
  ClientPartner,
  CommunityComment,
  CommunityPost,
  CompanyProfileSection,
  ContactSubmission,
  CorporateService,
  DatabaseDiagnostics,
  InquiryType,
  Language,
  NewsArticle,
  NewsletterSubscriber,
  PortfolioProject,
  RoleName,
  Series,
  SiteSettings,
  TalentProfile,
  TeamMember,
  Video,
  YouTubePlaylistSummary,
} from '../types';
import { useAuth } from './AuthContext';
import { useLanguage } from './LanguageContext';

interface ContentStoreValue {
  videos: Video[];
  adminVideos: Video[];
  categories: Category[];
  series: Series[];
  playlists: YouTubePlaylistSummary[];
  comments: CommunityComment[];
  communityPosts: CommunityPost[];
  messages: ContactSubmission[];
  subscribers: NewsletterSubscriber[];
  auditLogs: AdminAuditLog[];
  adminUsers: AuthUser[];
  siteSettings: SiteSettings;
  publicSettings: SiteSettings;
  companyProfile: CompanyProfileSection[];
  services: CorporateService[];
  portfolioProjects: PortfolioProject[];
  newsArticles: NewsArticle[];
  castingOpportunities: CastingOpportunity[];
  publicTalents: TalentProfile[];
  teamMembers: TeamMember[];
  clientsPartners: ClientPartner[];
  dbDiagnostics: DatabaseDiagnostics | null;
  health: BackendHealthStatus | null;
  loadingCatalog: boolean;
  refreshCatalog: () => Promise<void>;
  refreshCorporateCatalog: () => Promise<void>;
  refreshAdminData: () => Promise<void>;
  refreshDbDiagnostics: () => Promise<DatabaseDiagnostics | null>;
  addVideo: (input: {
    youtubeId: string;
    title: string;
    description?: string;
    duration: string;
    categorySlug: CategorySlug;
    isFeatured?: boolean;
    isTrending?: boolean;
  }) => Promise<Video>;
  updateVideo: (
    id: string,
    patch: {
      editorialTitle?: string | null;
      editorialDescription?: string | null;
      categorySlug?: CategorySlug;
      isFeatured?: boolean;
      isTrending?: boolean;
      isPublished?: boolean;
    }
  ) => Promise<Video>;
  deleteVideo: (id: string) => Promise<void>;
  toggleFeaturedVideo: (id: string) => Promise<void>;
  addCategory: (input: {
    slug: string;
    name: { en: string; rw: string; fr: string };
    description: { en: string; rw: string; fr: string };
    accentTone?: 'red' | 'gold';
  }) => Promise<Category>;
  deleteCategory: (id: string) => Promise<void>;
  addSeries: (input: {
    slug: string;
    youtubePlaylistId: string;
    title: string;
    description: { en: string; rw: string; fr: string };
    categorySlug?: string;
  }) => Promise<Series>;
  updateSeries: (
    id: string,
    patch: {
      title?: string;
      isFeatured?: boolean;
      isPublished?: boolean;
    }
  ) => Promise<Series>;
  deleteSeries: (id: string) => Promise<void>;
  assignSeriesEpisode: (
    seriesId: string,
    videoId: string,
    episodeNumber: number
  ) => Promise<Series>;
  removeSeriesEpisode: (seriesId: string, videoId: string) => Promise<Series>;
  addComment: (input: {
    authorLocation?: string;
    categorySlug: CategorySlug;
    content: string;
    videoId?: string;
    parentId?: string;
  }) => Promise<CommunityComment>;
  updateCommentStatus: (id: string, status: CommunityComment['status']) => Promise<void>;
  deleteComment: (id: string) => Promise<void>;
  likeComment: (id: string) => Promise<void>;
  reportComment: (id: string, reason?: string) => Promise<void>;
  addCommunityPost: (input: {
    title: string;
    content: string;
    categorySlug: CategorySlug;
    authorLocation?: string;
  }) => Promise<CommunityPost>;
  likeCommunityPost: (id: string) => Promise<void>;
  updateCommunityPostStatus: (id: string, status: CommunityPost['status']) => Promise<void>;
  deleteCommunityPost: (id: string) => Promise<void>;
  addContactMessage: (input: {
    name: string;
    email: string;
    subject: string;
    message: string;
    inquiryType?: InquiryType;
    phone?: string;
    organization?: string;
    serviceSlug?: string;
    budgetRange?: string;
    timeline?: string;
    website?: string;
  }) => Promise<{ emailDelivery: string; storageMode: string }>;
  updateMessageStatus: (id: string, status: 'unread' | 'read' | 'archived') => Promise<void>;
  deleteContactMessage: (id: string) => Promise<void>;
  addNewsletterSubscriber: (
    email: string,
    language: Language,
    source: 'homepage' | 'footer'
  ) => Promise<{ ok: boolean; duplicate?: boolean; storageMode?: string }>;
  unsubscribeNewsletter: (email: string) => Promise<void>;
  removeSubscriber: (id: string) => Promise<void>;
  syncYouTubeNow: () => Promise<{ synced: boolean; mode: string; syncedCount: number; message?: string }>;
  setUserBlocked: (userId: string, blocked: boolean) => Promise<void>;
  updateUserRole: (userId: string, role: RoleName) => Promise<void>;
  updateSiteSettings: (settings: SiteSettings) => Promise<SiteSettings>;
}

const ContentStoreContext = createContext<ContentStoreValue | undefined>(undefined);

export function ContentStoreProvider({ children }: { children: ReactNode }) {
  const { user, hasRole } = useAuth();
  const { syncDefaultLanguage } = useLanguage();

  const [videos, setVideos] = useState<Video[]>(OFFICIAL_VIDEOS);
  const [adminVideos, setAdminVideos] = useState<Video[]>(OFFICIAL_VIDEOS);
  const [categories, setCategories] = useState<Category[]>(CATEGORIES);
  const [series, setSeries] = useState<Series[]>(OFFICIAL_SERIES);
  const [playlists, setPlaylists] = useState<YouTubePlaylistSummary[]>([]);
  const [comments, setComments] = useState<CommunityComment[]>([]);
  const [communityPosts, setCommunityPosts] = useState<CommunityPost[]>([]);
  const [messages, setMessages] = useState<ContactSubmission[]>([]);
  const [subscribers, setSubscribers] = useState<NewsletterSubscriber[]>([]);
  const [auditLogs, setAuditLogs] = useState<AdminAuditLog[]>([]);
  const [adminUsers, setAdminUsers] = useState<AuthUser[]>([]);
  const [siteSettings, setSiteSettings] = useState<SiteSettings>({});
  const [publicSettings, setPublicSettings] = useState<SiteSettings>({});
  const [companyProfile, setCompanyProfile] = useState<CompanyProfileSection[]>([]);
  const [services, setServices] = useState<CorporateService[]>([]);
  const [portfolioProjects, setPortfolioProjects] = useState<PortfolioProject[]>([]);
  const [newsArticles, setNewsArticles] = useState<NewsArticle[]>([]);
  const [castingOpportunities, setCastingOpportunities] = useState<CastingOpportunity[]>([]);
  const [publicTalents, setPublicTalents] = useState<TalentProfile[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [clientsPartners, setClientsPartners] = useState<ClientPartner[]>([]);
  const [dbDiagnostics, setDbDiagnostics] = useState<DatabaseDiagnostics | null>(null);
  const [health, setHealth] = useState<BackendHealthStatus | null>(null);
  const [loadingCatalog, setLoadingCatalog] = useState(true);

  const isPrivileged = hasRole('SUPER_ADMIN', 'ADMIN', 'EDITOR', 'MODERATOR');
  const isAdmin = hasRole('SUPER_ADMIN', 'ADMIN');
  const isModerator = hasRole('SUPER_ADMIN', 'ADMIN', 'MODERATOR');

  const refreshCorporateCatalog = useCallback(async () => {
    const [
      pubSetRes,
      profileRes,
      servicesRes,
      portfolioRes,
      newsRes,
      oppRes,
      talentsRes,
      teamRes,
      partnersRes,
    ] = await Promise.allSettled([
      apiRequest<SiteSettings>('/api/company/settings', { skipAuthRetry: true }),
      apiRequest<CompanyProfileSection[]>('/api/company/profile', { skipAuthRetry: true }),
      apiRequest<CorporateService[]>('/api/services', { skipAuthRetry: true }),
      apiRequest<PortfolioProject[]>('/api/portfolio?limit=60', { skipAuthRetry: true }),
      apiRequest<NewsArticle[]>('/api/newsroom?limit=60', { skipAuthRetry: true }),
      apiRequest<CastingOpportunity[]>('/api/casting/opportunities', { skipAuthRetry: true }),
      apiRequest<TalentProfile[]>('/api/casting/talents', { skipAuthRetry: true }),
      apiRequest<TeamMember[]>('/api/company/team', { skipAuthRetry: true }),
      apiRequest<ClientPartner[]>('/api/company/partners', { skipAuthRetry: true }),
    ]);

    if (pubSetRes.status === 'fulfilled') {
      setPublicSettings(pubSetRes.value.data);
      const defLang = pubSetRes.value.data?.default_language;
      if (defLang === 'en' || defLang === 'rw' || defLang === 'fr') {
        syncDefaultLanguage(defLang);
      }
    }
    if (profileRes.status === 'fulfilled') setCompanyProfile(profileRes.value.data);
    if (servicesRes.status === 'fulfilled') setServices(servicesRes.value.data);
    if (portfolioRes.status === 'fulfilled') setPortfolioProjects(portfolioRes.value.data);
    if (newsRes.status === 'fulfilled') setNewsArticles(newsRes.value.data);
    if (oppRes.status === 'fulfilled') setCastingOpportunities(oppRes.value.data);
    if (talentsRes.status === 'fulfilled') setPublicTalents(talentsRes.value.data);
    if (teamRes.status === 'fulfilled') setTeamMembers(teamRes.value.data);
    if (partnersRes.status === 'fulfilled') setClientsPartners(partnersRes.value.data);
  }, [syncDefaultLanguage]);

  const refreshCatalog = useCallback(async () => {
    try {
      const [
        healthRes,
        videosRes,
        catsRes,
        seriesRes,
        playlistsRes,
        commentsRes,
        postsRes,
      ] = await Promise.allSettled([
        apiRequest<BackendHealthStatus>('/api/health', { skipAuthRetry: true }),
        apiRequest<Video[]>('/api/videos?limit=100', { skipAuthRetry: true }),
        apiRequest<Category[]>('/api/categories', { skipAuthRetry: true }),
        apiRequest<Series[]>('/api/series', { skipAuthRetry: true }),
        apiRequest<YouTubePlaylistSummary[]>('/api/youtube/playlists', { skipAuthRetry: true }),
        apiRequest<CommunityComment[]>(
          isModerator ? '/api/comments?includeAll=true&limit=100' : '/api/comments?limit=100'
        ),
        apiRequest<CommunityPost[]>(
          isModerator
            ? '/api/community/posts?includeAll=true&limit=50'
            : '/api/community/posts?limit=50'
        ),
      ]);

      await refreshCorporateCatalog();

      if (healthRes.status === 'fulfilled') setHealth(healthRes.value.data);
      if (videosRes.status === 'fulfilled' && videosRes.value.data.length > 0) {
        setVideos(videosRes.value.data);
        if (!isPrivileged) {
          setAdminVideos(videosRes.value.data);
        }
      }
      if (catsRes.status === 'fulfilled' && catsRes.value.data.length > 0) {
        setCategories(catsRes.value.data);
      }
      if (seriesRes.status === 'fulfilled' && seriesRes.value.data.length > 0) {
        setSeries(seriesRes.value.data);
      }
      if (playlistsRes.status === 'fulfilled') {
        setPlaylists(playlistsRes.value.data);
      }
      if (commentsRes.status === 'fulfilled') {
        setComments(commentsRes.value.data);
      }
      if (postsRes.status === 'fulfilled') {
        setCommunityPosts(postsRes.value.data);
      }
    } finally {
      setLoadingCatalog(false);
    }
  }, [isModerator, isPrivileged, refreshCorporateCatalog]);

  const refreshDbDiagnostics = useCallback(async (): Promise<DatabaseDiagnostics | null> => {
    if (!user || !isAdmin) {
      setDbDiagnostics(null);
      return null;
    }
    const res = await apiRequest<DatabaseDiagnostics>('/api/admin/db-diagnostics');
    setDbDiagnostics(res.data);
    return res.data;
  }, [user, isAdmin]);

  const refreshAdminData = useCallback(async () => {
    if (!user || !isPrivileged) {
      setMessages([]);
      setSubscribers([]);
      setAuditLogs([]);
      setAdminUsers([]);
      setSiteSettings({});
      setDbDiagnostics(null);
      return;
    }

    const tasks: Promise<void>[] = [
      apiRequest<Video[]>('/api/videos?includeUnpublished=true&limit=100')
        .then((r) => setAdminVideos(r.data))
        .catch(() => {}),
    ];

    if (isModerator) {
      tasks.push(
        apiRequest<ContactSubmission[]>('/api/contact')
          .then((r) => setMessages(r.data))
          .catch(() => {})
      );
      tasks.push(
        apiRequest<CommunityComment[]>('/api/comments?includeAll=true&limit=100')
          .then((r) => setComments(r.data))
          .catch(() => {})
      );
      tasks.push(
        apiRequest<CommunityPost[]>('/api/community/posts?includeAll=true&limit=50')
          .then((r) => setCommunityPosts(r.data))
          .catch(() => {})
      );
    }

    if (isAdmin) {
      tasks.push(
        apiRequest<NewsletterSubscriber[]>('/api/newsletter/subscribers')
          .then((r) => setSubscribers(r.data))
          .catch(() => {})
      );
      tasks.push(
        apiRequest<AdminAuditLog[]>('/api/admin/audit-logs?limit=50')
          .then((r) => setAuditLogs(r.data))
          .catch(() => {})
      );
      tasks.push(
        apiRequest<AuthUser[]>('/api/admin/users')
          .then((r) => setAdminUsers(r.data))
          .catch(() => {})
      );
      tasks.push(
        apiRequest<SiteSettings>('/api/admin/settings')
          .then((r) => setSiteSettings(r.data))
          .catch(() => {})
      );
      tasks.push(
        refreshDbDiagnostics()
          .then(() => undefined)
          .catch(() => {})
      );
    }

    await Promise.all(tasks);
  }, [user, isPrivileged, isModerator, isAdmin, refreshDbDiagnostics]);

  useEffect(() => {
    void refreshCatalog();
  }, [refreshCatalog]);

  useEffect(() => {
    void refreshAdminData();
  }, [refreshAdminData]);

  const addVideo: ContentStoreValue['addVideo'] = async (input) => {
    const res = await apiRequest<Video>('/api/videos', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    if (res.data.isPublished !== false) {
      setVideos((prev) => [res.data, ...prev]);
    }
    setAdminVideos((prev) => [res.data, ...prev]);
    return res.data;
  };

  const updateVideo: ContentStoreValue['updateVideo'] = async (id, patch) => {
    const res = await apiRequest<Video>(`/api/videos/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    setAdminVideos((prev) => prev.map((v) => (v.id === res.data.id ? res.data : v)));
    setVideos((prev) => {
      const exists = prev.some((v) => v.id === res.data.id);
      if (res.data.isPublished === false) {
        return prev.filter((v) => v.id !== res.data.id);
      }
      return exists
        ? prev.map((v) => (v.id === res.data.id ? res.data : v))
        : [res.data, ...prev];
    });
    return res.data;
  };

  const deleteVideo = async (id: string) => {
    await apiRequest(`/api/videos/${encodeURIComponent(id)}`, { method: 'DELETE' });
    setVideos((prev) => prev.filter((v) => v.id !== id));
    setAdminVideos((prev) => prev.filter((v) => v.id !== id));
  };

  const toggleFeaturedVideo = async (id: string) => {
    const res = await apiRequest<Video>(`/api/videos/${encodeURIComponent(id)}/featured`, {
      method: 'PATCH',
    });
    setVideos((prev) => prev.map((v) => (v.id === res.data.id ? res.data : v)));
    setAdminVideos((prev) => prev.map((v) => (v.id === res.data.id ? res.data : v)));
  };

  const addCategory: ContentStoreValue['addCategory'] = async (input) => {
    const res = await apiRequest<Category>('/api/categories', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    setCategories((prev) => [...prev, res.data]);
    return res.data;
  };

  const deleteCategory = async (id: string) => {
    await apiRequest(`/api/categories/${encodeURIComponent(id)}`, { method: 'DELETE' });
    setCategories((prev) => prev.filter((c) => c.id !== id));
  };

  const addSeries: ContentStoreValue['addSeries'] = async (input) => {
    const res = await apiRequest<Series>('/api/series', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    setSeries((prev) => [res.data, ...prev]);
    return res.data;
  };

  const updateSeries: ContentStoreValue['updateSeries'] = async (id, patch) => {
    const res = await apiRequest<Series>(`/api/series/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(patch),
    });
    setSeries((prev) => prev.map((s) => (s.id === res.data.id ? res.data : s)));
    return res.data;
  };

  const deleteSeries = async (id: string) => {
    await apiRequest(`/api/series/${encodeURIComponent(id)}`, { method: 'DELETE' });
    setSeries((prev) => prev.filter((s) => s.id !== id));
  };

  const assignSeriesEpisode: ContentStoreValue['assignSeriesEpisode'] = async (
    seriesId,
    videoId,
    episodeNumber
  ) => {
    const res = await apiRequest<Series>(`/api/series/${encodeURIComponent(seriesId)}/episodes`, {
      method: 'POST',
      body: JSON.stringify({ videoId, episodeNumber }),
    });
    setSeries((prev) => prev.map((s) => (s.id === res.data.id ? res.data : s)));
    return res.data;
  };

  const removeSeriesEpisode: ContentStoreValue['removeSeriesEpisode'] = async (
    seriesId,
    videoId
  ) => {
    const res = await apiRequest<Series>(
      `/api/series/${encodeURIComponent(seriesId)}/episodes/${encodeURIComponent(videoId)}`,
      { method: 'DELETE' }
    );
    setSeries((prev) => prev.map((s) => (s.id === res.data.id ? res.data : s)));
    return res.data;
  };

  const addComment: ContentStoreValue['addComment'] = async (input) => {
    const res = await apiRequest<CommunityComment>('/api/comments', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    setComments((prev) => [res.data, ...prev]);
    return res.data;
  };

  const updateCommentStatus = async (id: string, status: CommunityComment['status']) => {
    const res = await apiRequest<CommunityComment>(
      `/api/comments/${encodeURIComponent(id)}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }
    );
    setComments((prev) => prev.map((c) => (c.id === id ? res.data : c)));
  };

  const deleteComment = async (id: string) => {
    await apiRequest(`/api/comments/${encodeURIComponent(id)}`, { method: 'DELETE' });
    setComments((prev) => prev.filter((c) => c.id !== id && c.parentId !== id));
  };

  const likeComment = async (id: string) => {
    const res = await apiRequest<{ likesCount: number; liked: boolean }>(
      `/api/comments/${encodeURIComponent(id)}/like`,
      { method: 'POST' }
    );
    setComments((prev) =>
      prev.map((c) =>
        c.id === id
          ? { ...c, likesCount: res.data.likesCount, viewerHasLiked: res.data.liked }
          : c
      )
    );
  };

  const reportComment = async (id: string, reason = 'Reported by community viewer') => {
    const res = await apiRequest<{ reportsCount: number; status: CommunityComment['status'] }>(
      `/api/comments/${encodeURIComponent(id)}/report`,
      {
        method: 'POST',
        body: JSON.stringify({ reason }),
      }
    );
    setComments((prev) =>
      prev.map((c) =>
        c.id === id
          ? { ...c, reportsCount: res.data.reportsCount, status: res.data.status }
          : c
      )
    );
  };

  const addCommunityPost: ContentStoreValue['addCommunityPost'] = async (input) => {
    const res = await apiRequest<CommunityPost>('/api/community/posts', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    setCommunityPosts((prev) => [res.data, ...prev]);
    return res.data;
  };

  const likeCommunityPost = async (id: string) => {
    const res = await apiRequest<{ likesCount: number; liked: boolean }>(
      `/api/community/posts/${encodeURIComponent(id)}/like`,
      { method: 'POST' }
    );
    setCommunityPosts((prev) =>
      prev.map((p) =>
        p.id === id
          ? { ...p, likesCount: res.data.likesCount, viewerHasLiked: res.data.liked }
          : p
      )
    );
  };

  const updateCommunityPostStatus = async (id: string, status: CommunityPost['status']) => {
    const res = await apiRequest<CommunityPost>(
      `/api/community/posts/${encodeURIComponent(id)}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }
    );
    setCommunityPosts((prev) => prev.map((p) => (p.id === id ? res.data : p)));
  };

  const deleteCommunityPost = async (id: string) => {
    await apiRequest(`/api/community/posts/${encodeURIComponent(id)}`, { method: 'DELETE' });
    setCommunityPosts((prev) => prev.filter((p) => p.id !== id));
  };

  const addContactMessage: ContentStoreValue['addContactMessage'] = async (input) => {
    const res = await apiRequest<ContactSubmission>('/api/contact', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    if (isModerator) {
      setMessages((prev) => [res.data, ...prev]);
    }
    return {
      emailDelivery: String(res.meta?.emailDelivery || res.data.emailDeliveryStatus || 'not_configured'),
      storageMode: String(res.meta?.storageMode || 'preview_memory'),
    };
  };

  const updateMessageStatus = async (
    id: string,
    status: 'unread' | 'read' | 'archived'
  ) => {
    const res = await apiRequest<ContactSubmission>(
      `/api/contact/${encodeURIComponent(id)}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }
    );
    setMessages((prev) => prev.map((m) => (m.id === id ? res.data : m)));
  };

  const deleteContactMessage = async (id: string) => {
    await apiRequest(`/api/contact/${encodeURIComponent(id)}`, { method: 'DELETE' });
    setMessages((prev) => prev.filter((m) => m.id !== id));
  };

  const addNewsletterSubscriber: ContentStoreValue['addNewsletterSubscriber'] = async (
    email,
    language,
    source
  ) => {
    const res = await apiRequest<NewsletterSubscriber>('/api/newsletter/subscribe', {
      method: 'POST',
      body: JSON.stringify({ email, language, source }),
    });
    if (isAdmin && !res.meta?.duplicate) {
      setSubscribers((prev) => [res.data, ...prev]);
    }
    return {
      ok: true,
      duplicate: Boolean(res.meta?.duplicate),
      storageMode: String(res.meta?.storageMode || 'preview_memory'),
    };
  };

  const unsubscribeNewsletter = async (email: string) => {
    await apiRequest('/api/newsletter/unsubscribe', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  };

  const removeSubscriber = async (id: string) => {
    await apiRequest(`/api/newsletter/subscribers/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    setSubscribers((prev) => prev.filter((s) => s.id !== id));
  };

  const syncYouTubeNow = async () => {
    const res = await apiRequest<{
      synced: boolean;
      mode: string;
      syncedCount: number;
      message?: string;
    }>('/api/youtube/sync', { method: 'POST' });
    await refreshCatalog();
    return res.data;
  };

  const setUserBlocked = async (userId: string, blocked: boolean) => {
    const res = await apiRequest<AuthUser>(
      `/api/admin/users/${encodeURIComponent(userId)}/block`,
      {
        method: 'PATCH',
        body: JSON.stringify({ blocked }),
      }
    );
    setAdminUsers((prev) => prev.map((u) => (u.id === userId ? res.data : u)));
  };

  const updateUserRole = async (userId: string, role: RoleName) => {
    const res = await apiRequest<AuthUser>(
      `/api/admin/users/${encodeURIComponent(userId)}/role`,
      {
        method: 'PATCH',
        body: JSON.stringify({ role }),
      }
    );
    setAdminUsers((prev) => prev.map((u) => (u.id === userId ? res.data : u)));
  };

  const updateSiteSettings = async (settings: SiteSettings): Promise<SiteSettings> => {
    const res = await apiRequest<SiteSettings>('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify({ settings }),
    });
    setSiteSettings(res.data);
    setPublicSettings((prev) => ({ ...prev, ...res.data }));
    return res.data;
  };

  return (
    <ContentStoreContext.Provider
      value={{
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
        publicSettings,
        companyProfile,
        services,
        portfolioProjects,
        newsArticles,
        castingOpportunities,
        publicTalents,
        teamMembers,
        clientsPartners,
        dbDiagnostics,
        health,
        loadingCatalog,
        refreshCatalog,
        refreshCorporateCatalog,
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
        addComment,
        updateCommentStatus,
        deleteComment,
        likeComment,
        reportComment,
        addCommunityPost,
        likeCommunityPost,
        updateCommunityPostStatus,
        deleteCommunityPost,
        addContactMessage,
        updateMessageStatus,
        deleteContactMessage,
        addNewsletterSubscriber,
        unsubscribeNewsletter,
        removeSubscriber,
        syncYouTubeNow,
        setUserBlocked,
        updateUserRole,
        updateSiteSettings,
      }}
    >
      {children}
    </ContentStoreContext.Provider>
  );
}

export function useContentStore(): ContentStoreValue {
  const ctx = useContext(ContentStoreContext);
  if (!ctx) {
    throw new Error('useContentStore must be used within a ContentStoreProvider');
  }
  return ctx;
}
