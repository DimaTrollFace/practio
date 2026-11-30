import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthUser } from '../../domain/entities/auth-user';
import { buildAuthUser } from '../../domain/entities/auth-user.fixture';
import { PasswordResetToken } from '../../domain/entities/password-reset-token';
import { InvalidPasswordResetTokenError } from '../../domain/errors/invalid-password-reset-token.error';
import { PasswordUnchangedError } from '../../domain/errors/password-unchanged.error';
import { PasswordHasher } from '../ports/out/password-hasher';
import {
  ConsumePasswordResetTokenInput,
  PasswordResetTokenRepository,
} from '../ports/out/password-reset-token.repository';
import {
  RefreshSessionRepository,
  RevokeUserSessionsInput,
} from '../ports/out/refresh-session.repository';
import { TokenDigest } from '../ports/out/token-digest';
import { UserLookup } from '../ports/out/user-lookup';
import {
  UpdatePasswordHashInput,
  UserPasswordWriter,
} from '../ports/out/user-password-writer';
import { ResetPasswordUseCase } from './reset-password.use-case';
import { FakeTransactionRunner } from '../../../../shared/transaction-runner.fake';

const NOW = new Date('2026-11-09T12:00:00.000Z');
const RAW_TOKEN = 'raw-token';
const CURRENT_PASSWORD = 'secret';
const NEW_PASSWORD = 'another-secret';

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

  async checkIsMatching(password: string, hash: string): Promise<boolean> {
    this.operations.push('checkIsMatching');
    this.comparisons.push({ password, hash });

    return password === CURRENT_PASSWORD && hash === 'stored-hash';
  }
}

// A write and whether it ran inside TransactionRunner.run.
interface Recorded<T> {
  input: T;
  isInTransaction: boolean;
}

class FakePasswordResetTokenRepository implements PasswordResetTokenRepository {
  private readonly rows: PasswordResetToken[];
  readonly consumed: Recorded<ConsumePasswordResetTokenInput>[] = [];

  constructor(
    rows: readonly PasswordResetToken[],
    private readonly transactions: FakeTransactionRunner,
    private readonly operations: string[],
  ) {
    this.rows = rows.map((row) => ({ ...row }));
  }

  async consume(input: ConsumePasswordResetTokenInput): Promise<boolean> {
    this.operations.push('consume');
    const index = this.rows.findIndex(
      (row) => row.id === input.id && row.userId === input.userId,
    );
    if (index < 0) return false;

    this.rows.splice(index, 1);
    this.consumed.push({ input, isInTransaction: this.transactions.isActive });
    return true;
  }

  async replace(): Promise<void> {
    throw new Error('replace is not used when resetting a password');
  }

  async findByTokenHash(tokenHash: string): Promise<PasswordResetToken | null> {
    const token = this.rows.find((row) => row.tokenHash === tokenHash);
    if (!token) return null;

    return { ...token };
  }
}

class FakePasswordWriter implements UserPasswordWriter {
  readonly writes: Recorded<UpdatePasswordHashInput>[] = [];

  constructor(
    private readonly transactions: FakeTransactionRunner,
    private readonly operations: string[],
    private readonly isAccountPresent: boolean,
  ) {}

  async updatePasswordHash(input: UpdatePasswordHashInput): Promise<boolean> {
    this.operations.push('updatePasswordHash');
    if (!this.isAccountPresent) return false;

    this.writes.push({ input, isInTransaction: this.transactions.isActive });
    return true;
  }
}

// Only revokeUserSessions is used when resetting a password.
class FakeRefreshSessionRepository implements RefreshSessionRepository {
  readonly revocations: Recorded<RevokeUserSessionsInput>[] = [];

  constructor(
    private readonly transactions: FakeTransactionRunner,
    private readonly operations: string[],
  ) {}

  async revokeUserSessions(input: RevokeUserSessionsInput): Promise<void> {
    this.operations.push('revokeUserSessions');
    this.revocations.push({
      input,
      isInTransaction: this.transactions.isActive,
    });
  }

  async save(): Promise<void> {
    throw new Error('save is not used when resetting a password');
  }

  async findByTokenHash(): Promise<never> {
    throw new Error('findByTokenHash is not used when resetting a password');
  }

  async findFamilyHead(): Promise<never> {
    throw new Error('findFamilyHead is not used when resetting a password');
  }

  async rotate(): Promise<boolean> {
    throw new Error('rotate is not used when resetting a password');
  }

  async revokeFamily(): Promise<void> {
    throw new Error('revokeFamily is not used when resetting a password');
  }

  async deleteExpired(): Promise<void> {
    throw new Error('deleteExpired is not used when resetting a password');
  }
}

function createUseCase(options: {
  users?: readonly AuthUser[];
  tokens?: readonly PasswordResetToken[];
  isAccountPresent?: boolean;
}) {
  const operations: string[] = [];
  const transactions = new FakeTransactionRunner();
  const digest = new FakeTokenDigest(operations);
  const tokens = new FakePasswordResetTokenRepository(
    options.tokens ?? [],
    transactions,
    operations,
  );
  const passwords = new FakePasswordHasher(operations);
  const passwordWriter = new FakePasswordWriter(
    transactions,
    operations,
    options.isAccountPresent ?? true,
  );
  const sessions = new FakeRefreshSessionRepository(transactions, operations);

  return {
    useCase: new ResetPasswordUseCase({
      resetTokens: tokens,
      tokenDigest: digest,
      users: new FakeUserLookup(options.users ?? []),
      passwords,
      passwordWriter,
      sessions,
      transactions,
    }),
    digest,
    tokens,
    passwords,
    passwordWriter,
    sessions,
    operations,
  };
}

describe('ResetPasswordUseCase', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('writes nothing for an unknown token', async () => {
    const { useCase, passwordWriter } = createUseCase({});

    await expect(
      useCase.execute({ token: RAW_TOKEN, password: NEW_PASSWORD }),
    ).rejects.toBeInstanceOf(InvalidPasswordResetTokenError);

    expect(passwordWriter.writes).toEqual([]);
  });

  it.each([
    ['expired a moment ago', -1],
    ['expiring right now', 0],
  ])('writes nothing for a token %s', async (_label, offsetMs) => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    const user = buildAuthUser();
    const digest = new FakeTokenDigest([]);
    const { useCase, passwordWriter } = createUseCase({
      users: [user],
      tokens: [
        buildToken(user, digest, {
          expiresAt: new Date(NOW.getTime() + offsetMs),
        }),
      ],
    });

    await expect(
      useCase.execute({ token: RAW_TOKEN, password: NEW_PASSWORD }),
    ).rejects.toBeInstanceOf(InvalidPasswordResetTokenError);

    expect(passwordWriter.writes).toEqual([]);
  });

  it('writes nothing when the account no longer exists', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    const deleted = buildAuthUser();
    const digest = new FakeTokenDigest([]);
    const { useCase, passwordWriter } = createUseCase({
      users: [],
      tokens: [buildToken(deleted, digest)],
    });

    await expect(
      useCase.execute({ token: RAW_TOKEN, password: NEW_PASSWORD }),
    ).rejects.toBeInstanceOf(InvalidPasswordResetTokenError);

    expect(passwordWriter.writes).toEqual([]);
  });

  it('writes nothing when the password is unchanged', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    const user = buildAuthUser();
    const digest = new FakeTokenDigest([]);
    const { useCase, passwordWriter, passwords } = createUseCase({
      users: [user],
      tokens: [buildToken(user, digest)],
    });

    await expect(
      useCase.execute({ token: RAW_TOKEN, password: CURRENT_PASSWORD }),
    ).rejects.toBeInstanceOf(PasswordUnchangedError);

    expect(passwords.comparisons).toEqual([
      { password: CURRENT_PASSWORD, hash: user.passwordHash },
    ]);
    expect(passwordWriter.writes).toEqual([]);
  });

  it('consumes the token, writes the hash and revokes every session in one transaction', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    const user = buildAuthUser();
    const digest = new FakeTokenDigest([]);
    const token = buildToken(user, digest);
    const { useCase, tokens, passwordWriter, sessions, operations } =
      createUseCase({
        users: [user],
        tokens: [token],
      });

    await useCase.execute({ token: RAW_TOKEN, password: NEW_PASSWORD });

    expect(operations).toEqual([
      'digest',
      'checkIsMatching',
      'hash',
      'consume',
      'updatePasswordHash',
      'revokeUserSessions',
    ]);
    expect(tokens.consumed).toEqual([
      { input: { id: token.id, userId: user.id }, isInTransaction: true },
    ]);
    expect(passwordWriter.writes).toEqual([
      {
        input: { userId: user.id, passwordHash: `hashed:${NEW_PASSWORD}` },
        isInTransaction: true,
      },
    ]);
    expect(sessions.revocations).toEqual([
      {
        input: { userId: user.id, exceptFamilyId: null },
        isInTransaction: true,
      },
    ]);
    await expect(tokens.findByTokenHash(token.tokenHash)).resolves.toBeNull();
  });

  // The throw rolls the consumed token back in the real runner.
  it('revokes no session when the account is deleted before the write', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    const user = buildAuthUser();
    const digest = new FakeTokenDigest([]);
    const { useCase, sessions } = createUseCase({
      users: [user],
      tokens: [buildToken(user, digest)],
      isAccountPresent: false,
    });

    await expect(
      useCase.execute({ token: RAW_TOKEN, password: NEW_PASSWORD }),
    ).rejects.toBeInstanceOf(InvalidPasswordResetTokenError);

    expect(sessions.revocations).toEqual([]);
  });

  it('rejects the second of two concurrent resets with the same token', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    const user = buildAuthUser();
    const digest = new FakeTokenDigest([]);
    const { useCase, passwordWriter } = createUseCase({
      users: [user],
      tokens: [buildToken(user, digest)],
    });

    const results = await Promise.allSettled([
      useCase.execute({ token: RAW_TOKEN, password: NEW_PASSWORD }),
      useCase.execute({ token: RAW_TOKEN, password: 'third-secret' }),
    ]);

    expect(results.map((result) => result.status)).toEqual([
      'fulfilled',
      'rejected',
    ]);
    expect(results[1]).toMatchObject({
      reason: expect.any(InvalidPasswordResetTokenError),
    });
    expect(passwordWriter.writes).toHaveLength(1);
  });
});
