import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { ROLES } from '@practio/permissions';
import { describe, expect, it } from 'vitest';
import { CreateUserRequestDto } from './create-user.request.dto';

const valid = {
  email: 'ada@example.com',
  firstName: 'Ada',
  lastName: 'Lovelace',
  role: 'doctor',
};

function toDto(body: Record<string, unknown>): CreateUserRequestDto {
  return plainToInstance(CreateUserRequestDto, body);
}

async function invalidFields(body: Record<string, unknown>) {
  const errors = await validate(toDto(body));
  return errors.map((error) => error.property);
}

describe('CreateUserRequestDto', () => {
  it('accepts a complete body', async () => {
    await expect(invalidFields(valid)).resolves.toEqual([]);
  });

  it('trims the email and names before checking them', async () => {
    const dto = toDto({
      ...valid,
      email: '  ada@example.com ',
      firstName: ' Ada ',
      lastName: ` ${'a'.repeat(100)} `,
    });

    expect(dto).toMatchObject({
      email: 'ada@example.com',
      firstName: 'Ada',
      lastName: 'a'.repeat(100),
    });
    await expect(validate(dto)).resolves.toEqual([]);
  });

  it('accepts every role', async () => {
    for (const role of ROLES) {
      await expect(invalidFields({ ...valid, role })).resolves.toEqual([]);
    }
  });

  it.each([
    ['email', undefined],
    ['email', 'not-an-email'],
    ['email', `${'a'.repeat(244)}@example.com`],
    ['firstName', undefined],
    ['firstName', '   '],
    ['firstName', 'a'.repeat(101)],
    ['lastName', ''],
    ['lastName', 42],
    ['role', undefined],
    ['role', 'ghost'],
  ])('rejects %s = %j', async (field, value) => {
    await expect(invalidFields({ ...valid, [field]: value })).resolves.toEqual([
      field,
    ]);
  });
});
