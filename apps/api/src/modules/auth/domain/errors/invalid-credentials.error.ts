import { AuthErrorCode } from './auth-error-code';

export class InvalidCredentialsError extends Error {
  readonly code: AuthErrorCode = 'INVALID_CREDENTIALS';

  constructor() {
    super('Invalid credentials');
    this.name = 'InvalidCredentialsError';
  }
}
