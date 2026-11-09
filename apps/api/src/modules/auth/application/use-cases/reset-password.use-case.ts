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

export class ResetPasswordUseCase {
  constructor(
    private readonly resetTokens: PasswordResetTokenRepository,
    private readonly tokenDigest: TokenDigest,
    private readonly users: UserLookup,
    private readonly passwords: PasswordHasher,
    private readonly passwordWriter: UserPasswordWriter,
    private readonly sessions: RefreshSessionRepository,
  ) {}

  async execute(command: ResetPasswordCommand): Promise<void> {
    const stored = await this.resetTokens.findByTokenHash(
      this.tokenDigest.hash(command.token),
    );
    if (!stored || this.isExpired(stored)) {
      throw new InvalidPasswordResetTokenError();
    }

    const user = await this.users.findById(stored.userId);
    if (!user) throw new InvalidPasswordResetTokenError();

    const isSamePassword = await this.passwords.compare(
      command.password,
      user.passwordHash,
    );
    if (isSamePassword) throw new PasswordUnchangedError();

    const passwordHash = await this.passwords.hash(command.password);
    await this.passwordWriter.updatePasswordHash(user.id, passwordHash);
    await this.sessions.revokeAllForUser(user.id);
    await this.resetTokens.deleteById(stored.id);
  }

  private isExpired(token: PasswordResetToken): boolean {
    return token.expiresAt.getTime() <= Date.now();
  }
}
