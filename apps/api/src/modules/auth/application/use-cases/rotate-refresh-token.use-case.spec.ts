import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RefreshSession } from '../../domain/entities/refresh-session';
import { AuthUser } from '../../domain/entities/auth-user';
import { InvalidRefreshTokenError } from '../../domain/errors/invalid-refresh-token.error';
import { AuthTokens } from '../../domain/value-objects/auth-tokens';
import { RefreshSessionRepository } from '../ports/out/refresh-session.repository';
import { RefreshTokenReader } from '../ports/out/refresh-token-reader';
import { TokenDigest } from '../ports/out/token-digest';
import { TokenIssuer } from '../ports/out/token-issuer';
import { UserLookup } from '../ports/out/user-lookup';
import { RotateRefreshTokenUseCase } from './rotate-refresh-token.use-case';

const NOW = new Date('2026-11-02T12:00:00.000Z');
const GRACE_MS = 10_000;

const user: AuthUser = {
  id: 'user-1',
  email: 'ada@example.com',
  passwordHash: 'stored-hash',
};

const tokens: AuthTokens = {
  accessToken: 'next-access',
  refreshToken: 'next-refresh',
  // Later than the family deadline, so a test can tell the two apart.
  refreshTokenExpiresAt: new Date('2026-11-16T12:00:00.000Z'),
};

const session: RefreshSession = {
  id: 'session-1',
  userId: user.id,
  expiresAt: new Date('2026-11-09T12:00:00.000Z'),
  familyId: 'family-1',
  revokedAt: null,
};

const activeSession: RefreshSession = {
  id: 'session-2',
  userId: user.id,
  expiresAt: session.expiresAt,
  familyId: session.familyId,
  revokedAt: null,
};

function createUseCase(options?: {
  claimsUserId?: string | null;
  session?: RefreshSession | null;
  user?: AuthUser | null;
  rotated?: boolean;
}) {
  const claimsUserId = options?.claimsUserId === undefined ? user.id : options.claimsUserId;
  const foundSession = options && 'session' in options ? options.session : session;
  const foundUser = options && 'user' in options ? options.user : user;

  const refreshTokens: RefreshTokenReader = {
    read: vi.fn().mockResolvedValue(
      claimsUserId === null
        ? null
        : { userId: claimsUserId, expiresAt: session.expiresAt },
    ),
  };
  const digest: TokenDigest = {
    hash: vi.fn((value: string) => `digest:${value}`),
  };
  const sessions: RefreshSessionRepository = {
    save: vi.fn(),
    findByTokenHash: vi.fn().mockResolvedValue(foundSession ?? null),
    findFamilyHead: vi.fn().mockResolvedValue({ active: null, previousId: null }),
    rotate: vi.fn().mockResolvedValue(options?.rotated ?? true),
    revokeFamily: vi.fn().mockResolvedValue(undefined),
    deleteExpired: vi.fn(),
  };
  const users: UserLookup = {
    findByEmail: vi.fn(),
    findById: vi.fn().mockResolvedValue(foundUser ?? null),
  };
  const issuer: TokenIssuer = {
    issue: vi.fn().mockResolvedValue(tokens),
  };

  return {
    useCase: new RotateRefreshTokenUseCase(
      refreshTokens,
      digest,
      sessions,
      users,
      issuer,
    ),
    refreshTokens,
    digest,
    sessions,
    users,
    issuer,
  };
}

describe('RotateRefreshTokenUseCase', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('rejects a token that cannot be read', async () => {
    const { useCase, sessions } = createUseCase({ claimsUserId: null });

    await expect(useCase.execute('raw-token')).rejects.toBeInstanceOf(
      InvalidRefreshTokenError,
    );

    expect(sessions.findByTokenHash).not.toHaveBeenCalled();
    expect(sessions.revokeFamily).not.toHaveBeenCalled();
  });

  it('rejects a token with no stored session', async () => {
    const { useCase, sessions, digest, refreshTokens } = createUseCase({ session: null });

    await expect(useCase.execute('raw-token')).rejects.toBeInstanceOf(
      InvalidRefreshTokenError,
    );

    expect(refreshTokens.read).toHaveBeenCalledWith('raw-token');
    expect(digest.hash).toHaveBeenCalledWith('raw-token');
    expect(sessions.findByTokenHash).toHaveBeenCalledWith('digest:raw-token');
    expect(sessions.revokeFamily).not.toHaveBeenCalled();
  });

  it('rejects a session that belongs to another user', async () => {
    const { useCase, sessions, users } = createUseCase({
      session: { ...session, userId: 'other-user' },
    });

    await expect(useCase.execute('raw-token')).rejects.toBeInstanceOf(
      InvalidRefreshTokenError,
    );

    expect(users.findById).not.toHaveBeenCalled();
    expect(sessions.revokeFamily).not.toHaveBeenCalled();
  });

  it('rejects a session with less than a second of family lifetime left', async () => {
    const { useCase, sessions, users, issuer } = createUseCase({
      session: { ...session, expiresAt: new Date(NOW.getTime() + 999) },
    });

    await expect(useCase.execute('raw-token')).rejects.toBeInstanceOf(
      InvalidRefreshTokenError,
    );

    expect(users.findById).not.toHaveBeenCalled();
    expect(issuer.issue).not.toHaveBeenCalled();
    expect(sessions.revokeFamily).not.toHaveBeenCalled();
  });

  it('rejects an expired session without revoking the family', async () => {
    const { useCase, sessions, users } = createUseCase({
      session: { ...session, expiresAt: NOW },
    });

    await expect(useCase.execute('raw-token')).rejects.toBeInstanceOf(
      InvalidRefreshTokenError,
    );

    expect(sessions.findByTokenHash).toHaveBeenCalled();
    expect(users.findById).not.toHaveBeenCalled();
    expect(sessions.revokeFamily).not.toHaveBeenCalled();
  });

  it('revokes the family when the account no longer exists', async () => {
    const { useCase, sessions, issuer } = createUseCase({ user: null });

    await expect(useCase.execute('raw-token')).rejects.toBeInstanceOf(
      InvalidRefreshTokenError,
    );

    expect(sessions.revokeFamily).toHaveBeenCalledWith(session.familyId);
    expect(issuer.issue).not.toHaveBeenCalled();
  });

  it('issues a new pair when a lost race leaves this token as the immediate predecessor', async () => {
    const { useCase, sessions, issuer } = createUseCase();
    sessions.findByTokenHash
      .mockResolvedValueOnce(session)
      .mockResolvedValueOnce({ ...session, revokedAt: NOW });
    sessions.findFamilyHead.mockResolvedValue({
      active: activeSession,
      previousId: session.id,
    });
    sessions.rotate.mockResolvedValueOnce(false).mockResolvedValueOnce(true);

    await expect(useCase.execute('raw-token')).resolves.toEqual(tokens);

    expect(sessions.revokeFamily).not.toHaveBeenCalled();
    expect(issuer.issue).toHaveBeenCalledWith(user, activeSession.expiresAt);
    expect(sessions.rotate).toHaveBeenLastCalledWith(activeSession.id, {
      userId: user.id,
      tokenHash: `digest:${tokens.refreshToken}`,
      expiresAt: activeSession.expiresAt,
    });
  });

  it('rejects a lost rotation race without revoking the family', async () => {
    const { useCase, sessions } = createUseCase({ rotated: false });

    await expect(useCase.execute('raw-token')).rejects.toBeInstanceOf(
      InvalidRefreshTokenError,
    );

    expect(sessions.rotate).toHaveBeenCalled();
    expect(sessions.revokeFamily).not.toHaveBeenCalled();
  });

  it('issues a new pair for the immediate predecessor inside the grace window', async () => {
    const { useCase, sessions, issuer } = createUseCase({
      session: { ...session, revokedAt: new Date(NOW.getTime() - GRACE_MS) },
    });
    sessions.findFamilyHead.mockResolvedValue({
      active: activeSession,
      previousId: session.id,
    });

    await expect(useCase.execute('raw-token')).resolves.toEqual(tokens);

    expect(sessions.revokeFamily).not.toHaveBeenCalled();
    expect(issuer.issue).toHaveBeenCalledWith(user, activeSession.expiresAt);
    expect(sessions.rotate).toHaveBeenCalledWith(activeSession.id, {
      userId: user.id,
      tokenHash: `digest:${tokens.refreshToken}`,
      expiresAt: activeSession.expiresAt,
    });
  });

  it('revokes the family when an older token is reused inside the grace window', async () => {
    const { useCase, sessions, issuer } = createUseCase({
      session: { ...session, revokedAt: new Date(NOW.getTime() - 1_000) },
    });
    sessions.findFamilyHead.mockResolvedValue({
      active: activeSession,
      previousId: 'session-newer',
    });

    await expect(useCase.execute('raw-token')).rejects.toBeInstanceOf(
      InvalidRefreshTokenError,
    );

    expect(sessions.revokeFamily).toHaveBeenCalledWith(session.familyId);
    expect(issuer.issue).not.toHaveBeenCalled();
  });

  it('revokes the family when the immediate predecessor is reused after the grace window', async () => {
    const { useCase, sessions, issuer } = createUseCase({
      session: {
        ...session,
        revokedAt: new Date(NOW.getTime() - GRACE_MS - 1),
      },
    });
    sessions.findFamilyHead.mockResolvedValue({
      active: activeSession,
      previousId: session.id,
    });

    await expect(useCase.execute('raw-token')).rejects.toBeInstanceOf(
      InvalidRefreshTokenError,
    );

    expect(sessions.revokeFamily).toHaveBeenCalledWith(session.familyId);
    expect(issuer.issue).not.toHaveBeenCalled();
  });

  it('returns new tokens and rotates the stored session', async () => {
    const { useCase, digest, sessions, users, issuer } = createUseCase();

    await expect(useCase.execute('raw-token')).resolves.toEqual(tokens);

    expect(users.findById).toHaveBeenCalledWith(user.id);
    expect(issuer.issue).toHaveBeenCalledWith(user, session.expiresAt);
    expect(digest.hash).toHaveBeenCalledWith(tokens.refreshToken);
    expect(sessions.rotate).toHaveBeenCalledWith(session.id, {
      userId: user.id,
      tokenHash: `digest:${tokens.refreshToken}`,
      expiresAt: session.expiresAt,
    });
    expect(sessions.revokeFamily).not.toHaveBeenCalled();
  });
});
