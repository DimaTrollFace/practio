import { hash } from 'bcrypt';

// bcrypt's default cost. Every stored password hash uses it, so the auth
// hasher checks hashes written by users and the seed the same way.
export const PASSWORD_HASH_COST = 10;

export function hashPassword(password: string): Promise<string> {
  return hash(password, PASSWORD_HASH_COST);
}
