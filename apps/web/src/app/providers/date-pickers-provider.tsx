import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import type { ReactNode } from 'react';
import { useDateLocale } from '@/shared/i18n';

type DatePickersProviderProps = {
  children: ReactNode;
};

/**
 * MUI X pickers on Day.js, in the app's Day.js locale, so their weeks start
 * on the same day as the rest of the app. Must sit inside DateLocaleProvider.
 */
export function DatePickersProvider({ children }: DatePickersProviderProps) {
  const locale = useDateLocale();

  return (
    <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale={locale}>
      {children}
    </LocalizationProvider>
  );
}
