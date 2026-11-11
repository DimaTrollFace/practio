import { Outlet } from 'react-router';
import { MetadataProvider } from './providers/metadata-provider';
import { StoreProvider } from './providers/store-provider';
import { ThemeProvider } from './providers/theme-provider';
import { ToastProvider } from './providers/toast-provider';
import { TranslateProvider } from './providers/translate-provider';
import { AuthProvider } from '../features/auth';

export function App() {
  return (
    <StoreProvider>
      <TranslateProvider>
        <MetadataProvider>
          <ThemeProvider>
            <ToastProvider>
              <AuthProvider>
                <Outlet />
              </AuthProvider>
            </ToastProvider>
          </ThemeProvider>
        </MetadataProvider>
      </TranslateProvider>
    </StoreProvider>
  );
}

export default App;
