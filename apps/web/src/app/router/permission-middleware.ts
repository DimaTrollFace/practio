import type { Permission } from '@practio/permissions';
import { redirect, type MiddlewareFunction } from 'react-router';
import { readCurrentUser, userHasPermission } from '@/shared/session';
import { routes } from '@/shared/router';

// Runs after authMiddleware, so the current user is already cached.
// A role without the permission lands on the dashboard.
export function permissionMiddleware(
  permission: Permission,
): MiddlewareFunction {
  return async (_, next) => {
    const user = await readCurrentUser();
    if (!userHasPermission(user, permission)) {
      return redirect(routes.$path());
    }

    return next();
  };
}
