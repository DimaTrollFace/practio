import { describe, expect, it } from 'vitest';
import { RefreshSessionRepository } from '../ports/out/refresh-session.repository';
import { PurgeExpiredRefreshSessionsUseCase } from './purge-expired-refresh-sessions.use-case';

interface StoredRefreshSession {
  id: string;
  expiresAt: Date;
}

// Port contract: delete rows whose expiry is strictly before the cutoff.
function stubRefreshSessions(
  initial: StoredRefreshSession[],
  options?: { failure?: Error },
): {
  repository: RefreshSessionRepository;
  remainingIds: () => string[];
} {
  const sessions = initial.map((session) => ({
    id: session.id,
    expiresAt: new Date(session.expiresAt.getTime()),
  }));

  return {
    repository: {
      save: async () => undefined,
      findByTokenHash: async () => null,
      findFamilyHead: async () => ({ active: null, previousId: null }),
      rotate: async () => false,
      revokeFamily: async () => undefined,
      revokeAllForUser: async () => undefined,
      deleteExpired: async (before) => {
        if (options?.failure) throw options.failure;

        const cutoff = before.getTime();

        for (let index = sessions.length - 1; index >= 0; index -= 1) {
          if (sessions[index].expiresAt.getTime() >= cutoff) continue;

          sessions.splice(index, 1);
        }
      },
    },
    remainingIds: () => sessions.map((session) => session.id),
  };
}

describe('PurgeExpiredRefreshSessionsUseCase', () => {
  it('removes sessions that expired before the given time and keeps the rest', async () => {
    const now = new Date('2026-11-02T03:00:00.000Z');
    const { repository, remainingIds } = stubRefreshSessions([
      { id: 'expired', expiresAt: new Date(now.getTime() - 1) },
      { id: 'at-cutoff', expiresAt: new Date(now.getTime()) },
      { id: 'still-valid', expiresAt: new Date(now.getTime() + 1) },
    ]);
    const useCase = new PurgeExpiredRefreshSessionsUseCase(repository);

    await useCase.execute(new Date(now.getTime()));

    expect(remainingIds()).toEqual(['at-cutoff', 'still-valid']);
  });

  it('rejects when expired sessions cannot be deleted', async () => {
    const failure = new Error('refresh session store unavailable');
    const { repository } = stubRefreshSessions([], { failure });
    const useCase = new PurgeExpiredRefreshSessionsUseCase(repository);

    await expect(
      useCase.execute(new Date('2026-11-02T03:00:00.000Z')),
    ).rejects.toBe(failure);
  });
});
