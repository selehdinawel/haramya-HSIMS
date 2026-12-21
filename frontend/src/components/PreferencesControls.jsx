import React from 'react';
import { Globe, Moon, Sun } from 'lucide-react';
import { useTheme } from '../hooks/useTheme';
import { useLanguage } from '../hooks/useLanguage';

export function PreferencesControls({ compact = false }) {
  const { isDark, toggleTheme } = useTheme();
  const { language, setLanguage, t, languages } = useLanguage();

  return (
    <div className="inline-flex items-center gap-2">
      <div className="relative inline-flex items-center">
        <Globe className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
        <select
          aria-label={t('prefs.language')}
          value={language}
          onChange={(e) => setLanguage(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white py-1.5 pl-8 pr-2.5 text-xs font-semibold text-slate-700 shadow-2xs transition hover:border-slate-300 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-slate-600"
        >
          {languages.map((lang) => (
            <option key={lang.code} value={lang.code}>
              {lang.nativeLabel}
            </option>
          ))}
        </select>
      </div>

      <button
        type="button"
        onClick={toggleTheme}
        aria-label={isDark ? t('prefs.switchToLight') : t('prefs.switchToDark')}
        title={isDark ? t('prefs.switchToLight') : t('prefs.switchToDark')}
        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
      >
        {isDark ? (
          <>
            <Sun className="h-3.5 w-3.5 text-amber-400" />
            {!compact && <span>{t('prefs.lightMode')}</span>}
          </>
        ) : (
          <>
            <Moon className="h-3.5 w-3.5 text-slate-600" />
            {!compact && <span>{t('prefs.darkMode')}</span>}
          </>
        )}
      </button>
    </div>
  );
}
