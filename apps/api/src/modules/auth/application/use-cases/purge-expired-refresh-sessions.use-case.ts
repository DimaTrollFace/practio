import { RefreshSessionRepository } from '../ports/out/refresh-session.repository';

export class PurgeExpiredRefreshSessionsUseCase {
  constructor(private readonly sessions: RefreshSessionRepository) {}

  async execute(now: Date): Promise<void> {
    await this.sessions.deleteExpired(now);
  }
}
