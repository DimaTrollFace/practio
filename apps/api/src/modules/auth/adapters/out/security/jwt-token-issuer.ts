import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import {
  RefreshTokenClaims,
  RefreshTokenReader,
} from '../../../application/ports/out/refresh-token-reader';
import { TokenIssuer } from '../../../application/ports/out/token-issuer';
import { AuthUser } from '../../../domain/entities/auth-user';
import { AuthTokens } from '../../../domain/value-objects/auth-tokens';

const ACCESS_TOKEN_TTL_SECONDS = 5 * 60;
export const REFRESH_TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60;

interface AccessTokenPayload {
  sub: string;
  email: string;
  type: 'access';
}

interface RefreshTokenPayload {
  sub: string;
  type: 'refresh';
}

@Injectable()
export class JwtTokenIssuer implements TokenIssuer, RefreshTokenReader {
  private readonly accessSecret: string;
  private readonly refreshSecret: string;

  constructor(
    private readonly jwt: JwtService,
    config: ConfigService,
  ) {
    this.accessSecret = config.getOrThrow('JWT_ACCESS_SECRET');
    this.refreshSecret = config.getOrThrow('JWT_REFRESH_SECRET');
  }

  async issue(user: AuthUser): Promise<AuthTokens> {

    const accessPayload: AccessTokenPayload = {
      sub: user.id,
      email: user.email,
      type: 'access',
    };

    const refreshPayload: RefreshTokenPayload = {
      sub: user.id,
      type: 'refresh',
    };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwt.signAsync(accessPayload, {
        secret: this.accessSecret,
        expiresIn: ACCESS_TOKEN_TTL_SECONDS,
      }),

      this.jwt.signAsync(refreshPayload, {
        secret: this.refreshSecret,
        expiresIn: REFRESH_TOKEN_TTL_SECONDS,
      })
    ]);

    const decoded = this.jwt.decode(refreshToken);
    if (!decoded || typeof decoded === 'string' || typeof decoded.exp !== 'number') {
      throw new Error('Refresh token is missing an expiry');
    }

    return {
      accessToken,
      refreshToken,
      refreshTokenExpiresAt: new Date(decoded.exp * 1000),
    };
  }

  async read(token: string): Promise<RefreshTokenClaims | null> {
    try {
      const payload = await this.jwt.verifyAsync<RefreshTokenPayload & { exp?: number }>(
        token,
        { secret: this.refreshSecret },
      );
      if (payload.type !== 'refresh' || !payload.sub || typeof payload.exp !== 'number') {
        return null;
      }

      return { userId: payload.sub, expiresAt: new Date(payload.exp * 1000) };
    } catch {
      // Expired or malformed tokens are indistinguishable from a missing one.
      return null;
    }
  }
}
