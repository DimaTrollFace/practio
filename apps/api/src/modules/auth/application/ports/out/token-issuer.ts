import { AuthUser } from '../../../domain/entities/auth-user';
import { AuthTokens } from '../../../domain/value-objects/auth-tokens';

export const TOKEN_ISSUER = Symbol('TOKEN_ISSUER');

export interface TokenIssuer {
  // refreshTokenExpiresAt caps a rotated token at its family's existing deadline.
  // Login omits it and receives the full refresh lifetime.
  issue(user: AuthUser, refreshTokenExpiresAt?: Date): Promise<AuthTokens>;
}
