import { StrictMode } from 'react';
import { Provider } from 'react-redux';
import { RouterProvider } from 'react-router';
import * as ReactDOM from 'react-dom/client';
import { router } from './app/router';
import { store } from './app/store';
import { refreshAccessToken } from './shared/api';

async function start(): Promise<void> {
  await refreshAccessToken();

  const root = ReactDOM.createRoot(
    document.getElementById('root') as HTMLElement,
  );

  root.render(
    <StrictMode>
      <Provider store={store}>
        <RouterProvider router={router} />
      </Provider>
    </StrictMode>,
  );
}

void start();

