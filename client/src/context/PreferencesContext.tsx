import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { TRANSLATIONS, type Lang } from '../i18n/translations';

export type Theme = 'light' | 'dark';

interface PreferencesContextValue {
  theme: Theme;
  lang: Lang;
  liveToasts: boolean;
  toggleTheme: () => void;
  setTheme: (theme: Theme) => void;
  setLang: (lang: Lang) => void;
  setLiveToasts: (enabled: boolean) => void;
  t: (key: string) => string;
}

const THEME_KEY = 'portal_theme';
const LANG_KEY = 'portal_lang';
const TOAST_KEY = 'portal_live_toasts';

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(() => {
    const saved = localStorage.getItem(THEME_KEY);
    return saved === 'dark' ? 'dark' : 'light';
  });

  const [lang, setLangState] = useState<Lang>(() => {
    const saved = localStorage.getItem(LANG_KEY);
    return saved === 'ru' || saved === 'kz' ? saved : 'en';
  });

  const [liveToasts, setLiveToastsState] = useState<boolean>(() => {
    const saved = localStorage.getItem(TOAST_KEY);
    return saved !== 'false';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  const setTheme = useCallback((next: Theme) => setThemeState(next), []);
  const toggleTheme = useCallback(() => setThemeState((t) => (t === 'dark' ? 'light' : 'dark')), []);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    localStorage.setItem(LANG_KEY, next);
  }, []);

  const setLiveToasts = useCallback((enabled: boolean) => {
    setLiveToastsState(enabled);
    localStorage.setItem(TOAST_KEY, String(enabled));
  }, []);

  const t = useCallback(
    (key: string) => TRANSLATIONS[lang][key] ?? TRANSLATIONS.en[key] ?? key,
    [lang],
  );

  return (
    <PreferencesContext.Provider
      value={{ theme, lang, liveToasts, toggleTheme, setTheme, setLang, setLiveToasts, t }}
    >
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences(): PreferencesContextValue {
  const ctx = useContext(PreferencesContext);
  if (!ctx) throw new Error('usePreferences must be used inside PreferencesProvider');
  return ctx;
}
