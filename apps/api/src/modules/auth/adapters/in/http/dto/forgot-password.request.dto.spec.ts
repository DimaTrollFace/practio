import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { describe, expect, it } from 'vitest';
import { ForgotPasswordRequestDto } from './forgot-password.request.dto';

describe('ForgotPasswordRequestDto', () => {
  it('trims and lowercases the email before validation', async () => {
    const dto = plainToInstance(ForgotPasswordRequestDto, {
      email: '  Ada@Example.com  ',
    });

    expect(dto.email).toBe('ada@example.com');
    await expect(validate(dto)).resolves.toEqual([]);
  });

  it('rejects a value that is not an email', async () => {
    const dto = plainToInstance(ForgotPasswordRequestDto, {
      email: 'not-an-email',
    });

    await expect(validate(dto)).resolves.toEqual([
      expect.objectContaining({
        property: 'email',
        constraints: { isEmail: 'email must be an email' },
      }),
    ]);
  });
});
