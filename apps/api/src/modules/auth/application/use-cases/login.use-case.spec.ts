import { describe, expect, it, vi } from 'vitest';
import { AuthUser } from '../../domain/entities/auth-user';
import { RefreshSession } from '../../domain/entities/refresh-session';
import { InvalidCredentialsError } from '../../domain/errors/invalid-credentials.error';
import { AuthTokens } from '../../domain/value-objects/auth-tokens';
import { PasswordHasher } from '../ports/out/password-hasher';
import { RefreshSessionRepository } from '../ports/out/refresh-session.repository';
import { TokenDigest } from '../ports/out/token-digest';
import { TokenIssuer } from '../ports/out/token-issuer';
import { UserLookup } from '../ports/out/user-lookup';
import { LoginUseCase } from './login.use-case';

const user: AuthUser = {
  id: 'user-1',
  email: 'ada@example.com',
  passwordHash: 'stored-hash',
};

const tokens: AuthTokens = {
  accessToken: 'access-token',
  refreshToken: 'refresh-token',
  refreshTokenExpiresAt: new Date('2026-11-09T00:00:00.000Z'),
};

const presentedSession: RefreshSession = {
  id: 'session-1',
  userId: user.id,
  expiresAt: tokens.refreshTokenExpiresAt,
  familyId: 'family-1',
  revokedAt: new Date('2026-11-02T12:00:00.000Z'),
};

function createUseCase(found: AuthUser | null, passwordMatches: boolean) {
  const users: UserLookup = {
    findByEmail: vi.fn().mockResolvedValue(found),
    findById: vi.fn(),
  };
  const passwords: PasswordHasher = {
    compare: vi.fn().mockResolvedValue(passwordMatches),
  };
  const issuer: TokenIssuer = {
    issue: vi.fn().mockResolvedValue(tokens),
  };
  const digest: TokenDigest = {
    hash: vi.fn().mockReturnValue('refresh-digest'),
  };
  const sessions: RefreshSessionRepository = {
    save: vi.fn().mockResolvedValue(undefined),
    findByTokenHash: vi.fn(),
    rotate: vi.fn(),
    revokeFamily: vi.fn(),
    deleteExpired: vi.fn(),
  };

  return {
    useCase: new LoginUseCase(users, passwords, issuer, digest, sessions),
    users,
    passwords,
    issuer,
    digest,
    sessions,
  };
}

describe('LoginUseCase', () => {
  it('rejects a wrong password without issuing tokens', async () => {
    const { useCase, passwords, issuer, sessions } = createUseCase(user, false);

    await expect(
      useCase.execute({
        email: user.email,
        password: 'wrong',
        refreshToken: 'old-token',
      }),
    ).rejects.toBeInstanceOf(InvalidCredentialsError);

    expect(passwords.compare).toHaveBeenCalledWith('wrong', user.passwordHash);
    expect(sessions.findByTokenHash).not.toHaveBeenCalled();
    expect(sessions.revokeFamily).not.toHaveBeenCalled();
    expect(issuer.issue).not.toHaveBeenCalled();
    expect(sessions.save).not.toHaveBeenCalled();
  });

  it('rejects a missing user even when the password compare succeeds', async () => {
    const { useCase, issuer, sessions } = createUseCase(null, true);

    await expect(
      useCase.execute({ email: 'missing@example.com', password: 'secret' }),
    ).rejects.toBeInstanceOf(InvalidCredentialsError);

    expect(issuer.issue).not.toHaveBeenCalled();
    expect(sessions.save).not.toHaveBeenCalled();
  });

  it('stores the refresh token digest and returns the issued tokens', async () => {
    const { useCase, issuer, digest, sessions } = createUseCase(user, true);

    await expect(
      useCase.execute({ email: user.email, password: 'secret' }),
    ).resolves.toEqual(tokens);

    expect(issuer.issue).toHaveBeenCalledWith(user);
    expect(digest.hash).toHaveBeenCalledWith(tokens.refreshToken);
    expect(sessions.revokeFamily).not.toHaveBeenCalled();
    expect(sessions.save).toHaveBeenCalledWith({
      userId: user.id,
      tokenHash: 'refresh-digest',
      expiresAt: tokens.refreshTokenExpiresAt,
    });
  });

  it('revokes the presented family before starting a new one', async () => {
    const { useCase, digest, sessions } = createUseCase(user, true);
    sessions.findByTokenHash.mockResolvedValue(presentedSession);

    await expect(
      useCase.execute({
        email: user.email,
        password: 'secret',
        refreshToken: 'old-token',
      }),
    ).resolves.toEqual(tokens);

    expect(digest.hash).toHaveBeenCalledWith('old-token');
    expect(sessions.findByTokenHash).toHaveBeenCalledWith('refresh-digest');
    expect(sessions.revokeFamily).toHaveBeenCalledWith(presentedSession.familyId);
    expect(sessions.revokeFamily.mock.invocationCallOrder[0]).toBeLessThan(
      sessions.save.mock.invocationCallOrder[0],
    );
  });

  it('leaves another user`s family in place', async () => {
    const { useCase, sessions } = createUseCase(user, true);
    sessions.findByTokenHash.mockResolvedValue({
      ...presentedSession,
      userId: 'other-user',
    });

    await expect(
      useCase.execute({
        email: user.email,
        password: 'secret',
        refreshToken: 'old-token',
      }),
    ).resolves.toEqual(tokens);

    expect(sessions.revokeFamily).not.toHaveBeenCalled();
    expect(sessions.save).toHaveBeenCalled();
  });

  it('logs in when the presented refresh token is unknown', async () => {
    const { useCase, sessions } = createUseCase(user, true);
    sessions.findByTokenHash.mockResolvedValue(null);

    await expect(
      useCase.execute({
        email: user.email,
        password: 'secret',
        refreshToken: 'missing-token',
      }),
    ).resolves.toEqual(tokens);

    expect(sessions.revokeFamily).not.toHaveBeenCalled();
    expect(sessions.save).toHaveBeenCalled();
  });

  it('compares the password when the email is unknown, so a missing account is not faster than a wrong password', async () => {
    const { useCase, passwords, issuer, sessions } = createUseCase(null, false);

    await expect(
      useCase.execute({ email: 'missing@example.com', password: 'secret' }),
    ).rejects.toBeInstanceOf(InvalidCredentialsError);

    expect(passwords.compare).toHaveBeenCalledWith('secret', '');
    expect(issuer.issue).not.toHaveBeenCalled();
    expect(sessions.save).not.toHaveBeenCalled();
  });
});
