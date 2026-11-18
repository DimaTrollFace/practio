import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { ROLES } from '@practio/permissions';
import { describe, expect, it } from 'vitest';
import { UpdateUserRequestDto } from './update-user.request.dto';

function toDto(body: Record<string, unknown>): UpdateUserRequestDto {
  return plainToInstance(UpdateUserRequestDto, body);
}

async function invalidFields(body: Record<string, unknown>) {
  const errors = await validate(toDto(body));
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
    const dto = toDto({ email: ' ada@example.com ', lastName: ' Lovelace ' });

    expect(dto).toMatchObject({
      email: 'ada@example.com',
      lastName: 'Lovelace',
    });
    expect(dto.firstName).toBeUndefined();
  });

  it('accepts every role', async () => {
    for (const role of ROLES) {
      await expect(invalidFields({ role })).resolves.toEqual([]);
    }
  });

  it.each([
    ['email', 'not-an-email'],
    ['firstName', '   '],
    ['firstName', 'a'.repeat(101)],
    ['lastName', ''],
    ['role', 'ghost'],
  ])('rejects %s = %j', async (field, value) => {
    await expect(invalidFields({ [field]: value })).resolves.toEqual([field]);
  });
});
