import { JwtService } from '@nestjs/jwt';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createTestConfig } from '../../../../../shared/config/testing/create-test-config';
import { buildAuthUser } from '../../../domain/entities/auth-user.fixture';
import { JwtTokenIssuer } from './jwt-token-issuer';

const ACCESS_SECRET = 'access-secret';
const REFRESH_SECRET = 'refresh-secret';
const FIVE_MINUTES_IN_SECONDS = 5 * 60;
const SEVEN_DAYS_IN_SECONDS = 7 * 24 * 60 * 60;
const NOW = new Date('2026-11-02T12:00:00.000Z');

const jwt = new JwtService();

function createIssuer(): JwtTokenIssuer {
  const config = createTestConfig({
    JWT_ACCESS_SECRET: ACCESS_SECRET,
    JWT_REFRESH_SECRET: REFRESH_SECRET,
  });

  return new JwtTokenIssuer(new JwtService(), config);
}

function claimsOf(token: string) {
  const decoded = jwt.decode(token);
  if (!decoded || typeof decoded === 'string') {
    throw new Error('Token did not decode to claims');
  }

  return decoded;
}

function unixSeconds(date: Date): number {
  return Math.floor(date.getTime() / 1000);
}

function freezeTime(at: Date = NOW): void {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(at);
}

describe('JwtTokenIssuer', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('puts the user id, email, role, and access type on the access token', async () => {
    const user = buildAuthUser();

    const tokens = await createIssuer().issue({ user });

    expect(claimsOf(tokens.accessToken)).toEqual({
      sub: user.id,
      email: user.email,
      role: user.role,
      type: 'access',
      iat: expect.any(Number),
      exp: expect.any(Number),
    });
  });

  it('puts the user id and refresh type on the refresh token and omits the email', async () => {
    const user = buildAuthUser();

    const tokens = await createIssuer().issue({ user });

    expect(claimsOf(tokens.refreshToken)).toEqual({
      sub: user.id,
      type: 'refresh',
      jti: expect.any(String),
      iat: expect.any(Number),
      exp: expect.any(Number),
    });
  });

  it('issues a different refresh token when two are signed in the same second', async () => {
    freezeTime();
    const issuer = createIssuer();
    const user = buildAuthUser();
    const deadline = new Date('2026-11-06T12:00:00.000Z');

    const first = await issuer.issue({ user, refreshTokenExpiresAt: deadline });
    const second = await issuer.issue({
      user,
      refreshTokenExpiresAt: deadline,
    });

    expect(second.refreshToken).not.toBe(first.refreshToken);
    expect(second.refreshTokenExpiresAt).toEqual(first.refreshTokenExpiresAt);
  });

  it('signs the access token with the access secret', async () => {
    const user = buildAuthUser();
    const tokens = await createIssuer().issue({ user });

    await expect(
      jwt.verifyAsync(tokens.accessToken, { secret: ACCESS_SECRET }),
    ).resolves.toMatchObject({
      sub: user.id,
      email: user.email,
      type: 'access',
    });
    await expect(
      jwt.verifyAsync(tokens.accessToken, { secret: REFRESH_SECRET }),
    ).rejects.toThrow('invalid signature');
  });

  it('signs the refresh token with the refresh secret', async () => {
    const user = buildAuthUser();
    const tokens = await createIssuer().issue({ user });

    await expect(
      jwt.verifyAsync(tokens.refreshToken, { secret: REFRESH_SECRET }),
    ).resolves.toMatchObject({ sub: user.id, type: 'refresh' });
    await expect(
      jwt.verifyAsync(tokens.refreshToken, { secret: ACCESS_SECRET }),
    ).rejects.toThrow('invalid signature');
  });

  it('expires the access token five minutes after it is issued', async () => {
    freezeTime();

    const tokens = await createIssuer().issue({ user: buildAuthUser() });
    const claims = claimsOf(tokens.accessToken);

    expect(claims.iat).toBe(unixSeconds(NOW));
    expect(claims.exp).toBe(unixSeconds(NOW) + FIVE_MINUTES_IN_SECONDS);
  });

  it('expires the refresh token seven days after it is issued', async () => {
    freezeTime();
    const expectedExpiry = new Date(
      NOW.getTime() + SEVEN_DAYS_IN_SECONDS * 1000,
    );

    const tokens = await createIssuer().issue({ user: buildAuthUser() });

    expect(claimsOf(tokens.refreshToken).iat).toBe(unixSeconds(NOW));
    expect(claimsOf(tokens.refreshToken).exp).toBe(unixSeconds(expectedExpiry));
    expect(tokens.refreshTokenExpiresAt).toEqual(expectedExpiry);
  });

  it('caps the refresh token at a family deadline', async () => {
    freezeTime();
    const deadline = new Date('2026-11-06T12:00:00.000Z');

    const tokens = await createIssuer().issue({
      user: buildAuthUser(),
      refreshTokenExpiresAt: deadline,
    });

    expect(claimsOf(tokens.refreshToken).exp).toBe(unixSeconds(deadline));
    expect(tokens.refreshTokenExpiresAt).toEqual(deadline);
  });

  it('floors a fractional family deadline so the refresh token does not outlive it', async () => {
    freezeTime();
    const deadline = new Date('2026-11-02T12:00:02.900Z');
    const floored = new Date('2026-11-02T12:00:02.000Z');

    const tokens = await createIssuer().issue({
      user: buildAuthUser(),
      refreshTokenExpiresAt: deadline,
    });

    expect(claimsOf(tokens.refreshToken).exp).toBe(unixSeconds(floored));
    expect(tokens.refreshTokenExpiresAt).toEqual(floored);
  });

  it('signs a refresh token when the family deadline is exactly one second away', async () => {
    freezeTime();
    const deadline = new Date(NOW.getTime() + 1000);

    const tokens = await createIssuer().issue({
      user: buildAuthUser(),
      refreshTokenExpiresAt: deadline,
    });

    expect(claimsOf(tokens.refreshToken).exp).toBe(unixSeconds(deadline));
    expect(tokens.refreshTokenExpiresAt).toEqual(deadline);
  });

  it('rejects a family deadline that is less than a second away', async () => {
    freezeTime();

    await expect(
      createIssuer().issue({
        user: buildAuthUser(),
        refreshTokenExpiresAt: new Date(NOW.getTime() + 999),
      }),
    ).rejects.toThrow('Refresh token expiry is not in the future');
  });

  it('keeps the access token lifetime when a family deadline is set', async () => {
    freezeTime();
    const deadline = new Date('2026-11-06T12:00:00.000Z');

    const tokens = await createIssuer().issue({
      user: buildAuthUser(),
      refreshTokenExpiresAt: deadline,
    });

    expect(claimsOf(tokens.accessToken).exp).toBe(
      unixSeconds(NOW) + FIVE_MINUTES_IN_SECONDS,
    );
  });

  it('reads the user id and expiry from a valid refresh token', async () => {
    const user = buildAuthUser();
    const { refreshToken, refreshTokenExpiresAt } = await createIssuer().issue({
      user,
    });

    await expect(createIssuer().read(refreshToken)).resolves.toEqual({
      userId: user.id,
      expiresAt: refreshTokenExpiresAt,
    });
  });

  it('returns null when a refresh token was signed with the access secret', async () => {
    const user = buildAuthUser();
    const token = await jwt.signAsync(
      { sub: user.id, type: 'refresh' },
      { secret: ACCESS_SECRET, expiresIn: 60 },
    );

    await expect(createIssuer().read(token)).resolves.toBeNull();
  });

  it('returns null when a token signed with the refresh secret is not a refresh token', async () => {
    const user = buildAuthUser();
    const token = await jwt.signAsync(
      { sub: user.id, email: user.email, type: 'access' },
      { secret: REFRESH_SECRET, expiresIn: 60 },
    );

    await expect(createIssuer().read(token)).resolves.toBeNull();
  });

  it('returns null when the refresh token has no subject', async () => {
    const token = await jwt.signAsync(
      { type: 'refresh' },
      { secret: REFRESH_SECRET, expiresIn: 60 },
    );

    await expect(createIssuer().read(token)).resolves.toBeNull();
  });

  it('returns null when the refresh token has no expiry', async () => {
    const user = buildAuthUser();
    const token = await jwt.signAsync(
      { sub: user.id, type: 'refresh' },
      { secret: REFRESH_SECRET },
    );

    await expect(createIssuer().read(token)).resolves.toBeNull();
  });

  it('returns null for a malformed token', async () => {
    await expect(createIssuer().read('not-a-jwt')).resolves.toBeNull();
  });

  it('returns null for an expired refresh token', async () => {
    freezeTime();
    const { refreshToken, refreshTokenExpiresAt } = await createIssuer().issue({
      user: buildAuthUser(),
    });
    vi.setSystemTime(refreshTokenExpiresAt);

    await expect(createIssuer().read(refreshToken)).resolves.toBeNull();
  });

  it('reads the user id, email and role from a valid access token', async () => {
    const user = buildAuthUser();
    const { accessToken } = await createIssuer().issue({ user });

    await expect(createIssuer().readAccess(accessToken)).resolves.toEqual({
      userId: user.id,
      email: user.email,
      role: user.role,
    });
  });

  it.each([
    ['is missing', undefined],
    ['is unknown', 'superuser'],
  ])('returns null when the access token role %s', async (_label, role) => {
    const token = await jwt.signAsync(
      { sub: 'user-1', email: 'ada@example.com', role, type: 'access' },
      { secret: ACCESS_SECRET, expiresIn: 60 },
    );

    await expect(createIssuer().readAccess(token)).resolves.toBeNull();
  });

  it('returns null when reading a refresh token as an access token', async () => {
    const { refreshToken } = await createIssuer().issue({
      user: buildAuthUser(),
    });

    await expect(createIssuer().readAccess(refreshToken)).resolves.toBeNull();
  });

  it('returns null when an access token was signed with the refresh secret', async () => {
    const user = buildAuthUser();
    const token = await jwt.signAsync(
      { sub: user.id, email: user.email, type: 'access' },
      { secret: REFRESH_SECRET, expiresIn: 60 },
    );

    await expect(createIssuer().readAccess(token)).resolves.toBeNull();
  });

  it('returns null when a token signed with the access secret is not an access token', async () => {
    const user = buildAuthUser();
    const token = await jwt.signAsync(
      { sub: user.id, email: user.email, type: 'refresh' },
      { secret: ACCESS_SECRET, expiresIn: 60 },
    );

    await expect(createIssuer().readAccess(token)).resolves.toBeNull();
  });

  it('signs both tokens with HS256', async () => {
    const tokens = await createIssuer().issue({ user: buildAuthUser() });
    const accessHeader = jwt.decode(tokens.accessToken, { complete: true });
    const refreshHeader = jwt.decode(tokens.refreshToken, { complete: true });

    expect(accessHeader.header.alg).toBe('HS256');
    expect(refreshHeader.header.alg).toBe('HS256');
  });

  it('returns null for an access token signed with another algorithm', async () => {
    const token = await jwt.signAsync(
      {
        sub: 'user-1',
        email: 'ada@example.com',
        role: 'admin',
        type: 'access',
      },
      { secret: ACCESS_SECRET, algorithm: 'HS512', expiresIn: 60 },
    );

    await expect(createIssuer().readAccess(token)).resolves.toBeNull();
  });

  it('returns null for a refresh token signed with another algorithm', async () => {
    const token = await jwt.signAsync(
      { sub: 'user-1', type: 'refresh' },
      { secret: REFRESH_SECRET, algorithm: 'HS512', expiresIn: 60 },
    );

    await expect(createIssuer().read(token)).resolves.toBeNull();
  });

  it('returns null when the access token has no subject', async () => {
    const token = await jwt.signAsync(
      { email: 'ada@example.com', type: 'access' },
      { secret: ACCESS_SECRET, expiresIn: 60 },
    );

    await expect(createIssuer().readAccess(token)).resolves.toBeNull();
  });

  it('returns null when the access token has no email', async () => {
    const token = await jwt.signAsync(
      { sub: 'user-1', type: 'access' },
      { secret: ACCESS_SECRET, expiresIn: 60 },
    );

    await expect(createIssuer().readAccess(token)).resolves.toBeNull();
  });

  it('returns null for a malformed access token', async () => {
    await expect(createIssuer().readAccess('not-a-jwt')).resolves.toBeNull();
  });

  it('returns null for an expired access token', async () => {
    freezeTime();
    const { accessToken } = await createIssuer().issue({
      user: buildAuthUser(),
    });
    vi.setSystemTime(new Date(NOW.getTime() + FIVE_MINUTES_IN_SECONDS * 1000));

    await expect(createIssuer().readAccess(accessToken)).resolves.toBeNull();
  });
});
