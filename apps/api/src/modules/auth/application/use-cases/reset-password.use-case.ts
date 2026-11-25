import { TransactionRunner } from '../../../../shared/transaction-runner';
import { PasswordResetToken } from '../../domain/entities/password-reset-token';
import { InvalidPasswordResetTokenError } from '../../domain/errors/invalid-password-reset-token.error';
import { PasswordUnchangedError } from '../../domain/errors/password-unchanged.error';
import { PasswordHasher } from '../ports/out/password-hasher';
import { PasswordResetTokenRepository } from '../ports/out/password-reset-token.repository';
import { RefreshSessionRepository } from '../ports/out/refresh-session.repository';
import { TokenDigest } from '../ports/out/token-digest';
import { UserLookup } from '../ports/out/user-lookup';
import { UserPasswordWriter } from '../ports/out/user-password-writer';

export interface ResetPasswordCommand {
  token: string;
  password: string;
}

export interface ResetPasswordDeps {
  resetTokens: PasswordResetTokenRepository;
  tokenDigest: TokenDigest;
  users: UserLookup;
  passwords: PasswordHasher;
  passwordWriter: UserPasswordWriter;
  sessions: RefreshSessionRepository;
  transactions: TransactionRunner;
}

export class ResetPasswordUseCase {
  constructor(private readonly deps: ResetPasswordDeps) {}

  async execute(command: ResetPasswordCommand): Promise<void> {
    const {
      resetTokens,
      tokenDigest,
      users,
      passwords,
      passwordWriter,
      sessions,
      transactions,
    } = this.deps;

    const stored = await resetTokens.findByTokenHash(
      tokenDigest.hash(command.token),
    );
    if (!stored || this.checkIsExpired(stored)) {
      throw new InvalidPasswordResetTokenError();
    }

    const user = await users.findById(stored.userId);
    if (!user) throw new InvalidPasswordResetTokenError();

    // Checked before the token is consumed, so an unchanged password leaves
    // the link usable for another attempt.
    const isSamePassword = await passwords.checkIsMatching(
      command.password,
      user.passwordHash,
    );
    if (isSamePassword) throw new PasswordUnchangedError();

    // Hashed before the transaction, so bcrypt does not hold it open.
    const passwordHash = await passwords.hash(command.password);

    // The token, the hash and the sessions change together. A throw rolls all
    // of it back, the consumed token included, so a failed reset changes nothing.
    await transactions.run(async () => {
      // Consuming the token is the gate: a concurrent request with the same
      // token passes the checks above too, but only one of them consumes it.
      const isConsumed = await resetTokens.consume({
        id: stored.id,
        userId: user.id,
      });
      if (!isConsumed) throw new InvalidPasswordResetTokenError();

      // The account was deleted after the lookup above.
      const isUpdated = await passwordWriter.updatePasswordHash({
        userId: user.id,
        passwordHash,
      });
      if (!isUpdated) throw new InvalidPasswordResetTokenError();

      await sessions.revokeUserSessions({
        userId: user.id,
        exceptFamilyId: null,
      });
    });
  }

  private checkIsExpired(token: PasswordResetToken): boolean {
    return token.expiresAt.getTime() <= Date.now();
  }
}
