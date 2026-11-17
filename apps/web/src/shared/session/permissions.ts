import { hasPermission, isRole, type Permission } from '@practio/permissions';
import { useCurrentUserQuery } from './api';
import type { CurrentUser } from './types';

// The API sends role as a string union; isRole narrows it to the shared enum.
export function userHasPermission(
  user: Pick<CurrentUser, 'role'> | null | undefined,
  permission: Permission,
): boolean {
  if (!user || !isRole(user.role)) return false;

  return hasPermission(user.role, permission);
}

export function useHasPermission(): (permission: Permission) => boolean {
  const { data: user } = useCurrentUserQuery();

  return (permission) => userHasPermission(user, permission);
}
