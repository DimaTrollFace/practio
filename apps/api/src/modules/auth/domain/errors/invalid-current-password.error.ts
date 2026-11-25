import { AuthErrorCode } from './auth-error-code';

// A signed-in user gave the wrong current password. Not a 401: the caller is
// still signed in, and a 401 would make the client refresh or sign out.
export class InvalidCurrentPasswordError extends Error {
  readonly code: AuthErrorCode = 'INVALID_CURRENT_PASSWORD';

  constructor() {
    super('The current password is wrong.');
    this.name = 'InvalidCurrentPasswordError';
  }
}
