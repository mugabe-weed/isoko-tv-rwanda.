import { NotFoundError } from '../../middleware/errorHandler.ts';
import { recordAuditLog } from '../../services/auditService.ts';
import type { AuthUser, CategoryRecord } from '../../types/index.ts';
import { categoriesRepository } from './categories.repository.ts';

export const categoriesService = {
  async listCategories(): Promise<CategoryRecord[]> {
    return categoriesRepository.list();
  },

  async createCategory(
    input: Parameters<typeof categoriesRepository.create>[0],
    actor: AuthUser,
    ipAddress?: string
  ): Promise<CategoryRecord> {
    const created = await categoriesRepository.create(input);
    await recordAuditLog({
      actorUserId: actor.id,
      actorEmail: actor.email,
      action: 'CATEGORY_CREATE',
      resourceType: 'category',
      resourceId: created.id,
      metadata: { slug: created.slug },
      ipAddress,
    });
    return created;
  },

  async updateCategory(
    idOrSlug: string,
    patch: Parameters<typeof categoriesRepository.update>[1],
    actor: AuthUser,
    ipAddress?: string
  ): Promise<CategoryRecord> {
    const updated = await categoriesRepository.update(idOrSlug, patch);
    if (!updated) throw new NotFoundError('Category not found');
    await recordAuditLog({
      actorUserId: actor.id,
      actorEmail: actor.email,
      action: 'CATEGORY_UPDATE',
      resourceType: 'category',
      resourceId: updated.id,
      ipAddress,
    });
    return updated;
  },

  async deleteCategory(idOrSlug: string, actor: AuthUser, ipAddress?: string): Promise<void> {
    const existing = await categoriesRepository.findByIdOrSlug(idOrSlug);
    if (!existing) throw new NotFoundError('Category not found');
    const removed = await categoriesRepository.remove(existing.id);
    if (!removed) throw new NotFoundError('Category not found');
    await recordAuditLog({
      actorUserId: actor.id,
      actorEmail: actor.email,
      action: 'CATEGORY_DELETE',
      resourceType: 'category',
      resourceId: existing.id,
      metadata: { slug: existing.slug },
      ipAddress,
    });
  },
};
