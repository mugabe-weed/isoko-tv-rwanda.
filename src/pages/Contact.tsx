import { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Info,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { DirectContactLinks } from '../components/ui/DirectContactLinks';
import { YOUTUBE_CONFIG } from '../config/youtubeConfig';
import { useContentStore } from '../contexts/ContentStoreContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { trackAnalyticsEvent } from '../services/analyticsService';
import type { InquiryType } from '../types';
import { getStudioContactInfo } from '../utils/contactInfo';
import { getLocalizedService } from '../utils/localizedData';

interface FormErrors {
  name?: string;
  organization?: string;
  email?: string;
  phone?: string;
  subject?: string;
  message?: string;
}

export function Contact() {
  const { addContactMessage, health, publicSettings, siteSettings, services } = useContentStore();
  const { language, t } = useLanguage();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [organization, setOrganization] = useState('');
  const [inquiryType, setInquiryType] = useState<InquiryType>('general');
  const [serviceSlug, setServiceSlug] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [websiteHoneypot, setWebsiteHoneypot] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [deliveryInfo, setDeliveryInfo] = useState<{
    emailDelivery: string;
    storageMode: string;
  } | null>(null);

  useDocumentMeta(t.contactPage.metaTitle, t.contactPage.metaDesc);

  const validate = (): FormErrors => {
    const next: FormErrors = {};
    if (name.trim().length < 2) next.name = t.contactPage.errName;
    if (organization.trim().length < 2) {
      next.organization = t.contactPage.errOrg;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = t.contactPage.errEmail;
    const digits = phone.trim().replace(/\D/g, '');
    if (digits.length < 7 || !/^[+\d\s()-]+$/.test(phone.trim())) {
      next.phone = t.contactPage.errPhone;
    }
    if (subject.trim().length < 3) next.subject = t.contactPage.errSubject;
    if (message.trim().length < 10) next.message = t.contactPage.errMessage;
    return next;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validate();
    setErrors(validationErrors);
    setSubmitError(null);
    if (Object.keys(validationErrors).length > 0) return;

    setSubmitting(true);
    try {
      const result = await addContactMessage({
        name: name.trim(),
        email: email.trim(),
        subject: subject.trim(),
        message: message.trim(),
        inquiryType,
        phone: phone.trim(),
        organization: organization.trim(),
        serviceSlug: inquiryType === 'service' && serviceSlug ? serviceSlug : undefined,
        website: websiteHoneypot || undefined,
      });
      void trackAnalyticsEvent({ eventType: 'contact_submit', path: '/contact' });
      setDeliveryInfo(result);
      setName('');
      setEmail('');
      setPhone('');
      setOrganization('');
      setSubject('');
      setMessage('');
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : t.auth.authFailed);
    } finally {
      setSubmitting(false);
    }
  };

  const isMysql = health?.database.connected;
  const studioContact = getStudioContactInfo({ ...publicSettings, ...siteSettings });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10 border-b border-[#171717]/12 pb-8">
        <div className="max-w-2xl space-y-2">
          <p className="editorial-kicker text-[#8C6A2B]">ISOKO TV RWANDA LTD</p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#171717] tracking-tight">
            {t.contactPage.title}
          </h1>
          <p className="text-sm sm:text-base text-[#292929] leading-relaxed">
            {t.contactPage.subtitle}
          </p>
        </div>
        <Link
          to="/start-project"
          className="inline-flex items-center gap-2 px-5 py-3 rounded-sm bg-[#171717] hover:bg-[#292929] text-[#F5F3EF] text-xs font-semibold transition-colors whitespace-nowrap self-start lg:self-auto"
        >
          <span>{t.contactPage.quoteBtn}</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        <div className="lg:col-span-7 space-y-6">
          <div className="p-4 rounded-sm bg-[#FFFFFF] border border-[#B08B45]/45 flex items-start gap-3 text-xs text-[#292929] leading-relaxed">
            <Info className="w-4 h-4 text-[#8C6A2B] shrink-0 mt-0.5" />
            <span>
              {isMysql ? t.fullstack.mysqlConnectedBanner : t.fullstack.previewModeBanner}
            </span>
          </div>

          {deliveryInfo ? (
            <div className="bg-[#FFFFFF] border border-emerald-700/35 rounded-sm p-8 space-y-4">
              <div className="flex items-center gap-2.5 text-emerald-800">
                <CheckCircle2 className="w-6 h-6 shrink-0" />
                <h2 className="font-display text-2xl font-semibold text-[#171717]">
                  {t.contactPage.successTitle}
                </h2>
              </div>
              <p className="text-sm text-[#292929] leading-relaxed">
                {deliveryInfo.emailDelivery === 'sent'
                  ? t.fullstack.contactSavedEmailSent
                  : t.fullstack.contactSavedNoSmtp}
              </p>
              <button
                type="button"
                onClick={() => setDeliveryInfo(null)}
                className="px-4 py-2.5 rounded-sm bg-[#171717] hover:bg-[#292929] text-xs font-semibold text-[#F5F3EF] transition-colors cursor-pointer"
              >
                {t.contactPage.sendAnother}
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              noValidate
              className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-6 sm:p-8 space-y-5"
            >
              <div className="sr-only" aria-hidden="true">
                <label htmlFor="contact-website">Website</label>
                <input
                  id="contact-website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={websiteHoneypot}
                  onChange={(e) => setWebsiteHoneypot(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="contact-type" className="block text-xs font-semibold text-[#292929] mb-1.5">
                    {t.contactPage.inquiryTypeLabel}
                  </label>
                  <select
                    id="contact-type"
                    value={inquiryType}
                    onChange={(e) => setInquiryType(e.target.value as InquiryType)}
                    className="w-full min-h-[44px] px-4 py-2.5 rounded-sm bg-[#F5F3EF] border border-[#171717]/20 text-sm text-[#171717] focus:outline-none focus:border-[#B08B45]"
                  >
                    <option value="general">{t.contactPage.typeGeneral}</option>
                    <option value="service">{t.contactPage.typeService}</option>
                    <option value="partnership">{t.contactPage.typePartnership}</option>
                  </select>
                </div>

                {inquiryType === 'service' && (
                  <div>
                    <label htmlFor="contact-service" className="block text-xs font-semibold text-[#292929] mb-1.5">
                      {t.contactPage.serviceAreaLabel}
                    </label>
                    <select
                      id="contact-service"
                      value={serviceSlug}
                      onChange={(e) => setServiceSlug(e.target.value)}
                      className="w-full min-h-[44px] px-4 py-2.5 rounded-sm bg-[#F5F3EF] border border-[#171717]/20 text-sm text-[#171717] focus:outline-none focus:border-[#B08B45]"
                    >
                      <option value="">{t.contactPage.selectService}</option>
                      {services.map((rawS) => {
                        const s = getLocalizedService(rawS, language);
                        return (
                          <option key={s.id} value={s.slug}>
                            {s.title}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="contact-name" className="block text-xs font-semibold text-[#292929] mb-1.5">
                    {t.contactPage.fullNameLabel} <span className="text-[#8C6A2B]">*</span>
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={t.contactPage.namePlaceholder}
                    className="w-full min-h-[44px] px-4 py-2.5 rounded-sm bg-[#F5F3EF] border border-[#171717]/20 text-sm text-[#171717] placeholder-[#737373] focus:outline-none focus:border-[#B08B45]"
                  />
                  {errors.name && <p className="text-xs text-red-700 mt-1.5">{errors.name}</p>}
                </div>

                <div>
                  <label htmlFor="contact-org" className="block text-xs font-semibold text-[#292929] mb-1.5">
                    {t.contactPage.orgLabel} <span className="text-[#8C6A2B]">*</span>
                  </label>
                  <input
                    id="contact-org"
                    type="text"
                    required
                    value={organization}
                    onChange={(e) => setOrganization(e.target.value)}
                    placeholder={t.contactPage.orgPlaceholder}
                    className="w-full min-h-[44px] px-4 py-2.5 rounded-sm bg-[#F5F3EF] border border-[#171717]/20 text-sm text-[#171717] placeholder-[#737373] focus:outline-none focus:border-[#B08B45]"
                  />
                  {errors.organization && (
                    <p className="text-xs text-red-700 mt-1.5">{errors.organization}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="contact-email" className="block text-xs font-semibold text-[#292929] mb-1.5">
                    {t.contactPage.emailFieldLabel} <span className="text-[#8C6A2B]">*</span>
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={t.contactPage.emailPlaceholder}
                    className="w-full min-h-[44px] px-4 py-2.5 rounded-sm bg-[#F5F3EF] border border-[#171717]/20 text-sm text-[#171717] placeholder-[#737373] focus:outline-none focus:border-[#B08B45]"
                  />
                  {errors.email && <p className="text-xs text-red-700 mt-1.5">{errors.email}</p>}
                </div>

                <div>
                  <label htmlFor="contact-phone" className="block text-xs font-semibold text-[#292929] mb-1.5">
                    {t.contactPage.phoneLabel} <span className="text-[#8C6A2B]">*</span>
                  </label>
                  <input
                    id="contact-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder={t.contactPage.phonePlaceholder}
                    className="w-full min-h-[44px] px-4 py-2.5 rounded-sm bg-[#F5F3EF] border border-[#171717]/20 text-sm text-[#171717] placeholder-[#737373] focus:outline-none focus:border-[#B08B45]"
                  />
                  {errors.phone && <p className="text-xs text-red-700 mt-1.5">{errors.phone}</p>}
                </div>
              </div>

              <div>
                <label htmlFor="contact-subject" className="block text-xs font-semibold text-[#292929] mb-1.5">
                  {t.contactPage.subjectLabel} <span className="text-[#8C6A2B]">*</span>
                </label>
                <input
                  id="contact-subject"
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder={t.contactPage.subjectPlaceholder}
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-sm bg-[#F5F3EF] border border-[#171717]/20 text-sm text-[#171717] placeholder-[#737373] focus:outline-none focus:border-[#B08B45]"
                />
                {errors.subject && <p className="text-xs text-red-700 mt-1.5">{errors.subject}</p>}
              </div>

              <div>
                <label htmlFor="contact-message" className="block text-xs font-semibold text-[#292929] mb-1.5">
                  {t.contactPage.messageLabel} <span className="text-[#8C6A2B]">*</span>
                </label>
                <textarea
                  id="contact-message"
                  rows={5}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={t.contactPage.messagePlaceholder}
                  className="w-full px-4 py-2.5 rounded-sm bg-[#F5F3EF] border border-[#171717]/20 text-sm text-[#171717] placeholder-[#737373] focus:outline-none focus:border-[#B08B45]"
                />
                {errors.message && <p className="text-xs text-red-700 mt-1.5">{errors.message}</p>}
              </div>

              {submitError && (
                <p className="flex items-center gap-2 text-xs text-red-700">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{submitError}</span>
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full sm:w-auto min-h-[44px] px-6 py-3 rounded-sm bg-[#171717] hover:bg-[#292929] disabled:opacity-60 text-[#F5F3EF] text-sm font-semibold transition-colors cursor-pointer"
              >
                {submitting ? t.common.loading : t.contactPage.submitButton}
              </button>
            </form>
          )}
        </div>

        <aside className="lg:col-span-5 space-y-6">
          <div className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-6 sm:p-8 space-y-5">
            <h2 className="font-display text-2xl font-semibold text-[#171717]">
              {t.contactPage.studioOfficeTitle}
            </h2>
            <DirectContactLinks contact={studioContact} tone="light" layout="cards" showAddress />
          </div>

          <div className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-6 sm:p-8 space-y-5">
            <h2 className="font-display text-2xl font-semibold text-[#171717]">
              {t.footer.connect}
            </h2>
            <p className="text-sm text-[#525252] leading-relaxed">{t.aboutPage.presenceBody}</p>
            <ul className="space-y-3 text-sm">
              <li>
                <a
                  href={YOUTUBE_CONFIG.channelUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between p-3.5 rounded-sm bg-[#F5F3EF] border border-[#171717]/12 hover:border-[#B08B45] text-[#171717] transition-colors"
                >
                  <span>YouTube · {YOUTUBE_CONFIG.channelHandle}</span>
                  <ExternalLink className="w-4 h-4 text-[#8C6A2B]" />
                </a>
              </li>
              <li>
                <a
                  href={YOUTUBE_CONFIG.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between p-3.5 rounded-sm bg-[#F5F3EF] border border-[#171717]/12 hover:border-[#B08B45] text-[#171717] transition-colors"
                >
                  <span>Instagram · @isokotvrwanda_official</span>
                  <ExternalLink className="w-4 h-4 text-[#8C6A2B]" />
                </a>
              </li>
              <li>
                <a
                  href={YOUTUBE_CONFIG.tiktokUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between p-3.5 rounded-sm bg-[#F5F3EF] border border-[#171717]/12 hover:border-[#B08B45] text-[#171717] transition-colors"
                >
                  <span>TikTok · @isokotv_rwanda</span>
                  <ExternalLink className="w-4 h-4 text-[#8C6A2B]" />
                </a>
              </li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}

