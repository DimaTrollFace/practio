import { hasPermission, isRole, type Permission } from '@practio/permissions';
import { useCallback } from 'react';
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

// Stable until the role changes, so callers can use it as a memo dependency.
export function useHasPermission(): (permission: Permission) => boolean {
  const { data: user } = useCurrentUserQuery();
  const role = user?.role;

  return useCallback(
    (permission: Permission) =>
      userHasPermission(role ? { role } : null, permission),
    [role],
  );
}
