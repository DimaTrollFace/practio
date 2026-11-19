import { Outlet } from 'react-router';
import { DateLocaleProvider } from './providers/date-locale-provider';
import { MetadataProvider } from './providers/metadata-provider';
import { StoreProvider } from './providers/store-provider';
import { ThemeProvider } from './providers/theme-provider';
import { ToastProvider } from './providers/toast-provider';
import { TranslateProvider } from './providers/translate-provider';

export function App() {
  return (
    <StoreProvider>
      <TranslateProvider>
        <DateLocaleProvider>
          <MetadataProvider>
            <ThemeProvider>
              <ToastProvider>
                <Outlet />
              </ToastProvider>
            </ThemeProvider>
          </MetadataProvider>
        </DateLocaleProvider>
      </TranslateProvider>
    </StoreProvider>
  );
}

export default App;
