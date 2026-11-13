import { createBrowserRouter } from 'react-router';
import {
  loadForgotPasswordPage,
  loadLoginPage,
  loadResetPasswordPage,
} from '@/features/auth';
import { App } from '@/app/app';
import { routes } from '@/shared/router';
import { PrivatePageTitle } from '@/app/layouts/private/page-title';
import { RootLayout } from '@/app/layouts/root';
import { authMiddleware } from './auth-middleware';
import { guestMiddleware } from './guest-middleware';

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
                import('@/app/layouts/public').then(
                  (module) => module.PublicLayout,
                ),
            },
            children: [
              {
                lazy: {
                  Component: () =>
                    import('@/app/layouts/login').then(
                      (module) => module.LoginLayout,
                    ),
                },
                middleware: [guestMiddleware],
                children: [
                  {
                    path: routes.login.$path(),
                    lazy: {
                      Component: loadLoginPage,
                    },
                  },
                  {
                    path: routes.forgotPassword.$path(),
                    lazy: {
                      Component: loadForgotPasswordPage,
                    },
                  },
                  {
                    path: routes.resetPassword.$path(),
                    lazy: {
                      Component: loadResetPasswordPage,
                    },
                  },
                ],
              },
            ],
          },
          {
            lazy: {
              Component: () =>
                import('@/app/layouts/private').then(
                  (module) => module.PrivateLayout,
                ),
            },
            middleware: [authMiddleware],
            children: [
              {
                path: routes.$path(),
                element: <PrivatePageTitle labelKey="nav-dashboard" />,
              },
              {
                path: routes.patients.$path(),
                element: <PrivatePageTitle labelKey="nav-patients" />,
              },
              {
                path: routes.calendar.$path(),
                element: <PrivatePageTitle labelKey="nav-calendar" />,
              },
              {
                path: routes.employees.$path(),
                element: <PrivatePageTitle labelKey="nav-employees" />,
              },
              {
                path: routes.settings.$path(),
                element: <PrivatePageTitle labelKey="nav-settings" />,
              },
              {
                path: routes.permissions.$path(),
                element: <PrivatePageTitle labelKey="nav-permissions" />,
              },
              {
                path: routes.profile.$path(),
                element: <PrivatePageTitle labelKey="nav-profile" />,
              },
            ],
          },
        ],
      },
    ],
  },
]);
