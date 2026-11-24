import { normalizeEmail } from '../../../../shared/normalize-email';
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
    const user = await this.userLookup.findByEmail(
      normalizeEmail(command.email),
    );

    const isPasswordValid = await this.passwordHasher.checkIsMatching(
      command.password,
      user?.passwordHash ?? '',
    );

    if (!isPasswordValid || !user) throw new InvalidCredentialsError();

    const tokens = await this.tokenIssuer.issue({ user });

    await this.refreshSessions.save({
      userId: user.id,
      tokenHash: this.tokenDigest.hash(tokens.refreshToken),
      expiresAt: tokens.refreshTokenExpiresAt,
    });

    return tokens;
  }
}
