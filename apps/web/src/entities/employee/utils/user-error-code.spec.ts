import { describe, expect, it } from 'vitest';
import { userErrorCode } from './user-error-code';

describe('userErrorCode', () => {
  it('reads a known code from a 409 body', () => {
    const body = {
      statusCode: 409,
      error: 'Conflict',
      message: 'The clinic needs at least one admin.',
      code: 'user-last-admin',
    };

    expect(userErrorCode(body)).toBe('user-last-admin');
  });

  it('rejects bodies without a known code', () => {
    const rejected = [
      null,
      undefined,
      'user-last-admin',
      {},
      { code: 'PASSWORD_UNCHANGED' },
      { code: 409 },
    ];

    rejected.forEach((body) => expect(userErrorCode(body)).toBeUndefined());
  });
});
