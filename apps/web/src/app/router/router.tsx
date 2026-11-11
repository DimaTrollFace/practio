import { createBrowserRouter } from 'react-router';
import { App } from '../app';
import { routes } from './routes';
import { authMiddleware } from './auth-middleware';

export const router = createBrowserRouter([
  {
    Component: App,
    children: [
      {
        path: routes.login.$path(),
        lazy: {
          Component: () =>
            import('../../features/auth/views/login-page').then(
              (module) => module.LoginPage,
            ),
        },
      },
      {
        path: routes.$path(),
        element: <>Home</>,
        middleware: [authMiddleware],
      },
    ],
  },
]);
