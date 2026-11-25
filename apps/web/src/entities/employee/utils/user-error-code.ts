import type { components } from '@/shared/api';
import { hasKey } from '@/shared/utils/has-key';

export type UserErrorCode = components['schemas']['UserErrorCode'];

// Runtime copy of the generated union. The Record type makes a code added on
// the API a compile error here until it is listed.
const USER_ERROR_CODES: Record<UserErrorCode, true> = {
  'user-email-taken': true,
  'user-last-admin': true,
  'user-self-delete': true,
  'user-has-appointments': true,
};

function isUserErrorCode(value: unknown): value is UserErrorCode {
  return (
    typeof value === 'string' &&
    Object.prototype.hasOwnProperty.call(USER_ERROR_CODES, value)
  );
}

// Reads the code from a 409 of the users endpoints: every conflict there is a
// 409, so only the code says which one happened. The message is never compared.
export function userErrorCode(data: unknown): UserErrorCode | undefined {
  if (!hasKey(data, 'code')) return undefined;
  if (!isUserErrorCode(data.code)) return undefined;

  return data.code;
}
