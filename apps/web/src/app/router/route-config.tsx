import { Navigate, type RouteObject } from 'react-router';
import {
  loadForgotPasswordPage,
  loadLoginPage,
  loadResetPasswordPage,
} from '@/pages/auth';
import {
  loadClinicSettingsGeneralTab,
  loadClinicSettingsLayout,
} from '@/pages/clinic-settings';
import { loadCalendarPage } from '@/pages/calendar';
import { loadDashboardPage } from '@/pages/dashboard';
import { loadGendersPage } from '@/pages/genders';
import { loadNotFoundPage } from '@/pages/not-found';
import {
  loadEmployeeCreatePage,
  loadEmployeeGeneralTab,
  loadEmployeeLayout,
  loadEmployeeSchedulesTab,
  loadEmployeesPage,
} from '@/pages/employees';
import {
  loadPatientCreatePage,
  loadPatientGeneralTab,
  loadPatientLayout,
  loadPatientsPage,
} from '@/pages/patients';
import { loadPermissionsPage } from '@/pages/permissions';
import {
  loadProfileGeneralTab,
  loadProfileLayout,
  loadProfileSecurityTab,
} from '@/pages/profile';
import { App } from '@/app/app';
import {
  loadLoginLayout,
  loadPrivateLayout,
  loadPublicLayout,
} from '@/app/layouts';
import { RootLayout } from '@/app/layouts/root';
import { routes } from '@/shared/config/routes';
import { authMiddleware } from './auth-middleware';
import { guestMiddleware } from './guest-middleware';
import { permissionMiddleware } from './permission-middleware';
import { RouteError } from './route-error';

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
              ErrorBoundary: RouteError,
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
              // Auth first: the permission check reads the signed-in user.
              middleware: [authMiddleware, permissionMiddleware],
              // When the layout or its middleware fails.
              ErrorBoundary: RouteError,
              children: [
                {
                  // When a page fails: it keeps the navigation around it.
                  ErrorBoundary: RouteError,
                  children: [
                    {
                      path: routes.$path(),
                      lazy: {
                        Component: loadDashboardPage,
                      },
                    },
                    {
                      path: routes.patients.$path(),
                      lazy: {
                        Component: loadPatientsPage,
                      },
                    },
                    {
                      path: routes.patients.new.$path(),
                      lazy: {
                        Component: loadPatientCreatePage,
                      },
                    },
                    {
                      path: routes.patients.detail.$path(),
                      lazy: {
                        Component: loadPatientLayout,
                      },
                      children: [
                        {
                          // /patients/:id opens its first tab.
                          index: true,
                          element: (
                            <Navigate
                              to={routes.patients.detail.$.general.$path({
                                relative: true,
                              })}
                              replace
                            />
                          ),
                        },
                        {
                          path: routes.patients.detail.general.$path(),
                          lazy: {
                            Component: loadPatientGeneralTab,
                          },
                        },
                      ],
                    },
                    {
                      path: routes.calendar.$path(),
                      lazy: {
                        Component: loadCalendarPage,
                      },
                    },
                    {
                      path: routes.employees.$path(),
                      lazy: {
                        Component: loadEmployeesPage,
                      },
                    },
                    {
                      path: routes.employees.new.$path(),
                      lazy: {
                        Component: loadEmployeeCreatePage,
                      },
                    },
                    {
                      path: routes.employees.detail.$path(),
                      lazy: {
                        Component: loadEmployeeLayout,
                      },
                      children: [
                        {
                          // /employees/:id opens its first tab.
                          index: true,
                          element: (
                            <Navigate
                              to={routes.employees.detail.$.general.$path({
                                relative: true,
                              })}
                              replace
                            />
                          ),
                        },
                        {
                          path: routes.employees.detail.general.$path(),
                          lazy: {
                            Component: loadEmployeeGeneralTab,
                          },
                        },
                        {
                          path: routes.employees.detail.schedules.$path(),
                          lazy: {
                            Component: loadEmployeeSchedulesTab,
                          },
                        },
                      ],
                    },
                    {
                      path: routes.settings.$path(),
                      children: [
                        {
                          // /settings opens its first page.
                          index: true,
                          element: (
                            <Navigate
                              to={routes.settings.$.clinic.$path({
                                relative: true,
                              })}
                              replace
                            />
                          ),
                        },
                        {
                          path: routes.settings.clinic.$path(),
                          lazy: {
                            Component: loadClinicSettingsLayout,
                          },
                          children: [
                            {
                              // /settings/clinic opens its first tab.
                              index: true,
                              element: (
                                <Navigate
                                  to={routes.settings.clinic.$.general.$path({
                                    relative: true,
                                  })}
                                  replace
                                />
                              ),
                            },
                            {
                              path: routes.settings.clinic.general.$path(),
                              lazy: {
                                Component: loadClinicSettingsGeneralTab,
                              },
                            },
                          ],
                        },
                        {
                          path: routes.settings.genders.$path(),
                          lazy: {
                            Component: loadGendersPage,
                          },
                        },
                      ],
                    },
                    {
                      path: routes.permissions.$path(),
                      lazy: {
                        Component: loadPermissionsPage,
                      },
                    },
                    {
                      path: routes.profile.$path(),
                      lazy: {
                        Component: loadProfileLayout,
                      },
                      children: [
                        {
                          // /profile opens its first tab.
                          index: true,
                          element: (
                            <Navigate
                              to={routes.profile.$.general.$path({
                                relative: true,
                              })}
                              replace
                            />
                          ),
                        },
                        {
                          path: routes.profile.general.$path(),
                          lazy: {
                            Component: loadProfileGeneralTab,
                          },
                        },
                        {
                          path: routes.profile.security.$path(),
                          lazy: {
                            Component: loadProfileSecurityTab,
                          },
                        },
                      ],
                    },
                    {
                      // Any other URL: signed-in users get a 404 in the app shell.
                      path: '*',
                      lazy: {
                        Component: loadNotFoundPage,
                      },
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
  ];
}
