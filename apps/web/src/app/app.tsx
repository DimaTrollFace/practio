import { Outlet } from 'react-router';
import { DateLocaleProvider } from './providers/date-locale-provider';
import { DatePickersProvider } from './providers/date-pickers-provider';
import { MetadataProvider } from './providers/metadata-provider';
import { SessionExpiryProvider } from './providers/session-expiry-provider';
import { StoreProvider } from './providers/store-provider';
import { ThemeProvider } from './providers/theme-provider';
import { ToastProvider } from './providers/toast-provider';
import { TranslateProvider } from './providers/translate-provider';

export function App() {
  return (
    <StoreProvider>
      <TranslateProvider>
        <DateLocaleProvider>
          <DatePickersProvider>
            <MetadataProvider>
              <ThemeProvider>
                <ToastProvider>
                  <SessionExpiryProvider>
                    <Outlet />
                  </SessionExpiryProvider>
                </ToastProvider>
              </ThemeProvider>
            </MetadataProvider>
          </DatePickersProvider>
        </DateLocaleProvider>
      </TranslateProvider>
    </StoreProvider>
  );
}

export default App;
