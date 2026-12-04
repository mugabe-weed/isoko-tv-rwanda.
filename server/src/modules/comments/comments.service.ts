import { ForbiddenError, NotFoundError } from '../../middleware/errorHandler.ts';
import { recordAuditLog } from '../../services/auditService.ts';
import type { AuthUser, CommentRecord } from '../../types/index.ts';
import { commentsRepository } from './comments.repository.ts';

export const commentsService = {
  async listComments(options: {
    videoId?: string;
    categorySlug?: string;
    includeAll?: boolean;
    viewerUserId?: string;
    page?: number;
    limit?: number;
  }) {
    return commentsRepository.list(options);
  },

  async createComment(
    input: {
      videoId?: string;
      parentId?: string;
      categorySlug: string;
      authorLocation?: string;
      content: string;
    },
    user: AuthUser
  ): Promise<CommentRecord> {
    if (input.parentId) {
      const parent = await commentsRepository.findById(input.parentId);
      if (!parent) throw new NotFoundError('Parent comment not found');
    }

    return commentsRepository.create({
      userId: user.id,
      authorName: user.fullName,
      authorLocation: input.authorLocation?.trim() || user.location || 'Rwanda',
      categorySlug: input.categorySlug,
      content: input.content,
      videoId: input.videoId,
      parentId: input.parentId,
    });
  },

  async toggleLike(commentId: string, user: AuthUser) {
    const res = await commentsRepository.toggleLike(commentId, user.id);
    if (!res) throw new NotFoundError('Comment not found');
    return res;
  },

  async reportComment(commentId: string, reason: string, user: AuthUser) {
    const res = await commentsRepository.report(commentId, user.id, reason);
    if (!res) throw new NotFoundError('Comment not found');
    return res;
  },

  async moderateComment(
    commentId: string,
    status: CommentRecord['status'],
    actor: AuthUser,
    ipAddress?: string
  ): Promise<CommentRecord> {
    const updated = await commentsRepository.updateStatus(commentId, status);
    if (!updated) throw new NotFoundError('Comment not found');

    await recordAuditLog({
      actorUserId: actor.id,
      actorEmail: actor.email,
      action: 'COMMENT_MODERATE',
      resourceType: 'comment',
      resourceId: commentId,
      metadata: { status },
      ipAddress,
    });
    return updated;
  },

  async deleteComment(commentId: string, actor: AuthUser, ipAddress?: string): Promise<void> {
    const existing = await commentsRepository.findById(commentId);
    if (!existing) throw new NotFoundError('Comment not found');

    const isModerator = actor.roles.some((r) =>
      ['SUPER_ADMIN', 'ADMIN', 'MODERATOR'].includes(r)
    );
    if (!isModerator && existing.userId !== actor.id) {
      throw new ForbiddenError('You can only delete your own comments');
    }

    await commentsRepository.remove(commentId);
    await recordAuditLog({
      actorUserId: actor.id,
      actorEmail: actor.email,
      action: 'COMMENT_DELETE',
      resourceType: 'comment',
      resourceId: commentId,
      ipAddress,
    });
  },
};
