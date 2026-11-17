import { SetMetadata } from '@nestjs/common';
import type { Permission } from '@practio/permissions';

export const REQUIRED_PERMISSIONS_KEY = 'requiredPermissions';

// The caller's role must grant every listed permission.
// The global PermissionsGuard in the auth module enforces it.
export const RequirePermissions = (...permissions: Permission[]) =>
  SetMetadata(REQUIRED_PERMISSIONS_KEY, permissions);
