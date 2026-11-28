import { ConfigService } from '@nestjs/config';
import { Environment, validateEnvironment } from '../environment';

const TEST_SECRETS = {
  JWT_ACCESS_SECRET: 'test-access-secret',
  JWT_REFRESH_SECRET: 'test-refresh-secret',
};

// A ConfigService with validated defaults, as the app gets it at startup.
// Pass raw values, as they would appear in .env, to override any of them.
export function createTestConfig(
  overrides: Record<string, string> = {},
): ConfigService<Environment, true> {
  const environment = validateEnvironment({ ...TEST_SECRETS, ...overrides });

  return new ConfigService<Environment, true>(environment);
}
