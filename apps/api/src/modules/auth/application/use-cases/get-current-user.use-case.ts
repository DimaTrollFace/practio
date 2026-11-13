import { UserProfile } from '../../domain/entities/user-profile';
import { UserNotFoundError } from '../../domain/errors/user-not-found.error';
import { UserProfileLookup } from '../ports/out/user-profile-lookup';

export type CurrentUser = UserProfile;

export class GetCurrentUserUseCase {
  constructor(private readonly profiles: UserProfileLookup) {}

  async execute(userId: string): Promise<CurrentUser> {
    const profile = await this.profiles.findProfileById(userId);
    if (!profile) throw new UserNotFoundError();

    return profile;
  }
}
