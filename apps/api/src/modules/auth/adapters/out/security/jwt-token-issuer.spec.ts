import { JwtService } from '@nestjs/jwt';
import { describe, expect, it } from 'vitest';
import { AuthUser } from '../../../domain/entities/auth-user';
import { JwtTokenIssuer } from './jwt-token-issuer';

const ACCESS_SECRET = 'access-secret';
const REFRESH_SECRET = 'refresh-secret';

const user: AuthUser = {
  id: 'user-1',
  email: 'ada@example.com',
  passwordHash: 'stored-hash',
};

function createIssuer(): JwtTokenIssuer {
  return new JwtTokenIssuer(new JwtService(), {
    getOrThrow(key: string) {
      if (key === 'JWT_ACCESS_SECRET') return ACCESS_SECRET;
      if (key === 'JWT_REFRESH_SECRET') return REFRESH_SECRET;
      throw new Error(`Unexpected config key ${key}`);
    },
  } as ConstructorParameters<typeof JwtTokenIssuer>[1]);
}

describe('JwtTokenIssuer', () => {
  const jwt = new JwtService();

  it('issues an access token and a refresh token with separate secrets', async () => {
    const tokens = await createIssuer().issue(user);

    const access = jwt.decode(tokens.accessToken);
    const refresh = jwt.decode(tokens.refreshToken);
    expect(access).toMatchObject({
      sub: user.id,
      email: user.email,
      type: 'access',
    });
    expect(refresh).toMatchObject({ sub: user.id, type: 'refresh' });
    expect(refresh).not.toHaveProperty('email');

    await expect(
      jwt.verifyAsync(tokens.accessToken, { secret: ACCESS_SECRET }),
    ).resolves.toMatchObject({ type: 'access' });
    await expect(
      jwt.verifyAsync(tokens.refreshToken, { secret: REFRESH_SECRET }),
    ).resolves.toMatchObject({ type: 'refresh' });
    await expect(
      jwt.verifyAsync(tokens.accessToken, { secret: REFRESH_SECRET }),
    ).rejects.toThrow();

    expect(tokens.refreshTokenExpiresAt).toEqual(
      new Date((refresh as { exp: number }).exp * 1000),
    );
  });

  it('reads a valid refresh token', async () => {
    const { refreshToken, refreshTokenExpiresAt } = await createIssuer().issue(user);

    await expect(createIssuer().read(refreshToken)).resolves.toEqual({
      userId: user.id,
      expiresAt: refreshTokenExpiresAt,
    });
  });

  it('returns null for an access token signed with the refresh secret', async () => {
    const accessShaped = await jwt.signAsync(
      { sub: user.id, email: user.email, type: 'access' },
      { secret: REFRESH_SECRET, expiresIn: 60 },
    );

    await expect(createIssuer().read(accessShaped)).resolves.toBeNull();
  });

  it('returns null for a malformed or expired token', async () => {
    const issuer = createIssuer();
    const expired = await jwt.signAsync(
      { sub: user.id, type: 'refresh' },
      { secret: REFRESH_SECRET, expiresIn: -10 },
    );

    await expect(issuer.read('not-a-jwt')).resolves.toBeNull();
    await expect(issuer.read(expired)).resolves.toBeNull();
  });
});
