import { AuthUser } from '../../../domain/entities/auth-user';

export const USER_LOOKUP = Symbol('USER_LOOKUP');

export interface UserLookup {
  findByEmail(email: string): Promise<AuthUser | null>;
  findById(id: string): Promise<AuthUser | null>;
}
