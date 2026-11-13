import { randomBytes } from 'node:crypto';
import { normalizeEmail } from '../../../../shared/normalize-email';
import { PasswordResetConfig } from '../ports/out/password-reset-config';
import { PasswordResetNotifier } from '../ports/out/password-reset-notifier';
import { PasswordResetTokenRepository } from '../ports/out/password-reset-token.repository';
import { TokenDigest } from '../ports/out/token-digest';
import { UserLookup } from '../ports/out/user-lookup';

const TOKEN_BYTES = 32;

export interface RequestPasswordResetCommand {
  email: string;
}

// Runs longer for a known email. Callers must not let its duration reach the client.
export class RequestPasswordResetUseCase {
  constructor(
    private readonly users: UserLookup,
    private readonly resetTokens: PasswordResetTokenRepository,
    private readonly tokenDigest: TokenDigest,
    private readonly notifier: PasswordResetNotifier,
    private readonly config: PasswordResetConfig,
  ) {}

  async execute(command: RequestPasswordResetCommand): Promise<void> {
    const user = await this.users.findByEmail(normalizeEmail(command.email));
    if (!user) return;

    const rawToken = randomBytes(TOKEN_BYTES).toString('base64url');
    const tokenHash = this.tokenDigest.hash(rawToken);
    const expiresAt = new Date(Date.now() + this.config.ttlSeconds() * 1000);

    await this.resetTokens.replace({
      userId: user.id,
      tokenHash,
      expiresAt,
    });
    await this.notifier.notify({ email: user.email, rawToken });
  }
}
