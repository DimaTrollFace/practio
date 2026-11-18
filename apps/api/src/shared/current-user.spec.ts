import { Role } from '@practio/permissions';
import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { currentUser, RequestUser } from './current-user';

const claims: RequestUser = {
  userId: 'user-1',
  email: 'ada@example.com',
  role: Role.Doctor,
};

function httpContext(request: { user?: RequestUser }): ExecutionContext {
  return {
    switchToHttp: () => ({ getRequest: () => request }),
  } as ExecutionContext;
}

describe('currentUser', () => {
  it('returns the access token claims on the request', () => {
    expect(currentUser(undefined, httpContext({ user: claims }))).toEqual(
      claims,
    );
  });

  it('rejects a request that has no access token claims', () => {
    expect(() => currentUser(undefined, httpContext({}))).toThrow(
      UnauthorizedException,
    );
  });
});
