import { Injectable, NotImplementedException } from '@nestjs/common';
import { PasswordHasherPort } from '../../application/ports/password-hasher.port';

@Injectable()
export class PasswordHasherAdapter extends PasswordHasherPort {
  async compare(password: string, hash: string): Promise<boolean> {
    throw new NotImplementedException();
  }
}
