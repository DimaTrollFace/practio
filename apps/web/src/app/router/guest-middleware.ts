import { redirect, type MiddlewareFunction } from 'react-router';
import { readCurrentUser } from './read-current-user';
import { routes } from '@/shared/config/routes';

export const guestMiddleware: MiddlewareFunction = async (_, next) => {
  const user = await readCurrentUser();
  if (!user) return next();

  return redirect(routes.$path());
};
