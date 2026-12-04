import { useEffect, useState } from 'react';
import { AlertCircle, ArrowLeft, CheckCircle2, MapPin, Upload } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useContentStore } from '../contexts/ContentStoreContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { interpolate } from '../i18n';
import { apiRequest } from '../services/apiClient';
import type { CastingOpportunity } from '../types';
import { formatPublishDate } from '../utils/formatters';
import { getLocalizedSpecialty } from '../utils/localizedData';

export function CastingOpportunityDetail() {
  const { slug } = useParams<{ slug: string }>();
  const { castingOpportunities } = useContentStore();
  const { t, language } = useLanguage();

  const localMatch = castingOpportunities.find((o) => o.slug === slug || o.id === slug);
  const [opportunity, setOpportunity] = useState<CastingOpportunity | undefined>(localMatch);
  const [loading, setLoading] = useState(!localMatch);

  const [applicantName, setApplicantName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('Kigali, Rwanda');
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [coverNote, setCoverNote] = useState('');
  const [websiteHoneypot, setWebsiteHoneypot] = useState('');
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [portfolioFile, setPortfolioFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<{
    trackingCode: string;
    opportunityTitle: string;
    cvUploaded: boolean;
  } | null>(null);

  useEffect(() => {
    let active = true;
    if (!slug) return;
    if (localMatch) {
      setOpportunity(localMatch);
      setLoading(false);
    } else {
      setLoading(true);
    }
    apiRequest<CastingOpportunity>(`/api/casting/opportunities/${encodeURIComponent(slug)}`, {
      skipAuthRetry: true,
    })
      .then((res) => {
        if (active) setOpportunity(res.data);
      })
      .catch(() => {
        // Keep local match
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug, localMatch]);

  useDocumentMeta(
    opportunity
      ? `${opportunity.title} – ${t.castingOpportunityDetailPage.metaSuffix}`
      : t.castingOpportunityDetailPage.metaFallbackTitle,
    opportunity?.description || t.castingOpportunityDetailPage.metaFallbackDesc
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!opportunity) return;
    setErrorMsg(null);

    if (applicantName.trim().length < 2) {
      setErrorMsg(t.castingOpportunityDetailPage.errName);
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErrorMsg(t.castingOpportunityDetailPage.errEmail);
      return;
    }
    if (phone.trim().length < 6) {
      setErrorMsg(t.castingOpportunityDetailPage.errPhone);
      return;
    }
    if (coverNote.trim().length < 10) {
      setErrorMsg(t.castingOpportunityDetailPage.errCoverNote);
      return;
    }

    const formData = new FormData();
    formData.append('opportunityId', opportunity.id);
    formData.append('applicantName', applicantName.trim());
    formData.append('email', email.trim());
    formData.append('phone', phone.trim());
    formData.append('location', location.trim() || 'Kigali, Rwanda');
    formData.append('coverNote', coverNote.trim());
    if (portfolioUrl.trim()) formData.append('portfolioUrl', portfolioUrl.trim());
    if (websiteHoneypot) formData.append('website', websiteHoneypot);
    if (cvFile) formData.append('cv', cvFile);
    if (portfolioFile) formData.append('portfolioFile', portfolioFile);

    setSubmitting(true);
    try {
      const res = await apiRequest<{
        id: string;
        trackingCode: string;
        opportunityTitle: string;
        cvUploaded: boolean;
      }>('/api/casting/applications', {
        method: 'POST',
        body: formData,
      });
      setReceipt({
        trackingCode: res.data.trackingCode,
        opportunityTitle: res.data.opportunityTitle,
        cvUploaded: res.data.cvUploaded,
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : t.castingOpportunityDetailPage.errSubmit
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-24 text-center text-sm text-[#525252]">
        {t.castingOpportunityDetailPage.loading}
      </div>
    );
  }

  if (!opportunity) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-24 text-center space-y-5">
        <h1 className="font-display text-4xl font-semibold text-[#171717]">
          {t.castingOpportunityDetailPage.notFoundTitle}
        </h1>
        <Link
          to="/casting/opportunities"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-sm bg-[#171717] text-[#F5F3EF] text-xs font-semibold"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t.castingOpportunityDetailPage.allCastingOpps}</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 space-y-10">
      <div className="space-y-4">
        <Link
          to="/casting/opportunities"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#525252] hover:text-[#171717] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{t.castingOpportunityDetailPage.allOpps}</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#525252]">
          <span className="text-[#8C6A2B] font-semibold">
            {getLocalizedSpecialty(opportunity.roleType, language)}
          </span>
          <span aria-hidden="true">·</span>
          <span>{opportunity.category}</span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-[#737373]" />
            {opportunity.location}
          </span>
          {opportunity.deadline && (
            <>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {interpolate(t.castingOpportunityDetailPage.deadlineLabel, {
                  date: formatPublishDate(opportunity.deadline, language),
                })}
              </span>
            </>
          )}
        </div>

        <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#171717] tracking-tight">
          {opportunity.title}
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
        <section className="lg:col-span-5 bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-6 sm:p-8 space-y-6">
          <div className="space-y-2">
            <h2 className="font-display text-2xl font-semibold text-[#171717]">
              {t.castingOpportunityDetailPage.roleBrief}
            </h2>
            <p className="text-sm text-[#292929] leading-relaxed whitespace-pre-line">
              {opportunity.description}
            </p>
          </div>

          <div className="space-y-2 pt-4 border-t border-[#171717]/10">
            <h3 className="editorial-kicker text-[#8C6A2B]">
              {t.castingOpportunityDetailPage.requirements}
            </h3>
            <ul className="space-y-2 text-sm text-[#292929]">
              {opportunity.requirements.map((req) => (
                <li key={req} className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#8C6A2B] shrink-0 mt-0.5" />
                  <span>{req}</span>
                </li>
              ))}
            </ul>
          </div>

          {opportunity.compensationInfo && (
            <div className="pt-4 border-t border-[#171717]/10 text-xs sm:text-sm space-y-1">
              <p className="text-[#8C6A2B] font-semibold">
                {t.castingOpportunityDetailPage.compensation}
              </p>
              <p className="text-[#292929]">{opportunity.compensationInfo}</p>
            </div>
          )}
        </section>

        <section className="lg:col-span-7">
          {opportunity.status !== 'open' ? (
            <div className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-8 space-y-3">
              <h2 className="font-display text-2xl font-semibold text-[#171717]">
                {t.castingOpportunityDetailPage.closedTitle}
              </h2>
              <p className="text-sm text-[#525252]">
                {t.castingOpportunityDetailPage.closedDesc}
              </p>
              <Link
                to="/casting/register"
                className="inline-flex items-center px-4 py-2.5 rounded-sm bg-[#171717] text-[#F5F3EF] text-xs font-semibold"
              >
                {t.castingOpportunityDetailPage.registerTalent}
              </Link>
            </div>
          ) : receipt ? (
            <div className="bg-[#FFFFFF] border border-emerald-700/35 rounded-sm p-8 space-y-4">
              <div className="flex items-center gap-2.5 text-emerald-800">
                <CheckCircle2 className="w-6 h-6 shrink-0" />
                <h2 className="font-display text-2xl font-semibold text-[#171717]">
                  {t.castingOpportunityDetailPage.submittedTitle}
                </h2>
              </div>
              <p className="text-sm text-[#292929] leading-relaxed">
                {t.castingOpportunityDetailPage.submittedDescPrefix}{' '}
                <strong>{receipt.opportunityTitle}</strong>{' '}
                {t.castingOpportunityDetailPage.submittedDescSuffix}
              </p>
              <div className="p-4 rounded-sm bg-[#F5F3EF] border border-[#171717]/15 flex items-center justify-between gap-4">
                <span className="text-xs text-[#525252]">
                  {t.castingOpportunityDetailPage.trackingCode}
                </span>
                <strong className="font-mono text-base text-[#8C6A2B]">
                  {receipt.trackingCode}
                </strong>
              </div>
              {receipt.cvUploaded && (
                <p className="text-xs text-[#525252]">
                  {t.castingOpportunityDetailPage.cvStoredNote}
                </p>
              )}
              <Link
                to="/casting/opportunities"
                className="inline-flex items-center px-4 py-2.5 rounded-sm bg-[#171717] text-xs font-semibold text-[#F5F3EF]"
              >
                {t.castingOpportunityDetailPage.returnOpps}
              </Link>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              noValidate
              className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-6 sm:p-8 space-y-5"
            >
              <h2 className="font-display text-2xl font-semibold text-[#171717]">
                {t.castingOpportunityDetailPage.applyTitle}
              </h2>

              {/* Honeypot field */}
              <div className="sr-only" aria-hidden="true">
                <label htmlFor="opp-website">Website</label>
                <input
                  id="opp-website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={websiteHoneypot}
                  onChange={(e) => setWebsiteHoneypot(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="app-name" className="block text-xs font-semibold text-[#292929] mb-1.5">
                    {t.castingOpportunityDetailPage.fullNameLabel}
                  </label>
                  <input
                    id="app-name"
                    type="text"
                    required
                    value={applicantName}
                    onChange={(e) => setApplicantName(e.target.value)}
                    placeholder="Jean Claude Uwimana"
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-sm bg-[#F5F3EF] border border-[#171717]/20 text-sm text-[#171717]"
                  />
                </div>
                <div>
                  <label htmlFor="app-email" className="block text-xs font-semibold text-[#292929] mb-1.5">
                    {t.castingOpportunityDetailPage.emailLabel}
                  </label>
                  <input
                    id="app-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-sm bg-[#F5F3EF] border border-[#171717]/20 text-sm text-[#171717]"
                  />
                </div>
                <div>
                  <label htmlFor="app-phone" className="block text-xs font-semibold text-[#292929] mb-1.5">
                    {t.castingOpportunityDetailPage.phoneLabel}
                  </label>
                  <input
                    id="app-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+250 788 366 317"
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-sm bg-[#F5F3EF] border border-[#171717]/20 text-sm text-[#171717]"
                  />
                </div>
                <div>
                  <label htmlFor="app-location" className="block text-xs font-semibold text-[#292929] mb-1.5">
                    {t.castingOpportunityDetailPage.locationLabel}
                  </label>
                  <input
                    id="app-location"
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-sm bg-[#F5F3EF] border border-[#171717]/20 text-sm text-[#171717]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="app-portfolio" className="block text-xs font-semibold text-[#292929] mb-1.5">
                  {t.castingOpportunityDetailPage.portfolioUrlLabel}
                </label>
                <input
                  id="app-portfolio"
                  type="url"
                  value={portfolioUrl}
                  onChange={(e) => setPortfolioUrl(e.target.value)}
                  placeholder="https://youtube.com/... or https://vimeo.com/..."
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-sm bg-[#F5F3EF] border border-[#171717]/20 text-sm text-[#171717]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="app-cv" className="block text-xs font-semibold text-[#292929] mb-1.5">
                    {t.castingOpportunityDetailPage.cvLabel}
                  </label>
                  <label
                    htmlFor="app-cv"
                    className="flex items-center gap-2 min-h-[42px] px-3.5 py-2 rounded-sm bg-[#F5F3EF] border border-[#171717]/20 text-xs text-[#292929] cursor-pointer hover:border-[#B08B45]"
                  >
                    <Upload className="w-4 h-4 text-[#8C6A2B] shrink-0" />
                    <span className="truncate">
                      {cvFile ? cvFile.name : t.castingOpportunityDetailPage.chooseCv}
                    </span>
                  </label>
                  <input
                    id="app-cv"
                    type="file"
                    accept=".pdf,.doc,.docx,image/jpeg,image/png,image/webp"
                    onChange={(e) => setCvFile(e.target.files?.[0] || null)}
                    className="sr-only"
                  />
                </div>

                <div>
                  <label htmlFor="app-pfile" className="block text-xs font-semibold text-[#292929] mb-1.5">
                    {t.castingOpportunityDetailPage.portfolioFileLabel}
                  </label>
                  <label
                    htmlFor="app-pfile"
                    className="flex items-center gap-2 min-h-[42px] px-3.5 py-2 rounded-sm bg-[#F5F3EF] border border-[#171717]/20 text-xs text-[#292929] cursor-pointer hover:border-[#B08B45]"
                  >
                    <Upload className="w-4 h-4 text-[#8C6A2B] shrink-0" />
                    <span className="truncate">
                      {portfolioFile
                        ? portfolioFile.name
                        : t.castingOpportunityDetailPage.choosePortfolioFile}
                    </span>
                  </label>
                  <input
                    id="app-pfile"
                    type="file"
                    accept=".pdf,.doc,.docx,image/jpeg,image/png,image/webp"
                    onChange={(e) => setPortfolioFile(e.target.files?.[0] || null)}
                    className="sr-only"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="app-note" className="block text-xs font-semibold text-[#292929] mb-1.5">
                  {t.castingOpportunityDetailPage.coverNoteLabel}
                </label>
                <textarea
                  id="app-note"
                  rows={4}
                  required
                  value={coverNote}
                  onChange={(e) => setCoverNote(e.target.value)}
                  placeholder={t.castingOpportunityDetailPage.coverNotePlaceholder}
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
                {submitting
                  ? t.castingOpportunityDetailPage.submittingBtn
                  : t.castingOpportunityDetailPage.submitBtn}
              </button>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}
