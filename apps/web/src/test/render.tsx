import { render, type RenderOptions } from '@testing-library/react';
import type { ReactElement, ReactNode } from 'react';
import { StoreProvider } from '../app/providers/store-provider';
import { ThemeProvider } from '../app/providers/theme-provider';
import { ToastProvider } from '../app/providers/toast-provider';
import { TranslateProvider } from '../app/providers/translate-provider';

function Providers({ children }: { children: ReactNode }) {
  return (
    <StoreProvider>
      <TranslateProvider>
        <ThemeProvider>
          <ToastProvider>{children}</ToastProvider>
        </ThemeProvider>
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
