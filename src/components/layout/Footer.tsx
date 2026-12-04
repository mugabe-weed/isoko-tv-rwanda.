import { ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';
import { YOUTUBE_CONFIG } from '../../config/youtubeConfig';
import { useContentStore } from '../../contexts/ContentStoreContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { getStudioContactInfo } from '../../utils/contactInfo';
import { getLocalizedHeroStrings } from '../../utils/localizedData';
import { BrandLogo } from '../ui/BrandLogo';
import { DirectContactLinks } from '../ui/DirectContactLinks';

export function Footer() {
  const { publicSettings, siteSettings } = useContentStore();
  const { t } = useLanguage();

  const mergedSettings = { ...publicSettings, ...siteSettings };
  const { tagline } = getLocalizedHeroStrings(mergedSettings, {
    tagline: t.corpHome.tagline,
    heroHeadline: t.corpHome.heroHeadline,
    heroSubtitle: t.corpHome.heroSubtitle,
  });
  const contact = getStudioContactInfo(mergedSettings);

  return (
    <footer className="bg-[#171717] text-[#F5F3EF] border-t border-[#292929]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-10">
          <div className="lg:col-span-2 space-y-5">
            <Link to="/" className="inline-block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B08B45] rounded-sm">
              <BrandLogo tone="light" variant="footer" />
            </Link>
            <p className="font-display italic text-lg text-[#D6B16A]">{tagline}</p>
            <p className="text-sm text-stone-300 leading-relaxed max-w-sm">
              {t.corpFooter.description}
            </p>
            <div className="pt-1">
              <DirectContactLinks contact={contact} tone="dark" layout="stacked" showAddress />
            </div>
          </div>

          <div>
            <h3 className="editorial-kicker text-[#D6B16A] mb-4">{t.corpFooter.colCompany}</h3>
            <ul className="space-y-2.5 text-sm text-stone-300">
              <li>
                <Link to="/" className="hover:text-white transition-colors">
                  {t.nav.home}
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-white transition-colors">
                  {t.corpNav.aboutUs}
                </Link>
              </li>
              <li>
                <Link to="/company-profile" className="hover:text-white transition-colors">
                  {t.corpNav.companyProfile}
                </Link>
              </li>
              <li>
                <Link to="/portfolio" className="hover:text-white transition-colors">
                  {t.corpFooter.portfolioWork}
                </Link>
              </li>
              <li>
                <Link to="/newsroom" className="hover:text-white transition-colors">
                  {t.corpNav.newsroom}
                </Link>
              </li>
              <li>
                <Link to="/behind-the-scenes" className="hover:text-white transition-colors">
                  {t.corpNav.behindScenes}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="editorial-kicker text-[#D6B16A] mb-4">{t.corpFooter.colServices}</h3>
            <ul className="space-y-2.5 text-sm text-stone-300">
              <li>
                <Link to="/services" className="hover:text-white transition-colors">
                  {t.corpFooter.allServices}
                </Link>
              </li>
              <li>
                <Link to="/services/video-production" className="hover:text-white transition-colors">
                  {t.corpFooter.svcVideo}
                </Link>
              </li>
              <li>
                <Link to="/services/photography" className="hover:text-white transition-colors">
                  {t.corpFooter.svcPhoto}
                </Link>
              </li>
              <li>
                <Link to="/services/film-documentary" className="hover:text-white transition-colors">
                  {t.corpFooter.svcFilm}
                </Link>
              </li>
              <li>
                <Link to="/services/animation-motion-graphics" className="hover:text-white transition-colors">
                  {t.corpFooter.svcAnimation}
                </Link>
              </li>
              <li>
                <Link to="/services/graphic-design-branding" className="hover:text-white transition-colors">
                  {t.corpFooter.svcBranding}
                </Link>
              </li>
              <li>
                <Link to="/services/digital-media-communication" className="hover:text-white transition-colors">
                  {t.corpFooter.svcDigital}
                </Link>
              </li>
              <li>
                <Link to="/casting" className="hover:text-white transition-colors">
                  {t.corpNav.castingTalent}
                </Link>
              </li>
              <li>
                <Link to="/casting/opportunities" className="hover:text-white transition-colors">
                  {t.corpNav.castingOpportunities}
                </Link>
              </li>
              <li>
                <Link to="/casting/register" className="hover:text-white transition-colors">
                  {t.corpNav.talentRegistration}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="editorial-kicker text-[#D6B16A] mb-4">{t.corpFooter.colBroadcast}</h3>
            <ul className="space-y-2.5 text-sm text-stone-300">
              <li>
                <Link to="/start-project" className="text-[#D6B16A] hover:text-white transition-colors font-medium">
                  {t.corpNav.startProject}
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-white transition-colors">
                  {t.nav.contact}
                </Link>
              </li>
              <li>
                <Link to="/videos" className="hover:text-white transition-colors">
                  {t.corpFooter.youtubeLibrary}
                </Link>
              </li>
              <li>
                <Link to="/series" className="hover:text-white transition-colors">
                  {t.nav.series}
                </Link>
              </li>
              <li>
                <Link to="/categories" className="hover:text-white transition-colors">
                  {t.nav.categories}
                </Link>
              </li>
              <li>
                <Link to="/community" className="hover:text-white transition-colors">
                  {t.nav.community}
                </Link>
              </li>
              <li>
                <a
                  href={YOUTUBE_CONFIG.channelUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 hover:text-white transition-colors"
                >
                  <span>YouTube</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </li>
              <li>
                <a
                  href={siteSettings.instagram_url || YOUTUBE_CONFIG.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 hover:text-white transition-colors"
                >
                  <span>Instagram</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </li>
              <li>
                <a
                  href={siteSettings.tiktok_url || YOUTUBE_CONFIG.tiktokUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 hover:text-white transition-colors"
                >
                  <span>TikTok</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </li>
              <li>
                <Link to="/admin" className="text-stone-400 hover:text-[#D6B16A] transition-colors">
                  {t.nav.admin}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-[#292929] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-stone-400">
          <p>© {new Date().getFullYear()} ISOKO TV RWANDA LTD. {t.footer.rights}</p>
          <p>{t.corpFooter.officialChannel}: {YOUTUBE_CONFIG.channelHandle}</p>
        </div>
      </div>
    </footer>
  );
}

