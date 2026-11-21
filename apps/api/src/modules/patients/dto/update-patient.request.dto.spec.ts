import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { describe, expect, it } from 'vitest';
import { UpdatePatientRequestDto } from './update-patient.request.dto';

function toDto(body: Record<string, unknown>): UpdatePatientRequestDto {
  return plainToInstance(UpdatePatientRequestDto, body);
}

async function invalidFields(body: Record<string, unknown>) {
  const errors = await validate(toDto(body));
  return errors.map((error) => error.property);
}

describe('UpdatePatientRequestDto', () => {
  it('accepts an empty body', async () => {
    await expect(invalidFields({})).resolves.toEqual([]);
  });

  it('trims the names it is given', async () => {
    const dto = toDto({ firstName: ' Ada ' });

    expect(dto.firstName).toBe('Ada');
    expect(dto.lastName).toBeUndefined();
    await expect(validate(dto)).resolves.toEqual([]);
  });

  it('accepts null to clear an optional field', async () => {
    await expect(
      invalidFields({ middleName: null, genderId: null, email: null }),
    ).resolves.toEqual([]);
  });

  it.each([
    ['firstName', null],
    ['firstName', '  '],
    ['lastName', null],
    ['lastName', 'a'.repeat(101)],
  ])('rejects %s = %j', async (field, value) => {
    await expect(invalidFields({ [field]: value })).resolves.toEqual([field]);
  });

  // The other rules come from the create DTO, tested there. One case shows
  // they still apply to a field that is given.
  it('keeps the create rules for the optional fields', async () => {
    await expect(invalidFields({ email: 'not-an-email' })).resolves.toEqual([
      'email',
    ]);
  });
});
