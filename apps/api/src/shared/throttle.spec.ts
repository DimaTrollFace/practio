import type { ExecutionContext } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { outsideGroup, ThrottleGroup, userOrIpTracker } from './throttle';

class Routes {
  @ThrottleGroup('login')
  login() {
    return undefined;
  }

  list() {
    return undefined;
  }
}

function contextFor(handler: () => unknown): ExecutionContext {
  return { getHandler: () => handler } as unknown as ExecutionContext;
}

const routes = new Routes();

describe('outsideGroup', () => {
  it('applies the limit to a handler tagged with its group', () => {
    expect(outsideGroup('login')(contextFor(routes.login))).toBe(false);
  });

  it('skips the limit for a handler tagged with another group', () => {
    expect(outsideGroup('reset')(contextFor(routes.login))).toBe(true);
  });

  it('skips the limit for an untagged handler', () => {
    expect(outsideGroup('login')(contextFor(routes.list))).toBe(true);
  });
});

describe('userOrIpTracker', () => {
  it('counts a signed-in caller by user, whatever the IP', () => {
    const fromOffice = userOrIpTracker({
      user: { userId: 'u1' },
      ip: '203.0.113.5',
    });
    const fromHome = userOrIpTracker({
      user: { userId: 'u1' },
      ip: '198.51.100.20',
    });

    expect(fromOffice).toBe('user:u1');
    expect(fromHome).toBe(fromOffice);
  });

  it('counts an anonymous caller by IP', () => {
    expect(userOrIpTracker({ ip: '203.0.113.5' })).toBe('ip:203.0.113.5');
  });

  it('never lets a user ID collide with an IP', () => {
    expect(userOrIpTracker({ user: { userId: '203.0.113.5' } })).not.toBe(
      userOrIpTracker({ ip: '203.0.113.5' }),
    );
  });
});
