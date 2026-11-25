import { string } from 'yup';

// The API's limit: bcrypt reads only 72 bytes, and "é" takes two.
const PASSWORD_MAX_BYTES = 72;
const PASSWORD_MIN_LENGTH = 8;

// A password the user picks: the same rules as the API's reset-password and
// change-password bodies. Kept as entered, never trimmed.
export function newPasswordRule() {
  return string()
    .default('')
    .required()
    .min(PASSWORD_MIN_LENGTH, 'password-min-length')
    .test('max-bytes', 'password-max-length', (value) => {
      const bytes = new TextEncoder().encode(value ?? '').length;

      return bytes <= PASSWORD_MAX_BYTES;
    });
}

// The repeat of a new password; `passwordField` names the field it repeats.
export function confirmPasswordRule(passwordField: string) {
  return string()
    .default('')
    .required()
    .test('match', 'password-mismatch', function (value) {
      // An empty value is reported by required().
      if (!value) return true;

      return value === this.parent[passwordField];
    });
}
