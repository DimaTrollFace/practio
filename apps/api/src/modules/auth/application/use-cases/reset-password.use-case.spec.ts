import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthUser } from '../../domain/entities/auth-user';
import { buildAuthUser } from '../../domain/entities/auth-user.fixture';
import { PasswordResetToken } from '../../domain/entities/password-reset-token';
import { InvalidPasswordResetTokenError } from '../../domain/errors/invalid-password-reset-token.error';
import { PasswordUnchangedError } from '../../domain/errors/password-unchanged.error';
import { PasswordHasher } from '../ports/out/password-hasher';
import {
  CompletePasswordResetInput,
  PasswordResetCompletion,
} from '../ports/out/password-reset-completion';
import { PasswordResetTokenRepository } from '../ports/out/password-reset-token.repository';
import { TokenDigest } from '../ports/out/token-digest';
import { UserLookup } from '../ports/out/user-lookup';
import { ResetPasswordUseCase } from './reset-password.use-case';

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

class FakePasswordResetTokenRepository implements PasswordResetTokenRepository {
  private readonly rows: PasswordResetToken[];

  constructor(rows: readonly PasswordResetToken[]) {
    this.rows = rows.map((row) => ({ ...row }));
  }

  remove(id: string): boolean {
    const index = this.rows.findIndex((row) => row.id === id);
    if (index < 0) return false;

    this.rows.splice(index, 1);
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

class FakePasswordResetCompletion implements PasswordResetCompletion {
  readonly completions: CompletePasswordResetInput[] = [];

  constructor(
    private readonly tokens: FakePasswordResetTokenRepository,
    private readonly operations: string[],
  ) {}

  async complete(input: CompletePasswordResetInput): Promise<boolean> {
    this.operations.push('complete');
    if (!this.tokens.remove(input.tokenId)) return false;

    this.completions.push(input);
    return true;
  }
}

function createUseCase(options: {
  users?: readonly AuthUser[];
  tokens?: readonly PasswordResetToken[];
}) {
  const operations: string[] = [];
  const digest = new FakeTokenDigest(operations);
  const tokens = new FakePasswordResetTokenRepository(options.tokens ?? []);
  const passwords = new FakePasswordHasher(operations);
  const completion = new FakePasswordResetCompletion(tokens, operations);

  return {
    useCase: new ResetPasswordUseCase(
      tokens,
      digest,
      new FakeUserLookup(options.users ?? []),
      passwords,
      completion,
    ),
    digest,
    tokens,
    passwords,
    completion,
    operations,
  };
}

describe('ResetPasswordUseCase', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('writes nothing for an unknown token', async () => {
    const { useCase, completion } = createUseCase({});

    await expect(
      useCase.execute({ token: RAW_TOKEN, password: NEW_PASSWORD }),
    ).rejects.toBeInstanceOf(InvalidPasswordResetTokenError);

    expect(completion.completions).toEqual([]);
  });

  it.each([
    ['expired a moment ago', -1],
    ['expiring right now', 0],
  ])('writes nothing for a token %s', async (_label, offsetMs) => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    const user = buildAuthUser();
    const digest = new FakeTokenDigest([]);
    const { useCase, completion } = createUseCase({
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

    expect(completion.completions).toEqual([]);
  });

  it('writes nothing when the account no longer exists', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    const deleted = buildAuthUser();
    const digest = new FakeTokenDigest([]);
    const { useCase, completion } = createUseCase({
      users: [],
      tokens: [buildToken(deleted, digest)],
    });

    await expect(
      useCase.execute({ token: RAW_TOKEN, password: NEW_PASSWORD }),
    ).rejects.toBeInstanceOf(InvalidPasswordResetTokenError);

    expect(completion.completions).toEqual([]);
  });

  it('writes nothing when the password is unchanged', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    const user = buildAuthUser();
    const digest = new FakeTokenDigest([]);
    const { useCase, completion, passwords } = createUseCase({
      users: [user],
      tokens: [buildToken(user, digest)],
    });

    await expect(
      useCase.execute({ token: RAW_TOKEN, password: CURRENT_PASSWORD }),
    ).rejects.toBeInstanceOf(PasswordUnchangedError);

    expect(passwords.comparisons).toEqual([
      { password: CURRENT_PASSWORD, hash: user.passwordHash },
    ]);
    expect(completion.completions).toEqual([]);
  });

  it('completes the reset with the new hash for that token and user', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    const user = buildAuthUser();
    const digest = new FakeTokenDigest([]);
    const token = buildToken(user, digest);
    const { useCase, completion, tokens, operations } = createUseCase({
      users: [user],
      tokens: [token],
    });

    await useCase.execute({ token: RAW_TOKEN, password: NEW_PASSWORD });

    expect(operations).toEqual([
      'digest',
      'checkIsMatching',
      'hash',
      'complete',
    ]);
    expect(completion.completions).toEqual([
      {
        tokenId: token.id,
        userId: user.id,
        passwordHash: `hashed:${NEW_PASSWORD}`,
      },
    ]);
    await expect(tokens.findByTokenHash(token.tokenHash)).resolves.toBeNull();
  });

  it('rejects the second of two concurrent resets with the same token', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    const user = buildAuthUser();
    const digest = new FakeTokenDigest([]);
    const { useCase, completion } = createUseCase({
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
    expect(completion.completions).toHaveLength(1);
  });
});
