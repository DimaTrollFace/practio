import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { describe, expect, it } from 'vitest';
import { UpdateUserRequestDto } from './update-user.request.dto';

function toDto(body: Record<string, unknown>): UpdateUserRequestDto {
  return plainToInstance(UpdateUserRequestDto, body);
}

// The same options as the global ValidationPipe in main.ts.
async function invalidFields(body: Record<string, unknown>) {
  const errors = await validate(toDto(body), {
    whitelist: true,
    forbidNonWhitelisted: true,
  });
  return errors.map((error) => error.property);
}

describe('UpdateUserRequestDto', () => {
  it('accepts an empty body', async () => {
    await expect(invalidFields({})).resolves.toEqual([]);
  });

  it('accepts a single field', async () => {
    await expect(invalidFields({ firstName: 'Ada' })).resolves.toEqual([]);
  });

  it('trims the fields it is given', async () => {
    const dto = toDto({ firstName: ' Ada ', lastName: ' Lovelace ' });

    expect(dto).toMatchObject({ firstName: 'Ada', lastName: 'Lovelace' });
    expect(dto.role).toBeUndefined();
  });

  // Every rule comes from the create DTO (PartialType), tested there. One
  // case shows the rules still apply to a field that is given.
  it('keeps the create rules for the fields it is given', async () => {
    await expect(invalidFields({ firstName: '' })).resolves.toEqual([
      'firstName',
    ]);
  });

  // The email is fixed once the user is created.
  it('rejects an email', async () => {
    await expect(invalidFields({ email: 'ada@example.com' })).resolves.toEqual([
      'email',
    ]);
  });
});
