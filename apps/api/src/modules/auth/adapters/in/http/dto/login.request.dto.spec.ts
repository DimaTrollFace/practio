import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { describe, expect, it } from 'vitest';
import { LoginRequestDto } from './login.request.dto';

describe('LoginRequestDto', () => {
  it('trims and lowercases the email before validation', async () => {
    const dto = plainToInstance(LoginRequestDto, {
      email: '  Ada@Example.com  ',
      password: 'secret',
    });

    expect(dto.email).toBe('ada@example.com');
    await expect(validate(dto)).resolves.toEqual([]);
  });
});
