import { randomBytes } from 'node:crypto';
import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterTypeOrm } from '@nestjs-cls/transactional-adapter-typeorm';
import {
  checkIsPermissionGranted,
  Permission,
  type Role,
  ROLES,
} from '@practio/permissions';
import { hash } from 'bcrypt';
import { In, Not } from 'typeorm';
import {
  checkIsForeignKeyViolation,
  checkIsUniqueViolation,
} from '../../shared/database/postgres-errors';
import { escapeLikePattern } from '../../shared/escape-like-pattern';
import { normalizeEmail } from '../../shared/normalize-email';
import {
  CreateUserInput,
  ListUsersQuery,
  RemoveUserInput,
  UpdatePasswordHashInput,
  UpdateUserInput,
  User,
  UserErrorCode,
  UserSortField,
  UserSummary,
  UsersPage,
} from './user';
import { UserOrmEntity } from './user.orm-entity';

// Same cost as the auth hasher, so the hash passes its bcrypt check.
const BCRYPT_COST = 10;

// The roles that may change roles. The clinic always keeps one user with such
// a role, or nobody could change roles any more.
const ROLE_MANAGER_ROLES: readonly Role[] = ROLES.filter((role) =>
  checkIsPermissionGranted(role, Permission.PermissionsWrite),
);

interface RoleChange {
  row: UserOrmEntity;
  role: Role;
  actorId: string;
}

// Columns per sort field. Each list ends before the id tie-breaker.
const SORT_COLUMNS: Record<UserSortField, string[]> = {
  name: ['account.lastName', 'account.firstName'],
  email: ['account.email'],
  createdAt: ['account.createdAt'],
};

@Injectable()
export class UsersService {
  constructor(
    private readonly txHost: TransactionHost<TransactionalAdapterTypeOrm>,
  ) {}

  // Joins the caller's transaction when one is active.
  private get users() {
    return this.txHost.tx.getRepository(UserOrmEntity);
  }

  findById(id: string): Promise<User | null> {
    return this.users.findOneBy({ id });
  }

  findByEmail(email: string): Promise<User | null> {
    return this.users.findOneBy({ email });
  }

  // Nobody learns the password: the employee sets one through forgot-password.
  async create(input: CreateUserInput): Promise<UserSummary> {
    const passwordHash = await hash(
      randomBytes(32).toString('base64url'),
      BCRYPT_COST,
    );

    try {
      const row = await this.users.save(
        this.users.create({
          ...input,
          email: normalizeEmail(input.email),
          passwordHash,
        }),
      );
      return toUserSummary(row);
    } catch (error) {
      throw toConflict(error);
    }
  }

  async getSummary(id: string): Promise<UserSummary> {
    const row = await this.findRowOrThrow(id);

    return toUserSummary(row);
  }

  // A role change is checked against the actor's stored role, not the one in
  // their access token, which may be stale until it is refreshed.
  update(input: UpdateUserInput): Promise<UserSummary> {
    return this.txHost.withTransaction(() => this.applyUpdate(input));
  }

  private async applyUpdate(input: UpdateUserInput): Promise<UserSummary> {
    const { id, changes, actorId } = input;
    const { email, firstName, lastName, role } = changes;

    const isRoleSent = role !== undefined;
    if (isRoleSent) {
      // Before any read, so the role checks below see committed roles only.
      await this.lockRoles();
    }

    const row = await this.findRowOrThrow(id);
    const isRoleChanged = role !== undefined && role !== row.role;
    if (isRoleChanged) {
      await this.assertRoleChangeAllowed({ row, role, actorId });
      row.role = role;
    }
    if (email !== undefined) {
      row.email = normalizeEmail(email);
    }
    if (firstName !== undefined) {
      row.firstName = firstName;
    }
    if (lastName !== undefined) {
      row.lastName = lastName;
    }

    try {
      const saved = await this.users.save(row);

      return toUserSummary(saved);
    } catch (error) {
      throw toConflict(error);
    }
  }

  // One transaction-scoped lock for every role change. Without it, two admins
  // demoting each other at once would both see the other one still in place.
  private async lockRoles(): Promise<void> {
    await this.txHost.tx.query('SELECT pg_advisory_xact_lock(hashtext($1))', [
      'user-roles',
    ]);
  }

  private async assertRoleChangeAllowed(change: RoleChange): Promise<void> {
    const { row, role, actorId } = change;

    const actor = await this.users.findOneBy({ id: actorId });
    if (!actor) throw new ForbiddenException();

    const isActorRoleManager = checkIsPermissionGranted(
      actor.role,
      Permission.PermissionsWrite,
    );
    if (!isActorRoleManager) {
      throw new ForbiddenException('Only an admin can change roles.');
    }

    const isRoleManager = ROLE_MANAGER_ROLES.includes(row.role);
    const isStillRoleManager = ROLE_MANAGER_ROLES.includes(role);
    const isLosingRoleManagement = isRoleManager && !isStillRoleManager;
    if (!isLosingRoleManagement) return;

    const otherRoleManagers = await this.users.countBy({
      id: Not(row.id),
      role: In([...ROLE_MANAGER_ROLES]),
    });
    if (otherRoleManagers === 0) {
      throw userConflict(
        UserErrorCode.LastAdmin,
        'The clinic needs at least one admin.',
      );
    }
  }

  // Joins the caller's transaction. Returns false when no user has this id.
  async updatePasswordHash(input: UpdatePasswordHashInput): Promise<boolean> {
    const { id, passwordHash } = input;
    const result = await this.users.update({ id }, { passwordHash });
    const affected = result.affected ?? 0;

    return affected > 0;
  }

  // A hard delete. Sessions and reset tokens left behind are rejected by auth
  // once the account is gone.
  // Working slots go with the user; the appointments foreign key refuses the
  // delete while the user has any.
  async remove(input: RemoveUserInput): Promise<void> {
    const { id, actorId } = input;
    if (id === actorId) {
      throw userConflict(
        UserErrorCode.SelfDelete,
        'You cannot delete your own account.',
      );
    }

    try {
      const result = await this.users.delete({ id });
      if (!result.affected) throw new NotFoundException('User not found.');
    } catch (error) {
      if (!checkIsForeignKeyViolation(error)) throw error;

      throw userConflict(
        UserErrorCode.HasAppointments,
        'This user has appointments.',
      );
    }
  }

  async list(query: ListUsersQuery): Promise<UsersPage> {
    const { search, role, limit, offset, orderBy, order } = query;
    const direction = order === 'desc' ? 'DESC' : 'ASC';

    const builder = this.users
      .createQueryBuilder('account')
      .select([
        'account.id',
        'account.email',
        'account.firstName',
        'account.lastName',
        'account.role',
        'account.createdAt',
      ]);

    if (search) {
      builder.andWhere(
        // Backslash is Postgres' default LIKE escape, see escapeLikePattern.
        `(account.first_name ILIKE :pattern
          OR account.last_name ILIKE :pattern
          OR account.email ILIKE :pattern
          OR (account.first_name || ' ' || account.last_name) ILIKE :pattern)`,
        { pattern: `%${escapeLikePattern(search)}%` },
      );
    }

    if (role) {
      builder.andWhere('account.role = :role', { role });
    }

    SORT_COLUMNS[orderBy].forEach((column, index) => {
      if (index === 0) {
        builder.orderBy(column, direction);
        return;
      }
      builder.addOrderBy(column, direction);
    });
    // Rows with equal sort values keep a fixed order across pages.
    builder.addOrderBy('account.id', direction);

    const [rows, total] = await builder
      .skip(offset)
      .take(limit)
      .getManyAndCount();

    return { items: rows.map(toUserSummary), total, limit, offset };
  }

  // Every user, unpaged, for views that show the whole staff at once.
  async listAll(): Promise<UserSummary[]> {
    const rows = await this.users.find({
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        createdAt: true,
      },
      order: { lastName: 'ASC', firstName: 'ASC', id: 'ASC' },
    });

    return rows.map(toUserSummary);
  }

  private async findRowOrThrow(id: string): Promise<UserOrmEntity> {
    const row = await this.users.findOneBy({ id });
    if (!row) throw new NotFoundException('User not found.');

    return row;
  }
}

// A taken email becomes 409; anything else is rethrown as it is.
function toConflict(error: unknown): unknown {
  return checkIsUniqueViolation(error)
    ? userConflict(
        UserErrorCode.EmailTaken,
        'A user with this email already exists.',
      )
    : error;
}

// Nest's usual 409 body plus `code`, which says which conflict it is.
function userConflict(code: UserErrorCode, message: string): ConflictException {
  return new ConflictException({
    statusCode: 409,
    error: 'Conflict',
    message,
    code,
  });
}

function toUserSummary(row: UserOrmEntity): UserSummary {
  return {
    id: row.id,
    email: row.email,
    firstName: row.firstName,
    lastName: row.lastName,
    role: row.role,
    createdAt: row.createdAt,
  };
}
