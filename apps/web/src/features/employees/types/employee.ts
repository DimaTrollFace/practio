import type { Role } from '@practio/permissions';

export type Employee = {
  id: string;
  name: string;
  email: string;
  // The API sends the role as its string value.
  role: `${Role}`;
  /** ISO date-time the account was created. */
  createdAt: string;
};
