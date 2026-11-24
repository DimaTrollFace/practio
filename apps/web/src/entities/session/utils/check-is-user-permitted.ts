import {
  checkIsPermissionGranted,
  isRole,
  type Permission,
} from '@practio/permissions';
import type { CurrentUser } from '../types/current-user';

// The API sends role as a string union; isRole narrows it to the shared enum.
export function checkIsUserPermitted(
  user: Pick<CurrentUser, 'role'> | null | undefined,
  permission: Permission,
): boolean {
  if (!user || !isRole(user.role)) return false;

  return checkIsPermissionGranted(user.role, permission);
}
