import type { Role } from '@practio/permissions';

export interface AuthUser {
  id: string;
  email: string;
  role: Role;
  passwordHash: string;
}
