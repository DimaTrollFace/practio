import { Injectable } from '@nestjs/common';
import { UsersService } from '../../../../users/users.service';
import { UserLookup } from '../../../application/ports/out/user-lookup';
import { AuthUser } from '../../../domain/entities/auth-user';

@Injectable()
export class UsersModuleUserLookup implements UserLookup {
  constructor(private readonly usersService: UsersService) {}

  async findByEmail(email: string): Promise<AuthUser | null> {
    const user = await this.usersService.findByEmail(email);

    if (!user) return null;

    return {
      id: user.id,
      email: user.email,
      passwordHash: user.passwordHash,
    };
  }
}
