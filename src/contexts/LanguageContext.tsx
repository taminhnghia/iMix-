import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

export type AppLang = 'vi' | 'en';

const STORAGE_KEY = 'imix_ui_lang_v1';

function loadInitialLang(): AppLang {
  if (typeof window === 'undefined') return 'vi';
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'en' || saved === 'vi') return saved;
  } catch {
    // ignore storage errors
  }
  return 'vi';
}

interface LanguageContextValue {
  lang: AppLang;
  isEn: boolean;
  setLang: (next: AppLang) => void;
  toggleLang: () => void;
  t: (vi: string, en: string) => string;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: 'vi',
  isEn: false,
  setLang: () => {},
  toggleLang: () => {},
  t: (vi) => vi,
});

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<AppLang>(loadInitialLang);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
    }
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // ignore storage errors
    }
  }, [lang]);

  const setLang = useCallback((next: AppLang) => {
    setLangState(next);
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((prev) => (prev === 'vi' ? 'en' : 'vi'));
  }, []);

  const t = useCallback((vi: string, en: string) => (lang === 'en' ? en : vi), [lang]);

  const value = useMemo<LanguageContextValue>(
    () => ({
      lang,
      isEn: lang === 'en',
      setLang,
      toggleLang,
      t,
    }),
    [lang, setLang, toggleLang, t]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext);
}

interface LanguageSwitcherProps {
  variant?: 'landing' | 'compact' | 'menu' | 'dark-surface';
  className?: string;
}

export const LanguageSwitcher: React.FC<LanguageSwitcherProps> = ({
  variant = 'compact',
  className = '',
}) => {
  const { lang, setLang } = useLanguage();

  if (variant === 'landing') {
    return (
      <div
        role="group"
        aria-label="Language switcher"
        className={`inline-flex items-center p-0.5 rounded-lg border border-slate-200/90 dark:border-slate-800 bg-slate-100/80 dark:bg-slate-900/80 text-xs font-semibold shrink-0 ${className}`}
      >
        <button
          type="button"
          onClick={() => setLang('vi')}
          aria-pressed={lang === 'vi'}
          className={`px-2 py-1 rounded-md transition-colors whitespace-nowrap ${
            lang === 'vi'
              ? 'bg-white dark:bg-slate-800 text-slate-950 dark:text-white shadow-2xs'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          VI
        </button>
        <button
          type="button"
          onClick={() => setLang('en')}
          aria-pressed={lang === 'en'}
          className={`px-2 py-1 rounded-md transition-colors whitespace-nowrap ${
            lang === 'en'
              ? 'bg-white dark:bg-slate-800 text-slate-950 dark:text-white shadow-2xs'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          EN
        </button>
      </div>
    );
  }

  if (variant === 'dark-surface') {
    return (
      <div
        role="group"
        aria-label="Language switcher"
        className={`inline-flex items-center p-0.5 rounded-lg border border-white/15 bg-black/25 backdrop-blur-md text-[11px] font-semibold shrink-0 ${className}`}
      >
        <button
          type="button"
          onClick={() => setLang('vi')}
          aria-pressed={lang === 'vi'}
          className={`px-2 py-1 rounded-md transition-colors whitespace-nowrap ${
            lang === 'vi' ? 'bg-white text-slate-950' : 'text-white/75 hover:text-white'
          }`}
        >
          VI
        </button>
        <button
          type="button"
          onClick={() => setLang('en')}
          aria-pressed={lang === 'en'}
          className={`px-2 py-1 rounded-md transition-colors whitespace-nowrap ${
            lang === 'en' ? 'bg-white text-slate-950' : 'text-white/75 hover:text-white'
          }`}
        >
          EN
        </button>
      </div>
    );
  }

  return (
    <div
      role="group"
      aria-label="Language switcher"
      className={`inline-flex items-center p-0.5 rounded-lg border border-slate-200/90 dark:border-slate-700/80 bg-slate-100 dark:bg-slate-800/90 text-[11px] font-semibold shrink-0 ${className}`}
    >
      <button
        type="button"
        onClick={() => setLang('vi')}
        aria-pressed={lang === 'vi'}
        className={`px-2 py-0.5 rounded-md transition-colors whitespace-nowrap ${
          lang === 'vi'
            ? 'bg-white dark:bg-slate-900 text-sky-600 dark:text-sky-400 shadow-2xs'
            : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
        }`}
      >
        VI
      </button>
      <button
        type="button"
        onClick={() => setLang('en')}
        aria-pressed={lang === 'en'}
        className={`px-2 py-0.5 rounded-md transition-colors whitespace-nowrap ${
          lang === 'en'
            ? 'bg-white dark:bg-slate-900 text-sky-600 dark:text-sky-400 shadow-2xs'
            : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
        }`}
      >
        EN
      </button>
    </div>
  );
};
