import { type Dayjs, dayjs } from '@practio/dates';
import { type InferType, mixed, object, string } from 'yup';
import type { CreatePatientInput } from '../api/patients';

// The same characters the API's CreatePatientRequestDto accepts.
const PHONE = /^[+0-9 ()-]+$/;

// A blank optional field means "unknown": the API sends it as null, the form
// holds '', and toPatientBody sends '' back as null.
const optionalText = (max: number) =>
  string()
    .default('')
    .transform((value) => value ?? '')
    .trim()
    .max(max);

// The same limits as the API's CreatePatientRequestDto.
export const patientInputSchema = object({
  firstName: string().default('').trim().max(100).required(),
  lastName: string().default('').trim().max(100).required(),
  middleName: optionalText(100),
  // The exact object the picker emits, so it never re-syncs and drops a
  // half-typed date. Partly typed or impossible dates are invalid.
  dateOfBirth: mixed<Dayjs>()
    .nullable()
    .default(null)
    // The API's `YYYY-MM-DD`, so a loaded patient casts to form values. A
    // calendar day: Day.js reads it as a local day, never shifted.
    .transform((value: unknown) =>
      typeof value === 'string' ? dayjs(value) : value,
    )
    .test('valid-date', 'rule-invalid', (value) => !value || value.isValid())
    .test(
      'not-future',
      'patient-date-of-birth-future',
      (value) => !value?.isValid() || !value.isAfter(dayjs(), 'day'),
    ),
  genderId: string().nullable().default(null),
  phone: optionalText(32).matches(PHONE, {
    message: 'patient-phone-invalid',
    excludeEmptyString: true,
  }),
  email: optionalText(255).lowercase().email(),
  address: optionalText(500),
  notes: optionalText(2000),
});

/** What the form submits after validation. */
export type PatientInput = InferType<typeof patientInputSchema>;

/** What the form holds while editing: blanks are empty strings. */
export type PatientFormValues = PatientInput;

export const patientFormDefaults = patientInputSchema.getDefault();

const blankToNull = (value: string) => value || null;

/** The request body for create and update; null clears an optional detail. */
export function toPatientBody(values: PatientInput): CreatePatientInput {
  return {
    firstName: values.firstName,
    lastName: values.lastName,
    middleName: blankToNull(values.middleName),
    dateOfBirth: values.dateOfBirth?.format('YYYY-MM-DD') ?? null,
    genderId: values.genderId,
    phone: blankToNull(values.phone),
    email: blankToNull(values.email),
    address: blankToNull(values.address),
    notes: blankToNull(values.notes),
  };
}
