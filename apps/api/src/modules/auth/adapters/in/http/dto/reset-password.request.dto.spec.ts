import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { describe, expect, it } from 'vitest';
import { ResetPasswordRequestDto } from './reset-password.request.dto';

// Which field failed, not the library's wording.
async function invalidFields(body: Record<string, unknown>) {
  const errors = await validate(plainToInstance(ResetPasswordRequestDto, body));
  return errors.map((error) => error.property);
}

describe('ResetPasswordRequestDto', () => {
  it.each([
    ['the shortest password', 'a'.repeat(8)],
    ['the longest password', 'a'.repeat(72)],
    ['72 bytes of two-byte characters', 'é'.repeat(36)],
  ])('accepts %s', async (_label, password) => {
    await expect(
      invalidFields({ token: 'reset-token', password }),
    ).resolves.toEqual([]);
  });

  it.each([
    ['a password under 8 characters', { password: 'a'.repeat(7) }, 'password'],
    ['a password over 72 characters', { password: 'a'.repeat(73) }, 'password'],
    // 40 characters, but 80 bytes: bcrypt would drop the last 8.
    ['a password over 72 bytes', { password: 'é'.repeat(40) }, 'password'],
    ['an empty token', { token: '' }, 'token'],
  ])('rejects %s', async (_label, overrides, field) => {
    await expect(
      invalidFields({
        token: 'reset-token',
        password: 'new-secret',
        ...overrides,
      }),
    ).resolves.toEqual([field]);
  });
});
