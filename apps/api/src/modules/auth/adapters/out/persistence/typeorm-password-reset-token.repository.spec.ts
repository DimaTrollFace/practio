import 'reflect-metadata';
import { databaseNames, ensureDatabase } from '@practio/testing-db';
import { DataSource, Repository } from 'typeorm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { NewPasswordResetToken } from '../../../application/ports/out/password-reset-token.repository';
import { PasswordResetToken } from '../../../domain/entities/password-reset-token';
import { PasswordResetTokenOrmEntity } from './password-reset-token.orm-entity';
import { TypeOrmPasswordResetTokenRepository } from './typeorm-password-reset-token.repository';

const USER_ID = '11111111-1111-4111-8111-111111111111';
const OTHER_USER_ID = '22222222-2222-4222-8222-222222222222';
const EXPIRES_AT = new Date('2026-11-09T12:00:00.000Z');
const LATER_EXPIRES_AT = new Date('2026-11-09T12:30:00.000Z');
const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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

  beforeAll(async () => {
    await ensureDatabase(databaseNames.test);
    dataSource = new DataSource({
      type: 'postgres',
      host: connection.host,
      port: connection.port,
      username: connection.user,
      password: connection.password,
      database: databaseNames.test,
      entities: [PasswordResetTokenOrmEntity],
      synchronize: true,
      logging: false,
    });
    await dataSource.initialize();
    rows = dataSource.getRepository(PasswordResetTokenOrmEntity);
    repository = new TypeOrmPasswordResetTokenRepository(rows);
  }, 30_000);

  afterAll(async () => {
    if (!dataSource?.isInitialized) return;

    await dataSource.destroy();
  });

  beforeEach(async () => {
    sequence = 0;
    await rows.clear();
  });

  function assertFound(
    token: PasswordResetToken | null,
  ): asserts token is PasswordResetToken {
    expect(token).not.toBeNull();
  }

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

  describe('deleteById', () => {
    it('removes that token and leaves another user', async () => {
      const dropped = createToken();
      const kept = createToken({ userId: OTHER_USER_ID });
      await repository.replace(dropped);
      await repository.replace(kept);
      const stored = await repository.findByTokenHash(dropped.tokenHash);
      assertFound(stored);

      await repository.deleteById(stored.id);

      await expect(
        repository.findByTokenHash(dropped.tokenHash),
      ).resolves.toBeNull();
      await expect(
        repository.findByTokenHash(kept.tokenHash),
      ).resolves.toMatchObject({
        userId: OTHER_USER_ID,
        tokenHash: kept.tokenHash,
      });
    });
  });
});
