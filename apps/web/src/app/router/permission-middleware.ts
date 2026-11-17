import { redirect, type MiddlewareFunction } from 'react-router';
import { readCurrentUser, userHasPermission } from '@/shared/session';
import { permissionForPath, routes } from '@/shared/router';

// Runs after authMiddleware on the private layout, so every private page is
// checked against the route permission map in shared/router.
// A role without the permission lands on the dashboard.
export const permissionMiddleware: MiddlewareFunction = async (
  { request },
  next,
) => {
  const permission = permissionForPath(new URL(request.url).pathname);
  if (!permission) return next();

  const user = await readCurrentUser();
  if (!userHasPermission(user, permission)) {
    return redirect(routes.$path());
  }

  return next();
};
