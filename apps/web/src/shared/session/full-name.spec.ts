import { describe, expect, it } from 'vitest';
import { formatFullName, formatInitials } from './full-name';

const email = 'ada@example.com';

describe('formatFullName', () => {
  it('joins first and last name', () => {
    expect(
      formatFullName({ email, firstName: 'Ada', lastName: 'Lovelace' }),
    ).toBe('Ada Lovelace');
  });

  it('uses whichever part is set', () => {
    expect(formatFullName({ email, firstName: ' Ada ', lastName: '' })).toBe(
      'Ada',
    );
    expect(formatFullName({ email, firstName: '', lastName: 'Lovelace' })).toBe(
      'Lovelace',
    );
  });

  it('falls back to the email when both are empty', () => {
    expect(formatFullName({ email, firstName: ' ', lastName: '' })).toBe(email);
  });
});

describe('formatInitials', () => {
  it('takes the first letter of each name part', () => {
    expect(
      formatInitials({ email, firstName: 'ada', lastName: 'lovelace' }),
    ).toBe('AL');
  });

  it('falls back to the first letter of the email', () => {
    expect(formatInitials({ email, firstName: '', lastName: '' })).toBe('A');
  });
});
