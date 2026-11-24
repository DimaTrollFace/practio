import { PasswordResetToken } from '../../domain/entities/password-reset-token';
import { InvalidPasswordResetTokenError } from '../../domain/errors/invalid-password-reset-token.error';
import { PasswordUnchangedError } from '../../domain/errors/password-unchanged.error';
import { PasswordHasher } from '../ports/out/password-hasher';
import { PasswordResetCompletion } from '../ports/out/password-reset-completion';
import { PasswordResetTokenRepository } from '../ports/out/password-reset-token.repository';
import { TokenDigest } from '../ports/out/token-digest';
import { UserLookup } from '../ports/out/user-lookup';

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
    private readonly completion: PasswordResetCompletion,
  ) {}

  async execute(command: ResetPasswordCommand): Promise<void> {
    const stored = await this.resetTokens.findByTokenHash(
      this.tokenDigest.hash(command.token),
    );
    if (!stored || this.checkIsExpired(stored)) {
      throw new InvalidPasswordResetTokenError();
    }

    const user = await this.users.findById(stored.userId);
    if (!user) throw new InvalidPasswordResetTokenError();

    // Checked before the token is consumed, so an unchanged password leaves
    // the link usable for another attempt.
    const isSamePassword = await this.passwords.checkIsMatching(
      command.password,
      user.passwordHash,
    );
    if (isSamePassword) throw new PasswordUnchangedError();

    const passwordHash = await this.passwords.hash(command.password);
    // A concurrent request with the same token can pass the checks above too.
    // Only one of them consumes it here.
    const isCompleted = await this.completion.complete({
      tokenId: stored.id,
      userId: user.id,
      passwordHash,
    });
    if (!isCompleted) throw new InvalidPasswordResetTokenError();
  }

  private checkIsExpired(token: PasswordResetToken): boolean {
    return token.expiresAt.getTime() <= Date.now();
  }
}
