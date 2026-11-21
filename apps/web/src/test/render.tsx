import { render, type RenderOptions } from '@testing-library/react';
import type { ReactElement, ReactNode } from 'react';
import { StoreProvider } from '@/app/providers/store-provider';
import { ThemeProvider } from '@/app/providers/theme-provider';
import { ToastProvider } from '@/app/providers/toast-provider';
import { TranslateProvider } from '@/app/providers/translate-provider';
import { DateLocaleProvider } from '@/shared/i18n';

// The clinic's zone in specs: dates are formatted on its clocks.
const TEST_TIME_ZONE = 'Europe/Warsaw';

function Providers({ children }: { children: ReactNode }) {
  return (
    <StoreProvider>
      <TranslateProvider>
        <DateLocaleProvider timeZone={TEST_TIME_ZONE}>
          <ThemeProvider>
            <ToastProvider>{children}</ToastProvider>
          </ThemeProvider>
        </DateLocaleProvider>
      </TranslateProvider>
    </StoreProvider>
  );
}

export function renderWithProviders(
  ui: ReactElement,
  options?: Omit<RenderOptions, 'wrapper'>,
) {
  return render(ui, { ...options, wrapper: Providers });
}
