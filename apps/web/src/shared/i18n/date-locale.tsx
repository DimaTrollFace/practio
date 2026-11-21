import { tz } from '@date-fns/tz';
import { format, type Locale, startOfDay } from 'date-fns';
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

/**
 * What date-fns needs to read dates like the clinic does: its `locale`, and
 * `in`, which makes date-fns work on the clocks of the clinic's zone. Spread
 * it into any date-fns call that formats a date or reads its day or time.
 */
export interface DateOptions {
  locale: Locale;
  /** Absent until the clinic's zone is known: the browser's zone is used. */
  in?: ReturnType<typeof tz>;
}

interface DateSettings {
  options: DateOptions;
  timeZone: string | undefined;
}

const DateSettingsContext = createContext<DateSettings>({
  options: { locale: DEFAULT_DATE_LOCALE },
  timeZone: undefined,
});

export interface DateLocaleProviderProps {
  /** Overrides the locale derived from the current i18next language. */
  locale?: Locale;
  /**
   * The clinic's IANA time zone. Dates are formatted and days and weeks
   * counted on its clocks, whatever the browser's zone.
   */
  timeZone?: string;
  children: ReactNode;
}

/**
 * Shares the date-fns locale and the clinic's time zone with the tree. By
 * default the locale follows the i18next language and updates when the
 * language changes; must sit inside the i18next provider.
 */
export function DateLocaleProvider({
  locale,
  timeZone,
  children,
}: DateLocaleProviderProps) {
  const { i18n } = useTranslation();
  const language = i18n.resolvedLanguage ?? i18n.language;

  const value = useMemo(
    (): DateSettings => ({
      options: {
        locale: locale ?? getDateLocale(language),
        in: timeZone === undefined ? undefined : tz(timeZone),
      },
      timeZone,
    }),
    [locale, language, timeZone],
  );

  return (
    <DateSettingsContext.Provider value={value}>
      {children}
    </DateSettingsContext.Provider>
  );
}

/** `{ locale, in }` for date-fns calls; see `DateOptions`. */
export const useDateOptions = (): DateOptions =>
  useContext(DateSettingsContext).options;

/** The current date-fns locale. */
export const useDateLocale = (): Locale => useDateOptions().locale;

/** The clinic's IANA time zone, or undefined while it is not known yet. */
export const useTimeZone = (): string | undefined =>
  useContext(DateSettingsContext).timeZone;

/** `format` from date-fns in the current locale, on the clinic's clocks. */
export const useFormatDate = () => {
  const options = useDateOptions();

  return useCallback(
    (date: Date | number | string, pattern: string) =>
      format(date, pattern, options),
    [options],
  );
};

/**
 * The start of today on the clinic's clocks: near midnight it can be a
 * different day than the browser's. Read once per zone: it does not tick over
 * at midnight.
 */
export const useToday = (): Date => {
  const options = useDateOptions();

  return useMemo(() => startOfDay(Date.now(), options), [options]);
};
