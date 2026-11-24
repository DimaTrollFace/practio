import { randomBytes } from 'node:crypto';
import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterTypeOrm } from '@nestjs-cls/transactional-adapter-typeorm';
import { hash } from 'bcrypt';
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
  UpdateUserInput,
  User,
  UserSortField,
  UserSummary,
  UsersPage,
} from './user';
import { UserOrmEntity } from './user.orm-entity';

// Same cost as the auth hasher, so the hash passes its bcrypt check.
const BCRYPT_COST = 10;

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

  async update(id: string, input: UpdateUserInput): Promise<UserSummary> {
    const row = await this.findRowOrThrow(id);
    const { email, firstName, lastName, role } = input;

    if (email !== undefined) {
      row.email = normalizeEmail(email);
    }
    if (firstName !== undefined) {
      row.firstName = firstName;
    }
    if (lastName !== undefined) {
      row.lastName = lastName;
    }
    if (role !== undefined) {
      row.role = role;
    }

    try {
      const saved = await this.users.save(row);

      return toUserSummary(saved);
    } catch (error) {
      throw toConflict(error);
    }
  }

  // A hard delete. Sessions and reset tokens left behind are rejected by auth
  // once the account is gone.
  // Working slots go with the user; the appointments foreign key refuses the
  // delete while the user has any.
  async remove(input: RemoveUserInput): Promise<void> {
    const { id, actorId } = input;
    if (id === actorId) {
      throw new ConflictException('You cannot delete your own account.');
    }

    try {
      const result = await this.users.delete({ id });
      if (!result.affected) throw new NotFoundException('User not found.');
    } catch (error) {
      if (!checkIsForeignKeyViolation(error)) throw error;

      throw new ConflictException('This user has appointments.');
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
    ? new ConflictException('A user with this email already exists.')
    : error;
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
