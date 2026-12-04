import { useEffect } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  HelpCircle,
} from 'lucide-react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { ServiceHireForm } from '../components/forms/ServiceHireForm';
import { DirectContactLinks } from '../components/ui/DirectContactLinks';
import { MediaFrame } from '../components/ui/MediaFrame';
import { useContentStore } from '../contexts/ContentStoreContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { getStudioContactInfo } from '../utils/contactInfo';
import {
  getLocalizedService,
  getLocalizedServiceEditorialDetails,
} from '../utils/localizedData';

export function ServiceDetail() {
  const { slug } = useParams<{ slug: string }>();
  const location = useLocation();
  const { services, portfolioProjects, publicSettings } = useContentStore();
  const { language, t } = useLanguage();

  const rawService = services.find((s) => s.slug === slug);
  const service = rawService ? getLocalizedService(rawService, language) : undefined;

  useDocumentMeta(
    service ? `${service.title} – ISOKO TV RWANDA LTD` : t.serviceDetailPage.notFoundTitle,
    service?.summary || t.serviceDetailPage.notFoundDesc
  );

  useEffect(() => {
    if (location.hash === '#hire-isoko-tv') {
      const el = document.getElementById('hire-isoko-tv');
      if (el) {
        setTimeout(() => {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 80);
      }
    }
  }, [location.hash, slug]);

  const scrollToHireForm = () => {
    const el = document.getElementById('hire-isoko-tv');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  if (!service) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-24 text-center space-y-5">
        <h1 className="font-display text-4xl font-semibold text-[#171717]">
          {t.serviceDetailPage.notFoundTitle}
        </h1>
        <p className="text-sm text-[#525252]">
          {t.serviceDetailPage.notFoundDesc}
        </p>
        <Link
          to="/services"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-sm bg-[#171717] text-[#F5F3EF] text-xs font-semibold"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t.serviceDetailPage.backToServices}</span>
        </Link>
      </div>
    );
  }

  const editorial = getLocalizedServiceEditorialDetails(service.slug, language);
  const matchingProjects = portfolioProjects.filter((p) =>
    editorial.portfolioCategories.includes(p.categorySlug)
  );
  const relatedProjects = (matchingProjects.length > 0 ? matchingProjects : portfolioProjects).slice(
    0,
    3
  );

  const studioContact = getStudioContactInfo(publicSettings);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 space-y-16">
      {/* 1 & 2. Service Intro + Professional Imagery */}
      <section className="space-y-6 pb-12 border-b border-[#171717]/12">
        <Link
          to="/services"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#525252] hover:text-[#171717] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{t.serviceDetailPage.allServices}</span>
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          <div className="lg:col-span-6 space-y-5">
            <p className="editorial-kicker text-[#8C6A2B]">{service.categoryLabel}</p>
            <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#171717] tracking-tight text-balance">
              {service.title}
            </h1>
            <p className="font-serif italic text-lg text-[#525252]">{service.subtitle}</p>
            {/* 3. Service Description */}
            <p className="text-sm sm:text-base text-[#292929] leading-relaxed max-w-prose">
              {service.description}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={scrollToHireForm}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-sm bg-[#171717] hover:bg-[#292929] text-[#F5F3EF] text-xs font-semibold tracking-wide uppercase transition-colors whitespace-nowrap cursor-pointer"
              >
                <span>{t.serviceDetailPage.hireIsokoTv}</span>
                <ArrowRight className="w-4 h-4 text-[#D6B16A]" />
              </button>
              <button
                type="button"
                onClick={scrollToHireForm}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-sm bg-[#FFFFFF] hover:bg-[#ECE8E1] border border-[#171717]/25 text-[#171717] text-xs font-semibold tracking-wide uppercase transition-colors whitespace-nowrap cursor-pointer"
              >
                <span>{t.serviceDetailPage.requestThisService}</span>
              </button>
              <Link
                to={`/start-project?service=${encodeURIComponent(service.slug)}`}
                className="inline-flex items-center gap-1.5 px-4 py-3 text-xs font-semibold text-[#8C6A2B] hover:text-[#171717] transition-colors whitespace-nowrap"
              >
                <span>{t.serviceDetailPage.startYourProject}</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="aspect-[16/10] rounded-sm overflow-hidden border border-[#171717]/15 bg-[#FFFFFF]">
              <MediaFrame
                src={service.heroImageUrl}
                alt={service.title}
                className="w-full h-full object-cover"
                fallbackTitle={service.title}
              />
            </div>
          </div>
        </div>
      </section>

      {/* 4. What We Offer (Deliverables) & Service Switcher */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <section className="lg:col-span-8 bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-7 sm:p-9 space-y-6">
          <div className="space-y-1">
            <p className="editorial-kicker text-[#8C6A2B]">{t.serviceDetailPage.whatWeOffer}</p>
            <h2 className="font-display text-3xl font-semibold text-[#171717]">
              {t.serviceDetailPage.keyDeliverables}
            </h2>
          </div>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {service.deliverables.map((deliv, i) => (
              <li
                key={deliv}
                className="bg-[#F5F3EF] border border-[#171717]/10 rounded-sm p-4 flex items-start gap-3"
              >
                <CheckCircle2 className="w-4 h-4 text-[#8C6A2B] shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <span className="font-mono text-[11px] text-[#525252]">0{i + 1}</span>
                  <p className="text-sm text-[#171717] font-medium">{deliv}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <aside className="lg:col-span-4 bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-6 space-y-4">
          <h3 className="font-display text-2xl font-semibold text-[#171717]">
            {t.serviceDetailPage.exploreAllServices}
          </h3>
          <nav className="space-y-2" aria-label={t.serviceDetailPage.exploreAllServices}>
            {services.map((rawOther) => {
              const other = getLocalizedService(rawOther, language);
              return (
                <Link
                  key={other.id}
                  to={`/services/${other.slug}`}
                  className={`block px-3.5 py-2.5 rounded-sm text-xs font-medium transition-colors ${
                    other.slug === service.slug
                      ? 'bg-[#171717] text-[#F5F3EF] font-semibold'
                      : 'bg-[#F5F3EF] text-[#292929] hover:text-[#171717] border border-[#171717]/10'
                  }`}
                >
                  {other.title}
                </Link>
              );
            })}
          </nav>
        </aside>
      </div>

      {/* 5. Our Production Approach */}
      <section className="space-y-6">
        <div className="border-b border-[#171717]/12 pb-4 space-y-1">
          <p className="editorial-kicker text-[#8C6A2B]">{t.serviceDetailPage.studioWorkflow}</p>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#171717]">
            {t.serviceDetailPage.ourApproach}
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {editorial.approachSteps.map((phase) => (
            <div
              key={phase.step}
              className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-6 space-y-2.5"
            >
              <span className="font-mono text-xs font-semibold text-[#8C6A2B]">{phase.step}</span>
              <h3 className="font-display text-xl font-semibold text-[#171717]">{phase.title}</h3>
              <p className="text-xs sm:text-sm text-[#292929] leading-relaxed">
                {phase.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 6. Relevant Portfolio Examples */}
      {relatedProjects.length > 0 && (
        <section className="space-y-6">
          <div className="flex items-end justify-between pb-3 border-b border-[#171717]/12">
            <div>
              <p className="editorial-kicker text-[#8C6A2B]">{t.serviceDetailPage.selectedProductions}</p>
              <h2 className="font-display text-3xl font-semibold text-[#171717] mt-1">
                {t.serviceDetailPage.relevantExamples}
              </h2>
            </div>
            <Link to="/portfolio" className="text-xs font-semibold text-[#171717] hover:text-[#8C6A2B]">
              {t.serviceDetailPage.allProductions}
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {relatedProjects.map((proj) => (
              <Link
                key={proj.id}
                to={`/portfolio/${proj.slug}`}
                className="group bg-[#FFFFFF] border border-[#171717]/12 hover:border-[#B08B45] rounded-sm overflow-hidden transition-colors"
              >
                <div className="aspect-video bg-[#171717]">
                  <MediaFrame
                    src={proj.coverImageUrl}
                    alt={proj.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-5 space-y-1.5">
                  <p className="text-xs font-semibold text-[#8C6A2B]">{proj.location}</p>
                  <h3 className="font-display text-xl font-semibold text-[#171717] group-hover:text-[#8C6A2B] line-clamp-1 transition-colors">
                    {proj.title}
                  </h3>
                  <p className="text-xs text-[#525252] line-clamp-2">{proj.summary}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 7. Frequently Asked Questions */}
      <section className="space-y-6">
        <div className="border-b border-[#171717]/12 pb-4 space-y-1">
          <p className="editorial-kicker text-[#8C6A2B]">{t.serviceDetailPage.clarityKicker}</p>
          <h2 className="font-display text-3xl font-semibold text-[#171717]">
            {t.serviceDetailPage.faqTitle}
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {editorial.faqs.map((faq) => (
            <div
              key={faq.question}
              className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-6 space-y-2.5"
            >
              <div className="flex items-start gap-2 text-[#8C6A2B]">
                <HelpCircle className="w-4 h-4 shrink-0 mt-1" />
                <h3 className="font-display text-lg font-semibold text-[#171717] leading-snug">
                  {faq.question}
                </h3>
              </div>
              <p className="text-xs sm:text-sm text-[#292929] leading-relaxed pl-6">
                {faq.answer}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 8 & 9. HIRE ISOKO TV Form + Studio Contact Information */}
      <section id="hire-isoko-tv" className="scroll-mt-28 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8">
          <ServiceHireForm serviceSlug={service.slug} serviceTitle={service.title} />
        </div>

        <aside className="lg:col-span-4 space-y-5">
          <div className="bg-[#171717] text-[#F5F3EF] rounded-sm p-7 space-y-5">
            <div className="space-y-1.5 border-b border-white/10 pb-4">
              <p className="editorial-kicker text-[#D6B16A]">{t.serviceDetailPage.directContact}</p>
              <h3 className="font-display text-2xl font-semibold text-white">
                {t.serviceDetailPage.speakProducer}
              </h3>
              <p className="text-xs text-stone-300 leading-relaxed">
                {t.serviceDetailPage.speakProducerDesc}
              </p>
            </div>
            <DirectContactLinks contact={studioContact} tone="dark" layout="cards" showAddress />
            <div className="pt-2 border-t border-white/10 flex flex-wrap gap-3">
              <Link
                to="/contact"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-sm bg-[#F5F3EF] text-[#171717] hover:bg-white text-xs font-semibold"
              >
                <span>{t.serviceDetailPage.generalContact}</span>
              </Link>
              <Link
                to="/start-project"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-sm border border-white/25 text-stone-200 hover:text-white text-xs font-semibold"
              >
                <span>{t.serviceDetailPage.multiServiceBrief}</span>
              </Link>
            </div>
          </div>
        </aside>
      </section>
    </div>
  );
}

