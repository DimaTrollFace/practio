import 'reflect-metadata';
import { randomBytes, randomUUID } from 'node:crypto';
import { ensureDatabase } from '@practio/testing-db';
import { DataSource } from 'typeorm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTransactionHost } from '../../../../../shared/database/testing/create-transaction-host';
import { UserOrmEntity } from '../../../../users/user.orm-entity';
import { PasswordResetTokenOrmEntity } from './password-reset-token.orm-entity';
import { RefreshSessionOrmEntity } from './refresh-session.orm-entity';
import { TypeOrmPasswordResetCompletion } from './typeorm-password-reset-completion';

const ORIGINAL_HASH = 'old-hash';
const NEW_HASH = 'new-hash';
const HOUR_MS = 60 * 60 * 1000;
// The repository suites truncate the token and session tables while running in
// parallel, so this suite writes to a database of its own.
const DATABASE = 'practio_test_reset_completion';

const connection = {
  host: process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DB_PORT ?? 5432),
  user: process.env.DB_USER ?? 'practio',
  password: process.env.DB_PASSWORD ?? 'practio',
};

function tokenHash(): string {
  return randomBytes(32).toString('hex');
}

describe('TypeOrmPasswordResetCompletion', () => {
  let dataSource: DataSource;
  let completion: TypeOrmPasswordResetCompletion;

  beforeAll(async () => {
    await ensureDatabase(DATABASE);
    dataSource = new DataSource({
      type: 'postgres',
      host: connection.host,
      port: connection.port,
      username: connection.user,
      password: connection.password,
      database: DATABASE,
      entities: [
        UserOrmEntity,
        PasswordResetTokenOrmEntity,
        RefreshSessionOrmEntity,
      ],
      synchronize: true,
      // Rebuilt each run, so leftovers can't block the foreign keys.
      dropSchema: true,
      logging: false,
    });
    await dataSource.initialize();
    completion = new TypeOrmPasswordResetCompletion(
      await createTransactionHost(dataSource),
    );
  }, 30_000);

  afterAll(async () => {
    if (!dataSource?.isInitialized) return;

    await dataSource.destroy();
  });

  async function seed(options: { expiresAt?: Date } = {}) {
    const user = await dataSource.getRepository(UserOrmEntity).save({
      email: `${randomUUID()}@example.com`,
      passwordHash: ORIGINAL_HASH,
    });
    const token = await dataSource
      .getRepository(PasswordResetTokenOrmEntity)
      .save({
        userId: user.id,
        tokenHash: tokenHash(),
        expiresAt: options.expiresAt ?? new Date(Date.now() + HOUR_MS),
      });
    await dataSource.getRepository(RefreshSessionOrmEntity).save({
      userId: user.id,
      familyId: randomUUID(),
      tokenHash: tokenHash(),
      expiresAt: new Date(Date.now() + HOUR_MS),
    });

    return { user, token };
  }

  async function stateOf(userId: string) {
    const [user, tokens, sessions] = await Promise.all([
      dataSource.getRepository(UserOrmEntity).findOneBy({ id: userId }),
      dataSource.getRepository(PasswordResetTokenOrmEntity).countBy({ userId }),
      dataSource.getRepository(RefreshSessionOrmEntity).countBy({ userId }),
    ]);

    return { passwordHash: user?.passwordHash, tokens, sessions };
  }

  it('consumes the token, writes the hash and revokes sessions', async () => {
    const { user, token } = await seed();
    const bystander = await seed();

    await expect(
      completion.complete({
        tokenId: token.id,
        userId: user.id,
        passwordHash: NEW_HASH,
      }),
    ).resolves.toBe(true);

    await expect(stateOf(user.id)).resolves.toEqual({
      passwordHash: NEW_HASH,
      tokens: 0,
      sessions: 0,
    });
    // Only that user's sessions and token go.
    await expect(stateOf(bystander.user.id)).resolves.toEqual({
      passwordHash: ORIGINAL_HASH,
      tokens: 1,
      sessions: 1,
    });
  });

  it('writes nothing when the token belongs to another user', async () => {
    const owner = await seed();
    const other = await seed();

    await expect(
      completion.complete({
        tokenId: owner.token.id,
        userId: other.user.id,
        passwordHash: NEW_HASH,
      }),
    ).resolves.toBe(false);

    for (const { user } of [owner, other]) {
      await expect(stateOf(user.id)).resolves.toEqual({
        passwordHash: ORIGINAL_HASH,
        tokens: 1,
        sessions: 1,
      });
    }
  });

  // The foreign keys cascade, so a deleted account leaves no token or
  // session behind, and its reset link stops working.
  it('finds nothing to complete once the account is deleted', async () => {
    const { user, token } = await seed();

    await dataSource.getRepository(UserOrmEntity).delete({ id: user.id });

    await expect(stateOf(user.id)).resolves.toEqual({
      passwordHash: undefined,
      tokens: 0,
      sessions: 0,
    });
    await expect(
      completion.complete({
        tokenId: token.id,
        userId: user.id,
        passwordHash: NEW_HASH,
      }),
    ).resolves.toBe(false);
  });

  it('writes nothing for an expired token', async () => {
    const { user, token } = await seed({
      expiresAt: new Date(Date.now() - 1000),
    });

    await expect(
      completion.complete({
        tokenId: token.id,
        userId: user.id,
        passwordHash: NEW_HASH,
      }),
    ).resolves.toBe(false);

    await expect(stateOf(user.id)).resolves.toEqual({
      passwordHash: ORIGINAL_HASH,
      tokens: 1,
      sessions: 1,
    });
  });

  it('lets only one of two concurrent completions write', async () => {
    const { user, token } = await seed();

    const results = await Promise.all(
      ['first-hash', 'second-hash'].map((passwordHash) =>
        completion.complete({
          tokenId: token.id,
          userId: user.id,
          passwordHash,
        }),
      ),
    );

    expect(results.filter(Boolean)).toHaveLength(1);
    const winner = results[0] ? 'first-hash' : 'second-hash';
    await expect(stateOf(user.id)).resolves.toEqual({
      passwordHash: winner,
      tokens: 0,
      sessions: 0,
    });
  });
});
