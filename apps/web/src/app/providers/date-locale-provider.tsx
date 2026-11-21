import type { ReactNode } from 'react';
import { useClinicSettingsQuery } from '@/features/clinic-settings';
import { DateLocaleProvider as SharedDateLocaleProvider } from '@/shared/i18n';

type DateLocaleProviderProps = {
  children: ReactNode;
};

/**
 * The date-fns locale for the app, following the i18next language, and the
 * clinic's time zone from the clinic settings.
 */
export function DateLocaleProvider({ children }: DateLocaleProviderProps) {
  const { data: settings } = useClinicSettingsQuery();

  return (
    <SharedDateLocaleProvider timeZone={settings?.timeZone}>
      {children}
    </SharedDateLocaleProvider>
  );
}
