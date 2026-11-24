import { type ExecutionContext, SetMetadata } from '@nestjs/common';

export const THROTTLE_GROUP_KEY = 'throttleGroup';

/** Routes that share the stricter 15-minute auth limits. */
export type ThrottleGroup = 'login' | 'reset';

// Puts a handler under a named group's limits (see `outsideGroup`). Every
// route also gets the global `default` limit.
export const ThrottleGroup = (group: ThrottleGroup) =>
  SetMetadata(THROTTLE_GROUP_KEY, group);

// A named limit's `skipIf`: it applies only to handlers tagged with `group`.
// `skipIf` gets no Reflector, so this reads the metadata directly.
export function outsideGroup(
  group: ThrottleGroup,
): (context: ExecutionContext) => boolean {
  return (context) =>
    Reflect.getMetadata(THROTTLE_GROUP_KEY, context.getHandler()) !== group;
}

// The global guard runs after the access token guard, so a signed-in caller
// is counted by user (one person on many devices shares a count) and anyone
// else by IP. The prefixes keep a user ID from ever matching an IP.
export function userOrIpTracker(req: Record<string, any>): string {
  const userId = req.user?.userId;
  if (typeof userId === 'string' && userId) return `user:${userId}`;

  const ip = typeof req.ip === 'string' ? req.ip : '';

  return `ip:${ip}`;
}
