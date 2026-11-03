import { InvalidCredentialsError } from '../../domain/errors/invalid-credentials.error';
import { AuthTokens } from '../../domain/value-objects/auth-tokens';
import { PasswordHasher } from '../ports/out/password-hasher';
import { RefreshSessionRepository } from '../ports/out/refresh-session.repository';
import { TokenDigest } from '../ports/out/token-digest';
import { TokenIssuer } from '../ports/out/token-issuer';
import { UserLookup } from '../ports/out/user-lookup';

export interface LoginCommand {
  email: string;
  password: string;
  // The refresh cookie this browser still holds. Logging in replaces that
  // family, including one an attacker won in a rotation race.
  refreshToken?: string;
}

export class LoginUseCase {
  constructor(
    private readonly userLookup: UserLookup,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokenIssuer: TokenIssuer,
    private readonly tokenDigest: TokenDigest,
    private readonly refreshSessions: RefreshSessionRepository,
  ) {}

  async execute(command: LoginCommand): Promise<AuthTokens> {
    const user = await this.userLookup.findByEmail(command.email);

    const isPasswordValid = await this.passwordHasher.compare(
      command.password,
      user?.passwordHash ?? '',
    );

    if (!isPasswordValid || !user) throw new InvalidCredentialsError();

    await this.revokePresentedFamily(user.id, command.refreshToken);

    const tokens = await this.tokenIssuer.issue(user);

    await this.refreshSessions.save({
      userId: user.id,
      tokenHash: this.tokenDigest.hash(tokens.refreshToken),
      expiresAt: tokens.refreshTokenExpiresAt,
    });

    return tokens;
  }

  private async revokePresentedFamily(
    userId: string,
    refreshToken?: string,
  ): Promise<void> {
    if (!refreshToken) return;

    const session = await this.refreshSessions.findByTokenHash(
      this.tokenDigest.hash(refreshToken),
    );
    if (!session || session.userId !== userId) return;

    await this.refreshSessions.revokeFamily(session.familyId);
  }
}
