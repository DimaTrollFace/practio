import { PasswordResetToken } from '../../../domain/entities/password-reset-token';

export const PASSWORD_RESET_TOKEN_REPOSITORY = Symbol(
  'PASSWORD_RESET_TOKEN_REPOSITORY',
);

export interface NewPasswordResetToken {
  userId: string;
  tokenHash: string;
  expiresAt: Date;
}

export interface ConsumePasswordResetTokenInput {
  id: string;
  userId: string;
}

export interface PasswordResetTokenRepository {
  replace(token: NewPasswordResetToken): Promise<void>;
  // Deletes the token if it still belongs to the user and has not expired.
  // Returns false when there was nothing to delete. Inside a transaction, a
  // concurrent consume of the same token waits on the row, then gets false.
  consume(input: ConsumePasswordResetTokenInput): Promise<boolean>;
  findByTokenHash(tokenHash: string): Promise<PasswordResetToken | null>;
}
