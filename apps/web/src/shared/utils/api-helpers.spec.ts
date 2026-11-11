import { describe, expect, it } from 'vitest';
import { isRtkApiError, isRtkApiSuccess } from './api-helpers';

describe('isRtkApiError', () => {
  it('accepts a result whose error carries a code', () => {
    const result = { error: { code: 401, data: undefined } };

    expect(isRtkApiError(result)).toBe(true);
    expect(isRtkApiSuccess(result)).toBe(false);
  });

  it('rejects values that are not an error result', () => {
    const rejected = [
      null,
      undefined,
      'error',
      401,
      {},
      { error: null },
      { error: 'failed' },
      { error: { data: 'missing code' } },
      { data: { id: 'user-1' } },
    ];

    for (const result of rejected) {
      expect(isRtkApiError(result)).toBe(false);
      expect(isRtkApiSuccess(result)).toBe(true);
    }
  });
});
