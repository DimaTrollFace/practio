import { AuthErrorCode } from './auth-error-code';

export class PasswordUnchangedError extends Error {
  readonly code: AuthErrorCode = 'PASSWORD_UNCHANGED';

  constructor() {
    super('Choose a different password.');
    this.name = 'PasswordUnchangedError';
  }
}
