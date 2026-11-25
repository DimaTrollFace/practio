// Stable codes clients switch on. Messages are for people and may change.
export const AUTH_ERROR_CODES = [
  'INVALID_CREDENTIALS',
  'INVALID_REFRESH_TOKEN',
  'USER_NOT_FOUND',
  'INVALID_PASSWORD_RESET_TOKEN',
  'PASSWORD_UNCHANGED',
  'INVALID_CURRENT_PASSWORD',
] as const;

export type AuthErrorCode = (typeof AUTH_ERROR_CODES)[number];
