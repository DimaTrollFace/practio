export const REFRESH_TOKEN_READER = Symbol('REFRESH_TOKEN_READER');

export interface RefreshTokenClaims {
  userId: string;
  expiresAt: Date;
}

export interface RefreshTokenReader {
  read(token: string): Promise<RefreshTokenClaims | null>;
}
