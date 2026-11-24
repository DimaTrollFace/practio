import { dayjs } from '@practio/dates';
import { ValidationError } from 'yup';
import { describe, expect, it } from 'vitest';
import type { Patient } from '@/entities/patient';
import {
  patientFormDefaults,
  patientInputSchema,
  toPatientBody,
} from './patient-input';

const valid = {
  firstName: 'Ada',
  lastName: 'Lovelace',
  middleName: '',
  dateOfBirth: null,
  genderId: null,
  phone: '',
  email: '',
  address: '',
  notes: '',
};

async function invalidPaths(values: Record<string, unknown>) {
  try {
    await patientInputSchema.validate(values, { abortEarly: false });
    return [];
  } catch (error) {
    // A field that breaks two rules is listed once.
    return [
      ...new Set((error as ValidationError).inner.map((inner) => inner.path)),
    ];
  }
}

describe('patientInputSchema', () => {
  it('starts a new patient blank', () => {
    expect(patientFormDefaults).toEqual({
      ...valid,
      firstName: '',
      lastName: '',
    });
  });

  it('needs only the first and last name', async () => {
    await expect(invalidPaths(valid)).resolves.toEqual([]);
    await expect(
      invalidPaths({ ...valid, firstName: ' ', lastName: '' }),
    ).resolves.toEqual(['firstName', 'lastName']);
  });

  it('trims the text and normalizes the email', async () => {
    await expect(
      patientInputSchema.validate({
        ...valid,
        firstName: ' Ada ',
        middleName: ' Augusta ',
        email: ' Ada@Example.COM ',
      }),
    ).resolves.toMatchObject({
      firstName: 'Ada',
      middleName: 'Augusta',
      email: 'ada@example.com',
    });
  });

  it('accepts a past date of birth', async () => {
    await expect(
      invalidPaths({ ...valid, dateOfBirth: dayjs('1990-05-17') }),
    ).resolves.toEqual([]);
  });

  it('rejects a half-typed or impossible date of birth', async () => {
    await expect(
      invalidPaths({ ...valid, dateOfBirth: dayjs('') }),
    ).resolves.toEqual(['dateOfBirth']);
  });

  it('rejects a date of birth in the future', async () => {
    await expect(
      invalidPaths({
        ...valid,
        dateOfBirth: dayjs().add(1, 'day'),
      }),
    ).resolves.toEqual(['dateOfBirth']);
  });

  it('rejects a phone with letters and a malformed email', async () => {
    await expect(
      invalidPaths({ ...valid, phone: '+380 (44) 123-45-67' }),
    ).resolves.toEqual([]);
    await expect(
      invalidPaths({ ...valid, phone: 'call me', email: 'nope' }),
    ).resolves.toEqual(['phone', 'email']);
  });

  it('keeps to the API length limits', async () => {
    await expect(
      invalidPaths({
        ...valid,
        firstName: 'a'.repeat(101),
        phone: '1'.repeat(33),
        address: 'a'.repeat(501),
        notes: 'a'.repeat(2001),
      }),
    ).resolves.toEqual(['firstName', 'phone', 'address', 'notes']);
  });
});

describe('toPatientBody', () => {
  it('sends blank details as null, so a save can clear them', () => {
    expect(
      toPatientBody({ ...valid, phone: '+380 44 123 4567', genderId: 'g1' }),
    ).toEqual({
      firstName: 'Ada',
      lastName: 'Lovelace',
      middleName: null,
      dateOfBirth: null,
      genderId: 'g1',
      phone: '+380 44 123 4567',
      email: null,
      address: null,
      notes: null,
    });
  });
});

// A saved patient with the given date of birth and only a few details known.
function patientWith(dateOfBirth: string | null): Patient {
  return {
    id: 'p1',
    name: 'Lovelace Ada',
    firstName: 'Ada',
    lastName: 'Lovelace',
    middleName: null,
    dateOfBirth,
    genderId: null,
    phone: null,
    email: 'ada@example.com',
    address: null,
    notes: null,
    createdAt: '2026-01-02T03:04:05.000Z',
    updatedAt: '2026-01-02T03:04:05.000Z',
  };
}

// The edit form fills itself by casting the saved patient.
const toFormValues = (patient: Patient) =>
  patientInputSchema.cast(patient, { stripUnknown: true });

describe('patientInputSchema.cast', () => {
  it('shows unknown details as blank fields', () => {
    expect(toFormValues(patientWith(null))).toEqual({
      ...valid,
      email: 'ada@example.com',
    });
  });

  it('reads the date of birth as the same calendar day it sends back', () => {
    const values = toFormValues(patientWith('1990-05-17'));

    expect(values.dateOfBirth?.format('YYYY-MM-DD')).toBe('1990-05-17');
    expect(toPatientBody(values).dateOfBirth).toBe('1990-05-17');
  });
});
