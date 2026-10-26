import { AuthUser } from '../../../domain/entities/auth-user';
import { AuthTokens } from '../../../domain/value-objects/auth-tokens';

export const TOKEN_ISSUER = Symbol('TOKEN_ISSUER');

export interface TokenIssuer {
  issue(user: AuthUser): Promise<AuthTokens>;
}
