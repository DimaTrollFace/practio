import type { ReactNode } from 'react';
import { DateLocaleProvider as SharedDateLocaleProvider } from '@/shared/i18n';

type DateLocaleProviderProps = {
  children: ReactNode;
};

/** The date-fns locale for the app; follows the i18next language. */
export function DateLocaleProvider({ children }: DateLocaleProviderProps) {
  return <SharedDateLocaleProvider>{children}</SharedDateLocaleProvider>;
}
