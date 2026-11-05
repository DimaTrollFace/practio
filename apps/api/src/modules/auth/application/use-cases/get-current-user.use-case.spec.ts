import { describe, expect, it } from 'vitest';
import { AuthUser } from '../../domain/entities/auth-user';
import { UserNotFoundError } from '../../domain/errors/user-not-found.error';
import { UserLookup } from '../ports/out/user-lookup';
import { GetCurrentUserUseCase } from './get-current-user.use-case';

function buildAuthUser(overrides: Partial<AuthUser> = {}): AuthUser {
  return {
    id: 'user-1',
    email: 'ada@example.com',
    passwordHash: 'stored-hash',
    ...overrides,
  };
}

class FakeUserLookup implements UserLookup {
  readonly idsLookedUp: string[] = [];

  constructor(private readonly users: readonly AuthUser[]) {}

  async findByEmail(): Promise<AuthUser | null> {
    return null;
  }

  async findById(id: string): Promise<AuthUser | null> {
    this.idsLookedUp.push(id);

    const user = this.users.find((candidate) => candidate.id === id);
    if (!user) return null;

    return user;
  }
}

describe('GetCurrentUserUseCase', () => {
  it('returns the stored id and email', async () => {
    const user = buildAuthUser();
    const users = new FakeUserLookup([user]);
    const useCase = new GetCurrentUserUseCase(users);

    await expect(useCase.execute(user.id)).resolves.toEqual({
      id: user.id,
      email: user.email,
    });

    expect(users.idsLookedUp).toEqual([user.id]);
  });

  it('throws when the account is gone', async () => {
    const users = new FakeUserLookup([]);
    const useCase = new GetCurrentUserUseCase(users);

    await expect(useCase.execute('missing')).rejects.toBeInstanceOf(
      UserNotFoundError,
    );

    expect(users.idsLookedUp).toEqual(['missing']);
  });
});
