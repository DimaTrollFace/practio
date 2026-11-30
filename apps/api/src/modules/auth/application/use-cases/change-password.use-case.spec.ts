import { describe, expect, it } from 'vitest';
import { AuthUser } from '../../domain/entities/auth-user';
import { buildAuthUser } from '../../domain/entities/auth-user.fixture';
import { RefreshSession } from '../../domain/entities/refresh-session';
import { InvalidCurrentPasswordError } from '../../domain/errors/invalid-current-password.error';
import { PasswordUnchangedError } from '../../domain/errors/password-unchanged.error';
import { UserNotFoundError } from '../../domain/errors/user-not-found.error';
import { PasswordHasher } from '../ports/out/password-hasher';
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
import { ChangePasswordUseCase } from './change-password.use-case';
import { FakeTransactionRunner } from '../../../../shared/transaction-runner.fake';

const CURRENT_PASSWORD = 'secret';
const NEW_PASSWORD = 'another-secret';
const REFRESH_TOKEN = 'refresh-token';

// A write and whether it ran inside TransactionRunner.run.
interface Recorded<T> {
  input: T;
  isInTransaction: boolean;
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

class FakePasswordHasher implements PasswordHasher {
  async hash(password: string): Promise<string> {
    return `hashed:${password}`;
  }

  async checkIsMatching(password: string, hash: string): Promise<boolean> {
    return password === CURRENT_PASSWORD && hash === 'stored-hash';
  }
}

class FakeTokenDigest implements TokenDigest {
  hash(value: string): string {
    return `token-digest:${value}`;
  }
}

class FakePasswordWriter implements UserPasswordWriter {
  readonly writes: Recorded<UpdatePasswordHashInput>[] = [];

  constructor(
    private readonly transactions: FakeTransactionRunner,
    private readonly isAccountPresent: boolean,
  ) {}

  async updatePasswordHash(input: UpdatePasswordHashInput): Promise<boolean> {
    if (!this.isAccountPresent) return false;

    this.writes.push({ input, isInTransaction: this.transactions.isActive });
    return true;
  }
}

// Only findByTokenHash and revokeUserSessions are used when changing a password.
class FakeRefreshSessionRepository implements RefreshSessionRepository {
  readonly revocations: Recorded<RevokeUserSessionsInput>[] = [];

  constructor(
    private readonly transactions: FakeTransactionRunner,
    private readonly rows: readonly RefreshSession[],
  ) {}

  async findByTokenHash(tokenHash: string): Promise<RefreshSession | null> {
    const isKnownToken = tokenHash === `token-digest:${REFRESH_TOKEN}`;
    if (!isKnownToken) return null;

    return this.rows[0] ?? null;
  }

  async revokeUserSessions(input: RevokeUserSessionsInput): Promise<void> {
    this.revocations.push({
      input,
      isInTransaction: this.transactions.isActive,
    });
  }

  async save(): Promise<void> {
    throw new Error('save is not used when changing a password');
  }

  async findFamilyHead(): Promise<never> {
    throw new Error('findFamilyHead is not used when changing a password');
  }

  async rotate(): Promise<boolean> {
    throw new Error('rotate is not used when changing a password');
  }

  async revokeFamily(): Promise<void> {
    throw new Error('revokeFamily is not used when changing a password');
  }

  async deleteExpired(): Promise<void> {
    throw new Error('deleteExpired is not used when changing a password');
  }
}

function buildSession(overrides: Partial<RefreshSession> = {}): RefreshSession {
  return {
    id: 'session-1',
    userId: 'user-1',
    expiresAt: new Date('2026-12-01T00:00:00.000Z'),
    familyId: 'family-1',
    revokedAt: null,
    ...overrides,
  };
}

interface CreateUseCaseOptions {
  users?: readonly AuthUser[];
  sessions?: readonly RefreshSession[];
  isAccountPresent?: boolean;
}

function createUseCase(options: CreateUseCaseOptions = {}) {
  const transactions = new FakeTransactionRunner();
  const passwordWriter = new FakePasswordWriter(
    transactions,
    options.isAccountPresent ?? true,
  );
  const sessions = new FakeRefreshSessionRepository(
    transactions,
    options.sessions ?? [buildSession()],
  );
  const useCase = new ChangePasswordUseCase({
    users: new FakeUserLookup(options.users ?? [buildAuthUser()]),
    passwords: new FakePasswordHasher(),
    tokenDigest: new FakeTokenDigest(),
    sessions,
    passwordWriter,
    transactions,
  });

  return { useCase, passwordWriter, sessions };
}

const command = {
  userId: 'user-1',
  currentPassword: CURRENT_PASSWORD,
  newPassword: NEW_PASSWORD,
  refreshToken: REFRESH_TOKEN,
};

describe('ChangePasswordUseCase', () => {
  it('writes the hash and revokes the other families in one transaction', async () => {
    const { useCase, passwordWriter, sessions } = createUseCase();

    await useCase.execute(command);

    expect(passwordWriter.writes).toEqual([
      {
        input: { userId: 'user-1', passwordHash: `hashed:${NEW_PASSWORD}` },
        isInTransaction: true,
      },
    ]);
    expect(sessions.revocations).toEqual([
      {
        input: { userId: 'user-1', exceptFamilyId: 'family-1' },
        isInTransaction: true,
      },
    ]);
  });

  it('writes nothing for a wrong current password', async () => {
    const { useCase, passwordWriter, sessions } = createUseCase();

    await expect(
      useCase.execute({ ...command, currentPassword: 'guess' }),
    ).rejects.toBeInstanceOf(InvalidCurrentPasswordError);

    expect(passwordWriter.writes).toEqual([]);
    expect(sessions.revocations).toEqual([]);
  });

  it('writes nothing when the password is unchanged', async () => {
    const { useCase, passwordWriter, sessions } = createUseCase();

    await expect(
      useCase.execute({ ...command, newPassword: CURRENT_PASSWORD }),
    ).rejects.toBeInstanceOf(PasswordUnchangedError);

    expect(passwordWriter.writes).toEqual([]);
    expect(sessions.revocations).toEqual([]);
  });

  it('rejects a user who no longer exists', async () => {
    const { useCase, passwordWriter } = createUseCase({ users: [] });

    await expect(useCase.execute(command)).rejects.toBeInstanceOf(
      UserNotFoundError,
    );

    expect(passwordWriter.writes).toEqual([]);
  });

  // The throw rolls the transaction back in the real runner.
  it('revokes no session when the account is deleted before the write', async () => {
    const { useCase, sessions } = createUseCase({ isAccountPresent: false });

    await expect(useCase.execute(command)).rejects.toBeInstanceOf(
      UserNotFoundError,
    );

    expect(sessions.revocations).toEqual([]);
  });

  it.each([
    ['no refresh cookie', { refreshToken: undefined }, {}],
    ['an unknown refresh token', { refreshToken: 'unknown' }, {}],
    [
      "another user's refresh token",
      {},
      { sessions: [buildSession({ userId: 'user-2' })] },
    ],
  ])(
    'signs out every device with %s',
    async (_label, commandOverrides, options) => {
      const { useCase, sessions } = createUseCase(options);

      await useCase.execute({ ...command, ...commandOverrides });

      expect(sessions.revocations).toEqual([
        {
          input: { userId: 'user-1', exceptFamilyId: null },
          isInTransaction: true,
        },
      ]);
    },
  );
});
