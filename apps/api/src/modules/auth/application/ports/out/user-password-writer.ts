export const USER_PASSWORD_WRITER = Symbol('USER_PASSWORD_WRITER');

export interface UpdatePasswordHashInput {
  userId: string;
  passwordHash: string;
}

export interface UserPasswordWriter {
  // Joins the active transaction. Returns false when the account is gone.
  updatePasswordHash(input: UpdatePasswordHashInput): Promise<boolean>;
}
