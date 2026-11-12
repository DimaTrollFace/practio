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
  },
});
