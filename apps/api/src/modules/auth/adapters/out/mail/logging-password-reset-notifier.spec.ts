import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LoggingPasswordResetNotifier } from './logging-password-reset-notifier';

const EMAIL = 'ada@example.com';
const RAW_TOKEN = 'raw-token';

describe('LoggingPasswordResetNotifier', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('logs the reset url for the configured origin', async () => {
    const log = vi
      .spyOn(Logger.prototype, 'log')
      .mockImplementation(() => undefined);
    const notifier = new LoggingPasswordResetNotifier(
      new ConfigService({ WEB_ORIGIN: 'https://practio.test' }),
    );

    await notifier.notify({ email: EMAIL, rawToken: RAW_TOKEN });

    expect(log).toHaveBeenCalledWith(
      `https://practio.test/reset-password?token=${RAW_TOKEN}`,
    );
  });

  it('logs localhost when WEB_ORIGIN is missing', async () => {
    const log = vi
      .spyOn(Logger.prototype, 'log')
      .mockImplementation(() => undefined);
    const notifier = new LoggingPasswordResetNotifier(new ConfigService());

    await notifier.notify({ email: EMAIL, rawToken: RAW_TOKEN });

    expect(log).toHaveBeenCalledWith(
      `http://localhost:4200/reset-password?token=${RAW_TOKEN}`,
    );
  });
});
