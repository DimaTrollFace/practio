import { RefreshSession } from '../../domain/entities/refresh-session';
import { InvalidRefreshTokenError } from '../../domain/errors/invalid-refresh-token.error';
import { AuthTokens } from '../../domain/value-objects/auth-tokens';
import { RefreshSessionRepository } from '../ports/out/refresh-session.repository';
import { RefreshTokenReader } from '../ports/out/refresh-token-reader';
import { TokenDigest } from '../ports/out/token-digest';
import { TokenIssuer } from '../ports/out/token-issuer';
import { UserLookup } from '../ports/out/user-lookup';

// Only the token just replaced can be exchanged again inside this window. A new
// pair is issued and the family stays. After the window, or for any older
// token, reuse revokes the family.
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

    if (session.revokedAt) return this.reuseRevokedSession(session);

    const tokens = await this.rotateSession(session);
    if (tokens) return tokens;

    // The row was revoked while this request waited on the lock. It is now the
    // token just replaced, so the grace rules apply to this same presentation.
    const current = await this.sessions.findByTokenHash(
      this.tokenDigest.hash(refreshToken),
    );
    if (!current?.revokedAt || current.userId !== claims.userId) {
      throw new InvalidRefreshTokenError();
    }

    return this.reuseRevokedSession(current);
  }

  private async reuseRevokedSession(
    session: RefreshSession,
  ): Promise<AuthTokens> {
    const revokedAt = session.revokedAt?.getTime() ?? 0;
    const isWithinGrace = Date.now() - revokedAt <= REUSE_GRACE_MS;
    const head = await this.sessions.findFamilyHead(session.familyId);
    const active = head.active;
    const isLatestRotation = head.previousId === session.id;
    const canReuse = isWithinGrace && isLatestRotation && active;
    if (!canReuse) {
      await this.sessions.revokeFamily(session.familyId);
      throw new InvalidRefreshTokenError();
    }

    const tokens = await this.rotateSession(active);
    if (!tokens) throw new InvalidRefreshTokenError();

    return tokens;
  }

  // Returns null when another request rotated this row first. The caller decides
  // whether that race is a grace reuse. A missing account still revokes the family.
  private async rotateSession(
    current: RefreshSession,
  ): Promise<AuthTokens | null> {
    // JWT exp is whole seconds, so the last partial second cannot be signed
    // inside the family deadline.
    if (current.expiresAt.getTime() - Date.now() < 1000) {
      throw new InvalidRefreshTokenError();
    }

    const user = await this.userLookup.findById(current.userId);

    if (!user) {
      // The account is gone, so every session from this login goes with it.
      await this.sessions.revokeFamily(current.familyId);
      throw new InvalidRefreshTokenError();
    }

    // Keep the deadline chosen at login. A new JWT would let a stolen
    // session live as long as it keeps rotating.
    const tokens = await this.tokenIssuer.issue({
      user,
      refreshTokenExpiresAt: current.expiresAt,
    });
    const isRotated = await this.sessions.rotate({
      currentId: current.id,
      successor: {
        userId: user.id,
        tokenHash: this.tokenDigest.hash(tokens.refreshToken),
        expiresAt: current.expiresAt,
      },
    });
    if (!isRotated) return null;

    return tokens;
  }
}
