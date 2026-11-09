export class InvalidPasswordResetTokenError extends Error {
  constructor() {
    super('Invalid or expired reset token.');
    this.name = 'InvalidPasswordResetTokenError';
  }
}
