import { object } from 'yup';
import { describe, expect, it } from 'vitest';
import { confirmPasswordRule, newPasswordRule } from './password-rules';

const schema = object({
  secret: newPasswordRule(),
  repeat: confirmPasswordRule('secret'),
});

describe('password rules', () => {
  it('keeps a valid password as entered', async () => {
    const value = await schema.validate({
      secret: '  new-secret  ',
      repeat: '  new-secret  ',
    });

    expect(value).toEqual({
      secret: '  new-secret  ',
      repeat: '  new-secret  ',
    });
  });

  it.each([
    ['empty', '', 'rule-required'],
    ['under 8 characters', 'short', 'password-min-length'],
    ['over 72 characters', 'a'.repeat(73), 'password-max-length'],
    ['over 72 bytes', 'é'.repeat(40), 'password-max-length'],
  ])('rejects a password %s', async (_label, secret, message) => {
    await expect(
      schema.validateAt('secret', { secret, repeat: secret }),
    ).rejects.toMatchObject({ message });
  });

  it('accepts 72 bytes of two-byte characters', async () => {
    const secret = 'é'.repeat(36);

    await expect(
      schema.validateAt('secret', { secret, repeat: secret }),
    ).resolves.toBe(secret);
  });

  it('compares the repeat with the field it names', async () => {
    await expect(
      schema.validateAt('repeat', {
        secret: 'new-secret',
        repeat: 'other-secret',
      }),
    ).rejects.toMatchObject({ message: 'password-mismatch' });
  });

  it('reports an empty repeat as required, not as a mismatch', async () => {
    await expect(
      schema.validateAt('repeat', { secret: 'new-secret', repeat: '' }),
    ).rejects.toMatchObject({ message: 'rule-required' });
  });
});
