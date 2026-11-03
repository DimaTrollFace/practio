import 'reflect-metadata';
import { randomBytes, randomUUID } from 'node:crypto';
import { Client } from 'pg';
import { DataSource, Repository } from 'typeorm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { NewRefreshSession } from '../../../application/ports/out/refresh-session.repository';
import { RefreshSessionOrmEntity } from './refresh-session.orm-entity';
import { TypeOrmRefreshSessionRepository } from './typeorm-refresh-session.repository';

// Separate from the app database so a truncate cannot wipe local sessions.
const TEST_DATABASE = 'practio_test';

const connection = {
  host: process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DB_PORT ?? 5432),
  user: process.env.DB_USER ?? 'practio',
  password: process.env.DB_PASSWORD ?? 'practio',
};

function createSession(
  expiresAt = new Date('2026-11-09T12:00:00.000Z'),
): NewRefreshSession {
  return {
    userId: randomUUID(),
    tokenHash: randomBytes(32).toString('hex'),
    expiresAt,
  };
}

// PrimaryGeneratedColumn('uuid') defaults to uuid_generate_v4(), same as the app
// database. A newly created database does not have that extension yet.
async function ensureTestDatabase(): Promise<void> {
  const admin = new Client({
    ...connection,
    database: process.env.DB_NAME ?? 'practio',
  });
  await admin.connect();
  const existing = await admin.query(
    'SELECT 1 FROM pg_database WHERE datname = $1',
    [TEST_DATABASE],
  );
  if (existing.rowCount === 0) {
    await admin.query(`CREATE DATABASE ${TEST_DATABASE}`);
  }
  await admin.end();

  const test = new Client({ ...connection, database: TEST_DATABASE });
  await test.connect();
  await test.query('CREATE EXTENSION IF NOT EXISTS "uuid-ossp"');
  await test.end();
}

describe('TypeOrmRefreshSessionRepository', () => {
  let dataSource: DataSource;
  let rows: Repository<RefreshSessionOrmEntity>;
  let repository: TypeOrmRefreshSessionRepository;

  beforeAll(async () => {
    await ensureTestDatabase();
    dataSource = new DataSource({
      type: 'postgres',
      host: connection.host,
      port: connection.port,
      username: connection.user,
      password: connection.password,
      database: TEST_DATABASE,
      entities: [RefreshSessionOrmEntity],
      synchronize: true,
      logging: false,
    });
    await dataSource.initialize();
    rows = dataSource.getRepository(RefreshSessionOrmEntity);
    repository = new TypeOrmRefreshSessionRepository(rows);
  }, 30_000);

  afterAll(async () => {
    if (!dataSource?.isInitialized) return;

    await dataSource.destroy();
  });

  beforeEach(async () => {
    await rows.clear();
  });

  async function getSession(tokenHash: string) {
    const found = await repository.findByTokenHash(tokenHash);
    if (!found) throw new Error(`missing session for ${tokenHash}`);

    return found;
  }

  it('returns null when the token hash is unknown', async () => {
    await expect(
      repository.findByTokenHash(createSession().tokenHash),
    ).resolves.toBeNull();
  });

  it('stores a login as its own family', async () => {
    const first = createSession();
    const second = createSession();
    await repository.save(first);
    await repository.save(second);

    const storedFirst = await getSession(first.tokenHash);
    const storedSecond = await getSession(second.tokenHash);

    expect(storedFirst).toMatchObject({
      userId: first.userId,
      expiresAt: first.expiresAt,
      revokedAt: null,
    });
    expect(storedFirst.familyId).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    );
    expect(storedSecond.familyId).not.toBe(storedFirst.familyId);
  });

  it('revokes the current row and keeps its family on the next session', async () => {
    const current = createSession();
    const next = createSession(current.expiresAt);
    await repository.save(current);
    const saved = await getSession(current.tokenHash);

    await expect(repository.rotate(saved.id, next)).resolves.toBe(true);

    const previous = await getSession(current.tokenHash);
    const successor = await getSession(next.tokenHash);
    expect(previous.revokedAt).toBeInstanceOf(Date);
    expect(successor).toMatchObject({
      userId: next.userId,
      expiresAt: current.expiresAt,
      familyId: saved.familyId,
      revokedAt: null,
    });
    expect(successor.id).not.toBe(saved.id);
  });

  it('returns false for a missing row and does not insert the next session', async () => {
    const next = createSession();

    await expect(repository.rotate(randomUUID(), next)).resolves.toBe(false);
    await expect(
      repository.findByTokenHash(next.tokenHash),
    ).resolves.toBeNull();
  });

  it('returns false for an already revoked row and leaves it unchanged', async () => {
    const current = createSession();
    const next = createSession();
    const extra = createSession();
    await repository.save(current);
    const saved = await getSession(current.tokenHash);
    await repository.rotate(saved.id, next);
    const revokedAt = (await getSession(current.tokenHash)).revokedAt;

    await expect(repository.rotate(saved.id, extra)).resolves.toBe(false);

    expect((await getSession(current.tokenHash)).revokedAt).toEqual(revokedAt);
    await expect(
      repository.findByTokenHash(extra.tokenHash),
    ).resolves.toBeNull();
  });

  it('lets only one of two concurrent rotations insert the next session', async () => {
    const current = createSession();
    await repository.save(current);
    const saved = await getSession(current.tokenHash);
    const nextA = createSession();
    const nextB = createSession();

    const results = await Promise.all([
      repository.rotate(saved.id, nextA),
      repository.rotate(saved.id, nextB),
    ]);

    expect(results.filter((rotated) => rotated)).toHaveLength(1);
    const family = await rows.findBy({ familyId: saved.familyId });
    expect(family).toHaveLength(2);
    expect(family.filter((row) => row.revokedAt === null)).toHaveLength(1);
  });

  it('points the family head at the active session and the most recently revoked one', async () => {
    const first = createSession();
    const second = createSession();
    const third = createSession();
    await repository.save(first);
    const saved = await getSession(first.tokenHash);
    await repository.rotate(saved.id, second);
    const middle = await getSession(second.tokenHash);
    await repository.rotate(middle.id, third);
    const newest = await getSession(third.tokenHash);

    // The earlier row is revoked later, so insertion order cannot decide the head.
    await rows.update(saved.id, {
      revokedAt: new Date('2026-11-03T00:00:00.000Z'),
    });
    await rows.update(middle.id, {
      revokedAt: new Date('2026-11-02T00:00:00.000Z'),
    });

    const head = await repository.findFamilyHead(saved.familyId);

    expect(head.active).toMatchObject({ id: newest.id, revokedAt: null });
    expect(head.previousId).toBe(saved.id);
  });

  it('returns an empty head when the family does not exist', async () => {
    await expect(repository.findFamilyHead(randomUUID())).resolves.toEqual({
      active: null,
      previousId: null,
    });
  });

  it('deletes every session in one family and leaves the others', async () => {
    const kept = createSession();
    const dropped = createSession();
    const successor = createSession();
    await repository.save(kept);
    await repository.save(dropped);
    const keptRow = await getSession(kept.tokenHash);
    const droppedRow = await getSession(dropped.tokenHash);
    await repository.rotate(droppedRow.id, successor);

    await repository.revokeFamily(droppedRow.familyId);

    await expect(
      repository.findByTokenHash(dropped.tokenHash),
    ).resolves.toBeNull();
    await expect(
      repository.findByTokenHash(successor.tokenHash),
    ).resolves.toBeNull();
    await expect(
      repository.findByTokenHash(kept.tokenHash),
    ).resolves.toMatchObject({
      id: keptRow.id,
      familyId: keptRow.familyId,
    });
  });

  it('deletes rows that expired before the cutoff, including revoked ones', async () => {
    const cutoff = new Date('2026-11-09T00:00:00.000Z');
    const expired = createSession(new Date('2026-11-01T00:00:00.000Z'));
    const exact = createSession(cutoff);
    const current = createSession(new Date('2026-11-02T00:00:00.000Z'));
    const successor = createSession(new Date('2026-11-16T00:00:00.000Z'));
    await repository.save(expired);
    await repository.save(exact);
    await repository.save(current);
    await repository.rotate((await getSession(current.tokenHash)).id, successor);

    await repository.deleteExpired(cutoff);

    await expect(
      repository.findByTokenHash(expired.tokenHash),
    ).resolves.toBeNull();
    await expect(
      repository.findByTokenHash(current.tokenHash),
    ).resolves.toBeNull();
    expect(await getSession(exact.tokenHash)).toMatchObject({ expiresAt: cutoff });
    expect(await getSession(successor.tokenHash)).toMatchObject({
      expiresAt: successor.expiresAt,
    });
  });
});
