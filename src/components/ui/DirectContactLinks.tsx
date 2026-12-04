import { Mail, MapPin, Phone } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { interpolate } from '../../i18n';
import type { StudioContactInfo } from '../../utils/contactInfo';
import { WhatsAppIcon } from './WhatsAppIcon';

interface DirectContactLinksProps {
  contact: StudioContactInfo;
  tone?: 'light' | 'dark';
  layout?: 'cards' | 'inline' | 'stacked';
  showAddress?: boolean;
  showWhatsAppNumber?: boolean;
}

export function DirectContactLinks({
  contact,
  tone = 'light',
  layout = 'stacked',
  showAddress = true,
  showWhatsAppNumber = false,
}: DirectContactLinksProps) {
  const { t } = useLanguage();
  const isDark = tone === 'dark';

  const callAria = interpolate(t.contactDirect.callAria, { phone: contact.phone });
  const whatsappAria = interpolate(t.contactDirect.whatsappAria, { phone: contact.phone });

  if (layout === 'inline') {
    return (
      <div className="flex flex-wrap items-center gap-2.5">
        <a
          href={contact.telHref}
          aria-label={callAria}
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-sm border text-xs font-semibold transition-colors whitespace-nowrap ${
            isDark
              ? 'bg-white/5 hover:bg-white/10 border-white/20 text-[#F5F3EF]'
              : 'bg-[#F5F3EF] hover:bg-[#ECE8E1] border-[#171717]/15 text-[#171717]'
          }`}
        >
          <Phone className={`w-3.5 h-3.5 shrink-0 ${isDark ? 'text-[#D6B16A]' : 'text-[#8C6A2B]'}`} />
          <span className="tabular-nums">{contact.phone}</span>
        </a>

        <a
          href={contact.whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={whatsappAria}
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-sm border text-xs font-semibold transition-colors whitespace-nowrap ${
            isDark
              ? 'bg-[#25D366]/15 hover:bg-[#25D366]/25 border-[#25D366]/45 text-[#E8FFF0]'
              : 'bg-[#171717] hover:bg-[#292929] border-[#171717] text-[#F5F3EF]'
          }`}
        >
          <WhatsAppIcon className="w-3.5 h-3.5 text-[#25D366] shrink-0" />
          <span>
            {showWhatsAppNumber
              ? `${t.contactDirect.whatsappLabel} · ${contact.phone}`
              : t.contactDirect.whatsappLabel}
          </span>
        </a>

        {contact.email && contact.mailtoHref && (
          <a
            href={contact.mailtoHref}
            aria-label={interpolate(t.contactDirect.emailAria, { email: contact.email })}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-sm border text-xs font-medium transition-colors ${
              isDark
                ? 'bg-white/5 hover:bg-white/10 border-white/20 text-stone-200'
                : 'bg-[#FFFFFF] hover:bg-[#F5F3EF] border-[#171717]/15 text-[#171717]'
            }`}
          >
            <Mail className={`w-3.5 h-3.5 shrink-0 ${isDark ? 'text-[#D6B16A]' : 'text-[#8C6A2B]'}`} />
            <span className="break-all">{contact.email}</span>
          </a>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <ul
        className={`space-y-3 text-xs sm:text-sm ${
          isDark ? 'text-stone-200' : 'text-[#292929]'
        }`}
      >
        <li className="flex items-start gap-2.5">
          <Phone
            className={`w-4 h-4 shrink-0 mt-0.5 ${isDark ? 'text-[#D6B16A]' : 'text-[#8C6A2B]'}`}
          />
          <a
            href={contact.telHref}
            aria-label={callAria}
            className={`tabular-nums font-semibold hover:underline ${
              isDark ? 'text-white' : 'text-[#171717]'
            }`}
          >
            {contact.phone}
          </a>
        </li>

        <li className="flex items-start gap-2.5">
          <WhatsAppIcon className="w-4 h-4 shrink-0 mt-0.5 text-[#25D366]" />
          <a
            href={contact.whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={whatsappAria}
            className={`font-semibold hover:underline inline-flex flex-wrap items-center gap-1.5 ${
              isDark ? 'text-[#E8FFF0]' : 'text-[#171717]'
            }`}
          >
            <span>{t.contactDirect.whatsappLabel}</span>
            <span className={`font-normal tabular-nums ${isDark ? 'text-stone-300' : 'text-[#525252]'}`}>
              ({contact.phone})
            </span>
          </a>
        </li>

        {contact.email && contact.mailtoHref && (
          <li className="flex items-start gap-2.5">
            <Mail
              className={`w-4 h-4 shrink-0 mt-0.5 ${isDark ? 'text-[#D6B16A]' : 'text-[#8C6A2B]'}`}
            />
            <a
              href={contact.mailtoHref}
              aria-label={interpolate(t.contactDirect.emailAria, { email: contact.email })}
              className="hover:underline break-all"
            >
              {contact.email}
            </a>
          </li>
        )}

        {showAddress && (
          <li className="flex items-start gap-2.5">
            <MapPin
              className={`w-4 h-4 shrink-0 mt-0.5 ${isDark ? 'text-[#D6B16A]' : 'text-[#8C6A2B]'}`}
            />
            <span>{contact.address}</span>
          </li>
        )}
      </ul>

      {layout === 'cards' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
          <a
            href={contact.telHref}
            aria-label={callAria}
            className={`inline-flex items-center justify-center gap-2 min-h-[42px] px-3.5 py-2 rounded-sm border text-xs font-semibold transition-colors ${
              isDark
                ? 'bg-white/10 hover:bg-white/15 border-white/20 text-white'
                : 'bg-[#F5F3EF] hover:bg-[#ECE8E1] border-[#171717]/20 text-[#171717]'
            }`}
          >
            <Phone className={`w-3.5 h-3.5 ${isDark ? 'text-[#D6B16A]' : 'text-[#8C6A2B]'}`} />
            <span>{t.contactDirect.callStudio}</span>
          </a>
          <a
            href={contact.whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={whatsappAria}
            className="inline-flex items-center justify-center gap-2 min-h-[42px] px-3.5 py-2 rounded-sm bg-[#171717] hover:bg-[#292929] border border-[#171717] text-[#F5F3EF] text-xs font-semibold transition-colors"
          >
            <WhatsAppIcon className="w-3.5 h-3.5 text-[#25D366]" />
            <span>{t.contactDirect.whatsappLabel}</span>
          </a>
        </div>
      )}
    </div>
  );
}

