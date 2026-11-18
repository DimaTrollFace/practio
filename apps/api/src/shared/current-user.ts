import {
  createParamDecorator,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import type { Role } from '@practio/permissions';
import type { Request } from 'express';

// The caller, as the global access token guard puts it on the request.
export interface RequestUser {
  userId: string;
  email: string;
  role: Role;
}

type RequestWithUser = Request & { user?: RequestUser };

export function currentUser(
  _data: unknown,
  context: ExecutionContext,
): RequestUser {
  const request = context.switchToHttp().getRequest<RequestWithUser>();
  if (!request.user) throw new UnauthorizedException();

  return request.user;
}

export const CurrentUser = createParamDecorator(currentUser);
