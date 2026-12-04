import { useState } from 'react';
import { Globe, Mail, Menu, Phone, Search, X } from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import { useContentStore } from '../../contexts/ContentStoreContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { interpolate, LANGUAGE_LABELS } from '../../i18n';
import type { Language } from '../../types';
import { getStudioContactInfo } from '../../utils/contactInfo';
import { BrandLogo } from '../ui/BrandLogo';
import { WhatsAppIcon } from '../ui/WhatsAppIcon';

interface HeaderProps {
  onOpenSearch: () => void;
}

export function Header({ onOpenSearch }: HeaderProps) {
  const { language, setLanguage, t } = useLanguage();
  const { publicSettings, siteSettings } = useContentStore();
  const [mobileOpen, setMobileOpen] = useState(false);

  const contact = getStudioContactInfo({ ...publicSettings, ...siteSettings });

  // Strict 3-zone Top Bar Contract: Brand | 5 single-line nav links | Contact shortcuts + Search + Lang + CTA
  const primaryNavItems = [
    { to: '/about', label: t.corpNav.about },
    { to: '/services', label: t.corpNav.services },
    { to: '/portfolio', label: t.corpNav.portfolio },
    { to: '/newsroom', label: t.corpNav.newsroom },
    { to: '/casting', label: t.corpNav.casting },
  ];

  const mobileNavItems = [
    { to: '/', label: t.nav.home, end: true },
    { to: '/about', label: t.corpNav.aboutUs },
    { to: '/company-profile', label: t.corpNav.companyProfile },
    { to: '/services', label: t.corpNav.ourServices },
    { to: '/portfolio', label: t.corpNav.portfolioWork },
    { to: '/videos', label: `${t.corpNav.youtubeChannel} (${t.nav.videos})` },
    { to: '/newsroom', label: t.corpNav.newsroom },
    { to: '/behind-the-scenes', label: t.corpNav.behindScenes },
    { to: '/casting', label: t.corpNav.castingTalent },
    { to: '/casting/opportunities', label: t.corpNav.castingOpportunities },
    { to: '/casting/register', label: t.corpNav.talentRegistration },
    { to: '/contact', label: t.nav.contact },
    { to: '/start-project', label: t.corpNav.startProject },
    { to: '/admin', label: t.nav.admin },
  ];

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
      isActive
        ? 'text-[#171717] after:absolute after:left-0 after:right-0 after:-bottom-1 after:h-[1.5px] after:bg-[#B08B45]'
        : 'text-[#292929] hover:text-[#171717]'
    }`;

  return (
    <header className="sticky top-0 z-40 h-20 sm:h-24 bg-[#F5F3EF]/95 backdrop-blur-md border-b border-[#171717]/12">
      <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3 lg:gap-6">
        {/* Zone 1: Prominent Official Brand Mark */}
        <Link
          to="/"
          onClick={() => setMobileOpen(false)}
          className="inline-flex items-center py-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B08B45] rounded-sm shrink-0"
        >
          <BrandLogo tone="dark" variant="header" />
        </Link>

        {/* Zone 2: 5 concise single-line text links */}
        <nav className="hidden lg:flex items-center gap-6 xl:gap-7" aria-label="Primary navigation">
          {primaryNavItems.map((item) => (
            <NavLink key={item.to} to={item.to} className={linkClass}>
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Zone 3: Direct Contact Shortcuts, Search, Language & Primary CTA */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <a
            href={contact.telHref}
            aria-label={interpolate(t.contactDirect.callAria, { phone: contact.phone })}
            title={`${t.corpNav.call} ${contact.phone}`}
            className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-2 rounded-sm text-xs font-semibold text-[#171717] hover:bg-[#171717]/5 transition-colors whitespace-nowrap shrink-0"
          >
            <Phone className="w-3.5 h-3.5 text-[#8C6A2B] shrink-0" />
            <span className="hidden xl:inline tabular-nums">{contact.phone}</span>
          </a>

          <a
            href={contact.whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={interpolate(t.contactDirect.whatsappAria, { phone: contact.phone })}
            title={`${t.corpNav.whatsapp} ${contact.phone}`}
            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-2 rounded-sm border border-[#171717]/15 bg-[#FFFFFF] hover:border-[#B08B45] text-xs font-semibold text-[#171717] transition-colors whitespace-nowrap shrink-0"
          >
            <WhatsAppIcon className="w-3.5 h-3.5 text-[#25D366] shrink-0" />
            <span className="hidden xl:inline">{t.corpNav.whatsapp}</span>
          </a>

          {contact.email && contact.mailtoHref && (
            <a
              href={contact.mailtoHref}
              aria-label={interpolate(t.contactDirect.emailAria, { email: contact.email })}
              title={contact.email}
              className="hidden xl:inline-flex min-w-[36px] min-h-[36px] items-center justify-center rounded-sm text-[#292929] hover:text-[#171717] hover:bg-[#171717]/5 transition-colors shrink-0"
            >
              <Mail className="w-4 h-4 text-[#8C6A2B]" />
            </a>
          )}

          <button
            type="button"
            onClick={onOpenSearch}
            aria-label={t.videosPage.searchLabel}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-sm text-[#292929] hover:text-[#171717] hover:bg-[#171717]/5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B08B45] cursor-pointer"
          >
            <Search className="w-4 h-4" />
          </button>

          <div className="hidden sm:flex items-center gap-0.5 bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-1">
            <Globe className="w-3.5 h-3.5 text-[#525252] ml-1.5 mr-0.5" aria-hidden="true" />
            {(['en', 'rw', 'fr'] as Language[]).map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => setLanguage(lang)}
                aria-label={`Switch language to ${LANGUAGE_LABELS[lang].name}`}
                className={`px-2 py-1 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  language === lang
                    ? 'bg-[#171717] text-[#F5F3EF]'
                    : 'text-[#292929] hover:text-[#171717]'
                }`}
              >
                {LANGUAGE_LABELS[lang].code}
              </button>
            ))}
          </div>

          <Link
            to="/start-project"
            className="hidden sm:inline-flex items-center px-3.5 xl:px-4 py-2 text-xs font-semibold tracking-wide text-[#F5F3EF] bg-[#171717] hover:bg-[#292929] border border-[#171717] rounded-sm transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B08B45]"
          >
            {t.corpNav.startProject}
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={t.corpNav.menuToggle}
            aria-expanded={mobileOpen}
            className="lg:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded-sm text-[#171717] hover:bg-[#171717]/5 transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="lg:hidden bg-[#FFFFFF] border-b border-[#171717]/12 px-4 py-4 space-y-4 max-h-[82vh] overflow-y-auto shadow-lg">
          <div className="flex flex-wrap items-center gap-2 pb-3 border-b border-[#171717]/12">
            <a
              href={contact.telHref}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-sm bg-[#F5F3EF] border border-[#171717]/15 text-xs font-semibold text-[#171717]"
            >
              <Phone className="w-3.5 h-3.5 text-[#8C6A2B]" />
              <span className="tabular-nums">{contact.phone}</span>
            </a>
            <a
              href={contact.whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-sm bg-[#171717] text-[#F5F3EF] text-xs font-semibold"
            >
              <WhatsAppIcon className="w-3.5 h-3.5 text-[#25D366]" />
              <span>{t.corpNav.whatsapp}</span>
            </a>
            {contact.email && contact.mailtoHref && (
              <a
                href={contact.mailtoHref}
                className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-sm bg-[#F5F3EF] border border-[#171717]/15 text-xs font-medium text-[#171717]"
              >
                <Mail className="w-3.5 h-3.5 text-[#8C6A2B]" />
                <span>{contact.email}</span>
              </a>
            )}
          </div>

          <nav className="grid grid-cols-1 sm:grid-cols-2 gap-1" aria-label="Mobile navigation">
            {mobileNavItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `px-3 py-2.5 rounded-sm text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#F5F3EF] text-[#171717] font-semibold'
                      : 'text-[#292929] hover:bg-[#F5F3EF] hover:text-[#171717]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center justify-between pt-3 border-t border-[#171717]/12">
            <div className="flex items-center gap-1 bg-[#F5F3EF] border border-[#171717]/12 rounded-sm p-1">
              {(['en', 'rw', 'fr'] as Language[]).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setLanguage(lang)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-sm transition-colors cursor-pointer ${
                    language === lang ? 'bg-[#171717] text-[#F5F3EF]' : 'text-[#292929] hover:text-[#171717]'
                  }`}
                >
                  {LANGUAGE_LABELS[lang].code}
                </button>
              ))}
            </div>
            <Link
              to="/start-project"
              onClick={() => setMobileOpen(false)}
              className="inline-flex items-center px-4 py-2.5 text-xs font-semibold text-[#F5F3EF] bg-[#171717] hover:bg-[#292929] rounded-sm transition-colors whitespace-nowrap shrink-0"
            >
              {t.corpNav.startProject}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}

