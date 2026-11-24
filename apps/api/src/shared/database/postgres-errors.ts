import { QueryFailedError } from 'typeorm';

const UNIQUE_VIOLATION = '23505';
const FOREIGN_KEY_VIOLATION = '23503';

// A unique constraint refused the row, such as a taken email.
export function checkIsUniqueViolation(error: unknown): boolean {
  return postgresCode(error) === UNIQUE_VIOLATION;
}

// A foreign key refused the write: the referenced row is missing, or a row
// still points at the one being deleted.
export function checkIsForeignKeyViolation(error: unknown): boolean {
  return postgresCode(error) === FOREIGN_KEY_VIOLATION;
}

function postgresCode(error: unknown): string | undefined {
  if (!(error instanceof QueryFailedError)) return undefined;

  return (error.driverError as { code?: string } | undefined)?.code;
}
