import { describe, expect, it } from 'vitest';
import { resetPasswordInputSchema } from './reset-password-input';

describe('resetPasswordInputSchema', () => {
  it('keeps both passwords as entered', async () => {
    const value = await resetPasswordInputSchema.validate({
      password: '  new-secret  ',
      confirmPassword: '  new-secret  ',
    });

    expect(value).toEqual({
      password: '  new-secret  ',
      confirmPassword: '  new-secret  ',
    });
  });

  it('rejects a missing password', async () => {
    await expect(
      resetPasswordInputSchema.validateAt('password', {
        password: '',
        confirmPassword: 'new-secret',
      }),
    ).rejects.toMatchObject({ message: 'rule-required' });
  });

  it('rejects a password shorter than 8 characters', async () => {
    await expect(
      resetPasswordInputSchema.validate({
        password: 'short',
        confirmPassword: 'short',
      }),
    ).rejects.toMatchObject({ message: 'reset-password-min-length' });
  });

  it.each([
    ['over 72 characters', 'a'.repeat(73)],
    ['under 72 characters but over 72 bytes', 'é'.repeat(40)],
  ])('rejects a password %s', async (_label, password) => {
    await expect(
      resetPasswordInputSchema.validate({
        password,
        confirmPassword: password,
      }),
    ).rejects.toMatchObject({ message: 'reset-password-max-length' });
  });

  it('rejects a missing confirmation', async () => {
    await expect(
      resetPasswordInputSchema.validate({
        password: 'new-secret',
        confirmPassword: '',
      }),
    ).rejects.toMatchObject({ message: 'rule-required' });
  });

  it('rejects a confirmation that does not match', async () => {
    await expect(
      resetPasswordInputSchema.validate({
        password: 'new-secret',
        confirmPassword: 'other-secret',
      }),
    ).rejects.toMatchObject({ message: 'reset-password-mismatch' });
  });
});
