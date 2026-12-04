import { useState } from 'react';
import { AlertCircle, ArrowLeft, CheckCircle2, Upload } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../contexts/LanguageContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { apiRequest } from '../services/apiClient';
import type { TalentSpecialty } from '../types';
import { getLocalizedSpecialty } from '../utils/localizedData';

const SPECIALTY_OPTIONS: TalentSpecialty[] = [
  'actor',
  'model',
  'photographer',
  'filmmaker',
  'editor',
  'animator',
  'voice_talent',
];

export function TalentRegistration() {
  const { t, language } = useLanguage();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('Kigali, Rwanda');
  const [specialty, setSpecialty] = useState<TalentSpecialty>('actor');
  const [skillsInput, setSkillsInput] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [bio, setBio] = useState('');
  const [websiteHoneypot, setWebsiteHoneypot] = useState('');
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [portfolioFile, setPortfolioFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedResult, setSubmittedResult] = useState<{
    id: string;
    cvUploaded: boolean;
    portfolioFileUploaded: boolean;
  } | null>(null);

  useDocumentMeta(t.talentRegistrationPage.metaTitle, t.talentRegistrationPage.metaDesc);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (fullName.trim().length < 2) {
      setErrorMsg(t.talentRegistrationPage.errName);
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErrorMsg(t.talentRegistrationPage.errEmail);
      return;
    }
    if (phone.trim().length < 6) {
      setErrorMsg(t.talentRegistrationPage.errPhone);
      return;
    }
    if (bio.trim().length < 15) {
      setErrorMsg(t.talentRegistrationPage.errBio);
      return;
    }

    const formData = new FormData();
    formData.append('fullName', fullName.trim());
    formData.append('email', email.trim());
    formData.append('phone', phone.trim());
    formData.append('location', location.trim() || 'Kigali, Rwanda');
    formData.append('specialty', specialty);
    formData.append('bio', bio.trim());
    if (skillsInput.trim()) formData.append('skills', skillsInput.trim());
    if (portfolioUrl.trim()) formData.append('portfolioUrl', portfolioUrl.trim());
    if (websiteHoneypot) formData.append('website', websiteHoneypot);
    if (cvFile) formData.append('cv', cvFile);
    if (portfolioFile) formData.append('portfolioFile', portfolioFile);

    setSubmitting(true);
    try {
      const res = await apiRequest<{
        id: string;
        status: string;
        cvUploaded: boolean;
        portfolioFileUploaded: boolean;
      }>('/api/casting/talents', {
        method: 'POST',
        body: formData,
      });
      setSubmittedResult({
        id: res.data.id,
        cvUploaded: res.data.cvUploaded,
        portfolioFileUploaded: res.data.portfolioFileUploaded,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.talentRegistrationPage.errSubmit);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 space-y-10">
      <div className="space-y-3 border-b border-[#171717]/12 pb-8">
        <Link
          to="/casting"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#525252] hover:text-[#171717] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{t.talentRegistrationPage.backCasting}</span>
        </Link>
        <p className="editorial-kicker text-[#8C6A2B]">{t.talentRegistrationPage.kicker}</p>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#171717] tracking-tight">
          {t.talentRegistrationPage.title}
        </h1>
        <p className="text-sm sm:text-base text-[#292929] leading-relaxed">
          {t.talentRegistrationPage.subtitle}
        </p>
      </div>

      {submittedResult ? (
        <div className="bg-[#FFFFFF] border border-emerald-700/35 rounded-sm p-8 space-y-4">
          <div className="flex items-center gap-2.5 text-emerald-800">
            <CheckCircle2 className="w-6 h-6 shrink-0" />
            <h2 className="font-display text-2xl font-semibold text-[#171717]">
              {t.talentRegistrationPage.receivedTitle}
            </h2>
          </div>
          <p className="text-sm text-[#292929] leading-relaxed">
            {t.talentRegistrationPage.receivedDescPrefix}{' '}
            <strong className="text-[#8C6A2B]">{t.talentRegistrationPage.pendingReview}</strong>
            {t.talentRegistrationPage.receivedDescSuffix}
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              to="/casting/opportunities"
              className="px-4 py-2.5 rounded-sm bg-[#171717] text-[#F5F3EF] text-xs font-semibold"
            >
              {t.talentRegistrationPage.browseCalls}
            </Link>
            <button
              type="button"
              onClick={() => {
                setSubmittedResult(null);
                setFullName('');
                setEmail('');
                setPhone('');
                setBio('');
                setSkillsInput('');
                setPortfolioUrl('');
                setCvFile(null);
                setPortfolioFile(null);
              }}
              className="px-4 py-2.5 rounded-sm bg-[#F5F3EF] hover:bg-[#ECE8E1] border border-[#171717]/20 text-xs font-semibold text-[#171717] cursor-pointer"
            >
              {t.talentRegistrationPage.registerAnother}
            </button>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          noValidate
          className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-6 sm:p-8 space-y-5"
        >
          <div className="sr-only" aria-hidden="true">
            <label htmlFor="tal-website">Website</label>
            <input
              id="tal-website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={websiteHoneypot}
              onChange={(e) => setWebsiteHoneypot(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="tal-name" className="block text-xs font-semibold text-[#292929] mb-1.5">
                {t.talentRegistrationPage.fullNameLabel}
              </label>
              <input
                id="tal-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Aline Mukamana"
                className="w-full min-h-[42px] px-3.5 py-2 rounded-sm bg-[#F5F3EF] border border-[#171717]/20 text-sm text-[#171717]"
              />
            </div>

            <div>
              <label htmlFor="tal-specialty" className="block text-xs font-semibold text-[#292929] mb-1.5">
                {t.talentRegistrationPage.specialtyLabel}
              </label>
              <select
                id="tal-specialty"
                value={specialty}
                onChange={(e) => setSpecialty(e.target.value as TalentSpecialty)}
                className="w-full min-h-[42px] px-3.5 py-2 rounded-sm bg-[#F5F3EF] border border-[#171717]/20 text-sm text-[#171717]"
              >
                {SPECIALTY_OPTIONS.map((sp) => (
                  <option key={sp} value={sp}>
                    {getLocalizedSpecialty(sp, language)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="tal-email" className="block text-xs font-semibold text-[#292929] mb-1.5">
                {t.talentRegistrationPage.emailLabel}
              </label>
              <input
                id="tal-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full min-h-[42px] px-3.5 py-2 rounded-sm bg-[#F5F3EF] border border-[#171717]/20 text-sm text-[#171717]"
              />
            </div>

            <div>
              <label htmlFor="tal-phone" className="block text-xs font-semibold text-[#292929] mb-1.5">
                {t.talentRegistrationPage.phoneLabel}
              </label>
              <input
                id="tal-phone"
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+250 788 366 317"
                className="w-full min-h-[42px] px-3.5 py-2 rounded-sm bg-[#F5F3EF] border border-[#171717]/20 text-sm text-[#171717]"
              />
            </div>

            <div>
              <label htmlFor="tal-location" className="block text-xs font-semibold text-[#292929] mb-1.5">
                {t.talentRegistrationPage.locationLabel}
              </label>
              <input
                id="tal-location"
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full min-h-[42px] px-3.5 py-2 rounded-sm bg-[#F5F3EF] border border-[#171717]/20 text-sm text-[#171717]"
              />
            </div>

            <div>
              <label htmlFor="tal-skills" className="block text-xs font-semibold text-[#292929] mb-1.5">
                {t.talentRegistrationPage.skillsLabel}
              </label>
              <input
                id="tal-skills"
                type="text"
                value={skillsInput}
                onChange={(e) => setSkillsInput(e.target.value)}
                placeholder={t.talentRegistrationPage.skillsPlaceholder}
                className="w-full min-h-[42px] px-3.5 py-2 rounded-sm bg-[#F5F3EF] border border-[#171717]/20 text-sm text-[#171717]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="tal-url" className="block text-xs font-semibold text-[#292929] mb-1.5">
              {t.talentRegistrationPage.portfolioUrlLabel}
            </label>
            <input
              id="tal-url"
              type="url"
              value={portfolioUrl}
              onChange={(e) => setPortfolioUrl(e.target.value)}
              placeholder="https://..."
              className="w-full min-h-[42px] px-3.5 py-2 rounded-sm bg-[#F5F3EF] border border-[#171717]/20 text-sm text-[#171717]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="tal-cv" className="block text-xs font-semibold text-[#292929] mb-1.5">
                {t.talentRegistrationPage.cvLabel}
              </label>
              <label
                htmlFor="tal-cv"
                className="flex items-center gap-2 min-h-[42px] px-3.5 py-2 rounded-sm bg-[#F5F3EF] border border-[#171717]/20 text-xs text-[#292929] cursor-pointer hover:border-[#B08B45]"
              >
                <Upload className="w-4 h-4 text-[#8C6A2B] shrink-0" />
                <span className="truncate">
                  {cvFile ? cvFile.name : t.talentRegistrationPage.attachCv}
                </span>
              </label>
              <input
                id="tal-cv"
                type="file"
                accept=".pdf,.doc,.docx,image/jpeg,image/png,image/webp"
                onChange={(e) => setCvFile(e.target.files?.[0] || null)}
                className="sr-only"
              />
            </div>

            <div>
              <label htmlFor="tal-pfile" className="block text-xs font-semibold text-[#292929] mb-1.5">
                {t.talentRegistrationPage.portfolioFileLabel}
              </label>
              <label
                htmlFor="tal-pfile"
                className="flex items-center gap-2 min-h-[42px] px-3.5 py-2 rounded-sm bg-[#F5F3EF] border border-[#171717]/20 text-xs text-[#292929] cursor-pointer hover:border-[#B08B45]"
              >
                <Upload className="w-4 h-4 text-[#8C6A2B] shrink-0" />
                <span className="truncate">
                  {portfolioFile
                    ? portfolioFile.name
                    : t.talentRegistrationPage.attachPortfolioFile}
                </span>
              </label>
              <input
                id="tal-pfile"
                type="file"
                accept=".pdf,.doc,.docx,image/jpeg,image/png,image/webp"
                onChange={(e) => setPortfolioFile(e.target.files?.[0] || null)}
                className="sr-only"
              />
            </div>
          </div>

          <div>
            <label htmlFor="tal-bio" className="block text-xs font-semibold text-[#292929] mb-1.5">
              {t.talentRegistrationPage.bioLabel}
            </label>
            <textarea
              id="tal-bio"
              rows={4}
              required
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder={t.talentRegistrationPage.bioPlaceholder}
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
              ? t.talentRegistrationPage.submittingBtn
              : t.talentRegistrationPage.submitBtn}
          </button>
        </form>
      )}
    </div>
  );
}
