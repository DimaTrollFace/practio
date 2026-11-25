import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterTypeOrm } from '@nestjs-cls/transactional-adapter-typeorm';
import { IsNull, LessThan, Not } from 'typeorm';
import {
  NewRefreshSession,
  RefreshFamilyHead,
  RefreshSessionRepository,
  RevokeUserSessionsInput,
  RotateRefreshSessionInput,
} from '../../../application/ports/out/refresh-session.repository';
import { RefreshSession } from '../../../domain/entities/refresh-session';
import { RefreshSessionOrmEntity } from './refresh-session.orm-entity';

@Injectable()
export class TypeOrmRefreshSessionRepository
  implements RefreshSessionRepository
{
  constructor(
    private readonly txHost: TransactionHost<TransactionalAdapterTypeOrm>,
  ) {}

  // Joins the caller's transaction when one is active.
  private get sessions() {
    return this.txHost.tx.getRepository(RefreshSessionOrmEntity);
  }

  async save(session: NewRefreshSession): Promise<void> {
    await this.sessions.save({
      userId: session.userId,
      tokenHash: session.tokenHash,
      expiresAt: session.expiresAt,
      familyId: randomUUID(),
    });
  }

  async findByTokenHash(tokenHash: string): Promise<RefreshSession | null> {
    const session = await this.sessions.findOneBy({ tokenHash });
    if (!session) return null;

    return this.toSession(session);
  }

  async findFamilyHead(familyId: string): Promise<RefreshFamilyHead> {
    const [active, previous] = await Promise.all([
      this.sessions.findOne({
        where: { familyId, revokedAt: IsNull() },
        order: { createdAt: 'DESC' },
      }),
      this.sessions.findOne({
        where: { familyId, revokedAt: Not(IsNull()) },
        order: { revokedAt: 'DESC' },
      }),
    ]);

    return {
      active: active ? this.toSession(active) : null,
      previousId: previous?.id ?? null,
    };
  }

  private toSession(session: RefreshSessionOrmEntity): RefreshSession {
    return {
      id: session.id,
      userId: session.userId,
      expiresAt: session.expiresAt,
      familyId: session.familyId,
      revokedAt: session.revokedAt,
    };
  }

  // Locks the current row so only one refresh can rotate it. Returns false when
  // that row was already revoked.
  async rotate(input: RotateRefreshSessionInput): Promise<boolean> {
    const { currentId, successor } = input;
    return this.txHost.withTransaction(async () => {
      const manager = this.txHost.tx;
      const current = await manager.findOne(RefreshSessionOrmEntity, {
        where: { id: currentId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!current || current.revokedAt) return false;

      current.revokedAt = new Date();
      await manager.save(current);
      await manager.save(
        manager.create(RefreshSessionOrmEntity, {
          userId: successor.userId,
          tokenHash: successor.tokenHash,
          expiresAt: successor.expiresAt,
          familyId: current.familyId,
        }),
      );

      return true;
    });
  }

  async revokeFamily(familyId: string): Promise<void> {
    await this.sessions.delete({ familyId });
  }

  async revokeUserSessions(input: RevokeUserSessionsInput): Promise<void> {
    const { userId, exceptFamilyId } = input;
    if (exceptFamilyId === null) {
      await this.sessions.delete({ userId });
      return;
    }

    await this.sessions.delete({ userId, familyId: Not(exceptFamilyId) });
  }

  // A row past expiresAt can no longer be verified. Revoked ancestors stay until
  // then, because a reused token must still be able to revoke its family.
  async deleteExpired(before: Date): Promise<void> {
    await this.sessions.delete({ expiresAt: LessThan(before) });
  }
}
