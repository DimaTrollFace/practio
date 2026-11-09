import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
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
    @InjectRepository(PasswordResetTokenOrmEntity)
    private readonly tokens: Repository<PasswordResetTokenOrmEntity>,
  ) {}

  // user_id is unique, so the previous token has to go before the new one
  // is inserted.
  async replace(token: NewPasswordResetToken): Promise<void> {
    await this.tokens.manager.transaction(async (manager) => {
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

  async findByTokenHash(tokenHash: string): Promise<PasswordResetToken | null> {
    const token = await this.tokens.findOneBy({ tokenHash });
    if (!token) return null;

    return this.toToken(token);
  }

  async deleteById(id: string): Promise<void> {
    await this.tokens.delete({ id });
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
