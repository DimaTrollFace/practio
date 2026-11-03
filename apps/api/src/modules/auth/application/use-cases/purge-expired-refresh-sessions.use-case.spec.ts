import { describe, expect, it, vi } from 'vitest';
import { RefreshSessionRepository } from '../ports/out/refresh-session.repository';
import { PurgeExpiredRefreshSessionsUseCase } from './purge-expired-refresh-sessions.use-case';

describe('PurgeExpiredRefreshSessionsUseCase', () => {
  it('deletes sessions that expired before the given time', async () => {
    const sessions: RefreshSessionRepository = {
      save: vi.fn(),
      findByTokenHash: vi.fn(),
      findFamilyHead: vi.fn(),
      rotate: vi.fn(),
      revokeFamily: vi.fn(),
      deleteExpired: vi.fn(),
    };
    const useCase = new PurgeExpiredRefreshSessionsUseCase(sessions);
    const now = new Date('2026-11-02T03:00:00.000Z');

    await useCase.execute(now);

    expect(sessions.deleteExpired).toHaveBeenCalledWith(now);
  });
});
