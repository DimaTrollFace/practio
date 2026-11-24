import { redirect, type MiddlewareFunction } from 'react-router';
import { readCurrentUser } from './read-current-user';
import { routes } from '@/shared/config/routes';

export const authMiddleware: MiddlewareFunction = async (_, next) => {
  const user = await readCurrentUser();
  if (!user) return redirect(routes.login.$path());

  return next();
};
