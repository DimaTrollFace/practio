import { Injectable, NotImplementedException } from '@nestjs/common';
import { PasswordHasher } from '../../../application/ports/out/password-hasher';

@Injectable()
export class BcryptPasswordHasher implements PasswordHasher {
  async compare(password: string, hash: string): Promise<boolean> {
    throw new NotImplementedException();
  }
}
