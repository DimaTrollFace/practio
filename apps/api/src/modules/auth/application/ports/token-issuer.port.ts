import { AuthTokens } from '../../domain/auth-tokens';
import { AuthUser } from '../../domain/auth-user';

export abstract class TokenIssuerPort {
  abstract issue(user: AuthUser): Promise<AuthTokens>;
}
