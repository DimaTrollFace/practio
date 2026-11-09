export class PasswordUnchangedError extends Error {
  constructor() {
    super('Choose a different password.');
    this.name = 'PasswordUnchangedError';
  }
}
