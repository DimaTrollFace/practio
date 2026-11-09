import { ConfigService } from '@nestjs/config';
import { describe, expect, it } from 'vitest';
import { EnvPasswordResetConfig } from './env-password-reset-config';

describe('EnvPasswordResetConfig', () => {
  it('returns the configured lifetime', () => {
    const config = new EnvPasswordResetConfig(
      new ConfigService({ PASSWORD_RESET_TTL_SECONDS: '900' }),
    );

    expect(config.ttlSeconds()).toBe(900);
  });

  it('returns 30 minutes when the variable is missing', () => {
    const config = new EnvPasswordResetConfig(new ConfigService());

    expect(config.ttlSeconds()).toBe(1800);
  });

  it('rejects a value that is not a positive integer', () => {
    expect(
      () =>
        new EnvPasswordResetConfig(
          new ConfigService({ PASSWORD_RESET_TTL_SECONDS: '0' }),
        ),
    ).toThrow('PASSWORD_RESET_TTL_SECONDS must be a positive integer');
  });
});
