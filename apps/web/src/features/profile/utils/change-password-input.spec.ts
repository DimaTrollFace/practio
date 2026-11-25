import { describe, expect, it } from 'vitest';
import { changePasswordInputSchema } from './change-password-input';

const valid = {
  currentPassword: 'old',
  newPassword: 'new-secret',
  confirmPassword: 'new-secret',
};

describe('changePasswordInputSchema', () => {
  it('accepts a short current password: older ones may predate the rules', async () => {
    await expect(changePasswordInputSchema.validate(valid)).resolves.toEqual(
      valid,
    );
  });

  it.each([
    ['a missing current password', { currentPassword: '' }, 'rule-required'],
    [
      'a new password under 8 characters',
      { newPassword: 'short', confirmPassword: 'short' },
      'password-min-length',
    ],
    [
      'a repeat that does not match',
      { confirmPassword: 'other-secret' },
      'password-mismatch',
    ],
  ])('rejects %s', async (_label, overrides, message) => {
    await expect(
      changePasswordInputSchema.validate({ ...valid, ...overrides }),
    ).rejects.toMatchObject({ message });
  });
});
