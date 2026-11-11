import '@fontsource/roboto/300.css';
import '@fontsource/roboto/400.css';
import '@fontsource/roboto/500.css';
import '@fontsource/roboto/700.css';
import { StrictMode } from 'react';
import { RouterProvider } from 'react-router';
import * as ReactDOM from 'react-dom/client';
import { router } from './app/router';
import { installYupMessages } from './shared/lib/yup-messages';

installYupMessages();

async function start(): Promise<void> {
  const root = ReactDOM.createRoot(
    document.getElementById('root') as HTMLElement,
  );

  root.render(
    <StrictMode>
      <RouterProvider router={router} />
    </StrictMode>,
  );
}

void start();
