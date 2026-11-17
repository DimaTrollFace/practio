import type { Role } from '@practio/permissions';

// What the signed-in user sees about their own account.
export interface UserProfile {
  id: string;
  email: string;
  // Empty when not set.
  firstName: string;
  lastName: string;
  role: Role;
}
