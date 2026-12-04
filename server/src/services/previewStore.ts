import {
  INITIAL_CASTING_OPPORTUNITIES,
  INITIAL_CLIENTS_PARTNERS,
  INITIAL_COMPANY_PROFILE,
  INITIAL_NEWS_ARTICLES,
  INITIAL_PORTFOLIO_PROJECTS,
  INITIAL_SERVICES,
  INITIAL_TALENT_PROFILES,
  INITIAL_TEAM_MEMBERS,
} from '../data/corporateCatalog.ts';
import { INITIAL_CATEGORIES, INITIAL_SERIES, INITIAL_VIDEOS, OFFICIAL_YOUTUBE_CHANNEL } from '../data/officialCatalog.ts';
import type {
  AdminAuditLogRecord,
  AuthUser,
  CastingApplicationRecord,
  CastingOpportunityRecord,
  CategoryRecord,
  ClientPartnerRecord,
  CommentRecord,
  CommunityPostRecord,
  CompanyProfileSectionRecord,
  ContactMessageRecord,
  MediaAssetRecord,
  NewsArticleRecord,
  NewsletterSubscriberRecord,
  PortfolioProjectRecord,
  RoleName,
  SeriesRecord,
  ServiceInquiryRecord,
  ServiceRecord,
  TalentProfileRecord,
  TeamMemberRecord,
  VideoRecord,
} from '../types/index.ts';

export interface StoredPreviewUser extends AuthUser {
  passwordHash: string;
  resetTokenHash?: string | null;
  resetTokenExpiresAt?: number | null;
}

export interface StoredRefreshToken {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: number;
  revokedAt: number | null;
}

export interface StoredNewsletterRow extends NewsletterSubscriberRecord {
  unsubscribeToken: string;
}

export interface StoredAnalyticsEvent {
  id: string;
  eventType:
    | 'page_view'
    | 'video_click'
    | 'watch_visit'
    | 'subscribe_click'
    | 'search_query'
    | 'category_visit'
    | 'contact_submit'
    | 'newsletter_subscribe';
  path: string;
  videoYoutubeId?: string;
  categorySlug?: string;
  searchQuery?: string;
  deviceType: 'Mobile' | 'Desktop' | 'Tablet';
  sessionHash: string;
  referrer?: string;
  createdAt: string;
}

const ROLE_PERMISSIONS_MAP: Record<RoleName, string[]> = {
  SUPER_ADMIN: [
    'videos:write',
    'videos:delete',
    'categories:write',
    'series:write',
    'comments:moderate',
    'contact:manage',
    'newsletter:manage',
    'youtube:sync',
    'settings:manage',
    'users:manage',
  ],
  ADMIN: [
    'videos:write',
    'videos:delete',
    'categories:write',
    'series:write',
    'comments:moderate',
    'contact:manage',
    'newsletter:manage',
    'youtube:sync',
    'settings:manage',
  ],
  EDITOR: ['videos:write', 'categories:write', 'series:write', 'youtube:sync'],
  MODERATOR: ['comments:moderate', 'contact:manage'],
  VIEWER: [],
};

export function permissionsForRoles(roles: RoleName[]): string[] {
  const perms = new Set<string>();
  for (const r of roles) {
    for (const p of ROLE_PERMISSIONS_MAP[r] ?? []) {
      perms.add(p);
    }
  }
  return Array.from(perms);
}

class PreviewMemoryStore {
  users: StoredPreviewUser[] = [];
  refreshTokens: StoredRefreshToken[] = [];
  categories: CategoryRecord[] = structuredClone(INITIAL_CATEGORIES);
  videos: VideoRecord[] = structuredClone(INITIAL_VIDEOS);
  series: SeriesRecord[] = structuredClone(INITIAL_SERIES);
  comments: CommentRecord[] = [];
  commentLikes = new Set<string>(); // `${commentId}:${userId}`
  commentReports = new Set<string>(); // `${commentId}:${userId}`
  communityPosts: CommunityPostRecord[] = [];
  communityPostLikes = new Set<string>();
  contactMessages: ContactMessageRecord[] = [];
  newsletterSubscribers: StoredNewsletterRow[] = [];
  analyticsEvents: StoredAnalyticsEvent[] = [];
  auditLogs: AdminAuditLogRecord[] = [];
  companyProfileSections: CompanyProfileSectionRecord[] = structuredClone(INITIAL_COMPANY_PROFILE);
  services: ServiceRecord[] = structuredClone(INITIAL_SERVICES);
  portfolioProjects: PortfolioProjectRecord[] = structuredClone(INITIAL_PORTFOLIO_PROJECTS);
  newsArticles: NewsArticleRecord[] = structuredClone(INITIAL_NEWS_ARTICLES);
  castingOpportunities: CastingOpportunityRecord[] = structuredClone(INITIAL_CASTING_OPPORTUNITIES);
  talentProfiles: TalentProfileRecord[] = structuredClone(INITIAL_TALENT_PROFILES);
  castingApplications: CastingApplicationRecord[] = [];
  teamMembers: TeamMemberRecord[] = structuredClone(INITIAL_TEAM_MEMBERS);
  clientsPartners: ClientPartnerRecord[] = structuredClone(INITIAL_CLIENTS_PARTNERS);
  mediaAssets: MediaAssetRecord[] = [];
  serviceInquiries: ServiceInquiryRecord[] = [];
  siteSettings: Record<string, string> = {
    channel_handle: OFFICIAL_YOUTUBE_CHANNEL.handle,
    channel_id: OFFICIAL_YOUTUBE_CHANNEL.channelId,
    uploads_playlist_id: OFFICIAL_YOUTUBE_CHANNEL.uploadsPlaylistId,
    brand_name: 'ISOKO TV RWANDA LTD',
    tagline: 'Stories. Creativity. Impact.',
    hero_headline: 'WE CREATE STORIES THAT MATTER.',
    hero_subtitle:
      'Rwandan media production and creative communications studio delivering film, documentary, photography, motion design, branding, and digital media.',
    default_language: 'en',
    contact_email: '',
    contact_phone: '+250 788 366 317',
    office_address: 'Kigali, Rwanda',
    seo_default_title: 'ISOKO TV RWANDA LTD — Stories. Creativity. Impact.',
    seo_default_description:
      'Kigali media production and creative communications company specializing in video production, photography, film & documentary, animation, branding, and digital media.',
    instagram_url: OFFICIAL_YOUTUBE_CHANNEL.instagramUrl,
    tiktok_url: OFFICIAL_YOUTUBE_CHANNEL.tiktokUrl,
  };

  reset(): void {
    this.users = [];
    this.refreshTokens = [];
    this.categories = structuredClone(INITIAL_CATEGORIES);
    this.videos = structuredClone(INITIAL_VIDEOS);
    this.series = structuredClone(INITIAL_SERIES);
    this.comments = [];
    this.commentLikes.clear();
    this.commentReports.clear();
    this.communityPosts = [];
    this.communityPostLikes.clear();
    this.contactMessages = [];
    this.newsletterSubscribers = [];
    this.analyticsEvents = [];
    this.auditLogs = [];
    this.companyProfileSections = structuredClone(INITIAL_COMPANY_PROFILE);
    this.services = structuredClone(INITIAL_SERVICES);
    this.portfolioProjects = structuredClone(INITIAL_PORTFOLIO_PROJECTS);
    this.newsArticles = structuredClone(INITIAL_NEWS_ARTICLES);
    this.castingOpportunities = structuredClone(INITIAL_CASTING_OPPORTUNITIES);
    this.talentProfiles = structuredClone(INITIAL_TALENT_PROFILES);
    this.castingApplications = [];
    this.teamMembers = structuredClone(INITIAL_TEAM_MEMBERS);
    this.clientsPartners = structuredClone(INITIAL_CLIENTS_PARTNERS);
    this.mediaAssets = [];
    this.serviceInquiries = [];
    this.siteSettings = {
      channel_handle: OFFICIAL_YOUTUBE_CHANNEL.handle,
      channel_id: OFFICIAL_YOUTUBE_CHANNEL.channelId,
      uploads_playlist_id: OFFICIAL_YOUTUBE_CHANNEL.uploadsPlaylistId,
      brand_name: 'ISOKO TV RWANDA LTD',
      tagline: 'Stories. Creativity. Impact.',
      hero_headline: 'WE CREATE STORIES THAT MATTER.',
      hero_subtitle:
        'Rwandan media production and creative communications studio delivering film, documentary, photography, motion design, branding, and digital media.',
      default_language: 'en',
      contact_email: '',
      contact_phone: '+250 788 366 317',
      office_address: 'Kigali, Rwanda',
      seo_default_title: 'ISOKO TV RWANDA LTD — Stories. Creativity. Impact.',
      seo_default_description:
        'Kigali media production and creative communications company specializing in video production, photography, film & documentary, animation, branding, and digital media.',
      instagram_url: OFFICIAL_YOUTUBE_CHANNEL.instagramUrl,
      tiktok_url: OFFICIAL_YOUTUBE_CHANNEL.tiktokUrl,
    };
  }
}

export const previewStore = new PreviewMemoryStore();

