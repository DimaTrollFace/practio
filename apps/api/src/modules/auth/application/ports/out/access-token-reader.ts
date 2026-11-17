import type { Role } from '@practio/permissions';

export const ACCESS_TOKEN_READER = Symbol('ACCESS_TOKEN_READER');

export interface AccessTokenClaims {
  userId: string;
  email: string;
  role: Role;
}

export interface AccessTokenReader {
  // Named apart from RefreshTokenReader.read: both ports are the same issuer.
  readAccess(token: string): Promise<AccessTokenClaims | null>;
}
