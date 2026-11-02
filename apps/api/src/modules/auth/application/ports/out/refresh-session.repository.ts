import { RefreshSession } from '../../../domain/entities/refresh-session';

export const REFRESH_SESSION_REPOSITORY = Symbol('REFRESH_SESSION_REPOSITORY');

export interface NewRefreshSession {
  userId: string;
  tokenHash: string;
  expiresAt: Date;
}

export interface RefreshSessionRepository {
  save(session: NewRefreshSession): Promise<void>;
  findByTokenHash(tokenHash: string): Promise<RefreshSession | null>;
  rotate(currentId: string, next: NewRefreshSession): Promise<boolean>;
  revokeFamily(familyId: string): Promise<void>;
  deleteExpired(before: Date): Promise<void>;
}
