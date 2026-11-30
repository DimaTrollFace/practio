import { Injectable } from '@nestjs/common';
import { compare, getRounds } from 'bcrypt';
import { hashPassword } from '../../../../../shared/hash-password';
import { PasswordHasher } from '../../../application/ports/out/password-hasher';

// compare() skips hashing when the salt is not a bcrypt salt, so a missing
// account would answer faster than a wrong password.
const DUMMY_HASH =
  '$2b$10$n8dpHglNqdNHgQPGjRXSseYMf5VDkhHH74q71zqTQ1lS/oa3n5kVm';

@Injectable()
export class BcryptPasswordHasher implements PasswordHasher {
  async hash(password: string): Promise<string> {
    return hashPassword(password);
  }

  async checkIsMatching(
    password: string,
    passwordHash: string,
  ): Promise<boolean> {
    const stored = this.comparableHash(passwordHash);
    const isMatching = await compare(password, stored);
    if (stored !== passwordHash) return false;

    return isMatching;
  }

  // getRounds accepts only a salt that compare() will actually hash.
  private comparableHash(passwordHash: string): string {
    try {
      getRounds(passwordHash);
    } catch {
      return DUMMY_HASH;
    }

    return passwordHash;
  }
}
