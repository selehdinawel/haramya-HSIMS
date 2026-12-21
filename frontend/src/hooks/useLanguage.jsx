import React, { createContext, useContext, useEffect, useState } from 'react';
import { resolveTranslation, SUPPORTED_LANGUAGES } from '../i18n/translations';

const LANG_STORAGE_KEY = 'hsims_lang_v1';
const LanguageContext = createContext(null);

function getInitialLanguage() {
  if (typeof window !== 'undefined' && window.localStorage) {
    const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (SUPPORTED_LANGUAGES.some((l) => l.code === saved)) return saved;
  }
  return 'en';
}

export function LanguageProvider({ children, initialLanguage }) {
  const [language, setLanguageState] = useState(() => initialLanguage || getInitialLanguage());

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = language;
    }
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(LANG_STORAGE_KEY, language);
    }
  }, [language]);

  const setLanguage = (code) => {
    if (SUPPORTED_LANGUAGES.some((l) => l.code === code)) {
      setLanguageState(code);
    }
  };

  const t = (keyPath) => resolveTranslation(language, keyPath);

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t, languages: SUPPORTED_LANGUAGES }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used inside LanguageProvider');
  return ctx;
}
