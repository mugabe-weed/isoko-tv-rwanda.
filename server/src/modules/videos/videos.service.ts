import { NotFoundError } from '../../middleware/errorHandler.ts';
import { recordAuditLog } from '../../services/auditService.ts';
import type { AuthUser, VideoRecord } from '../../types/index.ts';
import { videosRepository, type VideoFilterOptions } from './videos.repository.ts';

export const videosService = {
  async listVideos(filters: VideoFilterOptions) {
    return videosRepository.list(filters);
  },

  async getVideo(idOrYoutubeId: string, includeUnpublished = false): Promise<VideoRecord> {
    const video = await videosRepository.findByIdOrYoutubeId(idOrYoutubeId);
    if (!video || (!video.isPublished && !includeUnpublished)) {
      throw new NotFoundError('Video not found');
    }
    return video;
  },

  async createVideo(
    input: Parameters<typeof videosRepository.create>[0],
    actor: AuthUser,
    ipAddress?: string
  ): Promise<VideoRecord> {
    const created = await videosRepository.create(input);
    await recordAuditLog({
      actorUserId: actor.id,
      actorEmail: actor.email,
      action: 'VIDEO_CREATE',
      resourceType: 'video',
      resourceId: created.id,
      metadata: { youtubeId: created.youtubeId, title: created.title },
      ipAddress,
    });
    return created;
  },

  async updateVideo(
    idOrYoutubeId: string,
    patch: Parameters<typeof videosRepository.update>[1],
    actor: AuthUser,
    ipAddress?: string
  ): Promise<VideoRecord> {
    const updated = await videosRepository.update(idOrYoutubeId, patch);
    if (!updated) throw new NotFoundError('Video not found');
    await recordAuditLog({
      actorUserId: actor.id,
      actorEmail: actor.email,
      action: 'VIDEO_UPDATE',
      resourceType: 'video',
      resourceId: updated.id,
      metadata: patch as Record<string, unknown>,
      ipAddress,
    });
    return updated;
  },

  async toggleFeatured(idOrYoutubeId: string, actor: AuthUser, ipAddress?: string): Promise<VideoRecord> {
    const existing = await videosRepository.findByIdOrYoutubeId(idOrYoutubeId);
    if (!existing) throw new NotFoundError('Video not found');
    return this.updateVideo(
      existing.id,
      { isFeatured: !existing.isFeatured },
      actor,
      ipAddress
    );
  },

  async deleteVideo(idOrYoutubeId: string, actor: AuthUser, ipAddress?: string): Promise<void> {
    const existing = await videosRepository.findByIdOrYoutubeId(idOrYoutubeId);
    if (!existing) throw new NotFoundError('Video not found');
    const removed = await videosRepository.remove(existing.id);
    if (!removed) throw new NotFoundError('Video not found');
    await recordAuditLog({
      actorUserId: actor.id,
      actorEmail: actor.email,
      action: 'VIDEO_DELETE',
      resourceType: 'video',
      resourceId: existing.id,
      metadata: { youtubeId: existing.youtubeId },
      ipAddress,
    });
  },
};
