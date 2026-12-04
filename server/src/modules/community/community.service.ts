import { ForbiddenError, NotFoundError } from '../../middleware/errorHandler.ts';
import { recordAuditLog } from '../../services/auditService.ts';
import type { AuthUser, CommunityPostRecord } from '../../types/index.ts';
import { communityRepository } from './community.repository.ts';

export const communityService = {
  async listPosts(options: {
    categorySlug?: string;
    status?: CommunityPostRecord['status'];
    includeAll?: boolean;
    viewerUserId?: string;
    page?: number;
    limit?: number;
  }) {
    return communityRepository.listPosts(options);
  },

  async createPost(
    input: {
      title: string;
      content: string;
      categorySlug: string;
      authorLocation?: string;
    },
    user: AuthUser
  ): Promise<CommunityPostRecord> {
    return communityRepository.create({
      userId: user.id,
      authorName: user.fullName,
      authorLocation: input.authorLocation?.trim() || user.location || 'Rwanda',
      categorySlug: input.categorySlug,
      title: input.title,
      content: input.content,
    });
  },

  async toggleLike(postId: string, user: AuthUser) {
    const res = await communityRepository.toggleLike(postId, user.id);
    if (!res) throw new NotFoundError('Community post not found');
    return res;
  },

  async moderatePost(
    postId: string,
    status: CommunityPostRecord['status'],
    actor: AuthUser,
    ipAddress?: string
  ): Promise<CommunityPostRecord> {
    const updated = await communityRepository.updateStatus(postId, status);
    if (!updated) throw new NotFoundError('Community post not found');

    await recordAuditLog({
      actorUserId: actor.id,
      actorEmail: actor.email,
      action: 'COMMUNITY_POST_MODERATE',
      resourceType: 'community_post',
      resourceId: postId,
      metadata: { status },
      ipAddress,
    });
    return updated;
  },

  async deletePost(postId: string, actor: AuthUser, ipAddress?: string): Promise<void> {
    const existing = await communityRepository.findById(postId);
    if (!existing) throw new NotFoundError('Community post not found');

    const isModerator = actor.roles.some((r) =>
      ['SUPER_ADMIN', 'ADMIN', 'MODERATOR'].includes(r)
    );
    if (!isModerator && existing.userId !== actor.id) {
      throw new ForbiddenError('You can only delete your own community posts');
    }

    await communityRepository.remove(postId);
    await recordAuditLog({
      actorUserId: actor.id,
      actorEmail: actor.email,
      action: 'COMMUNITY_POST_DELETE',
      resourceType: 'community_post',
      resourceId: postId,
      ipAddress,
    });
  },
};
