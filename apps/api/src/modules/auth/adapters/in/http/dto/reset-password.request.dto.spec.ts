import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { describe, expect, it } from 'vitest';
import { ResetPasswordRequestDto } from './reset-password.request.dto';

describe('ResetPasswordRequestDto', () => {
  it('rejects a password shorter than 8 characters', async () => {
    const dto = plainToInstance(ResetPasswordRequestDto, {
      token: 'reset-token',
      password: 'short',
    });

    await expect(validate(dto)).resolves.toEqual([
      expect.objectContaining({
        property: 'password',
        constraints: {
          minLength: 'password must be longer than or equal to 8 characters',
        },
      }),
    ]);
  });

  it('rejects a password longer than 72 characters', async () => {
    const dto = plainToInstance(ResetPasswordRequestDto, {
      token: 'reset-token',
      password: 'a'.repeat(73),
    });

    await expect(validate(dto)).resolves.toEqual([
      expect.objectContaining({
        property: 'password',
        constraints: {
          maxLength: 'password must be shorter than or equal to 72 characters',
        },
      }),
    ]);
  });

  it('rejects an empty token', async () => {
    const dto = plainToInstance(ResetPasswordRequestDto, {
      token: '',
      password: 'new-secret',
    });

    await expect(validate(dto)).resolves.toEqual([
      expect.objectContaining({
        property: 'token',
        constraints: { isNotEmpty: 'token should not be empty' },
      }),
    ]);
  });
});
