import { Injectable, NotImplementedException } from '@nestjs/common';
import { TokenIssuerPort } from '../../application/ports/token-issuer.port';
import { AuthTokens } from '../../domain/auth-tokens';
import { AuthUser } from '../../domain/auth-user';

@Injectable()
export class TokenIssuerAdapter extends TokenIssuerPort {
  async issue(user: AuthUser): Promise<AuthTokens> {
    throw new NotImplementedException();
  }
}
