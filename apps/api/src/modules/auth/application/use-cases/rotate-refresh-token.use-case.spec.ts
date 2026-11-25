import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RefreshSession } from '../../domain/entities/refresh-session';
import { AuthUser } from '../../domain/entities/auth-user';
import { buildAuthUser } from '../../domain/entities/auth-user.fixture';
import { InvalidRefreshTokenError } from '../../domain/errors/invalid-refresh-token.error';
import { AuthTokens } from '../../domain/value-objects/auth-tokens';
import {
  NewRefreshSession,
  RefreshFamilyHead,
  RefreshSessionRepository,
  RotateRefreshSessionInput,
} from '../ports/out/refresh-session.repository';
import {
  RefreshTokenClaims,
  RefreshTokenReader,
} from '../ports/out/refresh-token-reader';
import { TokenDigest } from '../ports/out/token-digest';
import { IssueTokensInput, TokenIssuer } from '../ports/out/token-issuer';
import { UserLookup } from '../ports/out/user-lookup';
import { RotateRefreshTokenUseCase } from './rotate-refresh-token.use-case';

const NOW = new Date('2026-11-02T12:00:00.000Z');
const FAMILY_EXPIRES_AT = new Date('2026-11-09T12:00:00.000Z');
// Distinct from the family deadline and from the issued token lifetime, so a test
// can tell which clock the use case actually forwarded.
const CLAIMS_EXPIRES_AT = new Date('2026-12-01T00:00:00.000Z');
const ISSUED_REFRESH_EXPIRES_AT = new Date('2026-11-16T12:00:00.000Z');
const GRACE_WINDOW_MS = 10_000;
const PRESENTED_TOKEN = 'raw-token';
const USER_ID = 'user-1';
const FAMILY_ID = 'family-1';

function at(offsetMs: number): Date {
  return new Date(NOW.getTime() + offsetMs);
}

function digestToken(value: string): string {
  return `digest:${value}`;
}

function buildTokens(overrides: Partial<AuthTokens> = {}): AuthTokens {
  return {
    accessToken: 'next-access',
    refreshToken: 'next-refresh',
    refreshTokenExpiresAt: new Date(ISSUED_REFRESH_EXPIRES_AT),
    ...overrides,
  };
}

function buildSession(overrides: Partial<RefreshSession> = {}): RefreshSession {
  return {
    id: 'session-1',
    userId: USER_ID,
    expiresAt: new Date(FAMILY_EXPIRES_AT),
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

interface LostRotation {
  outcome: 'unchanged' | 'delete' | 'revoke';
  revokedAt?: Date;
  userId?: string;
  successor?: StoredRefreshSession;
}

class FakeRefreshTokenReader implements RefreshTokenReader {
  constructor(private readonly claims: RefreshTokenClaims | null) {}

  async read(token: string): Promise<RefreshTokenClaims | null> {
    if (token !== PRESENTED_TOKEN) return null;

    return this.claims;
  }
}

class FakeTokenDigest implements TokenDigest {
  hash(value: string): string {
    return digestToken(value);
  }
}

class FakeUserLookup implements UserLookup {
  constructor(private readonly user: AuthUser | null) {}

  async findByEmail(): Promise<AuthUser | null> {
    return null;
  }

  async findById(id: string): Promise<AuthUser | null> {
    if (!this.user || this.user.id !== id) return null;

    return this.user;
  }
}

class FakeTokenIssuer implements TokenIssuer {
  readonly issued: Array<{ user: AuthUser; refreshTokenExpiresAt?: Date }> = [];

  constructor(private readonly tokens: AuthTokens) {}

  async issue(input: IssueTokensInput): Promise<AuthTokens> {
    this.issued.push({
      user: { ...input.user },
      refreshTokenExpiresAt: input.refreshTokenExpiresAt
        ? new Date(input.refreshTokenExpiresAt)
        : undefined,
    });

    return this.tokens;
  }
}

class FakeRefreshSessionRepository implements RefreshSessionRepository {
  readonly attemptedRotations: Array<{
    currentId: string;
    successor: NewRefreshSession;
  }> = [];

  private readonly byId = new Map<string, RefreshSession>();
  private readonly tokenHashById = new Map<string, string>();
  private readonly insertedAt = new Map<string, number>();
  private readonly lostRotations = new Map<string, LostRotation>();
  private insertOrder = 0;
  private generated = 1;

  constructor(stored: StoredRefreshSession[]) {
    for (const entry of stored) {
      this.insert(entry);
    }
  }

  failNextRotation(sessionId: string, script: LostRotation): void {
    if (!this.byId.has(sessionId)) {
      throw new Error(`No session ${sessionId} to lose a rotation`);
    }

    this.lostRotations.set(sessionId, script);
  }

  list(): RefreshSession[] {
    return [...this.byId.values()]
      .sort(
        (left, right) =>
          (this.insertedAt.get(left.id) ?? 0) -
          (this.insertedAt.get(right.id) ?? 0),
      )
      .map((session) => this.copy(session));
  }

  async save(): Promise<void> {
    throw new Error('save is not used when rotating a refresh token');
  }

  async findByTokenHash(tokenHash: string): Promise<RefreshSession | null> {
    const match = this.newest(
      [...this.byId.values()].filter(
        (session) => this.tokenHashById.get(session.id) === tokenHash,
      ),
    );
    if (!match) return null;

    return this.copy(match);
  }

  async findFamilyHead(familyId: string): Promise<RefreshFamilyHead> {
    const family = [...this.byId.values()].filter(
      (session) => session.familyId === familyId,
    );
    const active = this.newest(
      family.filter((session) => session.revokedAt === null),
    );
    const previous = this.latestRevoked(
      family.filter((session) => session.revokedAt !== null),
    );

    return {
      active: active ? this.copy(active) : null,
      previousId: previous?.id ?? null,
    };
  }

  async rotate(input: RotateRefreshSessionInput): Promise<boolean> {
    const { currentId, successor } = input;
    this.attemptedRotations.push({
      currentId,
      successor: {
        userId: successor.userId,
        tokenHash: successor.tokenHash,
        expiresAt: new Date(successor.expiresAt),
      },
    });

    const current = this.byId.get(currentId);
    if (!current || current.revokedAt) return false;

    const script = this.lostRotations.get(currentId);
    if (script) {
      this.lostRotations.delete(currentId);
      this.applyLostRotation(current, script);
      return false;
    }

    current.revokedAt = new Date();
    const id = `session-rotated-${this.generated}`;
    this.generated += 1;
    this.insert({
      session: buildSession({
        id,
        userId: successor.userId,
        expiresAt: new Date(successor.expiresAt),
        familyId: current.familyId,
        revokedAt: null,
      }),
      tokenHash: successor.tokenHash,
    });

    return true;
  }

  async revokeFamily(familyId: string): Promise<void> {
    const ids = [...this.byId.values()]
      .filter((session) => session.familyId === familyId)
      .map((session) => session.id);

    for (const id of ids) this.remove(id);
  }

  async revokeUserSessions(): Promise<void> {
    throw new Error(
      'revokeUserSessions is not used when rotating a refresh token',
    );
  }

  async deleteExpired(): Promise<void> {
    throw new Error('deleteExpired is not used when rotating a refresh token');
  }

  private applyLostRotation(
    current: RefreshSession,
    script: LostRotation,
  ): void {
    if (script.outcome === 'unchanged') return;

    if (script.outcome === 'delete') {
      this.remove(current.id);
      return;
    }

    if (!script.revokedAt) {
      throw new Error('A lost rotation that revokes the row needs revokedAt');
    }

    current.revokedAt = new Date(script.revokedAt);
    if (script.userId) current.userId = script.userId;
    if (!script.successor) return;

    this.insert(script.successor);
  }

  private insert(stored: StoredRefreshSession): void {
    if (this.byId.has(stored.session.id)) {
      throw new Error(`Session ${stored.session.id} is already stored`);
    }

    this.insertOrder += 1;
    this.byId.set(stored.session.id, this.copy(stored.session));
    this.tokenHashById.set(stored.session.id, stored.tokenHash);
    this.insertedAt.set(stored.session.id, this.insertOrder);
  }

  private remove(id: string): void {
    this.byId.delete(id);
    this.tokenHashById.delete(id);
    this.insertedAt.delete(id);
  }

  private newest(sessions: RefreshSession[]): RefreshSession | undefined {
    if (sessions.length === 0) return undefined;

    return sessions.reduce((latest, session) => {
      const latestOrder = this.insertedAt.get(latest.id) ?? 0;
      const sessionOrder = this.insertedAt.get(session.id) ?? 0;
      if (sessionOrder > latestOrder) return session;

      return latest;
    });
  }

  private latestRevoked(
    sessions: RefreshSession[],
  ): RefreshSession | undefined {
    if (sessions.length === 0) return undefined;

    return sessions.reduce((latest, session) => {
      const byRevoked =
        (session.revokedAt?.getTime() ?? 0) -
        (latest.revokedAt?.getTime() ?? 0);
      if (byRevoked > 0) return session;
      if (byRevoked < 0) return latest;

      const latestOrder = this.insertedAt.get(latest.id) ?? 0;
      const sessionOrder = this.insertedAt.get(session.id) ?? 0;
      if (sessionOrder > latestOrder) return session;

      return latest;
    });
  }

  private copy(session: RefreshSession): RefreshSession {
    return {
      id: session.id,
      userId: session.userId,
      expiresAt: new Date(session.expiresAt),
      familyId: session.familyId,
      revokedAt: session.revokedAt ? new Date(session.revokedAt) : null,
    };
  }
}

interface CreateOptions {
  claims?: RefreshTokenClaims | null;
  user?: AuthUser | null;
  stored?: StoredRefreshSession[];
  tokens?: AuthTokens;
}

function createUseCase(options: CreateOptions = {}) {
  const user = 'user' in options ? (options.user ?? null) : buildAuthUser();
  const tokens = options.tokens ?? buildTokens();
  const claims =
    'claims' in options
      ? (options.claims ?? null)
      : {
          userId: user?.id ?? USER_ID,
          expiresAt: new Date(CLAIMS_EXPIRES_AT),
        };
  const stored = options.stored ?? [
    row({ session: buildSession({ userId: user?.id ?? USER_ID }) }),
  ];
  const sessions = new FakeRefreshSessionRepository(stored);
  const issuer = new FakeTokenIssuer(tokens);
  const useCase = new RotateRefreshTokenUseCase(
    new FakeRefreshTokenReader(claims),
    new FakeTokenDigest(),
    sessions,
    new FakeUserLookup(user),
    issuer,
  );

  return { useCase, sessions, issuer, tokens, user };
}

interface RefreshRotationInput {
  session: RefreshSession;
  user: AuthUser;
  refreshToken: string;
}

function rotationOf(input: RefreshRotationInput) {
  return {
    currentId: input.session.id,
    successor: {
      userId: input.user.id,
      tokenHash: digestToken(input.refreshToken),
      expiresAt: input.session.expiresAt,
    },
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

  it('rejects an unreadable refresh token without rotating or revoking sessions', async () => {
    const stored = [row({ session: buildSession() }), bystanderRow()];
    const { useCase, sessions, issuer } = createUseCase({
      claims: null,
      stored,
    });

    await expect(useCase.execute(PRESENTED_TOKEN)).rejects.toBeInstanceOf(
      InvalidRefreshTokenError,
    );

    expect(sessions.list()).toEqual(stored.map((entry) => entry.session));
    expect(sessions.attemptedRotations).toEqual([]);
    expect(issuer.issued).toEqual([]);
  });

  it('rejects a token with no stored session without revoking another family', async () => {
    const stored = [bystanderRow()];
    const { useCase, sessions, issuer } = createUseCase({ stored });

    await expect(useCase.execute(PRESENTED_TOKEN)).rejects.toBeInstanceOf(
      InvalidRefreshTokenError,
    );

    expect(sessions.list()).toEqual(stored.map((entry) => entry.session));
    expect(sessions.attemptedRotations).toEqual([]);
    expect(issuer.issued).toEqual([]);
  });

  it('rejects a session that belongs to another user without revoking that family', async () => {
    const user = buildAuthUser();
    const session = buildSession({ userId: 'other-user' });
    const stored = [row({ session }), bystanderRow()];
    const { useCase, sessions, issuer } = createUseCase({ user, stored });

    await expect(useCase.execute(PRESENTED_TOKEN)).rejects.toBeInstanceOf(
      InvalidRefreshTokenError,
    );

    expect(sessions.list()).toEqual(stored.map((entry) => entry.session));
    expect(sessions.attemptedRotations).toEqual([]);
    expect(issuer.issued).toEqual([]);
  });

  it('rejects a session with less than a second left without revoking, even when the account is gone', async () => {
    const session = buildSession({ expiresAt: at(999) });
    const stored = [row({ session }), bystanderRow()];
    const { useCase, sessions, issuer } = createUseCase({ user: null, stored });

    await expect(useCase.execute(PRESENTED_TOKEN)).rejects.toBeInstanceOf(
      InvalidRefreshTokenError,
    );

    expect(sessions.list()).toEqual(stored.map((entry) => entry.session));
    expect(sessions.attemptedRotations).toEqual([]);
    expect(issuer.issued).toEqual([]);
  });

  it('rejects an expired session without revoking, even when the account is gone', async () => {
    const session = buildSession({ expiresAt: at(0) });
    const stored = [row({ session }), bystanderRow()];
    const { useCase, sessions, issuer } = createUseCase({ user: null, stored });

    await expect(useCase.execute(PRESENTED_TOKEN)).rejects.toBeInstanceOf(
      InvalidRefreshTokenError,
    );

    expect(sessions.list()).toEqual(stored.map((entry) => entry.session));
    expect(sessions.attemptedRotations).toEqual([]);
    expect(issuer.issued).toEqual([]);
  });

  it('issues a new pair when exactly one second of family lifetime remains', async () => {
    const user = buildAuthUser();
    const tokens = buildTokens();
    const session = buildSession({ expiresAt: at(1_000) });
    const { useCase, sessions, issuer } = createUseCase({
      user,
      tokens,
      stored: [row({ session })],
    });

    await expect(useCase.execute(PRESENTED_TOKEN)).resolves.toEqual(tokens);

    expect(issuer.issued).toEqual([
      { user, refreshTokenExpiresAt: session.expiresAt },
    ]);
    expect(sessions.attemptedRotations).toEqual([
      rotationOf({ session, user, refreshToken: tokens.refreshToken }),
    ]);
    await expect(
      sessions.findFamilyHead(session.familyId),
    ).resolves.toMatchObject({
      previousId: session.id,
      active: {
        userId: user.id,
        expiresAt: session.expiresAt,
        familyId: session.familyId,
        revokedAt: null,
      },
    });
  });

  it('revokes the family when the account no longer exists', async () => {
    const session = buildSession();
    const bystander = bystanderRow();
    const { useCase, sessions, issuer } = createUseCase({
      user: null,
      stored: [row({ session }), bystander],
    });

    await expect(useCase.execute(PRESENTED_TOKEN)).rejects.toBeInstanceOf(
      InvalidRefreshTokenError,
    );

    expect(sessions.list()).toEqual([bystander.session]);
    expect(sessions.attemptedRotations).toEqual([]);
    expect(issuer.issued).toEqual([]);
  });

  it('returns new tokens and rotates the stored session at the family deadline', async () => {
    const user = buildAuthUser();
    const tokens = buildTokens();
    const session = buildSession();
    const { useCase, sessions, issuer } = createUseCase({
      user,
      tokens,
      stored: [row({ session })],
    });

    await expect(useCase.execute(PRESENTED_TOKEN)).resolves.toEqual(tokens);

    expect(issuer.issued).toEqual([
      { user, refreshTokenExpiresAt: session.expiresAt },
    ]);
    expect(sessions.attemptedRotations).toEqual([
      rotationOf({ session, user, refreshToken: tokens.refreshToken }),
    ]);

    const head = await sessions.findFamilyHead(session.familyId);
    expect(head.previousId).toBe(session.id);
    expect(head.active).toMatchObject({
      userId: user.id,
      expiresAt: session.expiresAt,
      familyId: session.familyId,
      revokedAt: null,
    });
    await expect(
      sessions.findByTokenHash(digestToken(tokens.refreshToken)),
    ).resolves.toEqual(head.active);
    await expect(
      sessions.findByTokenHash(digestToken(PRESENTED_TOKEN)),
    ).resolves.toMatchObject({
      id: session.id,
      revokedAt: NOW,
    });
  });

  it('issues a new pair for the immediate predecessor at the grace deadline', async () => {
    const user = buildAuthUser();
    const tokens = buildTokens();
    const presented = buildSession({ revokedAt: at(-GRACE_WINDOW_MS) });
    const active = buildSession({ id: 'session-2' });
    const { useCase, sessions, issuer } = createUseCase({
      user,
      tokens,
      stored: [
        row({ session: presented }),
        row({ session: active, token: 'active-token' }),
      ],
    });

    await expect(useCase.execute(PRESENTED_TOKEN)).resolves.toEqual(tokens);

    expect(issuer.issued).toEqual([
      { user, refreshTokenExpiresAt: active.expiresAt },
    ]);
    expect(sessions.attemptedRotations).toEqual([
      rotationOf({ session: active, user, refreshToken: tokens.refreshToken }),
    ]);
    await expect(
      sessions.findFamilyHead(presented.familyId),
    ).resolves.toMatchObject({
      previousId: active.id,
      active: {
        userId: user.id,
        expiresAt: active.expiresAt,
        familyId: active.familyId,
        revokedAt: null,
      },
    });
    await expect(
      sessions.findByTokenHash(digestToken(PRESENTED_TOKEN)),
    ).resolves.toMatchObject({
      id: presented.id,
      revokedAt: presented.revokedAt,
    });
  });

  it('issues a new pair when a lost race leaves this token as the immediate predecessor', async () => {
    const user = buildAuthUser();
    const tokens = buildTokens();
    const presented = buildSession();
    const successor = buildSession({ id: 'session-2' });
    const { useCase, sessions, issuer } = createUseCase({
      user,
      tokens,
      stored: [row({ session: presented })],
    });
    sessions.failNextRotation(presented.id, {
      outcome: 'revoke',
      revokedAt: at(0),
      successor: row({ session: successor, token: 'successor-token' }),
    });

    await expect(useCase.execute(PRESENTED_TOKEN)).resolves.toEqual(tokens);

    expect(issuer.issued).toEqual([
      { user, refreshTokenExpiresAt: presented.expiresAt },
      { user, refreshTokenExpiresAt: successor.expiresAt },
    ]);
    expect(sessions.attemptedRotations).toEqual([
      rotationOf({
        session: presented,
        user,
        refreshToken: tokens.refreshToken,
      }),
      rotationOf({
        session: successor,
        user,
        refreshToken: tokens.refreshToken,
      }),
    ]);
    await expect(
      sessions.findFamilyHead(presented.familyId),
    ).resolves.toMatchObject({
      previousId: successor.id,
      active: {
        userId: user.id,
        expiresAt: successor.expiresAt,
        familyId: successor.familyId,
        revokedAt: null,
      },
    });
    expect(
      sessions
        .list()
        .filter((session) => session.familyId === presented.familyId),
    ).toHaveLength(3);
  });

  it('rejects a lost rotation that leaves the session active without revoking the family', async () => {
    const user = buildAuthUser();
    const tokens = buildTokens();
    const session = buildSession();
    const stored = [row({ session }), bystanderRow()];
    const { useCase, sessions, issuer } = createUseCase({
      user,
      tokens,
      stored,
    });
    sessions.failNextRotation(session.id, { outcome: 'unchanged' });

    await expect(useCase.execute(PRESENTED_TOKEN)).rejects.toBeInstanceOf(
      InvalidRefreshTokenError,
    );

    expect(sessions.attemptedRotations).toEqual([
      rotationOf({ session, user, refreshToken: tokens.refreshToken }),
    ]);
    expect(issuer.issued).toEqual([
      { user, refreshTokenExpiresAt: session.expiresAt },
    ]);
    expect(sessions.list()).toEqual(stored.map((entry) => entry.session));
  });

  it('rejects a lost rotation that removes the session without revoking the family', async () => {
    const user = buildAuthUser();
    const tokens = buildTokens();
    const session = buildSession();
    const sibling = buildSession({ id: 'session-2' });
    const { useCase, sessions, issuer } = createUseCase({
      user,
      tokens,
      stored: [
        row({ session }),
        row({ session: sibling, token: 'sibling-token' }),
      ],
    });
    sessions.failNextRotation(session.id, { outcome: 'delete' });

    await expect(useCase.execute(PRESENTED_TOKEN)).rejects.toBeInstanceOf(
      InvalidRefreshTokenError,
    );

    expect(sessions.attemptedRotations).toEqual([
      rotationOf({ session, user, refreshToken: tokens.refreshToken }),
    ]);
    expect(sessions.list()).toEqual([sibling]);
    expect(issuer.issued).toEqual([
      { user, refreshTokenExpiresAt: session.expiresAt },
    ]);
  });

  it('rejects a lost rotation that reassigns the session without revoking the family', async () => {
    const user = buildAuthUser();
    const tokens = buildTokens();
    const presented = buildSession();
    const successor = buildSession({ id: 'session-2' });
    const { useCase, sessions, issuer } = createUseCase({
      user,
      tokens,
      stored: [row({ session: presented })],
    });
    sessions.failNextRotation(presented.id, {
      outcome: 'revoke',
      revokedAt: at(0),
      userId: 'other-user',
      successor: row({ session: successor, token: 'successor-token' }),
    });

    await expect(useCase.execute(PRESENTED_TOKEN)).rejects.toBeInstanceOf(
      InvalidRefreshTokenError,
    );

    expect(sessions.attemptedRotations).toEqual([
      rotationOf({
        session: presented,
        user,
        refreshToken: tokens.refreshToken,
      }),
    ]);
    await expect(
      sessions.findByTokenHash(digestToken('successor-token')),
    ).resolves.toEqual(successor);
    expect(issuer.issued).toEqual([
      { user, refreshTokenExpiresAt: presented.expiresAt },
    ]);
  });

  it('revokes the family when an older token is reused inside the grace window', async () => {
    const presented = buildSession({ id: 'session-1', revokedAt: at(-1_000) });
    const previous = buildSession({ id: 'session-2', revokedAt: at(-1) });
    const active = buildSession({ id: 'session-3' });
    const bystander = bystanderRow();
    const { useCase, sessions, issuer } = createUseCase({
      stored: [
        row({ session: presented }),
        row({ session: previous, token: 'previous-token' }),
        row({ session: active, token: 'active-token' }),
        bystander,
      ],
    });

    await expect(useCase.execute(PRESENTED_TOKEN)).rejects.toBeInstanceOf(
      InvalidRefreshTokenError,
    );

    expect(sessions.list()).toEqual([bystander.session]);
    expect(sessions.attemptedRotations).toEqual([]);
    expect(issuer.issued).toEqual([]);
  });

  it('revokes the family when the immediate predecessor is reused after the grace window', async () => {
    const presented = buildSession({ revokedAt: at(-GRACE_WINDOW_MS - 1) });
    const active = buildSession({ id: 'session-2' });
    const bystander = bystanderRow();
    const { useCase, sessions, issuer } = createUseCase({
      stored: [
        row({ session: presented }),
        row({ session: active, token: 'active-token' }),
        bystander,
      ],
    });

    await expect(useCase.execute(PRESENTED_TOKEN)).rejects.toBeInstanceOf(
      InvalidRefreshTokenError,
    );

    expect(sessions.list()).toEqual([bystander.session]);
    expect(sessions.attemptedRotations).toEqual([]);
    expect(issuer.issued).toEqual([]);
  });

  it('revokes the family when a reused predecessor has no active successor', async () => {
    const presented = buildSession({ revokedAt: at(-1_000) });
    const bystander = bystanderRow();
    const { useCase, sessions, issuer } = createUseCase({
      stored: [row({ session: presented }), bystander],
    });

    await expect(useCase.execute(PRESENTED_TOKEN)).rejects.toBeInstanceOf(
      InvalidRefreshTokenError,
    );

    expect(sessions.list()).toEqual([bystander.session]);
    expect(sessions.attemptedRotations).toEqual([]);
    expect(issuer.issued).toEqual([]);
  });

  it('rejects a grace reuse that loses the rotation race without revoking the family', async () => {
    const user = buildAuthUser();
    const tokens = buildTokens();
    const presented = buildSession({ revokedAt: at(-1_000) });
    const active = buildSession({ id: 'session-2' });
    const { useCase, sessions, issuer } = createUseCase({
      user,
      tokens,
      stored: [
        row({ session: presented }),
        row({ session: active, token: 'active-token' }),
      ],
    });
    sessions.failNextRotation(active.id, { outcome: 'unchanged' });

    await expect(useCase.execute(PRESENTED_TOKEN)).rejects.toBeInstanceOf(
      InvalidRefreshTokenError,
    );

    expect(sessions.attemptedRotations).toEqual([
      rotationOf({ session: active, user, refreshToken: tokens.refreshToken }),
    ]);
    expect(issuer.issued).toEqual([
      { user, refreshTokenExpiresAt: active.expiresAt },
    ]);
    expect(sessions.list()).toEqual([presented, active]);
  });

  it('rejects a grace reuse when the active session has less than a second left without revoking the family', async () => {
    const presented = buildSession({ revokedAt: at(-1_000) });
    const active = buildSession({ id: 'session-2', expiresAt: at(999) });
    const { useCase, sessions, issuer } = createUseCase({
      stored: [
        row({ session: presented }),
        row({ session: active, token: 'active-token' }),
      ],
    });

    await expect(useCase.execute(PRESENTED_TOKEN)).rejects.toBeInstanceOf(
      InvalidRefreshTokenError,
    );

    expect(sessions.list()).toEqual([presented, active]);
    expect(sessions.attemptedRotations).toEqual([]);
    expect(issuer.issued).toEqual([]);
  });
});
