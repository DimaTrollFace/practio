import { Permission } from '@practio/permissions';
import type { RouteObject } from 'react-router';
import {
  loadForgotPasswordPage,
  loadLoginPage,
  loadResetPasswordPage,
} from '@/features/auth';
import { loadEmployeesPage } from '@/features/employees';
import { loadPermissionsPage } from '@/features/permissions';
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
import { permissionMiddleware } from './permission-middleware';

// Kept apart from router.tsx, so tests can mount the tree in a memory router
// without also starting the browser router. A function, because React Router
// writes resolved lazy props onto the route objects it is given: two routers
// must not share one tree.
export function createRouteConfig(): RouteObject[] {
  return [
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
                  middleware: [permissionMiddleware(Permission.PatientsRead)],
                  element: null,
                },
                {
                  path: routes.calendar.$path(),
                  middleware: [permissionMiddleware(Permission.CalendarRead)],
                  element: null,
                },
                {
                  path: routes.employees.$path(),
                  middleware: [permissionMiddleware(Permission.EmployeesRead)],
                  lazy: {
                    Component: loadEmployeesPage,
                  },
                },
                {
                  path: routes.settings.$path(),
                  middleware: [permissionMiddleware(Permission.SettingsManage)],
                  element: null,
                },
                {
                  path: routes.permissions.$path(),
                  middleware: [
                    permissionMiddleware(Permission.PermissionsRead),
                  ],
                  lazy: {
                    Component: loadPermissionsPage,
                  },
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
  ];
}
