import { Role } from '@practio/permissions';
import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { describe, expect, it, vi } from 'vitest';
import {
  AccessTokenClaims,
  AccessTokenReader,
} from '../../../application/ports/out/access-token-reader';
import { AccessTokenGuard } from './access-token.guard';
import { Public } from '../../../../../shared/public.decorator';

const claims: AccessTokenClaims = {
  userId: 'user-1',
  email: 'ada@example.com',
  role: Role.Doctor,
};

type GuardRequest = {
  headers: { authorization?: string | string[] };
  user?: AccessTokenClaims;
};

class PrivateRoutes {
  me(): string {
    return 'me';
  }
}

class MixedRoutes {
  @Public()
  login(): string {
    return 'login';
  }
}

@Public()
class PublicRoutes {
  health(): string {
    return 'ok';
  }
}

interface Route {
  handler: () => string;
  controller: abstract new () => unknown;
}

const privateRoute: Route = {
  handler: PrivateRoutes.prototype.me,
  controller: PrivateRoutes,
};

function httpContext(
  request: GuardRequest,
  route: Route = privateRoute,
): ExecutionContext {
  return {
    switchToHttp: () => ({ getRequest: () => request }),
    getHandler: () => route.handler,
    getClass: () => route.controller,
  } as unknown as ExecutionContext;
}

function createGuard(
  readAccess: AccessTokenReader['readAccess'] = vi.fn(async () => null),
) {
  return {
    guard: new AccessTokenGuard({ readAccess }, new Reflector()),
    readAccess,
  };
}

describe('AccessTokenGuard', () => {
  it.each([
    ['the header is missing', {}],
    [
      'the header is not a string',
      { authorization: ['Bearer', 'access-token'] },
    ],
    ['the scheme is not Bearer', { authorization: 'Basic access-token' }],
    ['the token is empty', { authorization: 'Bearer ' }],
    ['the header has no token', { authorization: 'Bearer' }],
    [
      'the header has more than one token',
      { authorization: 'Bearer access-token extra' },
    ],
  ])('rejects the request when %s', async (_label, headers) => {
    const request: GuardRequest = { headers };
    const { guard, readAccess } = createGuard();

    await expect(
      guard.canActivate(httpContext(request)),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(request).not.toHaveProperty('user');
    expect(readAccess).not.toHaveBeenCalled();
  });

  it('rejects the request when the token cannot be read', async () => {
    const request: GuardRequest = {
      headers: { authorization: 'Bearer access-token' },
    };
    const { guard, readAccess } = createGuard(vi.fn().mockResolvedValue(null));

    await expect(
      guard.canActivate(httpContext(request)),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(request).not.toHaveProperty('user');
    expect(readAccess).toHaveBeenCalledWith('access-token');
  });

  it('attaches the access token claims and allows the request', async () => {
    const request: GuardRequest = {
      headers: { authorization: 'Bearer access-token' },
    };
    const { guard, readAccess } = createGuard(
      vi.fn().mockResolvedValue(claims),
    );

    await expect(guard.canActivate(httpContext(request))).resolves.toBe(true);
    expect(request.user).toEqual(claims);
    expect(readAccess).toHaveBeenCalledWith('access-token');
  });

  it.each([
    [
      'a @Public() handler',
      { handler: MixedRoutes.prototype.login, controller: MixedRoutes },
    ],
    [
      'any handler of a @Public() controller',
      { handler: PublicRoutes.prototype.health, controller: PublicRoutes },
    ],
  ])('lets %s through without a token', async (_label, route) => {
    const request: GuardRequest = { headers: {} };
    const { guard, readAccess } = createGuard();

    await expect(guard.canActivate(httpContext(request, route))).resolves.toBe(
      true,
    );
    expect(request).not.toHaveProperty('user');
    expect(readAccess).not.toHaveBeenCalled();
  });
});
