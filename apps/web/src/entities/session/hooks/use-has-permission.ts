import type { Permission } from '@practio/permissions';
import { useCallback } from 'react';
import { useCurrentUserQuery } from '../api/session-api';
import { userHasPermission } from '../utils/user-has-permission';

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
