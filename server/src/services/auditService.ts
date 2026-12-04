import type { RowDataPacket } from 'mysql2/promise';
import { dbExecute, dbQuery, isDatabaseReady } from '../config/database.ts';
import { previewStore } from '../services/previewStore.ts';
import type { AdminAuditLogRecord } from '../types/index.ts';
import { generateId } from '../utils/crypto.ts';

interface AuditRow extends RowDataPacket {
  id: string;
  actor_user_id: string | null;
  actor_email: string | null;
  action: string;
  resource_type: string;
  resource_id: string;
  metadata_json: string | Record<string, unknown> | null;
  ip_address: string | null;
  created_at: Date | string;
}

export async function recordAuditLog(params: {
  actorUserId: string | null;
  actorEmail?: string;
  action: string;
  resourceType: string;
  resourceId: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
}): Promise<void> {
  const id = generateId('audit');
  const createdAt = new Date().toISOString();

  if (isDatabaseReady()) {
    await dbExecute(
      `INSERT INTO admin_activity_logs (id, actor_user_id, action, resource_type, resource_id, metadata_json, ip_address)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        params.actorUserId,
        params.action,
        params.resourceType,
        params.resourceId,
        params.metadata ? JSON.stringify(params.metadata) : null,
        params.ipAddress ?? null,
      ]
    );
    return;
  }

  previewStore.auditLogs.unshift({
    id,
    actorUserId: params.actorUserId,
    actorEmail: params.actorEmail,
    action: params.action,
    resourceType: params.resourceType,
    resourceId: params.resourceId,
    metadata: params.metadata,
    ipAddress: params.ipAddress,
    createdAt,
  });
  if (previewStore.auditLogs.length > 500) {
    previewStore.auditLogs.length = 500;
  }
}

export async function listAuditLogs(limit = 50): Promise<AdminAuditLogRecord[]> {
  const safeLimit = Math.min(Math.max(1, Math.trunc(Number(limit) || 50)), 200);
  if (isDatabaseReady()) {
    const rows = await dbQuery<AuditRow[]>(
      `SELECT l.id, l.actor_user_id, u.email AS actor_email, l.action, l.resource_type, l.resource_id, l.metadata_json, l.ip_address, l.created_at
       FROM admin_activity_logs l
       LEFT JOIN users u ON u.id = l.actor_user_id
       ORDER BY l.created_at DESC
       LIMIT ${safeLimit}`
    );
    return rows.map((row) => {
      let metadata: Record<string, unknown> | undefined;
      if (row.metadata_json) {
        metadata =
          typeof row.metadata_json === 'string'
            ? (JSON.parse(row.metadata_json) as Record<string, unknown>)
            : row.metadata_json;
      }
      return {
        id: row.id,
        actorUserId: row.actor_user_id,
        actorEmail: row.actor_email ?? undefined,
        action: row.action,
        resourceType: row.resource_type,
        resourceId: row.resource_id,
        metadata,
        ipAddress: row.ip_address ?? undefined,
        createdAt: new Date(row.created_at).toISOString(),
      };
    });
  }

  return previewStore.auditLogs.slice(0, safeLimit);
}
