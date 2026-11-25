import { TransactionRunner } from '../../../../shared/transaction-runner';
import { InvalidCurrentPasswordError } from '../../domain/errors/invalid-current-password.error';
import { PasswordUnchangedError } from '../../domain/errors/password-unchanged.error';
import { UserNotFoundError } from '../../domain/errors/user-not-found.error';
import { PasswordHasher } from '../ports/out/password-hasher';
import { RefreshSessionRepository } from '../ports/out/refresh-session.repository';
import { TokenDigest } from '../ports/out/token-digest';
import { UserLookup } from '../ports/out/user-lookup';
import { UserPasswordWriter } from '../ports/out/user-password-writer';

export interface ChangePasswordCommand {
  userId: string;
  currentPassword: string;
  newPassword: string;
  // The refresh token cookie of the calling device, when it sent one.
  refreshToken?: string;
}

export interface ChangePasswordDeps {
  users: UserLookup;
  passwords: PasswordHasher;
  tokenDigest: TokenDigest;
  sessions: RefreshSessionRepository;
  passwordWriter: UserPasswordWriter;
  transactions: TransactionRunner;
}

interface FindOwnFamilyIdInput {
  userId: string;
  refreshToken?: string;
}

// The signed-in user changes their own password. Every other device is
// signed out; the calling one keeps its refresh session.
export class ChangePasswordUseCase {
  constructor(private readonly deps: ChangePasswordDeps) {}

  async execute(command: ChangePasswordCommand): Promise<void> {
    const { users, passwords, sessions, passwordWriter, transactions } =
      this.deps;
    const { userId, currentPassword, newPassword, refreshToken } = command;

    const user = await users.findById(userId);
    if (!user) throw new UserNotFoundError();

    const isCurrentPasswordRight = await passwords.checkIsMatching(
      currentPassword,
      user.passwordHash,
    );
    if (!isCurrentPasswordRight) throw new InvalidCurrentPasswordError();

    const isSamePassword = await passwords.checkIsMatching(
      newPassword,
      user.passwordHash,
    );
    if (isSamePassword) throw new PasswordUnchangedError();

    // Hashed before the transaction, so bcrypt does not hold it open.
    const passwordHash = await passwords.hash(newPassword);
    const keepFamilyId = await this.findOwnFamilyId({ userId, refreshToken });

    // The new hash and the sign-out of other devices go together: a password
    // change that leaves a stolen session alive would defeat its purpose.
    await transactions.run(async () => {
      const isUpdated = await passwordWriter.updatePasswordHash({
        userId,
        passwordHash,
      });
      if (!isUpdated) throw new UserNotFoundError();

      await sessions.revokeUserSessions({
        userId,
        exceptFamilyId: keepFamilyId,
      });
    });
  }

  // A cookie of another account, or of no session at all, keeps nothing.
  private async findOwnFamilyId(
    input: FindOwnFamilyIdInput,
  ): Promise<string | null> {
    const { sessions, tokenDigest } = this.deps;
    const { userId, refreshToken } = input;
    if (!refreshToken) return null;

    const session = await sessions.findByTokenHash(
      tokenDigest.hash(refreshToken),
    );
    if (!session) return null;

    const isOwnSession = session.userId === userId;
    if (!isOwnSession) return null;

    return session.familyId;
  }
}
