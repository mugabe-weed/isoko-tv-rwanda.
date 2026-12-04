import { useMemo, useState } from 'react';
import { ArrowRight, ExternalLink, MapPin, UserPlus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { MediaFrame } from '../components/ui/MediaFrame';
import { useContentStore } from '../contexts/ContentStoreContext';
import { useLanguage } from '../contexts/LanguageContext';
import { CORPORATE_MEDIA } from '../data/corporateDefaults';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { getLocalizedSpecialty } from '../utils/localizedData';

const TALENT_SPECIALTIES = [
  'all',
  'actor',
  'model',
  'photographer',
  'filmmaker',
  'editor',
  'animator',
  'voice_talent',
] as const;

export function Casting() {
  const { castingOpportunities, publicTalents } = useContentStore();
  const { t, language } = useLanguage();
  const [specialty, setSpecialty] = useState<string>('all');

  useDocumentMeta(t.castingPage.metaTitle, t.castingPage.metaDesc);

  const openCalls = useMemo(
    () => castingOpportunities.filter((o) => o.status === 'open').slice(0, 4),
    [castingOpportunities]
  );

  const filteredTalents = useMemo(
    () => publicTalents.filter((talent) => specialty === 'all' || talent.specialty === specialty),
    [publicTalents, specialty]
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 space-y-16">
      {/* Hero Banner */}
      <header className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center border-b border-[#171717]/12 pb-14">
        <div className="lg:col-span-7 space-y-5">
          <p className="editorial-kicker text-[#8C6A2B]">{t.castingPage.kicker}</p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#171717] tracking-tight text-balance">
            {t.castingPage.headline}
          </h1>
          <p className="text-sm sm:text-base text-[#292929] leading-relaxed max-w-2xl">
            {t.castingPage.subtitle}
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              to="/casting/opportunities"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-sm bg-[#171717] hover:bg-[#292929] text-[#F5F3EF] text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <span>{t.castingPage.browseCalls}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/casting/register"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-sm bg-[#FFFFFF] hover:bg-[#ECE8E1] border border-[#171717]/20 text-[#171717] text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <UserPlus className="w-4 h-4 text-[#8C6A2B]" />
              <span>{t.castingPage.registerProfile}</span>
            </Link>
          </div>
        </div>
        <div className="lg:col-span-5">
          <div className="aspect-[4/3] rounded-sm overflow-hidden border border-[#171717]/15 bg-[#FFFFFF]">
            <MediaFrame
              src={CORPORATE_MEDIA.btsDirectorSet}
              alt="ISOKO TV RWANDA LTD casting and production set"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </header>

      {/* Open Opportunities Preview */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-[#171717]/12">
          <div>
            <p className="editorial-kicker text-[#8C6A2B]">{t.castingPage.activeRolesKicker}</p>
            <h2 className="font-display text-3xl font-semibold text-[#171717] mt-1">
              {t.castingPage.openCallsTitle}
            </h2>
          </div>
          <Link
            to="/casting/opportunities"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#171717] hover:text-[#8C6A2B] whitespace-nowrap"
          >
            <span>{t.castingPage.allOpportunitiesLink}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {openCalls.length === 0 ? (
          <div className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-8 text-sm text-[#525252]">
            {t.castingPage.emptyCalls}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {openCalls.map((opp) => (
              <article
                key={opp.id}
                className="bg-[#FFFFFF] border border-[#171717]/12 hover:border-[#B08B45] rounded-sm p-6 flex flex-col justify-between space-y-4 transition-colors"
              >
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#525252]">
                    <span className="text-[#8C6A2B] font-semibold">
                      {getLocalizedSpecialty(opp.roleType, language)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{opp.category}</span>
                    {opp.isPlaceholder && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{t.castingPage.sampleCall}</span>
                      </>
                    )}
                  </div>
                  <h3 className="font-display text-2xl font-semibold text-[#171717]">
                    {opp.title}
                  </h3>
                  <p className="text-sm text-[#292929] line-clamp-3 leading-relaxed">
                    {opp.description}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#171717]/10 text-xs">
                  <span className="inline-flex items-center gap-1.5 text-[#525252]">
                    <MapPin className="w-3.5 h-3.5 text-[#737373]" />
                    {opp.location}
                  </span>
                  <Link
                    to={`/casting/opportunities/${opp.slug}`}
                    className="inline-flex items-center gap-1.5 font-semibold text-[#171717] hover:text-[#8C6A2B] whitespace-nowrap"
                  >
                    <span>{t.castingPage.viewApply}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Public Approved Talent Showcase (Zero PII exposed) */}
      <section className="space-y-6 pt-6 border-t border-[#171717]/12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1">
            <p className="editorial-kicker text-[#8C6A2B]">{t.castingPage.verifiedRosterKicker}</p>
            <h2 className="font-display text-3xl font-semibold text-[#171717]">
              {t.castingPage.directoryTitle}
            </h2>
            <p className="text-xs sm:text-sm text-[#525252]">
              {t.castingPage.privacyNote}
            </p>
          </div>
          <Link
            to="/casting/register"
            className="text-xs font-semibold text-[#8C6A2B] hover:underline whitespace-nowrap"
          >
            {t.castingPage.submitProfile}
          </Link>
        </div>

        <div className="flex flex-wrap gap-2">
          {TALENT_SPECIALTIES.map((sp) => (
            <button
              key={sp}
              type="button"
              onClick={() => setSpecialty(sp)}
              className={`px-3.5 py-2 rounded-sm text-xs font-semibold whitespace-nowrap cursor-pointer ${
                specialty === sp
                  ? 'bg-[#171717] text-[#F5F3EF]'
                  : 'bg-[#FFFFFF] border border-[#171717]/15 text-[#292929] hover:text-[#171717]'
              }`}
            >
              {sp === 'all' ? t.castingPage.allDisciplines : getLocalizedSpecialty(sp, language)}
            </button>
          ))}
        </div>

        {filteredTalents.length === 0 ? (
          <div className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-8 text-sm text-[#525252]">
            {t.castingPage.emptyTalents}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredTalents.map((talent) => (
              <article
                key={talent.id}
                className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-6 space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-start gap-4">
                    <div className="w-14 h-14 rounded-sm overflow-hidden bg-[#F5F3EF] border border-[#171717]/12 shrink-0">
                      <MediaFrame
                        src={talent.avatarUrl || CORPORATE_MEDIA.photographyStudio}
                        alt={talent.fullName}
                        className="w-full h-full object-cover"
                        fallbackTitle={talent.fullName}
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold text-[#8C6A2B]">
                        {getLocalizedSpecialty(talent.specialty, language)}
                      </p>
                      <h3 className="font-display text-xl font-semibold text-[#171717] truncate">
                        {talent.fullName}
                      </h3>
                      <p className="text-xs text-[#525252]">{talent.location}</p>
                    </div>
                  </div>
                  <p className="text-xs sm:text-sm text-[#292929] leading-relaxed line-clamp-3">
                    {talent.bio}
                  </p>
                  {talent.skills.length > 0 && (
                    <p className="text-xs text-[#525252]">{talent.skills.join(' · ')}</p>
                  )}
                </div>

                <div className="pt-3 border-t border-[#171717]/10 flex items-center justify-between text-xs text-[#525252]">
                  <span>
                    {talent.isPlaceholder
                      ? t.castingPage.sampleRosterSlot
                      : t.castingPage.approvedTalent}
                  </span>
                  {talent.portfolioUrl ? (
                    <a
                      href={talent.portfolioUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-[#171717] hover:text-[#8C6A2B]"
                    >
                      <span>{t.castingPage.portfolioLink}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  ) : (
                    <Link
                      to="/start-project"
                      className="font-semibold text-[#8C6A2B] hover:underline"
                    >
                      {t.castingPage.bookStudio}
                    </Link>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
