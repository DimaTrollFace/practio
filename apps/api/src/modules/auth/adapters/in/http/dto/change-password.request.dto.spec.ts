import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { describe, expect, it } from 'vitest';
import { ChangePasswordRequestDto } from './change-password.request.dto';

const valid = { currentPassword: 'old', newPassword: 'new-secret' };

// Which field failed, not the library's wording.
async function invalidFields(body: Record<string, unknown>) {
  const errors = await validate(
    plainToInstance(ChangePasswordRequestDto, body),
  );
  return errors.map((error) => error.property);
}

describe('ChangePasswordRequestDto', () => {
  it.each([
    ['the shortest new password', 'a'.repeat(8)],
    ['the longest new password', 'a'.repeat(72)],
    ['72 bytes of two-byte characters', 'é'.repeat(36)],
  ])('accepts %s', async (_label, newPassword) => {
    await expect(invalidFields({ ...valid, newPassword })).resolves.toEqual([]);
  });

  it.each([
    ['an empty current password', { currentPassword: '' }, 'currentPassword'],
    [
      'a current password over 72 bytes',
      { currentPassword: 'é'.repeat(40) },
      'currentPassword',
    ],
    [
      'a new password under 8 characters',
      { newPassword: 'a'.repeat(7) },
      'newPassword',
    ],
    // 40 characters, but 80 bytes: bcrypt would drop the last 8.
    [
      'a new password over 72 bytes',
      { newPassword: 'é'.repeat(40) },
      'newPassword',
    ],
  ])('rejects %s', async (_label, overrides, field) => {
    await expect(invalidFields({ ...valid, ...overrides })).resolves.toEqual([
      field,
    ]);
  });
});
