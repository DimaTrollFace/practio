import 'reflect-metadata';
import { describe, expect, it } from 'vitest';
import {
  MIN_PRODUCTION_SECRET_LENGTH,
  NodeEnvironment,
  validateEnvironment,
} from './environment';

const REQUIRED = {
  JWT_ACCESS_SECRET: 'access-secret',
  JWT_REFRESH_SECRET: 'refresh-secret',
};

describe('validateEnvironment', () => {
  it('fills in defaults for unset variables', () => {
    const environment = validateEnvironment(REQUIRED);

    expect(environment).toMatchObject({
      NODE_ENV: NodeEnvironment.Development,
      PORT: 3000,
      DB_HOST: 'localhost',
      DB_PORT: 5432,
      WEB_ORIGIN: 'http://localhost:4200',
      PASSWORD_RESET_TTL_SECONDS: 1800,
      THROTTLE_DEFAULT_LIMIT: 120,
      THROTTLE_IP_LIMIT: 20,
      SMTP_PORT: 587,
      SMTP_SECURE: false,
      MAIL_FROM: 'Practio <no-reply@practio.dev>',
    });
    expect(environment.SMTP_HOST).toBeUndefined();
  });

  it('converts numbers and booleans from their text', () => {
    const environment = validateEnvironment({
      ...REQUIRED,
      PORT: '3099',
      SMTP_PORT: '1025',
      SMTP_SECURE: 'true',
    });

    expect(environment.PORT).toBe(3099);
    expect(environment.SMTP_PORT).toBe(1025);
    expect(environment.SMTP_SECURE).toBe(true);
  });

  it('reads "false" as false', () => {
    const environment = validateEnvironment({
      ...REQUIRED,
      SMTP_SECURE: 'false',
    });

    expect(environment.SMTP_SECURE).toBe(false);
  });

  it('treats empty values as unset', () => {
    const environment = validateEnvironment({
      ...REQUIRED,
      SMTP_HOST: '',
      SMTP_USER: '',
      SMTP_PASSWORD: '',
    });

    expect(environment.SMTP_HOST).toBeUndefined();
    expect(environment.SMTP_USER).toBeUndefined();
  });

  it('rejects missing JWT secrets', () => {
    expect(() => validateEnvironment({})).toThrow(
      /JWT_ACCESS_SECRET[\s\S]*JWT_REFRESH_SECRET/,
    );
  });

  it('rejects short JWT secrets in production', () => {
    expect(() =>
      validateEnvironment({
        ...REQUIRED,
        NODE_ENV: NodeEnvironment.Production,
      }),
    ).toThrow(
      /JWT_ACCESS_SECRET: .*32 characters[\s\S]*JWT_REFRESH_SECRET: .*32 characters/,
    );
  });

  it('accepts JWT secrets of the minimum length in production', () => {
    const secret = 'x'.repeat(MIN_PRODUCTION_SECRET_LENGTH);
    const environment = validateEnvironment({
      NODE_ENV: NodeEnvironment.Production,
      JWT_ACCESS_SECRET: secret,
      JWT_REFRESH_SECRET: secret,
    });

    expect(environment.JWT_ACCESS_SECRET).toBe(secret);
  });

  it('rejects a value that is not a positive integer', () => {
    expect(() =>
      validateEnvironment({ ...REQUIRED, SMTP_PORT: 'abc' }),
    ).toThrow(/SMTP_PORT/);
    expect(() =>
      validateEnvironment({ ...REQUIRED, PASSWORD_RESET_TTL_SECONDS: '0' }),
    ).toThrow(/PASSWORD_RESET_TTL_SECONDS/);
  });

  it('rejects a boolean that is not true or false', () => {
    expect(() =>
      validateEnvironment({ ...REQUIRED, SMTP_SECURE: 'yes' }),
    ).toThrow(/SMTP_SECURE/);
  });

  it('rejects an unknown NODE_ENV', () => {
    expect(() =>
      validateEnvironment({ ...REQUIRED, NODE_ENV: 'staging' }),
    ).toThrow(/NODE_ENV/);
  });

  it('requires SMTP_PASSWORD when SMTP_USER is set', () => {
    expect(() =>
      validateEnvironment({ ...REQUIRED, SMTP_USER: 'mailer' }),
    ).toThrow(/SMTP_PASSWORD/);
  });

  it('lists every invalid variable in one error', () => {
    expect(() =>
      validateEnvironment({ PORT: 'abc', WEB_ORIGIN: 'not a url' }),
    ).toThrow(
      /PORT[\s\S]*JWT_ACCESS_SECRET[\s\S]*JWT_REFRESH_SECRET[\s\S]*WEB_ORIGIN/,
    );
  });
});
