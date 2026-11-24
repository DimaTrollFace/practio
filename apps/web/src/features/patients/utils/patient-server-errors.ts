import { hasKey } from '@/shared/utils/has-key';
import type { PatientInput } from './patient-input';

/** Translation keys of server-side errors, per field. */
export type PatientFormErrors = Partial<Record<keyof PatientInput, string>>;

// The `code` the API puts in a 400 body, and the field it belongs to. Each
// code is also the translation key of its message.
const FIELD_BY_CODE: Record<string, keyof PatientInput> = {
  'patient-gender-not-found': 'genderId',
  'patient-date-of-birth-future': 'dateOfBirth',
};

/**
 * The field errors in a failed create or update, or undefined when the
 * failure is not about one field (the caller shows a general error).
 */
export function toPatientFormErrors(
  error: unknown,
): PatientFormErrors | undefined {
  if (!hasKey(error, 'data')) return undefined;

  const { data } = error;
  if (!hasKey(data, 'code')) return undefined;

  const { code } = data;
  const isKnownCode =
    typeof code === 'string' && Object.hasOwn(FIELD_BY_CODE, code);
  if (!isKnownCode) {
    return undefined;
  }

  return { [FIELD_BY_CODE[code]]: code };
}
