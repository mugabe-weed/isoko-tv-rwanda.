export type RoleName = 'SUPER_ADMIN' | 'ADMIN' | 'EDITOR' | 'MODERATOR' | 'VIEWER';

export type Language = 'en' | 'rw' | 'fr';

export interface LocalizedText {
  en: string;
  rw: string;
  fr: string;
}

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  location: string;
  roles: RoleName[];
  permissions: string[];
  isActive: boolean;
  isBlocked: boolean;
  createdAt: string;
}

export interface VideoStatistics {
  viewCount: number | null;
  likeCount: number | null;
  commentCount: number | null;
  source: 'youtube_api_v3' | 'unavailable';
}

export interface VideoRecord {
  id: string;
  youtubeId: string;
  youtubeTitle: string;
  editorialTitle?: string;
  title: string;
  youtubeDescription: string;
  editorialDescription?: string;
  description: string;
  publishedAt: string;
  duration: string;
  thumbnailUrl: string;
  categorySlug: string;
  secondaryCategorySlug?: string;
  playlistId?: string;
  playlistTitle?: string;
  isFeatured: boolean;
  isTrending: boolean;
  isPublished: boolean;
  verifiedOfficial: boolean;
  lastSyncedAt?: string | null;
  statistics: VideoStatistics;
}

export interface CategoryRecord {
  id: string;
  slug: string;
  name: LocalizedText;
  description: LocalizedText;
  accentTone: 'red' | 'gold';
  sortOrder: number;
  videoCount?: number;
}

export interface SeriesEpisodeRecord {
  episodeNumber: number;
  videoId: string;
  youtubeId: string;
  title: string;
  publishedAt: string;
  duration: string;
  thumbnailUrl: string;
}

export interface SeriesRecord {
  id: string;
  slug: string;
  youtubePlaylistId: string;
  title: string;
  description: LocalizedText;
  thumbnailUrl: string;
  isOfficialPlaylist: boolean;
  isFeatured: boolean;
  isPublished: boolean;
  categorySlug: string;
  episodes: SeriesEpisodeRecord[];
}

export interface CommentRecord {
  id: string;
  videoId?: string;
  videoTitle?: string;
  parentId?: string | null;
  userId: string;
  categorySlug: string;
  authorName: string;
  authorLocation: string;
  content: string;
  createdAt: string;
  likesCount: number;
  reportsCount: number;
  status: 'approved' | 'pending' | 'flagged' | 'rejected';
  viewerHasLiked?: boolean;
  replies?: CommentRecord[];
}

export interface CommunityPostRecord {
  id: string;
  userId: string;
  authorName: string;
  authorLocation: string;
  categorySlug: string;
  title: string;
  content: string;
  likesCount: number;
  viewerHasLiked?: boolean;
  status: 'approved' | 'pending' | 'flagged' | 'rejected';
  createdAt: string;
}

export type InquiryType = 'general' | 'project' | 'service' | 'partnership';

export interface ContactMessageRecord {
  id: string;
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
  status: 'unread' | 'read' | 'archived';
  emailDeliveryStatus: 'sent' | 'not_configured' | 'failed';
  createdAt: string;
}

export interface NewsletterSubscriberRecord {
  id: string;
  email: string;
  language: Language;
  source: 'homepage' | 'footer';
  status: 'subscribed' | 'unsubscribed';
  consentedAt: string;
  unsubscribedAt?: string | null;
}

export interface AdminAuditLogRecord {
  id: string;
  actorUserId: string | null;
  actorEmail?: string;
  action: string;
  resourceType: string;
  resourceId: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
  createdAt: string;
}

export interface CompanyProfileSectionRecord {
  id: string;
  sectionKey: string;
  title: string;
  subtitle?: string | null;
  content: string;
  metadata?: Record<string, unknown>;
  sortOrder: number;
  isPublished: boolean;
  updatedAt: string;
}

export interface ServiceRecord {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  summary: string;
  description: string;
  deliverables: string[];
  categoryLabel: string;
  heroImageUrl: string;
  iconName: string;
  sortOrder: number;
  isFeatured: boolean;
  isPublished: boolean;
  createdAt: string;
}

export type PortfolioCategorySlug =
  | 'documentary-films'
  | 'corporate-videos'
  | 'institutional-productions'
  | 'television-productions'
  | 'event-coverage'
  | 'photography'
  | 'promotional-campaigns'
  | 'creative-projects';

export interface PortfolioCredit {
  role: string;
  name: string;
}

export interface PortfolioProjectRecord {
  id: string;
  slug: string;
  title: string;
  categorySlug: PortfolioCategorySlug;
  clientName?: string | null;
  summary: string;
  description: string;
  credits: PortfolioCredit[];
  videoUrl?: string | null;
  youtubeId?: string | null;
  coverImageUrl: string;
  gallery: string[];
  productionDate?: string | null;
  location: string;
  isPlaceholder: boolean;
  isFeatured: boolean;
  isPublished: boolean;
  createdAt: string;
}

export interface NewsArticleRecord {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  category: string;
  tags: string[];
  articleType: 'news' | 'behind_the_scenes';
  coverImageUrl: string;
  gallery: string[];
  authorName: string;
  authorRole: string;
  isPlaceholder: boolean;
  isFeatured: boolean;
  status: 'published' | 'draft';
  publishedAt: string;
}

export type CastingRoleType =
  | 'actor'
  | 'model'
  | 'photographer'
  | 'filmmaker'
  | 'voice_talent'
  | 'crew';

export interface CastingOpportunityRecord {
  id: string;
  slug: string;
  title: string;
  roleType: CastingRoleType;
  category: string;
  location: string;
  deadline?: string | null;
  description: string;
  requirements: string[];
  compensationInfo?: string | null;
  isPlaceholder: boolean;
  isFeatured: boolean;
  status: 'open' | 'closed' | 'draft';
  createdAt: string;
}

export type TalentSpecialty =
  | 'actor'
  | 'model'
  | 'photographer'
  | 'filmmaker'
  | 'editor'
  | 'animator'
  | 'voice_talent';

export interface TalentProfileRecord {
  id: string;
  userId?: string | null;
  fullName: string;
  email?: string;
  phone?: string;
  location: string;
  specialty: TalentSpecialty;
  bio: string;
  skills: string[];
  portfolioUrl?: string | null;
  avatarUrl?: string | null;
  cvFilePath?: string | null;
  portfolioFilePath?: string | null;
  status: 'pending' | 'approved' | 'archived';
  isPublicShowcase: boolean;
  isPlaceholder: boolean;
  createdAt: string;
}

export type ApplicationStatus = 'submitted' | 'shortlisted' | 'audition' | 'selected' | 'rejected';

export interface CastingApplicationRecord {
  id: string;
  opportunityId: string;
  opportunityTitle?: string;
  userId?: string | null;
  applicantName: string;
  email: string;
  phone: string;
  location: string;
  coverNote: string;
  portfolioUrl?: string | null;
  cvFilePath?: string | null;
  portfolioFilePath?: string | null;
  trackingCode: string;
  status: ApplicationStatus;
  reviewerNotes?: string | null;
  createdAt: string;
}

export interface TeamMemberRecord {
  id: string;
  name: string;
  roleTitle: string;
  department: string;
  bio: string;
  photoUrl?: string | null;
  sortOrder: number;
  isPlaceholder: boolean;
  isPublished: boolean;
  createdAt: string;
}

export interface ClientPartnerRecord {
  id: string;
  name: string;
  sector: string;
  websiteUrl?: string | null;
  logoUrl?: string | null;
  description: string;
  sortOrder: number;
  isPlaceholder: boolean;
  isPublished: boolean;
  createdAt: string;
}

export interface MediaAssetRecord {
  id: string;
  title: string;
  originalName: string;
  storedName: string;
  mimeType: string;
  sizeBytes: number;
  category: string;
  urlPath: string;
  altText?: string | null;
  uploadedBy?: string | null;
  createdAt: string;
}

export type ServiceInquiryStatus =
  | 'NEW'
  | 'REVIEWING'
  | 'CONTACTED'
  | 'QUOTATION_SENT'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'REJECTED';

export interface ServiceInquiryAttachmentRecord {
  id: string;
  inquiryId: string;
  originalName: string;
  storedName: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
}

export interface ServiceInquiryHistoryRecord {
  id: string;
  inquiryId: string;
  action: string;
  previousStatus?: ServiceInquiryStatus | null;
  newStatus: ServiceInquiryStatus;
  note?: string | null;
  actorUserId?: string | null;
  actorEmail?: string | null;
  createdAt: string;
}

export interface ServiceInquiryRecord {
  id: string;
  referenceCode: string;
  serviceSlug: string;
  serviceTitle: string;
  fullName: string;
  organization?: string | null;
  email: string;
  phone: string;
  projectTitle: string;
  summary: string;
  details: Record<string, unknown>;
  estimatedBudget?: string | null;
  expectedDate?: string | null;
  location?: string | null;
  status: ServiceInquiryStatus;
  internalNotes?: string | null;
  emailDeliveryStatus: 'sent' | 'not_configured' | 'failed';
  customerEmailStatus: 'sent' | 'not_configured' | 'failed';
  submissionFingerprint: string;
  attachments: ServiceInquiryAttachmentRecord[];
  history: ServiceInquiryHistoryRecord[];
  createdAt: string;
  updatedAt: string;
}


