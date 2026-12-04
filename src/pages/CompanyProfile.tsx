import { ArrowRight, CheckCircle2, Info } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BrandLogo } from '../components/ui/BrandLogo';
import { MediaFrame } from '../components/ui/MediaFrame';
import { useContentStore } from '../contexts/ContentStoreContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import {
  getLocalizedHeroStrings,
  getLocalizedProfileSection,
  getLocalizedService,
} from '../utils/localizedData';

export function CompanyProfile() {
  const { companyProfile, teamMembers, clientsPartners, services, publicSettings } = useContentStore();
  const { language, t } = useLanguage();

  useDocumentMeta(t.companyProfilePage.metaTitle, t.companyProfilePage.metaDesc);

  const { tagline } = getLocalizedHeroStrings(publicSettings, {
    tagline: t.corpHome.tagline,
    heroHeadline: t.corpHome.heroHeadline,
    heroSubtitle: t.corpHome.heroSubtitle,
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 space-y-16">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-8 pb-10 border-b border-[#171717]/12">
        <div className="space-y-4 max-w-3xl">
          <p className="editorial-kicker text-[#8C6A2B]">
            {t.companyProfilePage.dossierKicker} · {publicSettings.brand_name || 'ISOKO TV RWANDA LTD'}
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#171717] tracking-tight text-balance">
            {t.companyProfilePage.title}
          </h1>
          <p className="text-base text-[#292929] leading-relaxed">
            {tagline} — {t.companyProfilePage.subtitleSuffix}
          </p>
        </div>
        <div className="shrink-0">
          <BrandLogo tone="dark" size="lg" />
        </div>
      </header>

      {/* Editable DB-backed Profile Sections */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-7">
        {companyProfile.map((section, idx) => {
          const isPlaceholder = Boolean(section.metadata?.isPlaceholder);
          const localized = getLocalizedProfileSection(section, language);
          const valueItems = localized.valueItems ?? [];

          return (
            <article
              key={section.id}
              className={`bg-[#FFFFFF] border rounded-sm p-7 sm:p-9 space-y-4 ${
                isPlaceholder ? 'border-[#B08B45]/50' : 'border-[#171717]/12'
              } ${section.sectionKey === 'overview' || section.sectionKey === 'approach' ? 'md:col-span-2' : ''}`}
            >
              <div className="flex items-center justify-between gap-2 text-xs text-[#525252]">
                <span className="font-mono text-[#8C6A2B]">0{idx + 1}.</span>
                {isPlaceholder && (
                  <span className="inline-flex items-center gap-1 text-[#8C6A2B] font-medium">
                    <Info className="w-3.5 h-3.5" />
                    <span>{t.companyProfilePage.awaitingData}</span>
                  </span>
                )}
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#171717]">
                {localized.title}
              </h2>
              {localized.subtitle && (
                <p className="text-sm font-medium text-[#525252]">{localized.subtitle}</p>
              )}
              <div className="text-sm text-[#292929] leading-relaxed whitespace-pre-line max-w-prose">
                {localized.content}
              </div>

              {section.sectionKey === 'values' && valueItems.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[#171717]/10">
                  {valueItems.map((val) => (
                    <div key={val.name} className="space-y-1">
                      <p className="text-sm font-semibold text-[#171717] flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#8C6A2B] shrink-0" />
                        <span>{val.name}</span>
                      </p>
                      <p className="text-xs text-[#525252] pl-6">{val.detail}</p>
                    </div>
                  ))}
                </div>
              )}
            </article>
          );
        })}
      </section>

      {/* Service Disciplines Summary */}
      <section className="space-y-6">
        <div className="flex items-end justify-between gap-4 pb-4 border-b border-[#171717]/12">
          <div>
            <p className="editorial-kicker text-[#8C6A2B]">{t.companyProfilePage.serviceScope}</p>
            <h2 className="font-display text-3xl font-semibold text-[#171717]">
              {t.companyProfilePage.coreUnits}
            </h2>
          </div>
          <Link to="/services" className="text-xs font-semibold text-[#171717] hover:text-[#8C6A2B]">
            {t.companyProfilePage.exploreServices}
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {services.map((rawSrv) => {
            const srv = getLocalizedService(rawSrv, language);
            return (
              <Link
                key={srv.id}
                to={`/services/${srv.slug}`}
                className="bg-[#FFFFFF] border border-[#171717]/12 hover:border-[#B08B45] rounded-sm p-6 space-y-2 transition-colors"
              >
                <p className="editorial-kicker text-[#8C6A2B]">{srv.categoryLabel}</p>
                <h3 className="font-display text-xl font-semibold text-[#171717]">{srv.title}</h3>
                <p className="text-xs text-[#292929] line-clamp-2 leading-relaxed">{srv.summary}</p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Leadership Roster */}
      <section className="space-y-6">
        <div className="pb-4 border-b border-[#171717]/12">
          <p className="editorial-kicker text-[#8C6A2B]">{t.companyProfilePage.orgKicker}</p>
          <h2 className="font-display text-3xl font-semibold text-[#171717]">
            {t.companyProfilePage.leadershipLeads}
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
          {teamMembers.map((member) => (
            <div
              key={member.id}
              className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm overflow-hidden"
            >
              <div className="aspect-[4/3] bg-[#171717]">
                <MediaFrame
                  src={member.photoUrl}
                  alt={member.name}
                  className="w-full h-full object-cover"
                  fallbackTitle={member.name}
                />
              </div>
              <div className="p-6 space-y-1.5">
                <p className="text-xs font-semibold text-[#8C6A2B]">
                  {member.department}
                  {member.isPlaceholder && ` · ${t.companyProfilePage.placeholderBadge}`}
                </p>
                <h3 className="font-display text-xl font-semibold text-[#171717]">{member.name}</h3>
                <p className="text-xs font-semibold text-[#525252] uppercase tracking-wider">
                  {member.roleTitle}
                </p>
                <p className="text-xs text-[#292929] leading-relaxed pt-1">{member.bio}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Clients & Partners */}
      <section className="space-y-6">
        <div className="pb-4 border-b border-[#171717]/12">
          <p className="editorial-kicker text-[#8C6A2B]">{t.companyProfilePage.collaborations}</p>
          <h2 className="font-display text-3xl font-semibold text-[#171717]">
            {t.companyProfilePage.clientsPartners}
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#171717]/12 bg-[#FFFFFF] border border-[#171717]/12 rounded-sm">
          {clientsPartners.map((cp) => (
            <div key={cp.id} className="p-6 space-y-2">
              <p className="text-xs font-semibold text-[#8C6A2B]">
                {cp.sector}
                {cp.isPlaceholder && ` · ${t.companyProfilePage.placeholderSlot}`}
              </p>
              <h3 className="font-display text-xl font-semibold text-[#171717]">{cp.name}</h3>
              <p className="text-xs text-[#292929] leading-relaxed">{cp.description}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="bg-[#171717] text-[#F5F3EF] rounded-sm p-8 sm:p-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-display text-2xl sm:text-3xl font-semibold text-white">
            {t.companyProfilePage.partnerCtaTitle}
          </h3>
          <p className="text-sm text-stone-300 mt-1">
            {t.companyProfilePage.partnerCtaDesc}
          </p>
        </div>
        <Link
          to="/start-project"
          className="inline-flex items-center gap-2 px-5 py-3 rounded-sm bg-[#B08B45] hover:bg-[#C29B52] text-[#171717] text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
        >
          <span>{t.companyProfilePage.startProject}</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}

