import { route, string } from 'react-router-typesafe-routes';

export const routes = route({
  path: '',
  children: {
    login: route({
      path: 'login',
    }),
    forgotPassword: route({
      path: 'forgot-password',
    }),
    resetPassword: route({
      path: 'reset-password',
      searchParams: { token: string() },
    }),
    patients: route({
      path: 'patients',
      children: {
        new: route({
          path: 'new',
        }),
        // One patient; each tab is a child route.
        detail: route({
          path: ':id',
          children: {
            general: route({
              path: 'general',
            }),
          },
        }),
      },
    }),
    calendar: route({
      path: 'calendar',
    }),
    employees: route({
      path: 'employees',
      children: {
        new: route({
          path: 'new',
        }),
        // One employee; each tab is a child route.
        detail: route({
          path: ':id',
          children: {
            general: route({
              path: 'general',
            }),
            schedules: route({
              path: 'schedules',
            }),
          },
        }),
      },
    }),
    settings: route({
      path: 'settings',
      children: {
        // Clinic-wide settings; each tab is a child route.
        clinic: route({
          path: 'clinic',
          children: {
            general: route({
              path: 'general',
            }),
          },
        }),
        // The genders patients pick from; created and edited in a dialog.
        genders: route({
          path: 'genders',
        }),
      },
    }),
    permissions: route({
      path: 'permissions',
    }),
    // The signed-in user's own account; each tab is a child route.
    profile: route({
      path: 'profile',
      children: {
        general: route({
          path: 'general',
        }),
        security: route({
          path: 'security',
        }),
      },
    }),
  },
});
