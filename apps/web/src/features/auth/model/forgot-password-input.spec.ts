import { describe, expect, it } from 'vitest';
import { forgotPasswordInputSchema } from './forgot-password-input';

describe('forgotPasswordInputSchema', () => {
  it('trims and lowercases the email', async () => {
    const value = await forgotPasswordInputSchema.validate({
      email: '  Ada@Example.com  ',
    });

    expect(value).toEqual({ email: 'ada@example.com' });
  });

  it('rejects a missing email', async () => {
    await expect(
      forgotPasswordInputSchema.validate({ email: '   ' }),
    ).rejects.toMatchObject({ message: 'rule-required' });
  });

  it('rejects an email that is not an address', async () => {
    await expect(
      forgotPasswordInputSchema.validate({ email: 'not-an-email' }),
    ).rejects.toMatchObject({ message: 'rule-email' });
  });
});
