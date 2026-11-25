import { describe, expect, it } from 'vitest';
import { profileInputSchema } from './profile-input';

const valid = {
  firstName: 'Ada',
  lastName: 'Lovelace',
  email: 'ada@example.com',
  role: 'doctor',
};

describe('profileInputSchema', () => {
  it('trims the names and normalizes the email', async () => {
    const value = await profileInputSchema.validate({
      ...valid,
      firstName: ' Ada ',
      email: ' Ada@Example.COM ',
    });

    expect(value).toEqual({ ...valid, firstName: 'Ada' });
  });

  it('keeps only the form fields', () => {
    const value = profileInputSchema.cast(
      { ...valid, id: 'me', createdAt: '2026-01-01' },
      { stripUnknown: true },
    );

    expect(value).toEqual(valid);
  });

  it.each([
    ['an empty first name', { firstName: ' ' }, 'rule-required'],
    ['a malformed email', { email: 'not-an-email' }, 'rule-email'],
  ])('rejects %s', async (_label, overrides, message) => {
    await expect(
      profileInputSchema.validate({ ...valid, ...overrides }),
    ).rejects.toMatchObject({ message });
  });

  it('rejects an unknown role', async () => {
    await expect(
      profileInputSchema.validate({ ...valid, role: 'ghost' }),
    ).rejects.toThrow();
  });
});
