import { env } from '../../config/environment.ts';
import { NotFoundError } from '../../middleware/errorHandler.ts';
import { recordAuditLog } from '../../services/auditService.ts';
import { sendMailIfConfigured } from '../../services/mailerService.ts';
import type { AuthUser, ContactMessageRecord, InquiryType } from '../../types/index.ts';
import { contactRepository } from './contact.repository.ts';

export const contactService = {
  async submitMessage(input: {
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
    website?: string;
  }) {
    const recipient = env.smtp.contactRecipient || env.smtp.user;
    const detailLines = [
      `From: ${input.name} <${input.email}>`,
      input.inquiryType ? `Inquiry Type: ${input.inquiryType}` : null,
      input.organization ? `Organization: ${input.organization}` : null,
      input.phone ? `Phone: ${input.phone}` : null,
      input.serviceSlug ? `Service: ${input.serviceSlug}` : null,
      input.budgetRange ? `Budget Range: ${input.budgetRange}` : null,
      input.timeline ? `Timeline: ${input.timeline}` : null,
    ]
      .filter(Boolean)
      .join('\n');

    const emailDeliveryStatus = recipient
      ? await sendMailIfConfigured({
          to: recipient,
          replyTo: input.email,
          subject: `[ISOKO TV RWANDA LTD] ${input.subject}`,
          text: `${detailLines}\n\n${input.message}`,
        })
      : 'not_configured';

    return contactRepository.create({
      name: input.name,
      email: input.email,
      subject: input.subject,
      message: input.message,
      inquiryType: input.inquiryType,
      phone: input.phone,
      organization: input.organization,
      serviceSlug: input.serviceSlug,
      budgetRange: input.budgetRange,
      timeline: input.timeline,
      emailDeliveryStatus,
    });
  },

  async listMessages(filters: { status?: string; q?: string }) {
    return contactRepository.list(filters);
  },

  async updateMessageStatus(
    id: string,
    status: ContactMessageRecord['status'],
    actor: AuthUser,
    ipAddress?: string
  ) {
    const updated = await contactRepository.updateStatus(id, status);
    if (!updated) throw new NotFoundError('Contact message not found');
    await recordAuditLog({
      actorUserId: actor.id,
      actorEmail: actor.email,
      action: 'CONTACT_UPDATE_STATUS',
      resourceType: 'contact_message',
      resourceId: id,
      metadata: { status },
      ipAddress,
    });
    return updated;
  },

  async deleteMessage(id: string, actor: AuthUser, ipAddress?: string): Promise<void> {
    const removed = await contactRepository.remove(id);
    if (!removed) throw new NotFoundError('Contact message not found');
    await recordAuditLog({
      actorUserId: actor.id,
      actorEmail: actor.email,
      action: 'CONTACT_DELETE',
      resourceType: 'contact_message',
      resourceId: id,
      ipAddress,
    });
  },
};
