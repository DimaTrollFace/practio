import { describe, expect, it, vi } from 'vitest';
import { RefreshSessionRepository } from '../ports/out/refresh-session.repository';
import { PurgeExpiredRefreshSessionsUseCase } from './purge-expired-refresh-sessions.use-case';

// Which rows go is the repository's job, tested against Postgres in
// typeorm-refresh-session.repository.spec.ts. The use case only passes the
// time on.
function stubRefreshSessions(
  deleteExpired: RefreshSessionRepository['deleteExpired'],
): RefreshSessionRepository {
  const unused = async () => {
    throw new Error('not used when purging');
  };
  return {
    save: unused,
    findByTokenHash: unused,
    findFamilyHead: unused,
    rotate: unused,
    revokeFamily: unused,
    revokeUserSessions: unused,
    deleteExpired,
  };
}

describe('PurgeExpiredRefreshSessionsUseCase', () => {
  it('deletes the sessions that expired before the given time', async () => {
    const deleteExpired = vi.fn(async () => undefined);
    const useCase = new PurgeExpiredRefreshSessionsUseCase(
      stubRefreshSessions(deleteExpired),
    );
    const now = new Date('2026-11-02T03:00:00.000Z');

    await useCase.execute(now);

    expect(deleteExpired).toHaveBeenCalledExactlyOnceWith(now);
  });

  it('rejects when expired sessions cannot be deleted', async () => {
    const failure = new Error('refresh session store unavailable');
    const useCase = new PurgeExpiredRefreshSessionsUseCase(
      stubRefreshSessions(async () => {
        throw failure;
      }),
    );

    await expect(
      useCase.execute(new Date('2026-11-02T03:00:00.000Z')),
    ).rejects.toBe(failure);
  });
});
