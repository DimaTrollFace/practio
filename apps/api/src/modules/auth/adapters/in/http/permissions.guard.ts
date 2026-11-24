import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import {
  checkIsEveryPermissionGranted,
  type Permission,
} from '@practio/permissions';
import type { Request } from 'express';
import { REQUIRED_PERMISSIONS_KEY } from '../../../../../shared/require-permissions';
import type { AccessTokenClaims } from '../../../application/ports/out/access-token-reader';

type RequestWithAccessToken = Request & { user?: AccessTokenClaims };

// Runs after AccessTokenGuard, so request.user is set on protected routes.
@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<Permission[] | undefined>(
      REQUIRED_PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!required?.length) return true;

    const { user } = context
      .switchToHttp()
      .getRequest<RequestWithAccessToken>();
    if (!user || !checkIsEveryPermissionGranted(user.role, required)) {
      throw new ForbiddenException();
    }

    return true;
  }
}
