import { AuthUser } from '../../domain/auth-user';

export abstract class UserRepositoryPort {
  abstract findByEmail(email: string): Promise<AuthUser | null>;
}
