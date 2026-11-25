import type { components } from '@/shared/api';
import { hasKey } from '@/shared/utils/has-key';

export type AuthErrorCode = components['schemas']['AuthErrorCode'];

// Runtime copy of the generated union. The Record type makes a code added on
// the API a compile error here until it is listed.
const AUTH_ERROR_CODES: Record<AuthErrorCode, true> = {
  INVALID_CREDENTIALS: true,
  INVALID_REFRESH_TOKEN: true,
  USER_NOT_FOUND: true,
  INVALID_PASSWORD_RESET_TOKEN: true,
  PASSWORD_UNCHANGED: true,
  INVALID_CURRENT_PASSWORD: true,
};

function isAuthErrorCode(value: unknown): value is AuthErrorCode {
  return (
    typeof value === 'string' &&
    Object.prototype.hasOwnProperty.call(AUTH_ERROR_CODES, value)
  );
}

// Reads the stable code from an API error body. The message is for people and
// is never compared.
export function apiErrorCode(data: unknown): AuthErrorCode | undefined {
  if (!hasKey(data, 'code')) return undefined;
  if (!isAuthErrorCode(data.code)) return undefined;

  return data.code;
}
