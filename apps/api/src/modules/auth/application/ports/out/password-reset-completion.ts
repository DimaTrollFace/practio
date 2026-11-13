export const PASSWORD_RESET_COMPLETION = Symbol('PASSWORD_RESET_COMPLETION');

export interface CompletePasswordResetInput {
  tokenId: string;
  userId: string;
  passwordHash: string;
}

export interface PasswordResetCompletion {
  // Consumes the token, writes the hash and revokes every refresh session as
  // one unit. Returns false when the token was already consumed or expired.
  complete(input: CompletePasswordResetInput): Promise<boolean>;
}
