import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import i18n, { TRANSLATIONS, type TranslationDictionary } from '../i18n';
import type { Language } from '../types';

interface LanguageContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  syncDefaultLanguage: (lang: Language) => void;
  t: TranslationDictionary;
}

const STORAGE_KEY = 'isokotv_rwanda_language';

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

function getSavedLanguage(): Language | null {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'en' || saved === 'rw' || saved === 'fr') return saved;
  } catch {
    // Ignore storage read errors
  }
  return null;
}

function getInitialLanguage(): Language {
  return getSavedLanguage() ?? 'en';
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const { i18n: i18nInstance } = useTranslation();
  const [language, setLanguageState] = useState<Language>(getInitialLanguage);

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
    void i18n.changeLanguage(lang);
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // Ignore storage write errors
    }
  }, []);

  const syncDefaultLanguage = useCallback((defaultLang: Language) => {
    if (!getSavedLanguage() && (defaultLang === 'en' || defaultLang === 'rw' || defaultLang === 'fr')) {
      setLanguageState(defaultLang);
      void i18n.changeLanguage(defaultLang);
    }
  }, []);

  useEffect(() => {
    if (i18nInstance.language !== language) {
      void i18nInstance.changeLanguage(language);
    }
    document.documentElement.lang = language === 'rw' ? 'rw' : language;
  }, [language, i18nInstance]);

  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      setLanguage,
      syncDefaultLanguage,
      t: TRANSLATIONS[language],
    }),
    [language, setLanguage, syncDefaultLanguage]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}
