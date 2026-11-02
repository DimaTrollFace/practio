export interface RefreshSession {
  id: string;
  userId: string;
  expiresAt: Date;
  familyId: string;
  revokedAt: Date | null;
}
