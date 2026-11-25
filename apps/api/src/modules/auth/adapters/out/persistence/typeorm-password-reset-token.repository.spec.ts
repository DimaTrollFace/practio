import 'reflect-metadata';
import { ensureDatabase } from '@practio/testing-db';
import type { TransactionHost } from '@nestjs-cls/transactional';
import type { TransactionalAdapterTypeOrm } from '@nestjs-cls/transactional-adapter-typeorm';
import { DataSource, Repository } from 'typeorm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createTransactionHost } from '../../../../../shared/database/testing/create-transaction-host';
import { NewPasswordResetToken } from '../../../application/ports/out/password-reset-token.repository';
import { UserOrmEntity } from '../../../../users/user.orm-entity';
import { PasswordResetTokenOrmEntity } from './password-reset-token.orm-entity';
import { TypeOrmPasswordResetTokenRepository } from './typeorm-password-reset-token.repository';

const USER_ID = '11111111-1111-4111-8111-111111111111';
const OTHER_USER_ID = '22222222-2222-4222-8222-222222222222';
const DATABASE = 'practio_test_password_reset_tokens';

// Rows here belong to users (a foreign key); these are they.
async function seedUsers(dataSource: DataSource) {
  await dataSource.getRepository(UserOrmEntity).save(
    [USER_ID, OTHER_USER_ID].map((id) => ({
      id,
      email: `${id}@example.com`,
      passwordHash: 'hash',
    })),
  );
}
const EXPIRES_AT = new Date('2026-11-09T12:00:00.000Z');
const LATER_EXPIRES_AT = new Date('2026-11-09T12:30:00.000Z');
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const connection = {
  host: process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DB_PORT ?? 5432),
  user: process.env.DB_USER ?? 'practio',
  password: process.env.DB_PASSWORD ?? 'practio',
};

let sequence = 0;

function createToken(
  overrides: Partial<NewPasswordResetToken> = {},
): NewPasswordResetToken {
  sequence += 1;

  return {
    userId: USER_ID,
    tokenHash: sequence.toString(16).padStart(64, '0'),
    expiresAt: EXPIRES_AT,
    ...overrides,
  };
}

describe('TypeOrmPasswordResetTokenRepository', () => {
  let dataSource: DataSource;
  let rows: Repository<PasswordResetTokenOrmEntity>;
  let repository: TypeOrmPasswordResetTokenRepository;
  let txHost: TransactionHost<TransactionalAdapterTypeOrm>;

  beforeAll(async () => {
    await ensureDatabase(DATABASE);
    dataSource = new DataSource({
      type: 'postgres',
      host: connection.host,
      port: connection.port,
      username: connection.user,
      password: connection.password,
      database: DATABASE,
      entities: [PasswordResetTokenOrmEntity, UserOrmEntity],
      // A database of its own, rebuilt each run, so leftovers can't block
      // the foreign key and no other suite creates the same tables at once.
      dropSchema: true,
      synchronize: true,
      logging: false,
    });
    await dataSource.initialize();
    await seedUsers(dataSource);
    rows = dataSource.getRepository(PasswordResetTokenOrmEntity);
    txHost = await createTransactionHost(dataSource);
    repository = new TypeOrmPasswordResetTokenRepository(txHost);
  }, 30_000);

  afterAll(async () => {
    if (!dataSource?.isInitialized) return;

    await dataSource.destroy();
  });

  beforeEach(async () => {
    sequence = 0;
    await rows.clear();
  });

  describe('replace', () => {
    it('keeps one row per user and findByTokenHash returns the new token', async () => {
      const first = createToken();
      const second = createToken({ expiresAt: LATER_EXPIRES_AT });
      const other = createToken({ userId: OTHER_USER_ID });
      await repository.replace(first);
      await repository.replace(other);
      await repository.replace(second);

      expect(await rows.count({ where: { userId: USER_ID } })).toBe(1);
      await expect(
        repository.findByTokenHash(first.tokenHash),
      ).resolves.toBeNull();
      await expect(
        repository.findByTokenHash(second.tokenHash),
      ).resolves.toEqual({
        id: expect.stringMatching(UUID),
        userId: USER_ID,
        tokenHash: second.tokenHash,
        expiresAt: LATER_EXPIRES_AT,
      });
      await expect(
        repository.findByTokenHash(other.tokenHash),
      ).resolves.toMatchObject({
        userId: OTHER_USER_ID,
        tokenHash: other.tokenHash,
        expiresAt: EXPIRES_AT,
      });
    });
  });

  describe('consume', () => {
    const HOUR_MS = 60 * 60 * 1000;

    async function saveToken(overrides: Partial<NewPasswordResetToken> = {}) {
      const token = createToken({
        expiresAt: new Date(Date.now() + HOUR_MS),
        ...overrides,
      });
      await repository.replace(token);
      const stored = await repository.findByTokenHash(token.tokenHash);
      if (!stored) throw new Error('The token was not saved.');

      return stored;
    }

    it("deletes the user's token", async () => {
      const token = await saveToken();
      const other = await saveToken({ userId: OTHER_USER_ID });

      const isConsumed = await repository.consume({
        id: token.id,
        userId: USER_ID,
      });

      expect(isConsumed).toBe(true);
      await expect(
        repository.findByTokenHash(token.tokenHash),
      ).resolves.toBeNull();
      await expect(
        repository.findByTokenHash(other.tokenHash),
      ).resolves.toEqual(other);
    });

    it('keeps a token that belongs to another user', async () => {
      const token = await saveToken();

      const isConsumed = await repository.consume({
        id: token.id,
        userId: OTHER_USER_ID,
      });

      expect(isConsumed).toBe(false);
      await expect(
        repository.findByTokenHash(token.tokenHash),
      ).resolves.toEqual(token);
    });

    it('keeps an expired token', async () => {
      const token = await saveToken({ expiresAt: new Date(Date.now() - 1000) });

      const isConsumed = await repository.consume({
        id: token.id,
        userId: USER_ID,
      });

      expect(isConsumed).toBe(false);
      await expect(
        repository.findByTokenHash(token.tokenHash),
      ).resolves.toEqual(token);
    });

    it('lets only one of two concurrent transactions consume the token', async () => {
      const token = await saveToken();

      const results = await Promise.all(
        [1, 2].map(() =>
          txHost.withTransaction(() =>
            repository.consume({ id: token.id, userId: USER_ID }),
          ),
        ),
      );

      expect(results.filter(Boolean)).toHaveLength(1);
    });

    it('keeps the token when the transaction rolls back', async () => {
      const token = await saveToken();

      await expect(
        txHost.withTransaction(async () => {
          await repository.consume({ id: token.id, userId: USER_ID });
          throw new Error('a later write failed');
        }),
      ).rejects.toThrow('a later write failed');

      await expect(
        repository.findByTokenHash(token.tokenHash),
      ).resolves.toEqual(token);
    });
  });
});
