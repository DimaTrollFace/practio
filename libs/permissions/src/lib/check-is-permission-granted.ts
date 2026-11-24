import type { Permission } from './permission.js';
import type { Role } from './role.js';
import { ROLE_PERMISSIONS } from './role-permissions.js';

export function permissionsOf(role: Role): readonly Permission[] {
  return ROLE_PERMISSIONS[role] ?? [];
}

export function checkIsPermissionGranted(
  role: Role,
  permission: Permission,
): boolean {
  return permissionsOf(role).includes(permission);
}

export function checkIsEveryPermissionGranted(
  role: Role,
  permissions: readonly Permission[],
): boolean {
  return permissions.every((permission) =>
    checkIsPermissionGranted(role, permission),
  );
}
