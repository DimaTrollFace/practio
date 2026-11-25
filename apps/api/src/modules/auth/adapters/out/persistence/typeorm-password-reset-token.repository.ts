import { Injectable } from '@nestjs/common';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterTypeOrm } from '@nestjs-cls/transactional-adapter-typeorm';
import { MoreThan } from 'typeorm';
import {
  ConsumePasswordResetTokenInput,
  NewPasswordResetToken,
  PasswordResetTokenRepository,
} from '../../../application/ports/out/password-reset-token.repository';
import { PasswordResetToken } from '../../../domain/entities/password-reset-token';
import { PasswordResetTokenOrmEntity } from './password-reset-token.orm-entity';

@Injectable()
export class TypeOrmPasswordResetTokenRepository
  implements PasswordResetTokenRepository
{
  constructor(
    private readonly txHost: TransactionHost<TransactionalAdapterTypeOrm>,
  ) {}

  // Joins the caller's transaction when one is active.
  private get tokens() {
    return this.txHost.tx.getRepository(PasswordResetTokenOrmEntity);
  }

  // user_id is unique, so the previous token has to go before the new one
  // is inserted.
  async replace(token: NewPasswordResetToken): Promise<void> {
    await this.txHost.withTransaction(async () => {
      const manager = this.txHost.tx;
      await manager.delete(PasswordResetTokenOrmEntity, {
        userId: token.userId,
      });
      await manager.save(
        manager.create(PasswordResetTokenOrmEntity, {
          userId: token.userId,
          tokenHash: token.tokenHash,
          expiresAt: token.expiresAt,
        }),
      );
    });
  }

  async consume(input: ConsumePasswordResetTokenInput): Promise<boolean> {
    const { id, userId } = input;
    const result = await this.tokens.delete({
      id,
      userId,
      expiresAt: MoreThan(new Date()),
    });
    const affected = result.affected ?? 0;

    return affected > 0;
  }

  async findByTokenHash(tokenHash: string): Promise<PasswordResetToken | null> {
    const token = await this.tokens.findOneBy({ tokenHash });
    if (!token) return null;

    return this.toToken(token);
  }

  private toToken(token: PasswordResetTokenOrmEntity): PasswordResetToken {
    return {
      id: token.id,
      userId: token.userId,
      tokenHash: token.tokenHash,
      expiresAt: token.expiresAt,
    };
  }
}
