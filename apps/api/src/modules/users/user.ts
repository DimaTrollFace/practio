import type { Role } from '@practio/permissions';
import type { SortOrder } from '../../shared/sort-order';

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: Role;
  passwordHash: string;
}

// What a list of users returns. Never carries the password hash.
export interface UserSummary {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: Role;
  createdAt: Date;
}

// What creating a user takes. The password is generated, never given.
export interface CreateUserInput {
  email: string;
  firstName: string;
  lastName: string;
  role: Role;
}

// Only the fields given are changed.
// The email is fixed once the user is created.
export type UserChanges = Partial<Omit<CreateUserInput, 'email'>>;

// The actor is the caller. Changing a role needs permissions:write.
export interface UpdateUserInput {
  id: string;
  changes: UserChanges;
  actorId: string;
}

export interface UpdatePasswordHashInput {
  id: string;
  passwordHash: string;
}

// The actor is the caller; nobody may delete their own account.
export interface RemoveUserInput {
  id: string;
  actorId: string;
}

export const USER_SORT_FIELDS = ['name', 'email', 'createdAt'] as const;
export type UserSortField = (typeof USER_SORT_FIELDS)[number];

export interface ListUsersQuery {
  search?: string;
  limit: number;
  offset: number;
  orderBy: UserSortField;
  order: SortOrder;
  role?: Role;
}

export interface UsersPage {
  items: UserSummary[];
  total: number;
  limit: number;
  offset: number;
}

// Sent as `code` in a 409 body: every conflict here is a 409, so the code is
// what tells a client which one happened.
export enum UserErrorCode {
  EmailTaken = 'user-email-taken',
  LastAdmin = 'user-last-admin',
  SelfDelete = 'user-self-delete',
  HasAppointments = 'user-has-appointments',
}

export const USER_ERROR_CODES: readonly UserErrorCode[] =
  Object.values(UserErrorCode);
