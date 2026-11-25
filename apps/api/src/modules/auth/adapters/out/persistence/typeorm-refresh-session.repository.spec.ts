import 'reflect-metadata';
import { ensureDatabase } from '@practio/testing-db';
import { DataSource, Repository } from 'typeorm';
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { createTransactionHost } from '../../../../../shared/database/testing/create-transaction-host';
import { NewRefreshSession } from '../../../application/ports/out/refresh-session.repository';
import { RefreshSession } from '../../../domain/entities/refresh-session';
import { UserOrmEntity } from '../../../../users/user.orm-entity';
import { RefreshSessionOrmEntity } from './refresh-session.orm-entity';
import { TypeOrmRefreshSessionRepository } from './typeorm-refresh-session.repository';

const USER_ID = '11111111-1111-4111-8111-111111111111';
const SECOND_USER_ID = '22222222-2222-4222-8222-222222222222';
const THIRD_USER_ID = '33333333-3333-4333-8333-333333333333';
const DATABASE = 'practio_test_refresh_sessions';

// Rows here belong to users (a foreign key); these are they.
async function seedUsers(dataSource: DataSource) {
  await dataSource.getRepository(UserOrmEntity).save(
    [USER_ID, SECOND_USER_ID, THIRD_USER_ID].map((id) => ({
      id,
      email: `${id}@example.com`,
      passwordHash: 'hash',
    })),
  );
}
const MISSING_ID = '00000000-0000-4000-8000-000000000000';
const DEFAULT_EXPIRES_AT = new Date('2026-11-09T12:00:00.000Z');
const LATER_EXPIRES_AT = new Date('2026-12-09T12:00:00.000Z');
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const connection = {
  host: process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DB_PORT ?? 5432),
  user: process.env.DB_USER ?? 'practio',
  password: process.env.DB_PASSWORD ?? 'practio',
};

let sequence = 0;

function createSession(
  overrides: Partial<NewRefreshSession> = {},
): NewRefreshSession {
  sequence += 1;

  return {
    userId: USER_ID,
    tokenHash: sequence.toString(16).padStart(64, '0'),
    expiresAt: DEFAULT_EXPIRES_AT,
    ...overrides,
  };
}

describe('TypeOrmRefreshSessionRepository', () => {
  let dataSource: DataSource;
  let rows: Repository<RefreshSessionOrmEntity>;
  let repository: TypeOrmRefreshSessionRepository;

  beforeAll(async () => {
    await ensureDatabase(DATABASE);
    dataSource = new DataSource({
      type: 'postgres',
      host: connection.host,
      port: connection.port,
      username: connection.user,
      password: connection.password,
      database: DATABASE,
      entities: [RefreshSessionOrmEntity, UserOrmEntity],
      // A database of its own, rebuilt each run, so leftovers can't block
      // the foreign key and no other suite creates the same tables at once.
      dropSchema: true,
      // The API has no migration files, so this suite applies the entity schema
      // itself. It never connects to the app database.
      synchronize: true,
      logging: false,
    });
    await dataSource.initialize();
    await seedUsers(dataSource);
    rows = dataSource.getRepository(RefreshSessionOrmEntity);
    repository = new TypeOrmRefreshSessionRepository(
      await createTransactionHost(dataSource),
    );
  }, 30_000);

  afterAll(async () => {
    if (!dataSource?.isInitialized) return;

    await dataSource.destroy();
  });

  // rotate() commits its own transaction, so an outer rollback would not undo
  // it. Truncate between tests instead. Tests in this file share one table.
  beforeEach(async () => {
    sequence = 0;
    await rows.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  function assertFound(
    session: RefreshSession | null,
  ): asserts session is RefreshSession {
    expect(session).not.toBeNull();
  }

  async function getSession(tokenHash: string): Promise<RefreshSession> {
    const found = await repository.findByTokenHash(tokenHash);
    assertFound(found);

    return found;
  }

  describe('save and findByTokenHash', () => {
    it('returns null when the token hash is unknown', async () => {
      await repository.save(createSession());

      await expect(
        repository.findByTokenHash(createSession().tokenHash),
      ).resolves.toBeNull();
    });

    it('stores each login in its own family', async () => {
      const first = createSession();
      const second = createSession({ userId: SECOND_USER_ID });
      await repository.save(first);
      await repository.save(second);

      const storedFirst = await getSession(first.tokenHash);
      const storedSecond = await getSession(second.tokenHash);

      expect(storedFirst).toMatchObject({
        userId: first.userId,
        expiresAt: first.expiresAt,
        revokedAt: null,
      });
      expect(storedSecond).toMatchObject({
        userId: second.userId,
        expiresAt: second.expiresAt,
        revokedAt: null,
      });
      expect(storedFirst.familyId).toMatch(UUID);
      expect(storedSecond.familyId).not.toBe(storedFirst.familyId);
    });

    it('rejects a second session that reuses a token hash and keeps the first', async () => {
      const session = createSession();
      await repository.save(session);
      const saved = await getSession(session.tokenHash);

      await expect(
        repository.save(
          createSession({
            tokenHash: session.tokenHash,
            userId: SECOND_USER_ID,
            expiresAt: LATER_EXPIRES_AT,
          }),
        ),
      ).rejects.toMatchObject({
        driverError: { code: '23505' },
      });
      expect(await getSession(session.tokenHash)).toEqual(saved);
    });
  });

  describe('rotate', () => {
    it('revokes the current row and keeps its family on the next session', async () => {
      const current = createSession();
      const next = createSession({
        userId: SECOND_USER_ID,
        expiresAt: LATER_EXPIRES_AT,
      });
      await repository.save(current);
      const saved = await getSession(current.tokenHash);
      // rotate() assigns revokedAt with new Date(). Freeze that clock so the
      // stored instant is exact, not a window around the wall clock.
      const revokedAt = new Date('2026-11-03T15:00:00.000Z');
      vi.useFakeTimers({ toFake: ['Date'] });
      vi.setSystemTime(revokedAt);

      try {
        await expect(
          repository.rotate({ currentId: saved.id, successor: next }),
        ).resolves.toBe(true);
      } finally {
        vi.useRealTimers();
      }

      const previous = await getSession(current.tokenHash);
      const successor = await getSession(next.tokenHash);
      expect(previous).toEqual({ ...saved, revokedAt });
      expect(successor).toMatchObject({
        userId: next.userId,
        expiresAt: next.expiresAt,
        familyId: saved.familyId,
        revokedAt: null,
      });
      expect(successor.id).not.toBe(saved.id);
    });

    it('returns false for a missing row and does not insert the next session', async () => {
      const kept = createSession();
      await repository.save(kept);
      const keptRow = await getSession(kept.tokenHash);
      const next = createSession();

      await expect(
        repository.rotate({ currentId: MISSING_ID, successor: next }),
      ).resolves.toBe(false);

      await expect(
        repository.findByTokenHash(next.tokenHash),
      ).resolves.toBeNull();
      expect(await getSession(kept.tokenHash)).toEqual(keptRow);
    });

    it('returns false for an already revoked row and leaves both rows unchanged', async () => {
      const current = createSession();
      const next = createSession();
      const extra = createSession();
      await repository.save(current);
      const saved = await getSession(current.tokenHash);
      await repository.rotate({ currentId: saved.id, successor: next });
      const revoked = await getSession(current.tokenHash);
      const successor = await getSession(next.tokenHash);

      await expect(
        repository.rotate({ currentId: saved.id, successor: extra }),
      ).resolves.toBe(false);

      expect(await getSession(current.tokenHash)).toEqual(revoked);
      expect(await getSession(next.tokenHash)).toEqual(successor);
      await expect(
        repository.findByTokenHash(extra.tokenHash),
      ).resolves.toBeNull();
    });

    it('lets only one of two concurrent rotations insert the next session', async () => {
      const current = createSession();
      await repository.save(current);
      const saved = await getSession(current.tokenHash);
      const nextA = createSession({
        userId: SECOND_USER_ID,
        expiresAt: new Date('2026-12-01T00:00:00.000Z'),
      });
      const nextB = createSession({
        userId: THIRD_USER_ID,
        expiresAt: new Date('2026-12-02T00:00:00.000Z'),
      });

      const [isRotatedA, isRotatedB] = await Promise.all([
        repository.rotate({ currentId: saved.id, successor: nextA }),
        repository.rotate({ currentId: saved.id, successor: nextB }),
      ]);

      expect([isRotatedA, isRotatedB].filter(Boolean)).toHaveLength(1);
      const storedA = await repository.findByTokenHash(nextA.tokenHash);
      const storedB = await repository.findByTokenHash(nextB.tokenHash);
      const winner = isRotatedA ? storedA : storedB;
      const loser = isRotatedA ? storedB : storedA;
      const storedWinner = isRotatedA ? nextA : nextB;

      expect(winner).toMatchObject({
        userId: storedWinner.userId,
        expiresAt: storedWinner.expiresAt,
        familyId: saved.familyId,
        revokedAt: null,
      });
      expect(loser).toBeNull();
      expect(await getSession(current.tokenHash)).toMatchObject({
        id: saved.id,
        revokedAt: expect.any(Date),
      });
    });
  });

  describe('findFamilyHead', () => {
    it('returns the login when nothing in the family is revoked', async () => {
      const session = createSession();
      await repository.save(session);
      const saved = await getSession(session.tokenHash);

      await expect(repository.findFamilyHead(saved.familyId)).resolves.toEqual({
        active: saved,
        previousId: null,
      });
    });

    it('points the head at the active session and the most recently revoked one', async () => {
      const first = createSession();
      const second = createSession();
      const third = createSession();
      await repository.save(first);
      const saved = await getSession(first.tokenHash);
      await repository.rotate({ currentId: saved.id, successor: second });
      const middle = await getSession(second.tokenHash);
      await repository.rotate({ currentId: middle.id, successor: third });
      const newest = await getSession(third.tokenHash);

      // rotate() stamps revokedAt with the current time, so insertion order
      // would pick the middle row. Set the column directly to prove the head
      // follows revokedAt instead.
      await rows.update(saved.id, {
        revokedAt: new Date('2026-11-03T00:00:00.000Z'),
      });
      await rows.update(middle.id, {
        revokedAt: new Date('2026-11-02T00:00:00.000Z'),
      });

      // A later revocation in another family must not become this head.
      const outsider = createSession();
      await repository.save(outsider);
      const outsiderRow = await getSession(outsider.tokenHash);
      await repository.rotate({
        currentId: outsiderRow.id,
        successor: createSession(),
      });
      await rows.update(outsiderRow.id, {
        revokedAt: new Date('2026-11-04T00:00:00.000Z'),
      });

      const head = await repository.findFamilyHead(saved.familyId);

      expect(head.active).toEqual(newest);
      expect(head.previousId).toBe(saved.id);
    });

    it('returns the unrevoked session when a newer row in the family is revoked', async () => {
      const first = createSession();
      const second = createSession();
      await repository.save(first);
      const saved = await getSession(first.tokenHash);
      await repository.rotate({ currentId: saved.id, successor: second });
      const later = await getSession(second.tokenHash);

      await rows.update(later.id, {
        revokedAt: new Date('2026-11-03T00:00:00.000Z'),
      });
      await rows.update(saved.id, { revokedAt: null });
      const active = await getSession(first.tokenHash);

      await expect(repository.findFamilyHead(saved.familyId)).resolves.toEqual({
        active,
        previousId: later.id,
      });
    });

    it('returns an empty head when the family does not exist', async () => {
      await repository.save(createSession());

      await expect(repository.findFamilyHead(MISSING_ID)).resolves.toEqual({
        active: null,
        previousId: null,
      });
    });
  });

  describe('revokeFamily', () => {
    it('deletes every session in one family and leaves the others', async () => {
      const kept = createSession();
      const dropped = createSession();
      const successor = createSession();
      await repository.save(kept);
      await repository.save(dropped);
      const keptRow = await getSession(kept.tokenHash);
      const droppedRow = await getSession(dropped.tokenHash);
      await repository.rotate({ currentId: droppedRow.id, successor });

      await repository.revokeFamily(droppedRow.familyId);

      await expect(
        repository.findByTokenHash(dropped.tokenHash),
      ).resolves.toBeNull();
      await expect(
        repository.findByTokenHash(successor.tokenHash),
      ).resolves.toBeNull();
      await expect(
        repository.findFamilyHead(droppedRow.familyId),
      ).resolves.toEqual({
        active: null,
        previousId: null,
      });
      expect(await getSession(kept.tokenHash)).toEqual(keptRow);
    });
  });

  describe('revokeUserSessions', () => {
    // The user on two devices, and another user.
    async function seedDevices() {
      const thisDevice = createSession();
      const otherDevice = createSession();
      const otherUser = createSession({ userId: SECOND_USER_ID });
      for (const session of [thisDevice, otherDevice, otherUser]) {
        await repository.save(session);
      }

      return { thisDevice, otherDevice, otherUser };
    }

    it("keeps the given family and deletes the user's other sessions", async () => {
      const { thisDevice, otherDevice, otherUser } = await seedDevices();
      const thisRow = await getSession(thisDevice.tokenHash);
      const otherUserRow = await getSession(otherUser.tokenHash);

      await repository.revokeUserSessions({
        userId: USER_ID,
        exceptFamilyId: thisRow.familyId,
      });

      expect(await getSession(thisDevice.tokenHash)).toEqual(thisRow);
      await expect(
        repository.findByTokenHash(otherDevice.tokenHash),
      ).resolves.toBeNull();
      expect(await getSession(otherUser.tokenHash)).toEqual(otherUserRow);
    });

    it('deletes every session of the user without a family to keep', async () => {
      const { thisDevice, otherDevice, otherUser } = await seedDevices();
      const otherUserRow = await getSession(otherUser.tokenHash);

      await repository.revokeUserSessions({
        userId: USER_ID,
        exceptFamilyId: null,
      });

      for (const { tokenHash } of [thisDevice, otherDevice]) {
        await expect(repository.findByTokenHash(tokenHash)).resolves.toBeNull();
      }
      expect(await getSession(otherUser.tokenHash)).toEqual(otherUserRow);
    });
  });

  describe('deleteExpired', () => {
    it('keeps a row whose expiry equals the cutoff', async () => {
      const cutoff = new Date('2026-11-09T00:00:00.000Z');
      const earlier = createSession({
        expiresAt: new Date('2026-11-08T23:59:59.999Z'),
      });
      const boundary = createSession({ expiresAt: cutoff });
      await repository.save(earlier);
      await repository.save(boundary);

      await repository.deleteExpired(cutoff);

      await expect(
        repository.findByTokenHash(earlier.tokenHash),
      ).resolves.toBeNull();
      expect(await getSession(boundary.tokenHash)).toMatchObject({
        expiresAt: cutoff,
      });
    });

    it('deletes expired rows whether or not they are revoked, and keeps later ones', async () => {
      const cutoff = new Date('2026-11-09T00:00:00.000Z');
      const before = new Date('2026-11-01T00:00:00.000Z');
      const after = new Date('2026-11-16T00:00:00.000Z');
      const expiredCurrent = createSession({ expiresAt: before });
      const expiredNext = createSession({ expiresAt: before });
      const liveCurrent = createSession({ expiresAt: after });
      const liveNext = createSession({ expiresAt: after });
      await repository.save(expiredCurrent);
      await repository.save(liveCurrent);
      await repository.rotate({
        currentId: (await getSession(expiredCurrent.tokenHash)).id,
        successor: expiredNext,
      });
      await repository.rotate({
        currentId: (await getSession(liveCurrent.tokenHash)).id,
        successor: liveNext,
      });

      await repository.deleteExpired(cutoff);

      await expect(
        repository.findByTokenHash(expiredCurrent.tokenHash),
      ).resolves.toBeNull();
      await expect(
        repository.findByTokenHash(expiredNext.tokenHash),
      ).resolves.toBeNull();
      expect(await getSession(liveCurrent.tokenHash)).toMatchObject({
        revokedAt: expect.any(Date),
        expiresAt: after,
      });
      expect(await getSession(liveNext.tokenHash)).toMatchObject({
        revokedAt: null,
        expiresAt: after,
      });
    });
  });
});
