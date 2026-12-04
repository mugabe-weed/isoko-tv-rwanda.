import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { ServiceHireForm } from '../components/forms/ServiceHireForm';
import { DirectContactLinks } from '../components/ui/DirectContactLinks';
import { useContentStore } from '../contexts/ContentStoreContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { interpolate } from '../i18n';
import { trackAnalyticsEvent } from '../services/analyticsService';
import { getStudioContactInfo } from '../utils/contactInfo';
import { getLocalizedService } from '../utils/localizedData';

const CANONICAL_BUDGETS = [
  'Under $1,500',
  '$1,500 – $5,000',
  '$5,000 – $15,000',
  '$15,000+',
  'To be scoped together',
];

const CANONICAL_TIMELINES = [
  'Urgent (within 2 weeks)',
  'Standard (3–6 weeks)',
  'Extended / Multi-month campaign',
  'Flexible / Planning phase',
];

export function StartProject() {
  const { services, addContactMessage, publicSettings } = useContentStore();
  const { language, t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialService = searchParams.get('service') || '';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [organization, setOrganization] = useState('');
  const [serviceSlug, setServiceSlug] = useState(initialService);
  const [budgetRange, setBudgetRange] = useState(CANONICAL_BUDGETS[4]);
  const [timeline, setTimeline] = useState(CANONICAL_TIMELINES[1]);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [websiteHoneypot, setWebsiteHoneypot] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedInfo, setSubmittedInfo] = useState<{
    emailDelivery: string;
    storageMode: string;
  } | null>(null);

  useEffect(() => {
    const paramService = searchParams.get('service') || '';
    setServiceSlug(paramService);
  }, [searchParams]);

  const rawSelectedService = services.find((s) => s.slug === serviceSlug);
  const selectedService = rawSelectedService
    ? getLocalizedService(rawSelectedService, language)
    : undefined;

  useDocumentMeta(
    selectedService
      ? interpolate(t.startProject.metaServiceTitle, { title: selectedService.title })
      : t.startProject.metaTitle,
    t.startProject.metaDesc
  );

  const handleSelectService = (nextSlug: string) => {
    if (nextSlug === '__integrated__' || !nextSlug) {
      setServiceSlug('');
      setSearchParams({});
      return;
    }
    setServiceSlug(nextSlug);
    setSearchParams({ service: nextSlug });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (name.trim().length < 2) {
      setErrorMsg(t.startProject.errName);
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErrorMsg(t.startProject.errEmail);
      return;
    }
    const derivedSubject = subject.trim() || t.startProject.defaultSubject;

    if (message.trim().length < 10) {
      setErrorMsg(t.startProject.errBrief);
      return;
    }

    setSubmitting(true);
    try {
      const result = await addContactMessage({
        name: name.trim(),
        email: email.trim(),
        subject: derivedSubject,
        message: message.trim(),
        inquiryType: 'project',
        phone: phone.trim() || undefined,
        organization: organization.trim() || undefined,
        budgetRange,
        timeline,
        website: websiteHoneypot || undefined,
      });
      void trackAnalyticsEvent({ eventType: 'contact_submit', path: '/start-project' });
      setSubmittedInfo(result);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.startProject.errSubmit);
    } finally {
      setSubmitting(false);
    }
  };

  const studioContact = getStudioContactInfo(publicSettings);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 space-y-10">
      <header className="max-w-3xl space-y-3 border-b border-[#171717]/12 pb-8">
        <p className="editorial-kicker text-[#8C6A2B]">{t.startProject.kicker}</p>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#171717] tracking-tight text-balance">
          {t.startProject.title}
        </h1>
        <p className="text-sm sm:text-base text-[#292929] leading-relaxed">
          {t.startProject.subtitle}
        </p>
      </header>

      {/* Quick Service Selector Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => handleSelectService('')}
          className={`px-3.5 py-2 rounded-sm text-xs font-semibold transition-colors cursor-pointer ${
            !selectedService
              ? 'bg-[#171717] text-[#F5F3EF]'
              : 'bg-[#FFFFFF] border border-[#171717]/15 text-[#292929] hover:border-[#B08B45]'
          }`}
        >
          {t.startProject.integratedTab}
        </button>
        {services.map((rawS) => {
          const s = getLocalizedService(rawS, language);
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => handleSelectService(s.slug)}
              className={`px-3.5 py-2 rounded-sm text-xs font-semibold transition-colors cursor-pointer ${
                selectedService?.slug === s.slug
                  ? 'bg-[#171717] text-[#F5F3EF]'
                  : 'bg-[#FFFFFF] border border-[#171717]/15 text-[#292929] hover:border-[#B08B45]'
              }`}
            >
              {s.title}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        <div className="lg:col-span-8">
          {selectedService ? (
            <ServiceHireForm
              serviceSlug={selectedService.slug}
              serviceTitle={selectedService.title}
              servicesList={services}
              allowServiceSwitch
              onServiceChange={handleSelectService}
            />
          ) : submittedInfo ? (
            <div className="bg-[#FFFFFF] border border-emerald-700/35 rounded-sm p-8 space-y-4">
              <div className="flex items-center gap-2.5 text-emerald-800">
                <CheckCircle2 className="w-6 h-6 shrink-0" />
                <h2 className="font-display text-2xl font-semibold text-[#171717]">
                  {t.startProject.receivedTitle}
                </h2>
              </div>
              <p className="text-sm text-[#292929] leading-relaxed">
                {submittedInfo.emailDelivery === 'sent'
                  ? t.startProject.receivedEmailSent
                  : t.startProject.receivedQueued}
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setSubmittedInfo(null);
                    setMessage('');
                    setSubject('');
                  }}
                  className="px-4 py-2.5 rounded-sm bg-[#F5F3EF] hover:bg-[#ECE8E1] border border-[#171717]/20 text-xs font-semibold text-[#171717] cursor-pointer"
                >
                  {t.startProject.submitAnother}
                </button>
                <Link
                  to="/portfolio"
                  className="px-4 py-2.5 rounded-sm bg-[#171717] text-[#F5F3EF] text-xs font-semibold"
                >
                  {t.startProject.explorePortfolio}
                </Link>
              </div>
            </div>
          ) : (
            <form
              onSubmit={(e) => void handleSubmit(e)}
              noValidate
              className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-6 sm:p-8 space-y-5"
            >
              <div className="space-y-1 border-b border-[#171717]/10 pb-4">
                <p className="editorial-kicker text-[#8C6A2B]">{t.startProject.integratedKicker}</p>
                <h2 className="font-display text-2xl font-semibold text-[#171717]">
                  {t.startProject.customScope}
                </h2>
              </div>

              <div className="sr-only" aria-hidden="true">
                <label htmlFor="proj-website">Website</label>
                <input
                  id="proj-website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={websiteHoneypot}
                  onChange={(e) => setWebsiteHoneypot(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="proj-name" className="block text-xs font-semibold text-[#292929] mb-1.5">
                    {t.startProject.nameLabel}
                  </label>
                  <input
                    id="proj-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={t.startProject.namePlaceholder}
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-sm bg-[#F5F3EF] border border-[#171717]/20 text-sm text-[#171717]"
                  />
                </div>
                <div>
                  <label htmlFor="proj-email" className="block text-xs font-semibold text-[#292929] mb-1.5">
                    {t.startProject.emailLabel}
                  </label>
                  <input
                    id="proj-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={t.startProject.emailPlaceholder}
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-sm bg-[#F5F3EF] border border-[#171717]/20 text-sm text-[#171717]"
                  />
                </div>
                <div>
                  <label htmlFor="proj-org" className="block text-xs font-semibold text-[#292929] mb-1.5">
                    {t.startProject.orgLabel}
                  </label>
                  <input
                    id="proj-org"
                    type="text"
                    value={organization}
                    onChange={(e) => setOrganization(e.target.value)}
                    placeholder={t.startProject.orgPlaceholder}
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-sm bg-[#F5F3EF] border border-[#171717]/20 text-sm text-[#171717]"
                  />
                </div>
                <div>
                  <label htmlFor="proj-phone" className="block text-xs font-semibold text-[#292929] mb-1.5">
                    {t.startProject.phoneLabel}
                  </label>
                  <input
                    id="proj-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder={t.startProject.phonePlaceholder}
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-sm bg-[#F5F3EF] border border-[#171717]/20 text-sm text-[#171717]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="proj-service" className="block text-xs font-semibold text-[#292929] mb-1.5">
                    {t.startProject.primaryServiceLabel}
                  </label>
                  <select
                    id="proj-service"
                    value={serviceSlug}
                    onChange={(e) => handleSelectService(e.target.value)}
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-sm bg-[#F5F3EF] border border-[#171717]/20 text-sm text-[#171717]"
                  >
                    <option value="">{t.startProject.multipleOption}</option>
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

                <div>
                  <label htmlFor="proj-budget" className="block text-xs font-semibold text-[#292929] mb-1.5">
                    {t.startProject.budgetLabel}
                  </label>
                  <select
                    id="proj-budget"
                    value={budgetRange}
                    onChange={(e) => setBudgetRange(e.target.value)}
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-sm bg-[#F5F3EF] border border-[#171717]/20 text-sm text-[#171717]"
                  >
                    {CANONICAL_BUDGETS.map((canonical, idx) => (
                      <option key={canonical} value={canonical}>
                        {t.startProject.budgets[idx] ?? canonical}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="proj-timeline" className="block text-xs font-semibold text-[#292929] mb-1.5">
                    {t.startProject.timelineLabel}
                  </label>
                  <select
                    id="proj-timeline"
                    value={timeline}
                    onChange={(e) => setTimeline(e.target.value)}
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-sm bg-[#F5F3EF] border border-[#171717]/20 text-sm text-[#171717]"
                  >
                    {CANONICAL_TIMELINES.map((canonical, idx) => (
                      <option key={canonical} value={canonical}>
                        {t.startProject.timelines[idx] ?? canonical}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="proj-subject" className="block text-xs font-semibold text-[#292929] mb-1.5">
                  {t.startProject.subjectLabel}
                </label>
                <input
                  id="proj-subject"
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder={t.startProject.subjectPlaceholder}
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-sm bg-[#F5F3EF] border border-[#171717]/20 text-sm text-[#171717]"
                />
              </div>

              <div>
                <label htmlFor="proj-brief" className="block text-xs font-semibold text-[#292929] mb-1.5">
                  {t.startProject.briefLabel}
                </label>
                <textarea
                  id="proj-brief"
                  rows={5}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={t.startProject.briefPlaceholder}
                  className="w-full px-3.5 py-2.5 rounded-sm bg-[#F5F3EF] border border-[#171717]/20 text-sm text-[#171717]"
                />
              </div>

              {errorMsg && (
                <p className="flex items-center gap-2 text-xs text-red-700">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full sm:w-auto min-h-[44px] px-6 py-3 rounded-sm bg-[#171717] hover:bg-[#292929] disabled:opacity-60 text-sm font-semibold text-[#F5F3EF] cursor-pointer"
              >
                {submitting ? t.startProject.submittingBtn : t.startProject.submitBtn}
              </button>
            </form>
          )}
        </div>

        <aside className="lg:col-span-4 space-y-5">
          <div className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-6 space-y-4">
            <h2 className="font-display text-2xl font-semibold text-[#171717]">
              {t.startProject.directDesk}
            </h2>
            <DirectContactLinks contact={studioContact} tone="light" layout="cards" showAddress />
          </div>

          <div className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-6 space-y-2">
            <h3 className="font-display text-xl font-semibold text-[#171717]">
              {t.startProject.generalInquiries}
            </h3>
            <p className="text-xs text-[#525252] leading-relaxed">
              {t.startProject.generalDesc}
            </p>
            <Link
              to="/contact"
              className="inline-block text-xs font-semibold text-[#8C6A2B] hover:underline pt-1"
            >
              {t.startProject.openContact}
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}

