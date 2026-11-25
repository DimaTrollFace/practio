import { Injectable } from '@nestjs/common';
import { UsersService } from '../../../../users/users.service';
import {
  UpdatePasswordHashInput,
  UserPasswordWriter,
} from '../../../application/ports/out/user-password-writer';

@Injectable()
export class UsersModulePasswordWriter implements UserPasswordWriter {
  constructor(private readonly usersService: UsersService) {}

  updatePasswordHash(input: UpdatePasswordHashInput): Promise<boolean> {
    return this.usersService.updatePasswordHash({
      id: input.userId,
      passwordHash: input.passwordHash,
    });
  }
}
