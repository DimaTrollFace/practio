import { AuthUser } from './auth-user';

// One place to update when AuthUser gains a field.
export function buildAuthUser(overrides: Partial<AuthUser> = {}): AuthUser {
  return {
    id: 'user-1',
    email: 'ada@example.com',
    passwordHash: 'stored-hash',
    ...overrides,
  };
}
