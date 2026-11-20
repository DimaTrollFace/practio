import { Injectable } from '@nestjs/common';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterTypeOrm } from '@nestjs-cls/transactional-adapter-typeorm';
import { MoreThan } from 'typeorm';
import { UserOrmEntity } from '../../../../users/user.orm-entity';
import {
  CompletePasswordResetInput,
  PasswordResetCompletion,
} from '../../../application/ports/out/password-reset-completion';
import { PasswordResetTokenOrmEntity } from './password-reset-token.orm-entity';
import { RefreshSessionOrmEntity } from './refresh-session.orm-entity';

// Thrown inside the transaction to roll it back; never leaves this file.
class AccountGone extends Error {}

@Injectable()
export class TypeOrmPasswordResetCompletion implements PasswordResetCompletion {
  constructor(
    private readonly txHost: TransactionHost<TransactionalAdapterTypeOrm>,
  ) {}

  // Deleting the token row is the gate. A concurrent reset with the same token
  // waits on that row lock, then deletes nothing and writes nothing.
  async complete(input: CompletePasswordResetInput): Promise<boolean> {
    try {
      return await this.consume(input);
    } catch (error) {
      if (error instanceof AccountGone) return false;
      throw error;
    }
  }

  private consume(input: CompletePasswordResetInput): Promise<boolean> {
    const { tokenId, userId, passwordHash } = input;
    return this.txHost.withTransaction(async () => {
      const manager = this.txHost.tx;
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
      // The account was deleted after the use case looked it up. Roll back,
      // so a failed reset changes nothing, the token included.
      if (!updated.affected) throw new AccountGone();

      await manager.delete(RefreshSessionOrmEntity, { userId });

      return true;
    });
  }
}
