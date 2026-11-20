import { format, type Locale } from 'date-fns';
import { enUS } from 'date-fns/locale';
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useMemo,
} from 'react';
import { useTranslation } from 'react-i18next';

/** date-fns locale per i18next base language; add one when a language ships. */
const DATE_LOCALES: Record<string, Locale> = {
  en: { ...enUS, options: { ...enUS.options, weekStartsOn: 1 } },
};

const DEFAULT_DATE_LOCALE = enUS;

/** `'en-GB'` → the locale for `en`; unknown languages fall back to `enUS`. */
export const getDateLocale = (language: string | undefined): Locale =>
  DATE_LOCALES[language?.split('-')[0] ?? ''] ?? DEFAULT_DATE_LOCALE;

const DateLocaleContext = createContext<Locale>(DEFAULT_DATE_LOCALE);

export interface DateLocaleProviderProps {
  /** Overrides the locale derived from the current i18next language. */
  locale?: Locale;
  children: ReactNode;
}

/**
 * Shares the date-fns locale with the tree. By default it follows the
 * i18next language and updates when the language changes; must sit inside
 * the i18next provider.
 */
export function DateLocaleProvider({
  locale,
  children,
}: DateLocaleProviderProps) {
  const { i18n } = useTranslation();
  const language = i18n.resolvedLanguage ?? i18n.language;
  const value = useMemo(
    () => locale ?? getDateLocale(language),
    [locale, language],
  );

  return (
    <DateLocaleContext.Provider value={value}>
      {children}
    </DateLocaleContext.Provider>
  );
}

/** The current date-fns locale, for any date-fns call that takes `locale`. */
export const useDateLocale = (): Locale => useContext(DateLocaleContext);

/** `format` from date-fns bound to the current locale. */
export const useFormatDate = () => {
  const locale = useDateLocale();

  return useCallback(
    (date: Date | number | string, pattern: string) =>
      format(date, pattern, { locale }),
    [locale],
  );
};
