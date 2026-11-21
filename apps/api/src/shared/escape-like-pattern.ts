// Backslash is Postgres' default LIKE escape, so `%`, `_` and `\` in user
// input match themselves.
export function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, (char) => `\\${char}`);
}
