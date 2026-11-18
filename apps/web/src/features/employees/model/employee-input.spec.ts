import { Role, ROLES } from '@practio/permissions';
import { ValidationError } from 'yup';
import { describe, expect, it } from 'vitest';
import { employeeFormDefaults, employeeInputSchema } from './employee-input';

const valid = {
  firstName: 'Ada',
  lastName: 'Lovelace',
  email: 'ada@example.com',
  role: Role.Doctor,
};

async function invalidPaths(values: Record<string, unknown>) {
  try {
    await employeeInputSchema.validate(values, { abortEarly: false });
    return [];
  } catch (error) {
    // A field that breaks two rules is listed once.
    return [
      ...new Set((error as ValidationError).inner.map((inner) => inner.path)),
    ];
  }
}

describe('employeeInputSchema', () => {
  it('trims the names and normalizes the email', async () => {
    await expect(
      employeeInputSchema.validate({
        ...valid,
        firstName: ' Ada ',
        lastName: ' Lovelace ',
        email: ' Ada@Example.COM ',
      }),
    ).resolves.toEqual(valid);
  });

  it('accepts every role', async () => {
    for (const role of ROLES) {
      await expect(invalidPaths({ ...valid, role })).resolves.toEqual([]);
    }
  });

  it('starts a new employee as a receptionist', () => {
    expect(employeeFormDefaults).toEqual({
      firstName: '',
      lastName: '',
      email: '',
      role: Role.Receptionist,
    });
  });

  it('requires the fields the empty form leaves blank', async () => {
    await expect(invalidPaths(employeeFormDefaults)).resolves.toEqual([
      'firstName',
      'lastName',
      'email',
    ]);
  });

  it('requires a role once it is cleared', async () => {
    await expect(invalidPaths({ ...valid, role: null })).resolves.toEqual([
      'role',
    ]);
  });

  it.each([
    ['firstName', '   '],
    ['firstName', 'a'.repeat(101)],
    ['lastName', 'a'.repeat(101)],
    ['email', 'not-an-email'],
    ['email', `${'a'.repeat(64)}@${'b'.repeat(190)}.com`],
    ['role', 'ghost'],
  ])('rejects %s = %j', async (field, value) => {
    await expect(invalidPaths({ ...valid, [field]: value })).resolves.toEqual([
      field,
    ]);
  });
});
