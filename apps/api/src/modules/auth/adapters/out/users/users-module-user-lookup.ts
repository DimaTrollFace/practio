import { Injectable } from '@nestjs/common';
import { UsersService } from '../../../../users/users.service';
import { User } from '../../../../users/user';
import { UserLookup } from '../../../application/ports/out/user-lookup';
import { UserProfileLookup } from '../../../application/ports/out/user-profile-lookup';
import { AuthUser } from '../../../domain/entities/auth-user';
import { UserProfile } from '../../../domain/entities/user-profile';

@Injectable()
export class UsersModuleUserLookup implements UserLookup, UserProfileLookup {
  constructor(private readonly usersService: UsersService) {}

  async findByEmail(email: string): Promise<AuthUser | null> {
    const user = await this.usersService.findByEmail(email);
    if (!user) return null;

    return toAuthUser(user);
  }

  async findById(id: string): Promise<AuthUser | null> {
    const user = await this.usersService.findById(id);
    if (!user) return null;

    return toAuthUser(user);
  }

  async findProfileById(id: string): Promise<UserProfile | null> {
    const user = await this.usersService.findById(id);
    if (!user) return null;

    return {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
    };
  }
}

function toAuthUser(user: User): AuthUser {
  return {
    id: user.id,
    email: user.email,
    role: user.role,
    passwordHash: user.passwordHash,
  };
}
