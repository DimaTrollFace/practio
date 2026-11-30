import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Permission, Role } from '@practio/permissions';
import { describe, expect, it } from 'vitest';
import { RequirePermissions } from '../../../../../shared/require-permissions';
import type { AccessTokenClaims } from '../../../application/ports/out/access-token-reader';
import { PermissionsGuard } from './permissions.guard';

class Routes {
  open(): string {
    return 'open';
  }

  @RequirePermissions(Permission.EmployeesRead)
  employees(): string {
    return 'employees';
  }

  @RequirePermissions(Permission.EmployeesRead, Permission.EmployeesWrite)
  manageStaff(): string {
    return 'manageStaff';
  }
}

function httpContext(
  handler: keyof Routes,
  user?: AccessTokenClaims,
): ExecutionContext {
  return {
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
    getHandler: () => Routes.prototype[handler],
    getClass: () => Routes,
  } as unknown as ExecutionContext;
}

function claims(role: Role): AccessTokenClaims {
  return { userId: 'user-1', email: 'ada@example.com', role };
}

describe('PermissionsGuard', () => {
  const guard = new PermissionsGuard(new Reflector());

  it('allows a route without required permissions', () => {
    expect(guard.canActivate(httpContext('open'))).toBe(true);
  });

  it('allows a role that has every required permission', () => {
    expect(
      guard.canActivate(httpContext('manageStaff', claims(Role.Admin))),
    ).toBe(true);
  });

  it('forbids a role that lacks one required permission', () => {
    expect(() =>
      guard.canActivate(httpContext('manageStaff', claims(Role.Doctor))),
    ).toThrow(ForbiddenException);
  });

  it('forbids a request without claims on a protected route', () => {
    expect(() => guard.canActivate(httpContext('employees'))).toThrow(
      ForbiddenException,
    );
  });
});
