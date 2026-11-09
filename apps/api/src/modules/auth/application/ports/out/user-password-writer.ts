export const USER_PASSWORD_WRITER = Symbol('USER_PASSWORD_WRITER');

export interface UserPasswordWriter {
  updatePasswordHash(id: string, passwordHash: string): Promise<void>;
}
