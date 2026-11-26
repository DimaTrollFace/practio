import { array, object, string, type InferType } from 'yup';

/**
 * Creates the calendar's URL schema. The calendar opens on the current
 * employee's column; without a current employee it shows everyone.
 */
export const factoryCalendarParamsSchema = ({
  currentEmployeeId,
}: {
  currentEmployeeId: string | undefined;
}) => {
  const defaultEmployeeIds = currentEmployeeId ? [currentEmployeeId] : [];

  // Short keys keep the URL compact: w = the shown week's first day, e = employees.
  return object({
    search: string().trim().default(''),
    // Empty means this week, so a shared link without it follows the calendar.
    w: string()
      .matches(/^\d{4}-\d{2}-\d{2}$/)
      .default(''),
    e: array(string().defined())
      .defined()
      .default(() => [...defaultEmployeeIds]),
  });
};

export type CalendarParams = InferType<
  ReturnType<typeof factoryCalendarParamsSchema>
>;

export interface CalendarFilters {
  search: string;
  /** The shown week's first day, `YYYY-MM-DD`; empty means this week. */
  week: string;
  /** The ids of the employees that get columns; empty shows everyone. */
  employeeIds: string[];
}

/** The ids in one order, so the same set always compares equal. */
export const sortEmployeeIds = (employeeIds: readonly string[]): string[] =>
  [...employeeIds].sort();
