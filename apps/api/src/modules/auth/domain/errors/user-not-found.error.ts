import { AuthErrorCode } from './auth-error-code';

export class UserNotFoundError extends Error {
  readonly code: AuthErrorCode = 'USER_NOT_FOUND';

  constructor() {
    super('User not found');
    this.name = 'UserNotFoundError';
  }
}
