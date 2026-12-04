import { NotFoundError } from '../../middleware/errorHandler.ts';
import { recordAuditLog } from '../../services/auditService.ts';
import type { AuthUser, SeriesRecord } from '../../types/index.ts';
import { seriesRepository } from './series.repository.ts';

export const seriesService = {
  async listSeries(includeUnpublished = false): Promise<SeriesRecord[]> {
    return seriesRepository.list(includeUnpublished);
  },

  async getSeries(idOrSlug: string, includeUnpublished = false): Promise<SeriesRecord> {
    const found = await seriesRepository.findByIdOrSlug(idOrSlug);
    if (!found || (!found.isPublished && !includeUnpublished)) {
      throw new NotFoundError('Series not found');
    }
    return found;
  },

  async createSeries(
    input: Parameters<typeof seriesRepository.create>[0],
    actor: AuthUser,
    ipAddress?: string
  ): Promise<SeriesRecord> {
    const created = await seriesRepository.create(input);
    await recordAuditLog({
      actorUserId: actor.id,
      actorEmail: actor.email,
      action: 'SERIES_CREATE',
      resourceType: 'series',
      resourceId: created.id,
      metadata: { title: created.title, youtubePlaylistId: created.youtubePlaylistId },
      ipAddress,
    });
    return created;
  },

  async updateSeries(
    idOrSlug: string,
    patch: Parameters<typeof seriesRepository.update>[1],
    actor: AuthUser,
    ipAddress?: string
  ): Promise<SeriesRecord> {
    const updated = await seriesRepository.update(idOrSlug, patch);
    if (!updated) throw new NotFoundError('Series not found');
    await recordAuditLog({
      actorUserId: actor.id,
      actorEmail: actor.email,
      action: 'SERIES_UPDATE',
      resourceType: 'series',
      resourceId: updated.id,
      ipAddress,
    });
    return updated;
  },

  async deleteSeries(idOrSlug: string, actor: AuthUser, ipAddress?: string): Promise<void> {
    const existing = await seriesRepository.findByIdOrSlug(idOrSlug);
    if (!existing) throw new NotFoundError('Series not found');
    await seriesRepository.remove(existing.id);
    await recordAuditLog({
      actorUserId: actor.id,
      actorEmail: actor.email,
      action: 'SERIES_DELETE',
      resourceType: 'series',
      resourceId: existing.id,
      ipAddress,
    });
  },

  async addEpisode(
    seriesId: string,
    videoId: string,
    episodeNumber: number,
    actor: AuthUser,
    ipAddress?: string
  ): Promise<SeriesRecord> {
    const updated = await seriesRepository.addEpisode(seriesId, videoId, episodeNumber);
    if (!updated) throw new NotFoundError('Series or video not found');
    await recordAuditLog({
      actorUserId: actor.id,
      actorEmail: actor.email,
      action: 'SERIES_ADD_EPISODE',
      resourceType: 'series',
      resourceId: updated.id,
      metadata: { videoId, episodeNumber },
      ipAddress,
    });
    return updated;
  },

  async removeEpisode(
    seriesId: string,
    videoId: string,
    actor: AuthUser,
    ipAddress?: string
  ): Promise<SeriesRecord> {
    const updated = await seriesRepository.removeEpisode(seriesId, videoId);
    if (!updated) throw new NotFoundError('Series not found');
    await recordAuditLog({
      actorUserId: actor.id,
      actorEmail: actor.email,
      action: 'SERIES_REMOVE_EPISODE',
      resourceType: 'series',
      resourceId: updated.id,
      metadata: { videoId },
      ipAddress,
    });
    return updated;
  },
};
