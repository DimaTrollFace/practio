import type { ReactNode } from 'react';
import { I18nextProvider } from 'react-i18next';
import { i18n } from '../../shared/lib/i18n';

type TranslateProviderProps = {
  children: ReactNode;
};

export function TranslateProvider({ children }: TranslateProviderProps) {
  return <I18nextProvider i18n={i18n}>{children}</I18nextProvider>;
}
