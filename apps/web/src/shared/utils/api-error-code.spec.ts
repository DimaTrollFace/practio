import { describe, expect, it } from 'vitest';
import { apiErrorCode } from './api-error-code';

describe('apiErrorCode', () => {
  it('reads a known code from an error body', () => {
    const body = {
      statusCode: 400,
      code: 'PASSWORD_UNCHANGED',
      message: 'Choose a different password.',
    };

    expect(apiErrorCode(body)).toBe('PASSWORD_UNCHANGED');
  });

  it('ignores the message', () => {
    expect(apiErrorCode({ message: 'Choose a different password.' })).toBe(
      undefined,
    );
  });

  it('rejects bodies without a known code', () => {
    const rejected = [
      null,
      undefined,
      'PASSWORD_UNCHANGED',
      {},
      { code: 400 },
      { code: 'SOMETHING_NEW' },
      { code: 'toString' },
    ];

    for (const body of rejected) {
      expect(apiErrorCode(body)).toBeUndefined();
    }
  });
});
