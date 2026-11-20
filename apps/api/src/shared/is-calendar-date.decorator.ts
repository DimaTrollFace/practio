import { isCalendarDate } from '@practio/dates';
import { ValidateBy, type ValidationOptions } from 'class-validator';

/** A `YYYY-MM-DD` string naming a real day, checked as `@practio/dates` does. */
export function IsCalendarDate(options?: ValidationOptions): PropertyDecorator {
  return ValidateBy(
    {
      name: 'isCalendarDate',
      validator: {
        validate: (value: unknown) => isCalendarDate(value),
        defaultMessage: () => '$property must be a YYYY-MM-DD calendar date',
      },
    },
    options,
  );
}
