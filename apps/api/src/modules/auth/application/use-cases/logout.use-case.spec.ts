import { describe, expect, it } from 'vitest';
import { RefreshSession } from '../../domain/entities/refresh-session';
import {
  RefreshFamilyHead,
  RefreshSessionRepository,
} from '../ports/out/refresh-session.repository';
import {
  RefreshTokenClaims,
  RefreshTokenReader,
} from '../ports/out/refresh-token-reader';
import { TokenDigest } from '../ports/out/token-digest';
import { LogoutUseCase } from './logout.use-case';

const PRESENTED_TOKEN = 'raw-token';
const USER_ID = 'user-1';
const FAMILY_ID = 'family-1';
const EXPIRES_AT = new Date('2026-11-09T12:00:00.000Z');
const REVOKED_AT = new Date('2026-11-02T12:00:00.000Z');

function digestToken(value: string): string {
  return `digest:${value}`;
}

function copySession(session: RefreshSession): RefreshSession {
  return {
    id: session.id,
    userId: session.userId,
    expiresAt: new Date(session.expiresAt),
    familyId: session.familyId,
    revokedAt: session.revokedAt ? new Date(session.revokedAt) : null,
  };
}

function buildSession(overrides: Partial<RefreshSession> = {}): RefreshSession {
  return {
    id: 'session-1',
    userId: USER_ID,
    expiresAt: new Date(EXPIRES_AT),
    familyId: FAMILY_ID,
    revokedAt: null,
    ...overrides,
  };
}

interface StoredRefreshSession {
  session: RefreshSession;
  tokenHash: string;
}

interface RefreshSessionRowInput {
  session: RefreshSession;
  token?: string;
}

function row(input: RefreshSessionRowInput): StoredRefreshSession {
  return {
    session: input.session,
    tokenHash: digestToken(input.token ?? PRESENTED_TOKEN),
  };
}

function bystanderRow(): StoredRefreshSession {
  return row({
    session: buildSession({
      id: 'session-bystander',
      userId: 'user-2',
      familyId: 'family-2',
    }),
    token: 'bystander-token',
  });
}

function otherLoginRow(): StoredRefreshSession {
  return row({
    session: buildSession({
      id: 'session-other-login',
      familyId: 'family-3',
    }),
    token: 'other-login-token',
  });
}

class FakeRefreshTokenReader implements RefreshTokenReader {
  constructor(private readonly claims: RefreshTokenClaims | null) {}

  async read(token: string): Promise<RefreshTokenClaims | null> {
    if (token !== PRESENTED_TOKEN || !this.claims) return null;

    return {
      userId: this.claims.userId,
      expiresAt: new Date(this.claims.expiresAt),
    };
  }
}

class FakeTokenDigest implements TokenDigest {
  hash(value: string): string {
    return digestToken(value);
  }
}

class FakeRefreshSessionRepository implements RefreshSessionRepository {
  private readonly stored: StoredRefreshSession[];

  constructor(stored: StoredRefreshSession[]) {
    this.stored = stored.map((entry) => ({
      tokenHash: entry.tokenHash,
      session: copySession(entry.session),
    }));
  }

  list(): RefreshSession[] {
    return this.stored.map((entry) => copySession(entry.session));
  }

  async save(): Promise<void> {
    throw new Error('save is not used when logging out');
  }

  async findByTokenHash(tokenHash: string): Promise<RefreshSession | null> {
    const match = this.stored.find((entry) => entry.tokenHash === tokenHash);
    if (!match) return null;

    return copySession(match.session);
  }

  async findFamilyHead(): Promise<RefreshFamilyHead> {
    throw new Error('findFamilyHead is not used when logging out');
  }

  async rotate(): Promise<boolean> {
    throw new Error('rotate is not used when logging out');
  }

  async revokeFamily(familyId: string): Promise<void> {
    for (let index = this.stored.length - 1; index >= 0; index -= 1) {
      if (this.stored[index].session.familyId !== familyId) continue;

      this.stored.splice(index, 1);
    }
  }

  async revokeUserSessions(): Promise<void> {
    throw new Error('revokeUserSessions is not used when logging out');
  }

  async deleteExpired(): Promise<void> {
    throw new Error('deleteExpired is not used when logging out');
  }
}

interface CreateOptions {
  claims?: RefreshTokenClaims | null;
  stored?: StoredRefreshSession[];
}

function createUseCase(options: CreateOptions = {}) {
  const claims =
    'claims' in options
      ? (options.claims ?? null)
      : { userId: USER_ID, expiresAt: new Date(EXPIRES_AT) };
  const stored = options.stored ?? [
    row({ session: buildSession() }),
    bystanderRow(),
  ];
  const sessions = new FakeRefreshSessionRepository(stored);

  return {
    useCase: new LogoutUseCase(
      new FakeRefreshTokenReader(claims),
      new FakeTokenDigest(),
      sessions,
    ),
    sessions,
  };
}

function sessionsOf(stored: StoredRefreshSession[]): RefreshSession[] {
  return stored.map((entry) => entry.session);
}

describe('LogoutUseCase', () => {
  it('leaves every login in place when no refresh token is presented', async () => {
    const stored = [row({ session: buildSession() }), bystanderRow()];
    const { useCase, sessions } = createUseCase({ stored });

    await useCase.execute(undefined);
    await useCase.execute('');

    expect(sessions.list()).toEqual(sessionsOf(stored));
  });

  it('leaves every login in place when the refresh token cannot be read', async () => {
    const stored = [row({ session: buildSession() }), bystanderRow()];
    const { useCase, sessions } = createUseCase({
      claims: null,
      stored,
    });

    await useCase.execute(PRESENTED_TOKEN);

    expect(sessions.list()).toEqual(sessionsOf(stored));
  });

  it('leaves every login in place when the token has no stored session', async () => {
    const stored = [bystanderRow()];
    const { useCase, sessions } = createUseCase({ stored });

    await useCase.execute(PRESENTED_TOKEN);

    expect(sessions.list()).toEqual(sessionsOf(stored));
  });

  it('leaves the family in place when the session belongs to another user', async () => {
    const stored = [
      row({ session: buildSession({ userId: 'other-user' }) }),
      bystanderRow(),
    ];
    const { useCase, sessions } = createUseCase({ stored });

    await useCase.execute(PRESENTED_TOKEN);

    expect(sessions.list()).toEqual(sessionsOf(stored));
  });

  it('deletes the presented login and leaves every other login', async () => {
    const presented = buildSession();
    const replaced = buildSession({
      id: 'session-previous',
      revokedAt: new Date(REVOKED_AT),
    });
    const otherLogin = otherLoginRow();
    const bystander = bystanderRow();
    const { useCase, sessions } = createUseCase({
      stored: [
        row({ session: replaced, token: 'previous-token' }),
        row({ session: presented }),
        otherLogin,
        bystander,
      ],
    });

    await useCase.execute(PRESENTED_TOKEN);

    expect(sessions.list()).toEqual([otherLogin.session, bystander.session]);
  });

  it('deletes the login when the presented token was already replaced', async () => {
    const presented = buildSession({
      id: 'session-previous',
      revokedAt: new Date(REVOKED_AT),
    });
    const current = buildSession({ id: 'session-current' });
    const otherLogin = otherLoginRow();
    const { useCase, sessions } = createUseCase({
      stored: [
        row({ session: presented }),
        row({ session: current, token: 'current-token' }),
        otherLogin,
      ],
    });

    await useCase.execute(PRESENTED_TOKEN);

    expect(sessions.list()).toEqual([otherLogin.session]);
  });
});
