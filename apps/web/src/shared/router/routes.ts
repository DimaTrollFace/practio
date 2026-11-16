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
    }),
    calendar: route({
      path: 'calendar',
    }),
    employees: route({
      path: 'employees',
    }),
    settings: route({
      path: 'settings',
    }),
    permissions: route({
      path: 'permissions',
    }),
    profile: route({
      path: 'profile',
    }),
  },
});
