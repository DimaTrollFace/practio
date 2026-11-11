import { createBrowserRouter } from 'react-router';
import { App } from '../app';
import { routes } from './routes';
import { authMiddleware } from './auth-middleware';
import { RootLayout } from '../layouts/root';

export const router = createBrowserRouter([
  {
    Component: App,
    children: [
      {
        Component: RootLayout,
        children: [
          {
            lazy: {
              Component: () =>
                import('../layouts/public').then(
                  (module) => module.PublicLayout,
                ),
            },
            children: [
              {
                lazy: {
                  Component: () =>
                    import('../layouts/login').then(
                      (module) => module.LoginLayout,
                    ),
                },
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
                ],
              },
            ],
          },
          {
            lazy: {
              Component: () =>
                import('../layouts/private').then(
                  (module) => module.PrivateLayout,
                ),
            },
            children: [
              {
                path: routes.$path(),
                element: <>Home</>,
                middleware: [authMiddleware],
              },
            ],
          },
        ],
      },
    ],
  },
]);
