import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { describe, expect, it } from 'vitest';
import { CreatePatientRequestDto } from './create-patient.request.dto';

const valid = {
  firstName: 'Ada',
  lastName: 'Lovelace',
  middleName: 'Augusta',
  dateOfBirth: '1815-12-10',
  genderId: '6f1c8a52-3b8e-4c2a-9f0e-2d4b7a1c5e90',
  phone: '+44 (20) 7946-0000',
  email: 'ada@example.com',
  address: '12 St James Square, London',
  notes: 'Prefers morning visits.',
};

function toDto(body: Record<string, unknown>): CreatePatientRequestDto {
  return plainToInstance(CreatePatientRequestDto, body);
}

async function invalidFields(body: Record<string, unknown>) {
  const errors = await validate(toDto(body));
  return errors.map((error) => error.property);
}

describe('CreatePatientRequestDto', () => {
  it('accepts a complete body', async () => {
    await expect(invalidFields(valid)).resolves.toEqual([]);
  });

  it('accepts only the names', async () => {
    await expect(
      invalidFields({ firstName: 'Ada', lastName: 'Lovelace' }),
    ).resolves.toEqual([]);
  });

  it('accepts null for every optional field', async () => {
    const body = {
      firstName: 'Ada',
      lastName: 'Lovelace',
      middleName: null,
      dateOfBirth: null,
      genderId: null,
      phone: null,
      email: null,
      address: null,
      notes: null,
    };

    await expect(invalidFields(body)).resolves.toEqual([]);
  });

  it('trims the text fields before checking them', async () => {
    const dto = toDto({
      ...valid,
      firstName: ' Ada ',
      lastName: ` ${'a'.repeat(100)} `,
      phone: ' +44 1 ',
      email: ' ada@example.com ',
    });

    expect(dto).toMatchObject({
      firstName: 'Ada',
      lastName: 'a'.repeat(100),
      phone: '+44 1',
      email: 'ada@example.com',
    });
    await expect(validate(dto)).resolves.toEqual([]);
  });

  it('turns blank optional fields into null', async () => {
    const dto = toDto({
      ...valid,
      middleName: '  ',
      phone: '',
      email: ' ',
      address: '',
      notes: '\n',
    });

    expect(dto).toMatchObject({
      middleName: null,
      phone: null,
      email: null,
      address: null,
      notes: null,
    });
    await expect(validate(dto)).resolves.toEqual([]);
  });

  it.each([
    ['firstName', undefined],
    ['firstName', null],
    ['firstName', '   '],
    ['firstName', 'a'.repeat(101)],
    ['lastName', ''],
    ['lastName', 42],
    ['middleName', 'a'.repeat(101)],
    ['dateOfBirth', '1815-02-30'],
    ['dateOfBirth', '10.12.1815'],
    ['genderId', 'female'],
    ['phone', 'call me'],
    ['phone', '1'.repeat(33)],
    ['email', 'not-an-email'],
    ['address', 'a'.repeat(501)],
    ['notes', 'a'.repeat(2001)],
  ])('rejects %s = %j', async (field, value) => {
    await expect(invalidFields({ ...valid, [field]: value })).resolves.toEqual([
      field,
    ]);
  });
});
