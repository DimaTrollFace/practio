import { RefreshSessionRepository } from '../ports/out/refresh-session.repository';
import { RefreshTokenReader } from '../ports/out/refresh-token-reader';
import { TokenDigest } from '../ports/out/token-digest';

export class LogoutUseCase {
  constructor(
    private readonly refreshTokens: RefreshTokenReader,
    private readonly tokenDigest: TokenDigest,
    private readonly sessions: RefreshSessionRepository,
  ) {}

  // The presented token identifies one login, including a token already
  // replaced inside the reuse window. Ending that login deletes the family.
  // Anything else is already logged out, so this stays silent.
  async execute(refreshToken: string | undefined): Promise<void> {
    if (!refreshToken) return;

    const claims = await this.refreshTokens.read(refreshToken);
    if (!claims) return;

    const session = await this.sessions.findByTokenHash(
      this.tokenDigest.hash(refreshToken),
    );
    if (!session || session.userId !== claims.userId) return;

    await this.sessions.revokeFamily(session.familyId);
  }
}
