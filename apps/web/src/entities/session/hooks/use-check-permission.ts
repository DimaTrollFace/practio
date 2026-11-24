import type { Permission } from '@practio/permissions';
import { useCallback } from 'react';
import { useCurrentUserQuery } from '../api/session-api';
import { checkIsUserPermitted } from '../utils/check-is-user-permitted';

// Stable until the role changes, so callers can use it as a memo dependency.
export function useCheckPermission(): (permission: Permission) => boolean {
  const { data: user } = useCurrentUserQuery();
  const role = user?.role;

  return useCallback(
    (permission: Permission) =>
      checkIsUserPermitted(role ? { role } : null, permission),
    [role],
  );
}
