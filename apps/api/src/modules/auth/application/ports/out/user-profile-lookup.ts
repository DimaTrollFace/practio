import { UserProfile } from '../../../domain/entities/user-profile';

export const USER_PROFILE_LOOKUP = Symbol('USER_PROFILE_LOOKUP');

export interface UserProfileLookup {
  findProfileById(id: string): Promise<UserProfile | null>;
}
