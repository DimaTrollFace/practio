// A login starts a family and fixes its expiresAt. Each rotation adds a session
// with the same familyId and the same expiresAt, and marks the previous one
// revoked. Reuse of a revoked token deletes the family.
export interface RefreshSession {
  id: string;
  userId: string;
  expiresAt: Date;
  familyId: string;
  revokedAt: Date | null;
}
