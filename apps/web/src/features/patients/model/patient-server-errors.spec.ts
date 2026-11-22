import { describe, expect, it } from 'vitest';
import { toPatientFormErrors } from './patient-server-errors';

describe('toPatientFormErrors', () => {
  it('puts an unknown gender under the gender field', () => {
    expect(
      toPatientFormErrors({
        code: 400,
        data: { code: 'patient-gender-not-found' },
      }),
    ).toEqual({ genderId: 'patient-gender-not-found' });
  });

  it('puts a future date of birth under the date of birth field', () => {
    expect(
      toPatientFormErrors({
        code: 400,
        data: { code: 'patient-date-of-birth-future' },
      }),
    ).toEqual({ dateOfBirth: 'patient-date-of-birth-future' });
  });

  it.each([
    ['an unknown code', { code: 400, data: { code: 'something-else' } }],
    ['an inherited key', { code: 400, data: { code: 'toString' } }],
    ['a non-string code', { code: 400, data: { code: 42 } }],
    ['a body without a code', { code: 400, data: { message: 'Bad' } }],
    ['no body', { code: 500, data: undefined }],
    ['a network error', { code: 0, data: { message: 'Failed to fetch' } }],
    ['no error object', undefined],
    ['a string', 'boom'],
  ])('returns undefined for %s', (_name, error) => {
    expect(toPatientFormErrors(error)).toBeUndefined();
  });
});
