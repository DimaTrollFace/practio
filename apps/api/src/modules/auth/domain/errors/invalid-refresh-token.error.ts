import { AuthErrorCode } from './auth-error-code';

export class InvalidRefreshTokenError extends Error {
  readonly code: AuthErrorCode = 'INVALID_REFRESH_TOKEN';

  constructor() {
    super('Invalid refresh token');
    this.name = 'InvalidRefreshTokenError';
  }
}
