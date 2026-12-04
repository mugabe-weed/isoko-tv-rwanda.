import type { RowDataPacket } from 'mysql2/promise';
import { dbExecute, dbQuery, isDatabaseReady } from '../../config/database.ts';
import { previewStore } from '../../services/previewStore.ts';
import type { CategoryRecord } from '../../types/index.ts';
import { generateId } from '../../utils/crypto.ts';

interface CategoryRow extends RowDataPacket {
  id: string;
  slug: string;
  name_en: string;
  name_rw: string;
  name_fr: string;
  description_en: string;
  description_rw: string;
  description_fr: string;
  accent_tone: 'red' | 'gold';
  sort_order: number;
  video_count?: number;
}

function mapRow(row: CategoryRow): CategoryRecord {
  return {
    id: row.id,
    slug: row.slug,
    name: { en: row.name_en, rw: row.name_rw, fr: row.name_fr },
    description: {
      en: row.description_en,
      rw: row.description_rw,
      fr: row.description_fr,
    },
    accentTone: row.accent_tone,
    sortOrder: Number(row.sort_order),
    videoCount: row.video_count !== undefined ? Number(row.video_count) : undefined,
  };
}

export const categoriesRepository = {
  async list(): Promise<CategoryRecord[]> {
    if (isDatabaseReady()) {
      const rows = await dbQuery<CategoryRow[]>(
        `SELECT c.*,
          (SELECT COUNT(*) FROM videos v
           WHERE v.is_published = 1 AND (v.primary_category_slug = c.slug OR v.secondary_category_slug = c.slug)) AS video_count
         FROM categories c
         ORDER BY c.sort_order ASC, c.name_en ASC`
      );
      return rows.map(mapRow);
    }

    return previewStore.categories
      .slice()
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((cat) => ({
        ...cat,
        videoCount: previewStore.videos.filter(
          (v) =>
            v.isPublished &&
            (v.categorySlug === cat.slug || v.secondaryCategorySlug === cat.slug)
        ).length,
      }));
  },

  async findByIdOrSlug(idOrSlug: string): Promise<CategoryRecord | null> {
    if (isDatabaseReady()) {
      const rows = await dbQuery<CategoryRow[]>(
        'SELECT * FROM categories WHERE id = ? OR slug = ? LIMIT 1',
        [idOrSlug, idOrSlug]
      );
      return rows[0] ? mapRow(rows[0]) : null;
    }
    return (
      previewStore.categories.find((c) => c.id === idOrSlug || c.slug === idOrSlug) ?? null
    );
  },

  async create(input: {
    slug: string;
    name: { en: string; rw: string; fr: string };
    description: { en: string; rw: string; fr: string };
    accentTone?: 'red' | 'gold';
    sortOrder?: number;
  }): Promise<CategoryRecord> {
    const id = generateId('cat');
    const accentTone = input.accentTone || 'gold';
    const sortOrder = input.sortOrder ?? 50;

    if (isDatabaseReady()) {
      await dbExecute(
        `INSERT INTO categories
          (id, slug, name_en, name_rw, name_fr, description_en, description_rw, description_fr, accent_tone, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id,
          input.slug,
          input.name.en,
          input.name.rw,
          input.name.fr,
          input.description.en,
          input.description.rw,
          input.description.fr,
          accentTone,
          sortOrder,
        ]
      );
      const created = await this.findByIdOrSlug(id);
      if (!created) throw new Error('Failed to load created category');
      return created;
    }

    if (previewStore.categories.some((c) => c.slug === input.slug)) {
      const err = new Error('Category slug already exists') as Error & { code?: string };
      err.code = 'ER_DUP_ENTRY';
      throw err;
    }

    const record: CategoryRecord = {
      id,
      slug: input.slug,
      name: input.name,
      description: input.description,
      accentTone,
      sortOrder,
      videoCount: 0,
    };
    previewStore.categories.push(record);
    return record;
  },

  async update(
    idOrSlug: string,
    patch: {
      name?: { en?: string; rw?: string; fr?: string };
      description?: { en?: string; rw?: string; fr?: string };
      accentTone?: 'red' | 'gold';
      sortOrder?: number;
    }
  ): Promise<CategoryRecord | null> {
    const existing = await this.findByIdOrSlug(idOrSlug);
    if (!existing) return null;

    if (isDatabaseReady()) {
      await dbExecute(
        `UPDATE categories SET
          name_en = ?, name_rw = ?, name_fr = ?,
          description_en = ?, description_rw = ?, description_fr = ?,
          accent_tone = ?, sort_order = ?
         WHERE id = ?`,
        [
          patch.name?.en ?? existing.name.en,
          patch.name?.rw ?? existing.name.rw,
          patch.name?.fr ?? existing.name.fr,
          patch.description?.en ?? existing.description.en,
          patch.description?.rw ?? existing.description.rw,
          patch.description?.fr ?? existing.description.fr,
          patch.accentTone ?? existing.accentTone,
          patch.sortOrder ?? existing.sortOrder,
          existing.id,
        ]
      );
      return this.findByIdOrSlug(existing.id);
    }

    if (patch.name) {
      existing.name = { ...existing.name, ...patch.name };
    }
    if (patch.description) {
      existing.description = { ...existing.description, ...patch.description };
    }
    if (patch.accentTone) existing.accentTone = patch.accentTone;
    if (patch.sortOrder !== undefined) existing.sortOrder = patch.sortOrder;
    return existing;
  },

  async remove(idOrSlug: string): Promise<boolean> {
    const existing = await this.findByIdOrSlug(idOrSlug);
    if (!existing) return false;

    if (isDatabaseReady()) {
      const res = await dbExecute('DELETE FROM categories WHERE id = ?', [existing.id]);
      return res.affectedRows > 0;
    }

    const idx = previewStore.categories.findIndex((c) => c.id === existing.id);
    if (idx === -1) return false;
    previewStore.categories.splice(idx, 1);
    return true;
  },
};
