import { Injectable } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PurgeExpiredRefreshSessionsUseCase } from '../../../application/use-cases/purge-expired-refresh-sessions.use-case';

@Injectable()
export class PurgeExpiredRefreshSessionsScheduler {
  constructor(
    private readonly purgeExpiredRefreshSessions: PurgeExpiredRefreshSessionsUseCase,
  ) {}

  // 03:00:00 every day. Six fields: second, minute, hour, day of month, month, day of week.
  @Cron('0 0 3 * * *')
  async purge(): Promise<void> {
    await this.purgeExpiredRefreshSessions.execute(new Date());
  }
}
