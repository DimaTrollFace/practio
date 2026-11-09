import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthUser } from '../../domain/entities/auth-user';
import { PasswordResetToken } from '../../domain/entities/password-reset-token';
import { InvalidPasswordResetTokenError } from '../../domain/errors/invalid-password-reset-token.error';
import { PasswordUnchangedError } from '../../domain/errors/password-unchanged.error';
import { PasswordHasher } from '../ports/out/password-hasher';
import { PasswordResetTokenRepository } from '../ports/out/password-reset-token.repository';
import { RefreshSessionRepository } from '../ports/out/refresh-session.repository';
import { TokenDigest } from '../ports/out/token-digest';
import { UserLookup } from '../ports/out/user-lookup';
import { UserPasswordWriter } from '../ports/out/user-password-writer';
import { ResetPasswordUseCase } from './reset-password.use-case';

const NOW = new Date('2026-11-09T12:00:00.000Z');
const RAW_TOKEN = 'raw-token';
const CURRENT_PASSWORD = 'secret';
const NEW_PASSWORD = 'another-secret';

function buildUser(overrides: Partial<AuthUser> = {}): AuthUser {
  return {
    id: 'user-1',
    email: 'ada@example.com',
    passwordHash: 'stored-hash',
    ...overrides,
  };
}

function buildToken(
  user: AuthUser,
  digest: TokenDigest,
  overrides: Partial<PasswordResetToken> = {},
): PasswordResetToken {
  return {
    id: 'reset-1',
    userId: user.id,
    tokenHash: digest.hash(RAW_TOKEN),
    expiresAt: new Date(NOW.getTime() + 60_000),
    ...overrides,
  };
}

class FakeUserLookup implements UserLookup {
  constructor(private readonly users: readonly AuthUser[]) {}

  async findByEmail(): Promise<AuthUser | null> {
    return null;
  }

  async findById(id: string): Promise<AuthUser | null> {
    const user = this.users.find((candidate) => candidate.id === id);
    if (!user) return null;

    return user;
  }
}

class FakeTokenDigest implements TokenDigest {
  constructor(private readonly operations: string[]) {}

  hash(value: string): string {
    this.operations.push('digest');
    return `token-digest:${value}`;
  }
}

class FakePasswordHasher implements PasswordHasher {
  readonly comparisons: Array<{ password: string; hash: string }> = [];

  constructor(private readonly operations: string[]) {}

  async hash(password: string): Promise<string> {
    this.operations.push('hash');
    return `hashed:${password}`;
  }

  async compare(password: string, hash: string): Promise<boolean> {
    this.operations.push('compare');
    this.comparisons.push({ password, hash });

    return password === CURRENT_PASSWORD && hash === 'stored-hash';
  }
}

class FakePasswordResetTokenRepository implements PasswordResetTokenRepository {
  readonly deletedIds: string[] = [];
  private readonly rows: PasswordResetToken[];

  constructor(
    rows: readonly PasswordResetToken[],
    private readonly operations: string[],
  ) {
    this.rows = rows.map((row) => ({ ...row }));
  }

  remove(id: string): void {
    const index = this.rows.findIndex((row) => row.id === id);
    if (index < 0) return;

    this.rows.splice(index, 1);
  }

  async replace(): Promise<void> {
    throw new Error('replace is not used when resetting a password');
  }

  async findByTokenHash(tokenHash: string): Promise<PasswordResetToken | null> {
    const token = this.rows.find((row) => row.tokenHash === tokenHash);
    if (!token) return null;

    return { ...token };
  }

  async deleteById(id: string): Promise<void> {
    this.operations.push('deleteById');
    this.deletedIds.push(id);
    this.remove(id);
  }
}

class FakeUserPasswordWriter implements UserPasswordWriter {
  readonly updates: Array<{ id: string; passwordHash: string }> = [];

  constructor(private readonly operations: string[]) {}

  async updatePasswordHash(id: string, passwordHash: string): Promise<void> {
    this.operations.push('updatePasswordHash');
    this.updates.push({ id, passwordHash });
  }
}

class FakeRefreshSessionRepository implements RefreshSessionRepository {
  readonly revokedUserIds: string[] = [];

  constructor(private readonly operations: string[]) {}

  async save(): Promise<void> {
    throw new Error('save is not used when resetting a password');
  }

  async findByTokenHash(): Promise<null> {
    return null;
  }

  async findFamilyHead() {
    return { active: null, previousId: null };
  }

  async rotate(): Promise<boolean> {
    return false;
  }

  async revokeFamily(): Promise<void> {
    throw new Error('revokeFamily is not used when resetting a password');
  }

  async revokeAllForUser(userId: string): Promise<void> {
    this.operations.push('revokeAllForUser');
    this.revokedUserIds.push(userId);
  }

  async deleteExpired(): Promise<void> {
    return;
  }
}

function createUseCase(options: {
  users?: readonly AuthUser[];
  tokens?: readonly PasswordResetToken[];
}) {
  const operations: string[] = [];
  const digest = new FakeTokenDigest(operations);
  const tokens = new FakePasswordResetTokenRepository(
    options.tokens ?? [],
    operations,
  );
  const passwords = new FakePasswordHasher(operations);
  const writer = new FakeUserPasswordWriter(operations);
  const sessions = new FakeRefreshSessionRepository(operations);

  return {
    useCase: new ResetPasswordUseCase(
      tokens,
      digest,
      new FakeUserLookup(options.users ?? []),
      passwords,
      writer,
      sessions,
    ),
    digest,
    tokens,
    passwords,
    writer,
    sessions,
    operations,
  };
}

describe('ResetPasswordUseCase', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('writes nothing for an unknown token', async () => {
    const { useCase, writer, sessions, tokens } = createUseCase({});

    await expect(
      useCase.execute({ token: RAW_TOKEN, password: NEW_PASSWORD }),
    ).rejects.toBeInstanceOf(InvalidPasswordResetTokenError);

    expect(writer.updates).toEqual([]);
    expect(sessions.revokedUserIds).toEqual([]);
    expect(tokens.deletedIds).toEqual([]);
  });

  it('writes nothing for an expired token', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    const user = buildUser();
    const digest = new FakeTokenDigest([]);
    const { useCase, writer, sessions, tokens } = createUseCase({
      users: [user],
      tokens: [
        buildToken(user, digest, {
          expiresAt: new Date(NOW.getTime() - 1),
        }),
      ],
    });

    await expect(
      useCase.execute({ token: RAW_TOKEN, password: NEW_PASSWORD }),
    ).rejects.toBeInstanceOf(InvalidPasswordResetTokenError);

    expect(writer.updates).toEqual([]);
    expect(sessions.revokedUserIds).toEqual([]);
    expect(tokens.deletedIds).toEqual([]);
  });

  it('writes nothing for a token that was already deleted', async () => {
    const user = buildUser();
    const digest = new FakeTokenDigest([]);
    const token = buildToken(user, digest);
    const { useCase, tokens, writer, sessions } = createUseCase({
      users: [user],
      tokens: [token],
    });
    tokens.remove(token.id);

    await expect(
      useCase.execute({ token: RAW_TOKEN, password: NEW_PASSWORD }),
    ).rejects.toBeInstanceOf(InvalidPasswordResetTokenError);

    expect(writer.updates).toEqual([]);
    expect(sessions.revokedUserIds).toEqual([]);
    expect(tokens.deletedIds).toEqual([]);
  });

  it('writes nothing when the password is unchanged', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    const user = buildUser();
    const digest = new FakeTokenDigest([]);
    const { useCase, writer, sessions, tokens, passwords } = createUseCase({
      users: [user],
      tokens: [buildToken(user, digest)],
    });

    await expect(
      useCase.execute({ token: RAW_TOKEN, password: CURRENT_PASSWORD }),
    ).rejects.toBeInstanceOf(PasswordUnchangedError);

    expect(passwords.comparisons).toEqual([
      { password: CURRENT_PASSWORD, hash: user.passwordHash },
    ]);
    expect(writer.updates).toEqual([]);
    expect(sessions.revokedUserIds).toEqual([]);
    expect(tokens.deletedIds).toEqual([]);
  });

  it('updates the hash, revokes sessions, and deletes the token', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    const user = buildUser();
    const digest = new FakeTokenDigest([]);
    const token = buildToken(user, digest);
    const { useCase, writer, sessions, tokens, operations } = createUseCase({
      users: [user],
      tokens: [token],
    });

    await useCase.execute({ token: RAW_TOKEN, password: NEW_PASSWORD });

    expect(operations).toEqual([
      'digest',
      'compare',
      'hash',
      'updatePasswordHash',
      'revokeAllForUser',
      'deleteById',
    ]);
    expect(writer.updates).toEqual([
      { id: user.id, passwordHash: `hashed:${NEW_PASSWORD}` },
    ]);
    expect(sessions.revokedUserIds).toEqual([user.id]);
    expect(tokens.deletedIds).toEqual([token.id]);
    await expect(tokens.findByTokenHash(token.tokenHash)).resolves.toBeNull();
  });
});
