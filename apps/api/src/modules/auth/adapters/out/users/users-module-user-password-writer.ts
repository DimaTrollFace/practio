import { Injectable } from '@nestjs/common';
import { UsersService } from '../../../../users/users.service';
import { UserPasswordWriter } from '../../../application/ports/out/user-password-writer';

@Injectable()
export class UsersModuleUserPasswordWriter implements UserPasswordWriter {
  constructor(private readonly usersService: UsersService) {}

  updatePasswordHash(id: string, passwordHash: string): Promise<void> {
    return this.usersService.updatePasswordHash(id, passwordHash);
  }
}
