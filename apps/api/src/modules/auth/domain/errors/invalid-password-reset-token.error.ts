import { AuthErrorCode } from './auth-error-code';

export class InvalidPasswordResetTokenError extends Error {
  readonly code: AuthErrorCode = 'INVALID_PASSWORD_RESET_TOKEN';

  constructor() {
    super('Invalid or expired reset token.');
    this.name = 'InvalidPasswordResetTokenError';
  }
}
