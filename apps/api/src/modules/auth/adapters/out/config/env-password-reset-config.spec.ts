import { describe, expect, it } from 'vitest';
import { createTestConfig } from '../../../../../shared/config/testing/create-test-config';
import { EnvPasswordResetConfig } from './env-password-reset-config';

describe('EnvPasswordResetConfig', () => {
  it('returns the configured lifetime', () => {
    const config = new EnvPasswordResetConfig(
      createTestConfig({ PASSWORD_RESET_TTL_SECONDS: '900' }),
    );

    expect(config.ttlSeconds()).toBe(900);
  });
});
