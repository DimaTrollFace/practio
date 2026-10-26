import { Injectable, NotImplementedException } from '@nestjs/common';
import { TokenIssuer } from '../../../application/ports/out/token-issuer';
import { AuthUser } from '../../../domain/entities/auth-user';
import { AuthTokens } from '../../../domain/value-objects/auth-tokens';

@Injectable()
export class JwtTokenIssuer implements TokenIssuer {
  async issue(user: AuthUser): Promise<AuthTokens> {
    throw new NotImplementedException();
  }
}
