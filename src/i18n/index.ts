import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './locales/en.json';
import fr from './locales/fr.json';
import rw from './locales/rw.json';
import type { Language } from '../types';

export type TranslationDictionary = typeof en;

export const TRANSLATIONS: Record<Language, TranslationDictionary> = {
  en,
  rw,
  fr,
};

export const LANGUAGE_LABELS: Record<Language, { code: string; name: string }> = {
  en: { code: 'EN', name: 'English' },
  rw: { code: 'RW', name: 'Kinyarwanda' },
  fr: { code: 'FR', name: 'Français' },
};

const STORAGE_KEY = 'isokotv_rwanda_language';

function getStoredLanguage(): Language {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'en' || saved === 'rw' || saved === 'fr') return saved;
  } catch {
    // Ignore storage read errors
  }
  return 'en';
}

if (!i18n.isInitialized) {
  i18n.use(initReactI18next).init({
    resources: {
      en: { translation: en },
      rw: { translation: rw },
      fr: { translation: fr },
    },
    lng: getStoredLanguage(),
    fallbackLng: 'en',
    interpolation: {
      escapeValue: false,
    },
  });
}

export function interpolate(
  template: string,
  vars: Record<string, string | number>
): string {
  return Object.entries(vars).reduce(
    (acc, [key, value]) => acc.replaceAll(`{{${key}}}`, String(value)),
    template
  );
}

export default i18n;
