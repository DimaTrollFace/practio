import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';

/** Formats numbers in the current language, with any `Intl.NumberFormat` options. */
export const useFormatNumber = () => {
  const { i18n } = useTranslation();
  const language = i18n.language;

  return useCallback(
    (value: number, options?: Intl.NumberFormatOptions) =>
      new Intl.NumberFormat(language, options).format(value),
    [language],
  );
};
