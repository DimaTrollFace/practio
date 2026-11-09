import { describe, expect, it } from 'vitest';
import { AuthUser } from '../../domain/entities/auth-user';
import { InvalidCredentialsError } from '../../domain/errors/invalid-credentials.error';
import { AuthTokens } from '../../domain/value-objects/auth-tokens';
import { PasswordHasher } from '../ports/out/password-hasher';
import {
  NewRefreshSession,
  RefreshSessionRepository,
} from '../ports/out/refresh-session.repository';
import { TokenDigest } from '../ports/out/token-digest';
import { IssueTokensInput, TokenIssuer } from '../ports/out/token-issuer';
import { UserLookup } from '../ports/out/user-lookup';
import { LoginUseCase } from './login.use-case';

const REFRESH_TOKEN_EXPIRES_AT = '2026-11-09T00:00:00.000Z';

function buildAuthUser(overrides: Partial<AuthUser> = {}): AuthUser {
  return {
    id: 'user-1',
    email: 'ada@example.com',
    passwordHash: 'stored-hash',
    ...overrides,
  };
}

function buildAuthTokens(
  user: AuthUser,
  overrides: Partial<AuthTokens> = {},
): AuthTokens {
  return {
    accessToken: `access:${user.id}`,
    refreshToken: `refresh:${user.id}`,
    refreshTokenExpiresAt: new Date(REFRESH_TOKEN_EXPIRES_AT),
    ...overrides,
  };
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

interface FakePasswordHasherOptions {
  accepted?: { password: string; hash: string };
  forceMatch?: boolean;
}

class FakePasswordHasher implements PasswordHasher {
  readonly comparisons: Array<{ password: string; hash: string }> = [];

  constructor(private readonly options: FakePasswordHasherOptions = {}) {}

  async hash(password: string): Promise<string> {
    return `hashed:${password}`;
  }

  async compare(password: string, hash: string): Promise<boolean> {
    this.comparisons.push({ password, hash });

    if (this.options.forceMatch) return true;
    if (!this.options.accepted) return false;

    return (
      password === this.options.accepted.password &&
      hash === this.options.accepted.hash
    );
  }
}

class FakeTokenIssuer implements TokenIssuer {
  readonly issued: Array<{
    user: AuthUser;
    refreshTokenExpiresAt: Date | undefined;
  }> = [];

  async issue(input: IssueTokensInput): Promise<AuthTokens> {
    this.issued.push({
      user: input.user,
      refreshTokenExpiresAt: input.refreshTokenExpiresAt,
    });

    if (!input.refreshTokenExpiresAt) return buildAuthTokens(input.user);

    return buildAuthTokens(input.user, {
      refreshTokenExpiresAt: input.refreshTokenExpiresAt,
    });
  }
}

class FakeTokenDigest implements TokenDigest {
  hash(value: string): string {
    return `token-digest:${value}`;
  }
}

class FakeRefreshSessionRepository implements RefreshSessionRepository {
  readonly saved: NewRefreshSession[] = [];
  readonly revokedFamilyIds: string[] = [];

  async save(session: NewRefreshSession): Promise<void> {
    this.saved.push(session);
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

  async revokeFamily(familyId: string): Promise<void> {
    this.revokedFamilyIds.push(familyId);
  }

  async revokeAllForUser(): Promise<void> {
    return;
  }

  async deleteExpired(): Promise<void> {
    return;
  }
}

function createLogin(options: {
  users: readonly AuthUser[];
  accepted?: { password: string; hash: string };
  forcePasswordMatch?: boolean;
}) {
  const users = new FakeUserLookup(options.users);
  const passwords = new FakePasswordHasher({
    accepted: options.accepted,
    forceMatch: options.forcePasswordMatch,
  });
  const issuer = new FakeTokenIssuer();
  const digest = new FakeTokenDigest();
  const sessions = new FakeRefreshSessionRepository();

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
    const user = buildAuthUser();
    const { useCase, users, passwords, issuer, sessions } = createLogin({
      users: [user],
      accepted: { password: 'secret', hash: user.passwordHash },
    });

    await expect(
      useCase.execute({ email: user.email, password: 'wrong' }),
    ).rejects.toBeInstanceOf(InvalidCredentialsError);

    expect(users.emailsLookedUp).toEqual([user.email]);
    expect(passwords.comparisons).toEqual([
      { password: 'wrong', hash: user.passwordHash },
    ]);
    expect(issuer.issued).toEqual([]);
    expect(sessions.saved).toEqual([]);
    expect(sessions.revokedFamilyIds).toEqual([]);
  });

  it('rejects a missing user even when the password compare succeeds', async () => {
    const email = 'missing@example.com';
    const password = 'secret';
    const { useCase, users, passwords, issuer, sessions } = createLogin({
      users: [],
      forcePasswordMatch: true,
    });

    await expect(
      useCase.execute({ email, password }),
    ).rejects.toBeInstanceOf(InvalidCredentialsError);

    expect(users.emailsLookedUp).toEqual([email]);
    expect(passwords.comparisons).toEqual([{ password, hash: '' }]);
    expect(issuer.issued).toEqual([]);
    expect(sessions.saved).toEqual([]);
    expect(sessions.revokedFamilyIds).toEqual([]);
  });

  it('stores the refresh token digest and returns the issued tokens', async () => {
    const user = buildAuthUser();
    const password = 'secret';
    const { useCase, users, passwords, issuer, digest, sessions } = createLogin(
      {
        users: [user],
        accepted: { password, hash: user.passwordHash },
      },
    );

    const tokens = await useCase.execute({ email: user.email, password });

    expect(tokens).toEqual(buildAuthTokens(user));
    expect(users.emailsLookedUp).toEqual([user.email]);
    expect(passwords.comparisons).toEqual([
      { password, hash: user.passwordHash },
    ]);
    expect(issuer.issued).toEqual([{ user, refreshTokenExpiresAt: undefined }]);
    expect(sessions.saved).toEqual([
      {
        userId: user.id,
        tokenHash: digest.hash(tokens.refreshToken),
        expiresAt: tokens.refreshTokenExpiresAt,
      },
    ]);
    expect(sessions.revokedFamilyIds).toEqual([]);
  });

  it('looks up a trimmed, lowercased email', async () => {
    const user = buildAuthUser();
    const password = 'secret';
    const { useCase, users } = createLogin({
      users: [user],
      accepted: { password, hash: user.passwordHash },
    });

    await expect(
      useCase.execute({ email: '  Ada@Example.com  ', password }),
    ).resolves.toEqual(buildAuthTokens(user));

    expect(users.emailsLookedUp).toEqual([user.email]);
  });

  it('compares the password when the email is unknown, so a missing account is not faster than a wrong password', async () => {
    const email = 'missing@example.com';
    const password = 'secret';
    const { useCase, users, passwords, issuer, sessions } = createLogin({
      users: [],
    });

    await expect(
      useCase.execute({ email, password }),
    ).rejects.toBeInstanceOf(InvalidCredentialsError);

    expect(users.emailsLookedUp).toEqual([email]);
    expect(passwords.comparisons).toEqual([{ password, hash: '' }]);
    expect(issuer.issued).toEqual([]);
    expect(sessions.saved).toEqual([]);
    expect(sessions.revokedFamilyIds).toEqual([]);
  });
});
