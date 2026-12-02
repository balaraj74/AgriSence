import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { AppLocale } from '../theme/tokens';
import { en, type TranslationKeys } from './en';
import { hi } from './hi';
import { kn } from './kn';

const LOCALE_STORAGE_KEY = '@agrisence/locale';

const DICTIONARIES: Record<AppLocale, TranslationKeys> = {
  en,
  hi,
  kn,
};

type NestedKeyOf<Obj> = Obj extends string
  ? never
  : {
      [K in keyof Obj & string]: Obj[K] extends string ? K : `${K}.${NestedKeyOf<Obj[K]>}`;
    }[keyof Obj & string];

export type TranslationKey = NestedKeyOf<TranslationKeys>;

interface I18nContextValue {
  locale: AppLocale;
  setLocale: (next: AppLocale) => void;
  t: (key: TranslationKey, params?: Record<string, string | number>) => string;
  aiLanguageName: 'English' | 'Hindi' | 'Kannada';
  bcp47Code: 'en-IN' | 'hi-IN' | 'kn-IN';
}

const I18nContext = createContext<I18nContextValue | null>(null);

function resolvePath(obj: Record<string, unknown>, path: string): string {
  const parts = path.split('.');
  let current: unknown = obj;
  for (const part of parts) {
    if (current && typeof current === 'object' && part in current) {
      current = (current as Record<string, unknown>)[part];
    } else {
      return path;
    }
  }
  return typeof current === 'string' ? current : path;
}

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<AppLocale>('en');
  const userChangedRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    AsyncStorage.getItem(LOCALE_STORAGE_KEY)
      .then((saved) => {
        if (!cancelled && !userChangedRef.current && (saved === 'en' || saved === 'hi' || saved === 'kn')) {
          setLocaleState(saved);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const setLocale = useCallback((next: AppLocale) => {
    userChangedRef.current = true;
    setLocaleState(next);
    AsyncStorage.setItem(LOCALE_STORAGE_KEY, next).catch(() => {});
  }, []);

  const t = useCallback(
    (key: TranslationKey, params?: Record<string, string | number>): string => {
      const dict = DICTIONARIES[locale] ?? en;
      let raw = resolvePath(dict as unknown as Record<string, unknown>, key);
      if (raw === key && locale !== 'en') {
        raw = resolvePath(en as unknown as Record<string, unknown>, key);
      }
      if (!params) return raw;
      return raw.replace(/\{\{(\w+)\}\}/g, (_, k) =>
        params[k] !== undefined ? String(params[k]) : ''
      );
    },
    [locale]
  );

  const aiLanguageName: 'English' | 'Hindi' | 'Kannada' =
    locale === 'hi' ? 'Hindi' : locale === 'kn' ? 'Kannada' : 'English';
  const bcp47Code: 'en-IN' | 'hi-IN' | 'kn-IN' =
    locale === 'hi' ? 'hi-IN' : locale === 'kn' ? 'kn-IN' : 'en-IN';

  return (
    <I18nContext.Provider value={{ locale, setLocale, t, aiLanguageName, bcp47Code }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used within I18nProvider');
  return ctx;
}
