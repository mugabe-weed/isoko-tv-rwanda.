import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { MediaFrame } from '../components/ui/MediaFrame';
import { useContentStore } from '../contexts/ContentStoreContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { getLocalizedService } from '../utils/localizedData';

export function Services() {
  const { services } = useContentStore();
  const { language, t } = useLanguage();

  useDocumentMeta(t.servicesPage.metaTitle, t.servicesPage.metaDesc);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 space-y-14">
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-[#171717]/12 pb-10">
        <div className="space-y-3 max-w-3xl">
          <p className="editorial-kicker text-[#8C6A2B]">
            {t.servicesPage.kicker}
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#171717] tracking-tight text-balance">
            {t.servicesPage.headline}
          </h1>
          <p className="text-base text-[#292929] leading-relaxed max-w-prose">
            {t.servicesPage.subtitle}
          </p>
        </div>
        <Link
          to="/start-project"
          className="inline-flex items-center gap-2 px-5 py-3 rounded-sm bg-[#171717] hover:bg-[#292929] text-[#F5F3EF] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 self-start lg:self-auto"
        >
          <span>{t.servicesPage.startProject}</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </header>

      <div className="space-y-10">
        {services.map((rawService, idx) => {
          const service = getLocalizedService(rawService, language);
          return (
            <article
              key={service.id}
              className="grid grid-cols-1 lg:grid-cols-12 bg-[#FFFFFF] border border-[#171717]/12 rounded-sm overflow-hidden items-stretch"
            >
              <div className="lg:col-span-5 aspect-[16/10] lg:aspect-auto min-h-[260px] bg-[#171717]">
                <MediaFrame
                  src={service.heroImageUrl}
                  alt={service.title}
                  className="w-full h-full object-cover"
                  fallbackTitle={service.title}
                />
              </div>

              <div className="lg:col-span-7 p-7 sm:p-9 flex flex-col justify-between space-y-6">
                <div className="space-y-3">
                  <p className="editorial-kicker text-[#8C6A2B]">
                    0{idx + 1} · {service.categoryLabel}
                  </p>
                  <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#171717]">
                    {service.title}
                  </h2>
                  <p className="text-sm text-[#292929] leading-relaxed max-w-prose">
                    {service.description}
                  </p>

                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
                    {service.deliverables.map((item) => (
                      <li key={item} className="flex items-start gap-2 text-xs text-[#292929]">
                        <CheckCircle2 className="w-4 h-4 text-[#8C6A2B] shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-[#171717]/10">
                  <Link
                    to={`/services/${service.slug}`}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-sm bg-[#FFFFFF] hover:bg-[#F5F3EF] border border-[#171717]/20 text-[#171717] text-xs font-semibold transition-colors whitespace-nowrap"
                  >
                    <span>{t.servicesPage.serviceDetails}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                  <Link
                    to={`/services/${service.slug}#hire-isoko-tv`}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-sm bg-[#171717] hover:bg-[#292929] text-[#F5F3EF] text-xs font-semibold tracking-wide uppercase transition-colors whitespace-nowrap"
                  >
                    <span>{t.servicesPage.hireIsokoTv}</span>
                  </Link>
                  <Link
                    to={`/start-project?service=${encodeURIComponent(service.slug)}`}
                    className="inline-flex items-center gap-1.5 px-3 py-2.5 text-xs font-semibold text-[#8C6A2B] hover:text-[#171717] transition-colors whitespace-nowrap"
                  >
                    <span>{t.servicesPage.requestService}</span>
                  </Link>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

