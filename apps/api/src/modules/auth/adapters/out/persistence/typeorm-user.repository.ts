import { Injectable, NotImplementedException } from '@nestjs/common';
import { UserRepository } from '../../../application/ports/out/user.repository';
import { AuthUser } from '../../../domain/entities/auth-user';

@Injectable()
export class TypeormUserRepository implements UserRepository {
  async findByEmail(email: string): Promise<AuthUser | null> {
    throw new NotImplementedException();
  }
}
