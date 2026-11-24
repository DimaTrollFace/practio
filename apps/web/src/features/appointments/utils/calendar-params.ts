import { type Role, ROLES } from '@practio/permissions';
import { array, mixed, object, string, type InferType } from 'yup';
import { CALENDAR_DEFAULT_ROLES } from '../constants/calendar-default-roles';

// Short keys keep the URL compact: w = the shown week's first day, r = roles.
export const calendarParamsSchema = object({
  search: string().trim().default(''),
  // Empty means this week, so a shared link without it follows the calendar.
  w: string()
    .matches(/^\d{4}-\d{2}-\d{2}$/)
    .default(''),
  r: array(mixed<Role>().oneOf(ROLES).defined())
    .defined()
    .default(() => [...CALENDAR_DEFAULT_ROLES]),
});

export type CalendarParams = InferType<typeof calendarParamsSchema>;

export interface CalendarFilters {
  search: string;
  /** The shown week's first day, `YYYY-MM-DD`; empty means this week. */
  week: string;
  /** Employees with these roles get columns; empty shows everyone. */
  roles: Role[];
}

/** The roles in their declared order, so the same set always compares equal. */
export const sortRoles = (roles: readonly Role[]): Role[] =>
  ROLES.filter((role) => roles.includes(role));
