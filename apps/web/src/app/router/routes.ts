import { route } from 'react-router-typesafe-routes';

export const routes = route({
  path: '',
  children: {
    login: route({
      path: 'login',
    }),
    forgotPassword: route({
      path: 'forgot-password',
    }),
  }
});
