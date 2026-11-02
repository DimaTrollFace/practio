import { Injectable } from '@nestjs/common';
import { UsersService } from '../../../../users/users.service';
import { UserLookup } from '../../../application/ports/out/user-lookup';
import { AuthUser } from '../../../domain/entities/auth-user';

@Injectable()
export class UsersModuleUserLookup implements UserLookup {
  constructor(private readonly usersService: UsersService) {}

  findByEmail(email: string): Promise<AuthUser | null> {
    return this.find((users) => users.findByEmail(email));
  }

  findById(id: string): Promise<AuthUser | null> {
    return this.find((users) => users.findById(id));
  }

  private async find(
    load: (users: UsersService) => Promise<AuthUser | null>,
  ): Promise<AuthUser | null> {
    const user = await load(this.usersService);
    if (!user) return null;

    return {
      id: user.id,
      email: user.email,
      passwordHash: user.passwordHash,
    };
  }
}
