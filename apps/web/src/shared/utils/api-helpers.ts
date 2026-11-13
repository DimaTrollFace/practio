import type { ApiError } from '@/shared/api/base/rtk-api';
import type { SerializedError } from '@reduxjs/toolkit';

export const isRtkApiError = <E = ApiError | SerializedError>(result: unknown): result is { error: E } => {
  if (!result) return false;

  if (typeof result !== 'object') return false;

  if (!('error' in result)) return false;

  if (!result.error) return false;

  if (typeof result.error !== 'object') return false;

  if (!('code' in result.error)) return false;

  return true;
};

export const isRtkApiSuccess = <T = unknown>(result: unknown): result is { data: T } => {
  return !isRtkApiError(result);
};