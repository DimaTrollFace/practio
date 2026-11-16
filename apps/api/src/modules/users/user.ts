import type { SortOrder } from '../../shared/sort-order';

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  passwordHash: string;
}

// What a list of users returns. Never carries the password hash.
export interface UserSummary {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  createdAt: Date;
}

export const USER_SORT_FIELDS = ['name', 'email', 'createdAt'] as const;
export type UserSortField = (typeof USER_SORT_FIELDS)[number];

export interface ListUsersQuery {
  search?: string;
  limit: number;
  offset: number;
  orderBy: UserSortField;
  order: SortOrder;
}

export interface UsersPage {
  items: UserSummary[];
  total: number;
  limit: number;
  offset: number;
}
