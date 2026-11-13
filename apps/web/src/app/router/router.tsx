import { createBrowserRouter } from 'react-router';
import {
  loadForgotPasswordPage,
  loadLoginPage,
  loadResetPasswordPage,
} from '@/features/auth';
import { App } from '@/app/app';
import {
  loadLoginLayout,
  loadPrivateLayout,
  loadPublicLayout,
} from '@/app/layouts';
import { RootLayout } from '@/app/layouts/root';
import { routes } from '@/shared/router';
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
              Component: loadPublicLayout,
            },
            children: [
              {
                lazy: {
                  Component: loadLoginLayout,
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
              Component: loadPrivateLayout,
            },
            middleware: [authMiddleware],
            children: [
              {
                path: routes.$path(),
                element: null,
              },
              {
                path: routes.patients.$path(),
                element: null,
              },
              {
                path: routes.calendar.$path(),
                element: null,
              },
              {
                path: routes.employees.$path(),
                element: null,
              },
              {
                path: routes.settings.$path(),
                element: null,
              },
              {
                path: routes.permissions.$path(),
                element: null,
              },
              {
                path: routes.profile.$path(),
                element: null,
              },
            ],
          },
        ],
      },
    ],
  },
]);
