// One active reset token per user. A new request replaces the previous row.
export interface PasswordResetToken {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: Date;
}
