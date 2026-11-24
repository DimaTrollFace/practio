import type { ApiError } from './base-api';
import type { SerializedError } from '@reduxjs/toolkit';

export const isRtkApiError = <E = ApiError | SerializedError>(
  result: unknown,
): result is { error: E } => {
  if (!result) return false;

  if (typeof result !== 'object') return false;

  if (!('error' in result)) return false;

  if (!result.error) return false;

  if (typeof result.error !== 'object') return false;

  if (!('code' in result.error)) return false;

  return true;
};

export const isRtkApiSuccess = <T = unknown>(
  result: unknown,
): result is { data: T } => {
  return !isRtkApiError(result);
};

/**
 * The error for a request that never got a response (offline, DNS, CORS).
 * Keeps only the message: an Error object is not serializable, and Redux
 * stores whatever a queryFn returns.
 */
export const networkError = (cause: unknown): ApiError => ({
  code: 0,
  data: { message: messageOf(cause) },
});

function messageOf(cause: unknown): string {
  if (
    typeof cause === 'object' &&
    cause !== null &&
    'message' in cause &&
    typeof cause.message === 'string'
  ) {
    return cause.message;
  }

  return String(cause);
}
