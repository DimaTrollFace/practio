import { RefreshSession } from '../../../domain/entities/refresh-session';

export const REFRESH_SESSION_REPOSITORY = Symbol('REFRESH_SESSION_REPOSITORY');

export interface NewRefreshSession {
  userId: string;
  tokenHash: string;
  expiresAt: Date;
}

export interface RefreshFamilyHead {
  active: RefreshSession | null;
  // The session revoked most recently. That is the only token eligible for
  // another exchange inside the reuse window.
  previousId: string | null;
}

export interface RotateRefreshSessionInput {
  currentId: string;
  successor: NewRefreshSession;
}

export interface RevokeUserSessionsInput {
  userId: string;
  // A family that stays signed in; null revokes every session of the user.
  exceptFamilyId: string | null;
}

export interface RefreshSessionRepository {
  save(session: NewRefreshSession): Promise<void>;
  findByTokenHash(tokenHash: string): Promise<RefreshSession | null>;
  findFamilyHead(familyId: string): Promise<RefreshFamilyHead>;
  rotate(input: RotateRefreshSessionInput): Promise<boolean>;
  revokeFamily(familyId: string): Promise<void>;
  revokeUserSessions(input: RevokeUserSessionsInput): Promise<void>;
  deleteExpired(before: Date): Promise<void>;
}
