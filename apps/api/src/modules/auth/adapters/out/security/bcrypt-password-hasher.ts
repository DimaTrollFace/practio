import { Injectable } from '@nestjs/common';
import { compare, getRounds } from 'bcrypt';
import { PasswordHasher } from '../../../application/ports/out/password-hasher';

// Cost 10, bcrypt's default. compare() skips hashing when the salt is not a
// bcrypt salt, so a missing account would answer faster than a wrong password.
const DUMMY_HASH =
  '$2b$10$n8dpHglNqdNHgQPGjRXSseYMf5VDkhHH74q71zqTQ1lS/oa3n5kVm';

@Injectable()
export class BcryptPasswordHasher implements PasswordHasher {
  async compare(password: string, hash: string): Promise<boolean> {
    const stored = this.comparableHash(hash);
    const matches = await compare(password, stored);
    if (stored !== hash) return false;

    return matches;
  }

  // getRounds accepts only a salt that compare() will actually hash.
  private comparableHash(hash: string): string {
    try {
      getRounds(hash);
    } catch {
      return DUMMY_HASH;
    }

    return hash;
  }
}
