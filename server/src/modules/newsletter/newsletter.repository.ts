import type { RowDataPacket } from 'mysql2/promise';
import { dbExecute, dbQuery, isDatabaseReady } from '../../config/database.ts';
import { previewStore, type StoredNewsletterRow } from '../../services/previewStore.ts';
import type { Language, NewsletterSubscriberRecord } from '../../types/index.ts';
import { generateId, generateOpaqueToken } from '../../utils/crypto.ts';

interface NewsletterRow extends RowDataPacket {
  id: string;
  email: string;
  language: Language;
  source: 'homepage' | 'footer';
  status: 'subscribed' | 'unsubscribed';
  unsubscribe_token: string;
  consented_at: Date | string;
  unsubscribed_at: Date | string | null;
}

function mapRow(row: NewsletterRow): StoredNewsletterRow {
  return {
    id: row.id,
    email: row.email,
    language: row.language,
    source: row.source,
    status: row.status,
    unsubscribeToken: row.unsubscribe_token,
    consentedAt: new Date(row.consented_at).toISOString(),
    unsubscribedAt: row.unsubscribed_at ? new Date(row.unsubscribed_at).toISOString() : null,
  };
}

export const newsletterRepository = {
  async subscribe(input: {
    email: string;
    language: Language;
    source: 'homepage' | 'footer';
  }): Promise<{ subscriber: NewsletterSubscriberRecord; duplicate: boolean }> {
    const normalized = input.email.trim().toLowerCase();

    if (isDatabaseReady()) {
      const existingRows = await dbQuery<NewsletterRow[]>(
        'SELECT * FROM newsletter_subscribers WHERE email = ? LIMIT 1',
        [normalized]
      );
      if (existingRows[0]) {
        const existing = existingRows[0];
        if (existing.status === 'subscribed') {
          const { unsubscribeToken: _ut, ...safe } = mapRow(existing);
          return { subscriber: safe, duplicate: true };
        }
        await dbExecute(
          `UPDATE newsletter_subscribers
           SET status = 'subscribed', language = ?, source = ?, consented_at = NOW(), unsubscribed_at = NULL
           WHERE id = ?`,
          [input.language, input.source, existing.id]
        );
        const refreshed = await dbQuery<NewsletterRow[]>(
          'SELECT * FROM newsletter_subscribers WHERE id = ? LIMIT 1',
          [existing.id]
        );
        const { unsubscribeToken: _ut, ...safe } = mapRow(refreshed[0]);
        return { subscriber: safe, duplicate: false };
      }

      const id = generateId('sub');
      const token = generateOpaqueToken(24);
      await dbExecute(
        `INSERT INTO newsletter_subscribers (id, email, language, source, status, unsubscribe_token)
         VALUES (?, ?, ?, ?, 'subscribed', ?)`,
        [id, normalized, input.language, input.source, token]
      );
      const rows = await dbQuery<NewsletterRow[]>(
        'SELECT * FROM newsletter_subscribers WHERE id = ? LIMIT 1',
        [id]
      );
      const { unsubscribeToken: _ut, ...safe } = mapRow(rows[0]);
      return { subscriber: safe, duplicate: false };
    }

    const existing = previewStore.newsletterSubscribers.find(
      (s) => s.email.toLowerCase() === normalized
    );
    if (existing) {
      if (existing.status === 'subscribed') {
        const { unsubscribeToken: _ut, ...safe } = existing;
        return { subscriber: safe, duplicate: true };
      }
      existing.status = 'subscribed';
      existing.language = input.language;
      existing.source = input.source;
      existing.consentedAt = new Date().toISOString();
      existing.unsubscribedAt = null;
      const { unsubscribeToken: _ut, ...safe } = existing;
      return { subscriber: safe, duplicate: false };
    }

    const row: StoredNewsletterRow = {
      id: generateId('sub'),
      email: normalized,
      language: input.language,
      source: input.source,
      status: 'subscribed',
      unsubscribeToken: generateOpaqueToken(24),
      consentedAt: new Date().toISOString(),
      unsubscribedAt: null,
    };
    previewStore.newsletterSubscribers.unshift(row);
    const { unsubscribeToken: _ut, ...safe } = row;
    return { subscriber: safe, duplicate: false };
  },

  async unsubscribe(input: { email?: string; token?: string }): Promise<boolean> {
    if (isDatabaseReady()) {
      if (input.token) {
        const res = await dbExecute(
          `UPDATE newsletter_subscribers
           SET status = 'unsubscribed', unsubscribed_at = NOW()
           WHERE unsubscribe_token = ?`,
          [input.token]
        );
        return res.affectedRows > 0;
      }
      if (input.email) {
        const res = await dbExecute(
          `UPDATE newsletter_subscribers
           SET status = 'unsubscribed', unsubscribed_at = NOW()
           WHERE email = ?`,
          [input.email.trim().toLowerCase()]
        );
        return res.affectedRows > 0;
      }
      return false;
    }

    const target = previewStore.newsletterSubscribers.find((s) =>
      input.token
        ? s.unsubscribeToken === input.token
        : input.email
          ? s.email.toLowerCase() === input.email.trim().toLowerCase()
          : false
    );
    if (!target) return false;
    target.status = 'unsubscribed';
    target.unsubscribedAt = new Date().toISOString();
    return true;
  },

  async list(): Promise<NewsletterSubscriberRecord[]> {
    if (isDatabaseReady()) {
      const rows = await dbQuery<NewsletterRow[]>(
        'SELECT * FROM newsletter_subscribers ORDER BY consented_at DESC LIMIT 1000'
      );
      return rows.map((r) => {
        const { unsubscribeToken: _ut, ...safe } = mapRow(r);
        return safe;
      });
    }
    return previewStore.newsletterSubscribers.map(({ unsubscribeToken: _ut, ...safe }) => safe);
  },

  async remove(id: string): Promise<boolean> {
    if (isDatabaseReady()) {
      const res = await dbExecute('DELETE FROM newsletter_subscribers WHERE id = ?', [id]);
      return res.affectedRows > 0;
    }
    const idx = previewStore.newsletterSubscribers.findIndex((s) => s.id === id);
    if (idx === -1) return false;
    previewStore.newsletterSubscribers.splice(idx, 1);
    return true;
  },
};
