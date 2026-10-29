import { Injectable } from '@nestjs/common';
import { compare } from 'bcrypt';
import { PasswordHasher } from '../../../application/ports/out/password-hasher';

@Injectable()
export class BcryptPasswordHasher implements PasswordHasher {
  compare(password: string, hash: string): Promise<boolean> {
    return compare(password, hash);
  }
}
