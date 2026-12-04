import { ArrowRight, ExternalLink, Info } from 'lucide-react';
import { Link } from 'react-router-dom';
import { DirectContactLinks } from '../components/ui/DirectContactLinks';
import { MediaFrame } from '../components/ui/MediaFrame';
import { YOUTUBE_CONFIG } from '../config/youtubeConfig';
import { useContentStore } from '../contexts/ContentStoreContext';
import { useLanguage } from '../contexts/LanguageContext';
import { CORPORATE_MEDIA } from '../data/corporateDefaults';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { interpolate } from '../i18n';
import { getStudioContactInfo } from '../utils/contactInfo';
import { getLocalizedHeroStrings, getLocalizedProfileSection } from '../utils/localizedData';

export function About() {
  const { teamMembers, companyProfile, services, publicSettings } = useContentStore();
  const { language, t } = useLanguage();

  useDocumentMeta(t.aboutPage.metaTitle, t.aboutPage.metaDesc);

  const { tagline } = getLocalizedHeroStrings(publicSettings, {
    tagline: t.corpHome.tagline,
    heroHeadline: t.corpHome.heroHeadline,
    heroSubtitle: t.corpHome.heroSubtitle,
  });

  const overviewRaw = companyProfile.find((s) => s.sectionKey === 'overview');
  const visionRaw = companyProfile.find((s) => s.sectionKey === 'vision');
  const missionRaw = companyProfile.find((s) => s.sectionKey === 'mission');
  const overview = overviewRaw ? getLocalizedProfileSection(overviewRaw, language) : undefined;
  const vision = visionRaw ? getLocalizedProfileSection(visionRaw, language) : undefined;
  const mission = missionRaw ? getLocalizedProfileSection(missionRaw, language) : undefined;
  const studioContact = getStudioContactInfo(publicSettings);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 space-y-16">
      {/* Intro Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center pb-14 border-b border-[#171717]/12">
        <div className="lg:col-span-6 space-y-5">
          <p className="editorial-kicker text-[#8C6A2B]">
            {t.aboutPage.kickerPrefix} · {tagline}
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#171717] tracking-tight leading-[1.05] text-balance">
            {t.aboutPage.heroHeadline}
          </h1>
          <p className="text-base text-[#292929] leading-relaxed max-w-prose">
            {overview?.content || t.aboutPage.fallbackOverview}
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              to="/company-profile"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-sm bg-[#171717] hover:bg-[#292929] text-[#F5F3EF] text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <span>{t.aboutPage.readProfile}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/start-project"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-sm bg-[#FFFFFF] hover:bg-[#ECE8E1] border border-[#171717]/20 text-[#171717] text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <span>{t.aboutPage.startProject}</span>
            </Link>
          </div>
        </div>

        <div className="lg:col-span-6 space-y-2.5">
          <div className="aspect-[16/10] rounded-sm overflow-hidden border border-[#171717]/15 bg-[#FFFFFF]">
            <MediaFrame
              src={CORPORATE_MEDIA.studioControl}
              alt={t.aboutPage.figCaption}
              className="w-full h-full object-cover"
            />
          </div>
          <p className="font-serif italic text-xs text-[#525252]">
            {t.aboutPage.figCaption}
          </p>
        </div>
      </div>

      {/* Vision, Mission, Disciplines */}
      <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#171717]/12 bg-[#FFFFFF] border border-[#171717]/12 rounded-sm">
        <article className="p-7 space-y-3">
          <p className="font-mono text-xs text-[#8C6A2B]">01.</p>
          <h2 className="font-display text-2xl font-semibold text-[#171717]">
            {vision?.title || t.aboutPage.fallbackVisionTitle}
          </h2>
          <p className="text-sm text-[#292929] leading-relaxed">
            {vision?.content || t.aboutPage.fallbackVisionContent}
          </p>
        </article>

        <article className="p-7 space-y-3">
          <p className="font-mono text-xs text-[#8C6A2B]">02.</p>
          <h2 className="font-display text-2xl font-semibold text-[#171717]">
            {mission?.title || t.aboutPage.fallbackMissionTitle}
          </h2>
          <p className="text-sm text-[#292929] leading-relaxed">
            {mission?.content || t.aboutPage.fallbackMissionContent}
          </p>
        </article>

        <article className="p-7 space-y-3">
          <p className="font-mono text-xs text-[#8C6A2B]">03.</p>
          <h2 className="font-display text-2xl font-semibold text-[#171717]">
            {t.aboutPage.integratedServicesTitle}
          </h2>
          <p className="text-sm text-[#292929] leading-relaxed">
            {interpolate(t.aboutPage.integratedServicesBody, { count: services.length || 6 })}
          </p>
        </article>
      </div>

      {/* Leadership & Production Team */}
      <section className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-[#171717]/12">
          <div className="space-y-1">
            <p className="editorial-kicker text-[#8C6A2B]">{t.aboutPage.peopleKicker}</p>
            <h2 className="font-display text-3xl font-semibold text-[#171717] tracking-tight">
              {t.aboutPage.peopleHeadline}
            </h2>
          </div>
          <Link to="/casting" className="text-xs font-semibold text-[#171717] hover:text-[#8C6A2B]">
            {t.aboutPage.joinTalent}
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
          {teamMembers.map((member) => (
            <article
              key={member.id}
              className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm overflow-hidden flex flex-col"
            >
              <div className="aspect-[4/3] bg-[#171717]">
                <MediaFrame
                  src={member.photoUrl}
                  alt={member.name}
                  className="w-full h-full object-cover"
                  fallbackTitle={member.name}
                />
              </div>
              <div className="p-6 space-y-2">
                <p className="text-xs font-semibold text-[#8C6A2B]">
                  {member.department}
                  {member.isPlaceholder && ` · ${t.aboutPage.placeholderProfile}`}
                </p>
                <h3 className="font-display text-2xl font-semibold text-[#171717]">
                  {member.name}
                </h3>
                <p className="text-xs font-semibold text-[#525252] uppercase tracking-wider">
                  {member.roleTitle}
                </p>
                <p className="text-xs text-[#292929] leading-relaxed pt-1">{member.bio}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Transparency & Official Channels */}
      <div className="bg-[#FFFFFF] border border-[#B08B45]/45 rounded-sm p-6 sm:p-8 flex items-start gap-4">
        <Info className="w-5 h-5 text-[#8C6A2B] shrink-0 mt-0.5" />
        <div className="space-y-3">
          <p className="text-sm text-[#292929] leading-relaxed">
            {interpolate(t.aboutPage.transparencyNote, { handle: YOUTUBE_CONFIG.channelHandle })}
          </p>
          <div className="flex flex-wrap gap-5 text-xs font-semibold">
            <a
              href={YOUTUBE_CONFIG.channelUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[#8C6A2B] hover:underline"
            >
              <span>YouTube ({YOUTUBE_CONFIG.channelHandle})</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <a
              href={YOUTUBE_CONFIG.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[#171717] hover:underline"
            >
              <span>Instagram</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <a
              href={YOUTUBE_CONFIG.tiktokUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[#171717] hover:underline"
            >
              <span>TikTok</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
          <div className="pt-1">
            <DirectContactLinks
              contact={studioContact}
              tone="light"
              layout="inline"
              showAddress={false}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

