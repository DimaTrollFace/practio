import {
  createParamDecorator,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import { AccessTokenClaims } from '../../../application/ports/out/access-token-reader';

type RequestWithAccessToken = Request & { user?: AccessTokenClaims };

export function currentUser(
  _data: unknown,
  context: ExecutionContext,
): AccessTokenClaims {
  const request = context.switchToHttp().getRequest<RequestWithAccessToken>();
  if (!request.user) throw new UnauthorizedException();

  return request.user;
}

export const CurrentUser = createParamDecorator(currentUser);
