// A login starts a family and fixes its expiresAt. Each rotation adds a session
// with the same familyId and the same expiresAt, and marks the previous one
// revoked. Inside a short window only that previous token can be exchanged
// again. Any older token, or the previous one after the window, deletes the family.
export interface RefreshSession {
  id: string;
  userId: string;
  expiresAt: Date;
  familyId: string;
  revokedAt: Date | null;
}
