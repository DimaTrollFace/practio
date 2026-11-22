import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';

// Shows each server error (a translation key) under its field.
export function setServerErrors<TValues extends FieldValues>(
  setError: UseFormSetError<TValues>,
  errors: Partial<Record<Path<TValues>, string>> = {},
) {
  Object.entries<string | undefined>(errors).forEach(([field, message]) =>
    setError(field as Path<TValues>, { type: 'server', message }),
  );
}
