import { Injectable, NotImplementedException } from '@nestjs/common';
import { UserRepositoryPort } from '../../application/ports/user-repository.port';
import { AuthUser } from '../../domain/auth-user';

@Injectable()
export class TypeormUserRepository extends UserRepositoryPort {
  async findByEmail(email: string): Promise<AuthUser | null> {
    throw new NotImplementedException();
  }
}
