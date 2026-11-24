import { type ConfigType, type Dayjs, dayjs } from '@practio/dates';
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useMemo,
} from 'react';
import { useTranslation } from 'react-i18next';

// Day.js locales registered for the app, without becoming Day.js's global
// default: every date picks its locale through `useDayjs`.
const EN_LOCALE = 'en-practio';
dayjs.locale(
  { ...dayjs.Ls.en, name: EN_LOCALE, weekStart: 1 },
  undefined,
  true,
);

/** Day.js locale per i18next base language; add one when a language ships. */
const DATE_LOCALES: Record<string, string> = {
  en: EN_LOCALE,
};

const DEFAULT_DATE_LOCALE = EN_LOCALE;

/** `'en-GB'` → the locale for `en`; unknown languages fall back to English. */
export const getDateLocale = (language: string | undefined): string =>
  DATE_LOCALES[language?.split('-')[0] ?? ''] ?? DEFAULT_DATE_LOCALE;

interface DateSettings {
  /** A Day.js locale name. */
  locale: string;
  /** Undefined until the clinic's zone is known: the browser's zone is used. */
  timeZone: string | undefined;
}

const DateSettingsContext = createContext<DateSettings>({
  locale: DEFAULT_DATE_LOCALE,
  timeZone: undefined,
});

export interface DateLocaleProviderProps {
  /** Overrides the Day.js locale derived from the current i18next language. */
  locale?: string;
  /**
   * The clinic's IANA time zone. Dates are formatted and days and weeks
   * counted on its clocks, whatever the browser's zone.
   */
  timeZone?: string;
  children: ReactNode;
}

/**
 * Shares the Day.js locale and the clinic's time zone with the tree. By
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
      locale: locale ?? getDateLocale(language),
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

/** The current Day.js locale name. */
export const useDateLocale = (): string =>
  useContext(DateSettingsContext).locale;

/** The clinic's IANA time zone, or undefined while it is not known yet. */
export const useTimeZone = (): string | undefined =>
  useContext(DateSettingsContext).timeZone;

/**
 * Makes Day.js values on the clinic's clocks, in the current locale: use it
 * for every date the app shows or counts days and weeks on. Stable until the
 * locale or zone changes.
 */
export const useDayjs = () => {
  const { locale, timeZone } = useContext(DateSettingsContext);

  return useCallback(
    (value?: ConfigType): Dayjs => {
      const date = dayjs(value);
      const zoned = timeZone === undefined ? date : date.tz(timeZone);

      return zoned.locale(locale);
    },
    [locale, timeZone],
  );
};

/** Formats with a Day.js pattern, in the current locale, on the clinic's clocks. */
export const useFormatDate = () => {
  const toDayjs = useDayjs();

  return useCallback(
    (date: ConfigType, pattern: string) => toDayjs(date).format(pattern),
    [toDayjs],
  );
};

/**
 * The moment today starts on the clinic's clocks: near midnight it can be a
 * different day than the browser's. Read once per locale and zone: it does
 * not tick over at midnight.
 */
export const useToday = (): Date => {
  const toDayjs = useDayjs();

  return useMemo(() => toDayjs().startOf('day').toDate(), [toDayjs]);
};
