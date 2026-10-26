import { AuthUser } from '../../../domain/entities/auth-user';

export const USER_REPOSITORY = Symbol('USER_REPOSITORY');

export interface UserRepository {
  findByEmail(email: string): Promise<AuthUser | null>;
}
