import { Logger } from '@nestjs/common';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createTestConfig } from '../../../../../shared/config/testing/create-test-config';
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
      createTestConfig({ WEB_ORIGIN: 'https://practio.test' }),
    );

    await notifier.notify({ email: EMAIL, rawToken: RAW_TOKEN });

    expect(log).toHaveBeenCalledWith(
      `https://practio.test/reset-password?token=${RAW_TOKEN}`,
    );
  });
});
