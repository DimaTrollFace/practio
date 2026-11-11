import { describe, expect, it } from 'vitest';
import { loginInputSchema } from './login-input';

describe('loginInputSchema', () => {
  it('trims and lowercases the email and keeps the password', async () => {
    const value = await loginInputSchema.validate({
      email: '  Ada@Example.com  ',
      password: '  Secret  ',
    });

    expect(value).toEqual({
      email: 'ada@example.com',
      password: '  Secret  ',
    });
  });

  it('rejects a missing email', async () => {
    await expect(
      loginInputSchema.validate({ email: '   ', password: 'secret' }),
    ).rejects.toMatchObject({ message: 'rule-required' });
  });

  it('rejects an email that is not an address', async () => {
    await expect(
      loginInputSchema.validate({
        email: 'not-an-email',
        password: 'secret',
      }),
    ).rejects.toMatchObject({ message: 'rule-email' });
  });

  it('rejects a missing password', async () => {
    await expect(
      loginInputSchema.validate({ email: 'ada@example.com', password: '' }),
    ).rejects.toMatchObject({ message: 'rule-required' });
  });
});
