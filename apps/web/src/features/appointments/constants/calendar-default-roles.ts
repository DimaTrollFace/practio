import { Role } from '@practio/permissions';

/** The roles the calendar shows columns for until the user picks others. */
export const CALENDAR_DEFAULT_ROLES: readonly Role[] = [
  Role.Doctor,
  Role.Nurse,
];
