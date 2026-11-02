import { RefreshSession } from '../../domain/entities/refresh-session';
import { InvalidRefreshTokenError } from '../../domain/errors/invalid-refresh-token.error';
import { AuthTokens } from '../../domain/value-objects/auth-tokens';
import { RefreshSessionRepository } from '../ports/out/refresh-session.repository';
import { RefreshTokenReader } from '../ports/out/refresh-token-reader';
import { TokenDigest } from '../ports/out/token-digest';
import { TokenIssuer } from '../ports/out/token-issuer';
import { UserLookup } from '../ports/out/user-lookup';

// Two refreshes can present the same token at once. Inside this window the
// loser is rejected and the family stays. After it, reuse revokes the family.
const REUSE_GRACE_MS = 10_000;

export class RotateRefreshTokenUseCase {
  constructor(
    private readonly refreshTokens: RefreshTokenReader,
    private readonly tokenDigest: TokenDigest,
    private readonly sessions: RefreshSessionRepository,
    private readonly userLookup: UserLookup,
    private readonly tokenIssuer: TokenIssuer,
  ) {}

  async execute(refreshToken: string): Promise<AuthTokens> {
    const claims = await this.refreshTokens.read(refreshToken);

    if (!claims) throw new InvalidRefreshTokenError();

    const session = await this.sessions.findByTokenHash(
      this.tokenDigest.hash(refreshToken),
    );

    if (!session || session.userId !== claims.userId) {
      throw new InvalidRefreshTokenError();
    }

    if (session.revokedAt) return this.rejectReusedToken(session);

    if (session.expiresAt.getTime() <= Date.now()) {
      throw new InvalidRefreshTokenError();
    }

    const user = await this.userLookup.findById(claims.userId);

    if (!user) {
      // The account is gone, so every session from this login goes with it.
      await this.sessions.revokeFamily(session.familyId);
      throw new InvalidRefreshTokenError();
    }

    const tokens = await this.tokenIssuer.issue(user);

    const rotated = await this.sessions.rotate(session.id, {
      userId: user.id,
      tokenHash: this.tokenDigest.hash(tokens.refreshToken),
      expiresAt: tokens.refreshTokenExpiresAt,
    });

    // False means another request already rotated this session. That race is not reuse.
    if (!rotated) throw new InvalidRefreshTokenError();

    return tokens;
  }

  private async rejectReusedToken(session: RefreshSession): Promise<never> {
    const revokedAt = session.revokedAt?.getTime() ?? 0;
    if (Date.now() - revokedAt > REUSE_GRACE_MS) {
      await this.sessions.revokeFamily(session.familyId);
    }

    throw new InvalidRefreshTokenError();
  }
}
