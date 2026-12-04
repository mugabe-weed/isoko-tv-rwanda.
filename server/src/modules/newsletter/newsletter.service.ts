import { BadRequestError, NotFoundError } from '../../middleware/errorHandler.ts';
import { recordAuditLog } from '../../services/auditService.ts';
import type { AuthUser, Language } from '../../types/index.ts';
import { toSafeCsvCell } from '../../utils/crypto.ts';
import { newsletterRepository } from './newsletter.repository.ts';

export const newsletterService = {
  async subscribe(input: {
    email: string;
    language: Language;
    source: 'homepage' | 'footer';
  }) {
    return newsletterRepository.subscribe(input);
  },

  async unsubscribe(input: { email?: string; token?: string }) {
    if (!input.email && !input.token) {
      throw new BadRequestError('Provide either email or unsubscribe token');
    }
    const updated = await newsletterRepository.unsubscribe(input);
    if (!updated) throw new NotFoundError('Subscription not found');
    return { unsubscribed: true };
  },

  async listSubscribers() {
    return newsletterRepository.list();
  },

  async exportCsv(actor: AuthUser, ipAddress?: string): Promise<string> {
    const subscribers = await newsletterRepository.list();
    await recordAuditLog({
      actorUserId: actor.id,
      actorEmail: actor.email,
      action: 'NEWSLETTER_EXPORT_CSV',
      resourceType: 'newsletter',
      resourceId: 'all',
      metadata: { count: subscribers.length },
      ipAddress,
    });

    const header = ['id', 'email', 'language', 'source', 'status', 'consentedAt', 'unsubscribedAt']
      .map(toSafeCsvCell)
      .join(',');

    const lines = subscribers.map((s) =>
      [
        s.id,
        s.email,
        s.language,
        s.source,
        s.status,
        s.consentedAt,
        s.unsubscribedAt ?? '',
      ]
        .map(toSafeCsvCell)
        .join(',')
    );

    return [header, ...lines].join('\r\n');
  },

  async removeSubscriber(id: string, actor: AuthUser, ipAddress?: string): Promise<void> {
    const removed = await newsletterRepository.remove(id);
    if (!removed) throw new NotFoundError('Subscriber not found');
    await recordAuditLog({
      actorUserId: actor.id,
      actorEmail: actor.email,
      action: 'NEWSLETTER_DELETE',
      resourceType: 'newsletter',
      resourceId: id,
      ipAddress,
    });
  },
};
