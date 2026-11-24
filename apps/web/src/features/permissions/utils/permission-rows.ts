import {
  checkIsPermissionGranted,
  PERMISSIONS,
  ROLES,
  type Permission,
  type Role,
} from '@practio/permissions';

export type PermissionRow = {
  permission: Permission;
  grants: Record<Role, boolean>;
};

// Built once from the shared role map. A module constant is a stable `data`
// reference, so the table never rebuilds its row model.
export const PERMISSION_ROWS: PermissionRow[] = PERMISSIONS.map(
  (permission) => ({
    permission,
    grants: Object.fromEntries(
      ROLES.map((role) => [role, checkIsPermissionGranted(role, permission)]),
    ) as Record<Role, boolean>,
  }),
);
