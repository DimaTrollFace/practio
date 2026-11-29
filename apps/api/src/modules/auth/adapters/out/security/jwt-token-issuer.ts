import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { isRole, type Role } from '@practio/permissions';
import { Environment } from '../../../../../shared/config/environment';
import {
  AccessTokenClaims,
  AccessTokenReader,
} from '../../../application/ports/out/access-token-reader';
import {
  RefreshTokenClaims,
  RefreshTokenReader,
} from '../../../application/ports/out/refresh-token-reader';
import {
  IssueTokensInput,
  TokenIssuer,
} from '../../../application/ports/out/token-issuer';
import { AuthTokens } from '../../../domain/value-objects/auth-tokens';

// Signed and accepted only with this algorithm, so a token cannot pick
// another one in its header.
const JWT_ALGORITHM = 'HS256';
const ACCESS_TOKEN_TTL_SECONDS = 5 * 60;
export const REFRESH_TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60;

interface AccessTokenPayload {
  sub: string;
  email: string;
  role: Role;
  type: 'access';
}

interface RefreshTokenPayload {
  sub: string;
  type: 'refresh';
}

@Injectable()
export class JwtTokenIssuer
  implements TokenIssuer, RefreshTokenReader, AccessTokenReader
{
  private readonly accessSecret: string;
  private readonly refreshSecret: string;

  constructor(
    private readonly jwt: JwtService,
    config: ConfigService<Environment, true>,
  ) {
    this.accessSecret = config.get('JWT_ACCESS_SECRET', { infer: true });
    this.refreshSecret = config.get('JWT_REFRESH_SECRET', { infer: true });
  }

  async issue(input: IssueTokensInput): Promise<AuthTokens> {
    const { user, refreshTokenExpiresAt } = input;
    const accessPayload: AccessTokenPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      type: 'access',
    };

    const refreshPayload: RefreshTokenPayload = {
      sub: user.id,
      type: 'refresh',
    };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwt.signAsync(accessPayload, {
        secret: this.accessSecret,
        algorithm: JWT_ALGORITHM,
        expiresIn: ACCESS_TOKEN_TTL_SECONDS,
      }),

      this.jwt.signAsync(refreshPayload, {
        secret: this.refreshSecret,
        algorithm: JWT_ALGORITHM,
        expiresIn: this.refreshExpiresIn(refreshTokenExpiresAt),
        // iat is whole seconds. Two refreshes in that second share sub and exp,
        // so without a unique id they are the same token and the second insert
        // hits the unique token hash.
        jwtid: randomUUID(),
      }),
    ]);

    const decoded = this.jwt.decode(refreshToken);
    if (
      !decoded ||
      typeof decoded === 'string' ||
      typeof decoded.exp !== 'number'
    ) {
      throw new Error('Refresh token is missing an expiry');
    }

    return {
      accessToken,
      refreshToken,
      refreshTokenExpiresAt: new Date(decoded.exp * 1000),
    };
  }

  // A family deadline is an absolute instant. JWT exp is whole seconds, so a
  // remainder under one second cannot be signed without outliving that instant.
  private refreshExpiresIn(refreshTokenExpiresAt?: Date): number {
    if (!refreshTokenExpiresAt) return REFRESH_TOKEN_TTL_SECONDS;

    const expiresIn = Math.floor(
      (refreshTokenExpiresAt.getTime() - Date.now()) / 1000,
    );
    if (expiresIn < 1) {
      throw new Error('Refresh token expiry is not in the future');
    }

    return expiresIn;
  }

  async read(token: string): Promise<RefreshTokenClaims | null> {
    try {
      const payload = await this.jwt.verifyAsync<
        RefreshTokenPayload & { exp?: number }
      >(token, {
        secret: this.refreshSecret,
        algorithms: [JWT_ALGORITHM],
      });
      if (
        payload.type !== 'refresh' ||
        !payload.sub ||
        typeof payload.exp !== 'number'
      ) {
        return null;
      }

      return { userId: payload.sub, expiresAt: new Date(payload.exp * 1000) };
    } catch {
      // Expired or malformed tokens are indistinguishable from a missing one.
      return null;
    }
  }

  async readAccess(token: string): Promise<AccessTokenClaims | null> {
    try {
      const payload = await this.jwt.verifyAsync<AccessTokenPayload>(token, {
        secret: this.accessSecret,
        algorithms: [JWT_ALGORITHM],
      });
      if (
        payload.type !== 'access' ||
        !payload.sub ||
        !payload.email ||
        !isRole(payload.role)
      ) {
        return null;
      }

      return { userId: payload.sub, email: payload.email, role: payload.role };
    } catch {
      // Expired or malformed tokens are indistinguishable from a missing one.
      return null;
    }
  }
}
