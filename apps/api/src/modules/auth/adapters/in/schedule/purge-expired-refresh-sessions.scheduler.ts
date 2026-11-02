import { Injectable } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PurgeExpiredRefreshSessionsUseCase } from '../../../application/use-cases/purge-expired-refresh-sessions.use-case';

@Injectable()
export class PurgeExpiredRefreshSessionsScheduler {
  constructor(
    private readonly purgeExpiredRefreshSessions: PurgeExpiredRefreshSessionsUseCase,
  ) {}

  @Cron('0 0 3 * * *')
  async purge(): Promise<void> {
    await this.purgeExpiredRefreshSessions.execute(new Date());
  }
}
