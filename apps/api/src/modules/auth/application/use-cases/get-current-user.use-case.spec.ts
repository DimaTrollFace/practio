import { Role } from '@practio/permissions';
import { describe, expect, it } from 'vitest';
import { UserProfile } from '../../domain/entities/user-profile';
import { UserNotFoundError } from '../../domain/errors/user-not-found.error';
import { UserProfileLookup } from '../ports/out/user-profile-lookup';
import { GetCurrentUserUseCase } from './get-current-user.use-case';

const ada: UserProfile = {
  id: 'user-1',
  email: 'ada@example.com',
  role: Role.Doctor,
  firstName: 'Ada',
  lastName: 'Lovelace',
};

class FakeUserProfileLookup implements UserProfileLookup {
  readonly idsLookedUp: string[] = [];

  constructor(private readonly profiles: readonly UserProfile[]) {}

  async findProfileById(id: string): Promise<UserProfile | null> {
    this.idsLookedUp.push(id);

    return this.profiles.find((candidate) => candidate.id === id) ?? null;
  }
}

describe('GetCurrentUserUseCase', () => {
  it('returns the stored id, email and name', async () => {
    const profiles = new FakeUserProfileLookup([ada]);
    const useCase = new GetCurrentUserUseCase(profiles);

    await expect(useCase.execute(ada.id)).resolves.toEqual(ada);

    expect(profiles.idsLookedUp).toEqual([ada.id]);
  });

  it('throws when the account is gone', async () => {
    const profiles = new FakeUserProfileLookup([]);
    const useCase = new GetCurrentUserUseCase(profiles);

    await expect(useCase.execute('missing')).rejects.toBeInstanceOf(
      UserNotFoundError,
    );

    expect(profiles.idsLookedUp).toEqual(['missing']);
  });
});
