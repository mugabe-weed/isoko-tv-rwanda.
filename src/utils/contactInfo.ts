import type { SiteSettings } from '../types';

export const OFFICIAL_PHONE_NUMBER = '+250 788 366 317';
export const OFFICIAL_OFFICE_ADDRESS = 'Kigali, Rwanda';

const PLACEHOLDER_PHONE_PATTERN = /780\s*000\s*000|788\s*000\s*000|\(Placeholder\)/i;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function sanitizePhoneDisplay(raw?: string | null): string {
  const trimmed = (raw ?? '').trim();
  if (!trimmed || PLACEHOLDER_PHONE_PATTERN.test(trimmed)) {
    return OFFICIAL_PHONE_NUMBER;
  }
  return trimmed;
}

export function toTelHref(phoneDisplay: string): string {
  const cleaned = phoneDisplay.replace(/[^\d+]/g, '');
  const normalized = cleaned.startsWith('+') ? cleaned : `+${cleaned}`;
  return `tel:${normalized || '+250788366317'}`;
}

export function toWhatsAppDigits(phoneDisplay: string): string {
  const digits = phoneDisplay.replace(/\D/g, '');
  return digits || '250788366317';
}

export function toWhatsAppHref(phoneDisplay: string): string {
  return `https://wa.me/${toWhatsAppDigits(phoneDisplay)}`;
}

export function getOfficialEmail(raw?: string | null): string | null {
  const trimmed = (raw ?? '').trim();
  if (!trimmed || !EMAIL_PATTERN.test(trimmed)) {
    return null;
  }
  return trimmed;
}

export function toMailtoHref(email: string): string {
  return `mailto:${email}`;
}

export interface StudioContactInfo {
  phone: string;
  telHref: string;
  whatsappDigits: string;
  whatsappHref: string;
  email: string | null;
  mailtoHref: string | null;
  address: string;
}

export function getStudioContactInfo(settings?: SiteSettings | null): StudioContactInfo {
  const phone = sanitizePhoneDisplay(settings?.contact_phone);
  const email = getOfficialEmail(settings?.contact_email);
  const address = (settings?.office_address ?? '').trim() || OFFICIAL_OFFICE_ADDRESS;

  return {
    phone,
    telHref: toTelHref(phone),
    whatsappDigits: toWhatsAppDigits(phone),
    whatsappHref: toWhatsAppHref(phone),
    email,
    mailtoHref: email ? toMailtoHref(email) : null,
    address,
  };
}
