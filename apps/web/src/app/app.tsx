import { Outlet } from 'react-router';
import { StoreProvider } from './providers/store-provider';
import { ThemeProvider } from './providers/theme-provider';
import { ToastProvider } from './providers/toast-provider';
import { TranslateProvider } from './providers/translate-provider';

export function App() {
  return (
    <StoreProvider>
      <TranslateProvider>
        <ThemeProvider>
          <ToastProvider>
            <Outlet />
          </ToastProvider>
        </ThemeProvider>
      </TranslateProvider>
    </StoreProvider>
  );
}

export default App;
