import { Injectable } from '@nestjs/common';
import { InjectEntityManager } from '@nestjs/typeorm';
import { EntityManager, MoreThan } from 'typeorm';
import { UserOrmEntity } from '../../../../users/user.orm-entity';
import {
  CompletePasswordResetInput,
  PasswordResetCompletion,
} from '../../../application/ports/out/password-reset-completion';
import { PasswordResetTokenOrmEntity } from './password-reset-token.orm-entity';
import { RefreshSessionOrmEntity } from './refresh-session.orm-entity';

@Injectable()
export class TypeOrmPasswordResetCompletion implements PasswordResetCompletion {
  constructor(
    @InjectEntityManager()
    private readonly manager: EntityManager,
  ) {}

  // Deleting the token row is the gate. A concurrent reset with the same token
  // waits on that row lock, then deletes nothing and writes nothing.
  async complete(input: CompletePasswordResetInput): Promise<boolean> {
    const { tokenId, userId, passwordHash } = input;
    return this.manager.transaction(async (manager) => {
      const consumed = await manager.delete(PasswordResetTokenOrmEntity, {
        id: tokenId,
        userId,
        expiresAt: MoreThan(new Date()),
      });
      if (!consumed.affected) return false;

      const updated = await manager.update(
        UserOrmEntity,
        { id: userId },
        { passwordHash },
      );
      if (!updated.affected) return false;

      await manager.delete(RefreshSessionOrmEntity, { userId });

      return true;
    });
  }
}
