import type { RowDataPacket } from 'mysql2/promise';
import {
  dbExecute,
  dbQuery,
  getDatabaseStatus,
  getPool,
  isDatabaseReady,
  resolveMysqlSslOptions,
} from '../../config/database.ts';
import { env } from '../../config/environment.ts';
import { BadRequestError, ForbiddenError, NotFoundError } from '../../middleware/errorHandler.ts';
import { listAuditLogs, recordAuditLog } from '../../services/auditService.ts';
import { previewStore } from '../../services/previewStore.ts';
import type { AuthUser, RoleName } from '../../types/index.ts';
import { authRepository } from '../auth/auth.repository.ts';

interface SettingRow extends RowDataPacket {
  setting_key: string;
  setting_value: string;
}

export const adminService = {
  async listUsers() {
    return authRepository.listUsers();
  },

  async setUserBlocked(
    targetUserId: string,
    blocked: boolean,
    actor: AuthUser,
    ipAddress?: string
  ) {
    if (targetUserId === actor.id) {
      throw new ForbiddenError('You cannot block your own account');
    }
    const ok = await authRepository.setUserBlocked(targetUserId, blocked);
    if (!ok) throw new NotFoundError('User not found');

    if (blocked) {
      await authRepository.revokeAllUserRefreshTokens(targetUserId);
    }

    await recordAuditLog({
      actorUserId: actor.id,
      actorEmail: actor.email,
      action: blocked ? 'USER_BLOCK' : 'USER_UNBLOCK',
      resourceType: 'user',
      resourceId: targetUserId,
      ipAddress,
    });
    return authRepository.findById(targetUserId);
  },

  async updateUserRole(
    targetUserId: string,
    role: RoleName,
    actor: AuthUser,
    ipAddress?: string
  ) {
    if (targetUserId === actor.id && role !== 'SUPER_ADMIN') {
      throw new ForbiddenError('Cannot demote your own SUPER_ADMIN account');
    }
    const updated = await authRepository.setUserRole(targetUserId, role);
    if (!updated) throw new NotFoundError('User not found');

    await authRepository.revokeAllUserRefreshTokens(targetUserId);

    await recordAuditLog({
      actorUserId: actor.id,
      actorEmail: actor.email,
      action: 'USER_ROLE_CHANGE',
      resourceType: 'user',
      resourceId: targetUserId,
      metadata: { role },
      ipAddress,
    });
    return updated;
  },

  async getAuditLogs(limit = 50) {
    return listAuditLogs(limit);
  },

  async getSiteSettings(): Promise<Record<string, string>> {
    if (isDatabaseReady()) {
      const rows = await dbQuery<SettingRow[]>(
        'SELECT setting_key, setting_value FROM site_settings'
      );
      const map: Record<string, string> = { ...previewStore.siteSettings };
      for (const r of rows) {
        map[r.setting_key] = r.setting_value;
      }
      return map;
    }
    return { ...previewStore.siteSettings };
  },

  async updateSiteSettings(
    updates: Record<string, string>,
    actor: AuthUser,
    ipAddress?: string
  ): Promise<Record<string, string>> {
    const allowedKeys = new Set([
      'brand_name',
      'tagline',
      'hero_headline',
      'hero_subtitle',
      'default_language',
      'editorial_notice',
      'contact_email',
      'contact_phone',
      'office_address',
      'seo_default_title',
      'seo_default_description',
      'instagram_url',
      'tiktok_url',
    ]);

    const cleanEntries = Object.entries(updates)
      .filter(([k]) => allowedKeys.has(k))
      .map(([k, v]): [string, string] => {
        const trimmed = String(v ?? '').trim();
        if (k === 'contact_email' && trimmed.length > 0) {
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
            throw new BadRequestError('Please enter a valid official company email address.');
          }
        }
        if (k === 'contact_phone' && trimmed.length > 0) {
          const digits = trimmed.replace(/\D/g, '');
          if (digits.length < 7 || digits.length > 15) {
            throw new BadRequestError('Please enter a valid phone number with country code.');
          }
        }
        return [k, trimmed];
      });

    if (isDatabaseReady()) {
      for (const [key, value] of cleanEntries) {
        await dbExecute(
          `INSERT INTO site_settings (setting_key, setting_value, updated_by)
           VALUES (?, ?, ?)
           ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value), updated_by = VALUES(updated_by)`,
          [key, value, actor.id]
        );
      }
    } else {
      for (const [key, value] of cleanEntries) {
        previewStore.siteSettings[key] = value;
      }
    }

    await recordAuditLog({
      actorUserId: actor.id,
      actorEmail: actor.email,
      action: 'SITE_SETTINGS_UPDATE',
      resourceType: 'site_settings',
      resourceId: 'global',
      metadata: { keys: cleanEntries.map(([k]) => k) },
      ipAddress,
    });

    return this.getSiteSettings();
  },

  async getDatabaseDiagnostics() {
    const dbStatus = getDatabaseStatus();
    const sslOpts = resolveMysqlSslOptions({
      ssl: env.mysql.ssl,
      sslCa: env.mysql.sslCa,
      host: env.mysql.host,
    });
    const activePool = getPool();

    if (!isDatabaseReady() || !activePool) {
      return {
        configured: dbStatus.configured,
        connected: false,
        mode: dbStatus.mode,
        tls: {
          configured: Boolean(sslOpts),
          enabled: false,
          authorized: null as boolean | null,
          cipher: null as string | null,
          protocol: null as string | null,
          minVersion: sslOpts?.minVersion ?? null,
          rejectUnauthorized: sslOpts?.rejectUnauthorized ?? null,
        },
        connectionTest: null as number | null,
        currentDatabase: null as string | null,
        tableCount: 0,
        tables: [] as string[],
        migrations: {
          count: 0,
          applied: [] as { version: string; appliedAt: string }[],
        },
        catalogCounts: {
          videos: previewStore.videos.length,
          categories: previewStore.categories.length,
          series: previewStore.series.length,
          users: previewStore.users.length,
          comments: previewStore.comments.length,
          communityPosts: previewStore.communityPosts.length,
        },
      };
    }

    const conn = await activePool.getConnection();
    try {
      const [pingRows] = await conn.query<RowDataPacket[]>('SELECT 1 AS connection_test');
      const [dbRows] = await conn.query<RowDataPacket[]>('SELECT DATABASE() AS current_database');
      const [tableRows] = await conn.query<RowDataPacket[]>('SHOW TABLES');

      const rawStream = (
        conn as unknown as {
          connection?: {
            stream?: {
              authorized?: boolean;
              getCipher?: () => { name?: string; version?: string };
            };
          };
        }
      ).connection?.stream;

      const tlsAuthorized = typeof rawStream?.authorized === 'boolean' ? rawStream.authorized : null;
      const cipherInfo = typeof rawStream?.getCipher === 'function' ? rawStream.getCipher() : undefined;
      const tables = tableRows
        .map((row) => String(Object.values(row)[0] ?? ''))
        .filter(Boolean)
        .sort();

      let appliedMigrations: { version: string; appliedAt: string }[] = [];
      if (tables.includes('schema_migrations')) {
        const [migRows] = await conn.query<RowDataPacket[]>(
          'SELECT version, applied_at FROM schema_migrations ORDER BY version ASC'
        );
        appliedMigrations = migRows.map((m) => ({
          version: String(m.version),
          appliedAt: m.applied_at ? new Date(m.applied_at).toISOString() : '',
        }));
      }

      const [countsRows] = await conn.query<RowDataPacket[]>(
        `SELECT
          (SELECT COUNT(*) FROM videos) AS videos_count,
          (SELECT COUNT(*) FROM categories) AS categories_count,
          (SELECT COUNT(*) FROM series) AS series_count,
          (SELECT COUNT(*) FROM users) AS users_count,
          (SELECT COUNT(*) FROM comments) AS comments_count,
          (SELECT COUNT(*) FROM community_posts) AS community_posts_count`
      );
      const cr = countsRows[0] ?? {};

      return {
        configured: true,
        connected: true,
        mode: 'mysql' as const,
        tls: {
          configured: Boolean(sslOpts),
          enabled: Boolean(cipherInfo?.name || sslOpts),
          authorized: tlsAuthorized,
          cipher: cipherInfo?.name ?? null,
          protocol: cipherInfo?.version ?? null,
          minVersion: sslOpts?.minVersion ?? null,
          rejectUnauthorized: sslOpts?.rejectUnauthorized ?? null,
        },
        connectionTest: Number(pingRows[0]?.connection_test ?? 0),
        currentDatabase: dbRows[0]?.current_database ? String(dbRows[0].current_database) : null,
        tableCount: tables.length,
        tables,
        migrations: {
          count: appliedMigrations.length,
          applied: appliedMigrations,
        },
        catalogCounts: {
          videos: Number(cr.videos_count ?? 0),
          categories: Number(cr.categories_count ?? 0),
          series: Number(cr.series_count ?? 0),
          users: Number(cr.users_count ?? 0),
          comments: Number(cr.comments_count ?? 0),
          communityPosts: Number(cr.community_posts_count ?? 0),
        },
      };
    } finally {
      conn.release();
    }
  },
};
