import type { RowDataPacket } from 'mysql2/promise';
import { dbExecute, dbQuery, isDatabaseReady, withTransaction } from '../../config/database.ts';
import { previewStore } from '../../services/previewStore.ts';
import type { ContactMessageRecord, InquiryType } from '../../types/index.ts';
import { generateId } from '../../utils/crypto.ts';

interface ContactRow extends RowDataPacket {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: 'unread' | 'read' | 'archived';
  email_delivery_status: 'sent' | 'not_configured' | 'failed';
  created_at: Date | string;
  inquiry_type?: InquiryType | null;
  phone?: string | null;
  organization?: string | null;
  service_slug?: string | null;
  budget_range?: string | null;
  timeline?: string | null;
}

function mapRow(row: ContactRow): ContactMessageRecord {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    subject: row.subject,
    message: row.message,
    inquiryType: row.inquiry_type ?? 'general',
    phone: row.phone ?? undefined,
    organization: row.organization ?? undefined,
    serviceSlug: row.service_slug ?? undefined,
    budgetRange: row.budget_range ?? undefined,
    timeline: row.timeline ?? undefined,
    status: row.status,
    emailDeliveryStatus: row.email_delivery_status,
    createdAt: new Date(row.created_at).toISOString(),
  };
}

export const contactRepository = {
  async create(input: {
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
    emailDeliveryStatus: 'sent' | 'not_configured' | 'failed';
  }): Promise<ContactMessageRecord> {
    const id = generateId('msg');
    const createdAt = new Date().toISOString();
    const inquiryType: InquiryType = input.inquiryType ?? 'general';

    if (isDatabaseReady()) {
      await withTransaction(async (conn) => {
        await conn.execute(
          `INSERT INTO contact_messages (id, name, email, subject, message, status, email_delivery_status)
           VALUES (?, ?, ?, ?, ?, 'unread', ?)`,
          [id, input.name, input.email, input.subject, input.message, input.emailDeliveryStatus]
        );
        await conn.execute(
          `INSERT INTO contact_message_details
            (message_id, inquiry_type, phone, organization, service_slug, budget_range, timeline)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            id,
            inquiryType,
            input.phone || null,
            input.organization || null,
            input.serviceSlug || null,
            input.budgetRange || null,
            input.timeline || null,
          ]
        );
      });
      const rows = await dbQuery<ContactRow[]>(
        `SELECT cm.*, cmd.inquiry_type, cmd.phone, cmd.organization, cmd.service_slug, cmd.budget_range, cmd.timeline
         FROM contact_messages cm
         LEFT JOIN contact_message_details cmd ON cmd.message_id = cm.id
         WHERE cm.id = ? LIMIT 1`,
        [id]
      );
      return mapRow(rows[0]);
    }

    const record: ContactMessageRecord = {
      id,
      name: input.name,
      email: input.email,
      subject: input.subject,
      message: input.message,
      inquiryType,
      phone: input.phone || undefined,
      organization: input.organization || undefined,
      serviceSlug: input.serviceSlug || undefined,
      budgetRange: input.budgetRange || undefined,
      timeline: input.timeline || undefined,
      status: 'unread',
      emailDeliveryStatus: input.emailDeliveryStatus,
      createdAt,
    };
    previewStore.contactMessages.unshift(record);
    return record;
  },

  async list(filters: { status?: string; q?: string } = {}): Promise<ContactMessageRecord[]> {
    let items: ContactMessageRecord[];

    if (isDatabaseReady()) {
      const rows = await dbQuery<ContactRow[]>(
        `SELECT cm.*, cmd.inquiry_type, cmd.phone, cmd.organization, cmd.service_slug, cmd.budget_range, cmd.timeline
         FROM contact_messages cm
         LEFT JOIN contact_message_details cmd ON cmd.message_id = cm.id
         ORDER BY cm.created_at DESC LIMIT 300`
      );
      items = rows.map(mapRow);
    } else {
      items = [...previewStore.contactMessages];
    }

    if (filters.status && filters.status !== 'all') {
      items = items.filter((m) => m.status === filters.status);
    }
    if (filters.q) {
      const q = filters.q.trim().toLowerCase();
      items = items.filter(
        (m) =>
          m.name.toLowerCase().includes(q) ||
          m.email.toLowerCase().includes(q) ||
          m.subject.toLowerCase().includes(q) ||
          m.message.toLowerCase().includes(q) ||
          (m.organization?.toLowerCase().includes(q) ?? false)
      );
    }
    return items;
  },

  async updateStatus(
    id: string,
    status: ContactMessageRecord['status']
  ): Promise<ContactMessageRecord | null> {
    if (isDatabaseReady()) {
      const res = await dbExecute('UPDATE contact_messages SET status = ? WHERE id = ?', [
        status,
        id,
      ]);
      if (res.affectedRows === 0) return null;
      const rows = await dbQuery<ContactRow[]>(
        `SELECT cm.*, cmd.inquiry_type, cmd.phone, cmd.organization, cmd.service_slug, cmd.budget_range, cmd.timeline
         FROM contact_messages cm
         LEFT JOIN contact_message_details cmd ON cmd.message_id = cm.id
         WHERE cm.id = ? LIMIT 1`,
        [id]
      );
      return rows[0] ? mapRow(rows[0]) : null;
    }

    const found = previewStore.contactMessages.find((m) => m.id === id);
    if (!found) return null;
    found.status = status;
    return found;
  },

  async remove(id: string): Promise<boolean> {
    if (isDatabaseReady()) {
      const res = await dbExecute('DELETE FROM contact_messages WHERE id = ?', [id]);
      return res.affectedRows > 0;
    }
    const idx = previewStore.contactMessages.findIndex((m) => m.id === id);
    if (idx === -1) return false;
    previewStore.contactMessages.splice(idx, 1);
    return true;
  },
};
