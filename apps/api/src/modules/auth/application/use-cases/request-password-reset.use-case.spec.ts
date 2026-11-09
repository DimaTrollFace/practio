import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthUser } from '../../domain/entities/auth-user';
import { PasswordResetToken } from '../../domain/entities/password-reset-token';
import { PasswordResetConfig } from '../ports/out/password-reset-config';
import {
  PasswordResetNotification,
  PasswordResetNotifier,
} from '../ports/out/password-reset-notifier';
import {
  NewPasswordResetToken,
  PasswordResetTokenRepository,
} from '../ports/out/password-reset-token.repository';
import { TokenDigest } from '../ports/out/token-digest';
import { UserLookup } from '../ports/out/user-lookup';
import { RequestPasswordResetUseCase } from './request-password-reset.use-case';

const TTL_SECONDS = 1800;
const NOW = new Date('2026-11-09T12:00:00.000Z');

function buildAuthUser(overrides: Partial<AuthUser> = {}): AuthUser {
  return {
    id: 'user-1',
    email: 'ada@example.com',
    passwordHash: 'stored-hash',
    ...overrides,
  };
}

function expiresAt(from: Date): Date {
  return new Date(from.getTime() + TTL_SECONDS * 1000);
}

class FakeUserLookup implements UserLookup {
  readonly emailsLookedUp: string[] = [];

  constructor(private readonly users: readonly AuthUser[]) {}

  async findByEmail(email: string): Promise<AuthUser | null> {
    this.emailsLookedUp.push(email);

    const user = this.users.find((candidate) => candidate.email === email);
    if (!user) return null;

    return user;
  }

  async findById(id: string): Promise<AuthUser | null> {
    const user = this.users.find((candidate) => candidate.id === id);
    if (!user) return null;

    return user;
  }
}

class FakeTokenDigest implements TokenDigest {
  readonly hashed: string[] = [];

  hash(value: string): string {
    this.hashed.push(value);
    return `token-digest:${value}`;
  }
}

class FakePasswordResetTokenRepository implements PasswordResetTokenRepository {
  readonly rows: NewPasswordResetToken[] = [];

  async replace(token: NewPasswordResetToken): Promise<void> {
    const kept = this.rows.filter((row) => row.userId !== token.userId);
    this.rows.length = 0;
    this.rows.push(...kept, {
      userId: token.userId,
      tokenHash: token.tokenHash,
      expiresAt: new Date(token.expiresAt),
    });
  }

  async findByTokenHash(): Promise<PasswordResetToken | null> {
    return null;
  }

  async deleteById(): Promise<void> {
    return;
  }
}

class FakePasswordResetConfig implements PasswordResetConfig {
  constructor(private readonly ttl: number) {}

  ttlSeconds(): number {
    return this.ttl;
  }
}

class FakePasswordResetNotifier implements PasswordResetNotifier {
  readonly sent: PasswordResetNotification[] = [];

  async notify(notification: PasswordResetNotification): Promise<void> {
    this.sent.push({
      email: notification.email,
      rawToken: notification.rawToken,
    });
  }
}

function createUseCase(options: { users: readonly AuthUser[] }) {
  const users = new FakeUserLookup(options.users);
  const tokens = new FakePasswordResetTokenRepository();
  const digest = new FakeTokenDigest();
  const notifier = new FakePasswordResetNotifier();
  const config = new FakePasswordResetConfig(TTL_SECONDS);

  return {
    useCase: new RequestPasswordResetUseCase(
      users,
      tokens,
      digest,
      notifier,
      config,
    ),
    users,
    tokens,
    digest,
    notifier,
  };
}

function rawTokenAt(
  notifier: FakePasswordResetNotifier,
  index: number,
): string {
  const notification = notifier.sent[index];
  if (!notification) throw new Error(`missing notification ${index}`);

  return notification.rawToken;
}

describe('RequestPasswordResetUseCase', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('saves nothing and does not notify when the email is unknown', async () => {
    const email = 'missing@example.com';
    const { useCase, users, tokens, digest, notifier } = createUseCase({
      users: [],
    });

    await useCase.execute({ email });

    expect(users.emailsLookedUp).toEqual([email]);
    expect(digest.hashed).toHaveLength(1);
    expect(tokens.rows).toEqual([]);
    expect(notifier.sent).toEqual([]);
  });

  it('stores the digest of the raw token and the configured expiry', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    const user = buildAuthUser();
    const { useCase, tokens, digest, notifier } = createUseCase({
      users: [user],
    });

    await useCase.execute({ email: user.email });

    const rawToken = rawTokenAt(notifier, 0);
    expect(Buffer.from(rawToken, 'base64url')).toHaveLength(32);
    expect(notifier.sent).toEqual([{ email: user.email, rawToken }]);
    expect(tokens.rows).toEqual([
      {
        userId: user.id,
        tokenHash: digest.hash(rawToken),
        expiresAt: expiresAt(NOW),
      },
    ]);
  });

  it('replaces the stored token when the same user requests again', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    const user = buildAuthUser();
    const { useCase, tokens, digest, notifier } = createUseCase({
      users: [user],
    });

    await useCase.execute({ email: user.email });
    vi.advanceTimersByTime(1000);
    await useCase.execute({ email: user.email });

    const firstToken = rawTokenAt(notifier, 0);
    const secondToken = rawTokenAt(notifier, 1);
    expect(secondToken).not.toBe(firstToken);
    expect(tokens.rows).toEqual([
      {
        userId: user.id,
        tokenHash: digest.hash(secondToken),
        expiresAt: expiresAt(new Date(NOW.getTime() + 1000)),
      },
    ]);
  });

  it('looks up a trimmed, lowercased email', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    const user = buildAuthUser();
    const { useCase, users, notifier } = createUseCase({ users: [user] });

    await useCase.execute({ email: '  Ada@Example.com  ' });

    expect(users.emailsLookedUp).toEqual([user.email]);
    expect(notifier.sent).toEqual([
      { email: user.email, rawToken: rawTokenAt(notifier, 0) },
    ]);
  });
});
