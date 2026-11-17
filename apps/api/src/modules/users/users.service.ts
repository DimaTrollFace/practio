import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  ListUsersQuery,
  User,
  UserSortField,
  UserSummary,
  UsersPage,
} from './user';
import { UserOrmEntity } from './user.orm-entity';

// Columns per sort field. Each list ends before the id tie-breaker.
const SORT_COLUMNS: Record<UserSortField, string[]> = {
  name: ['account.lastName', 'account.firstName'],
  email: ['account.email'],
  createdAt: ['account.createdAt'],
};

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(UserOrmEntity)
    private readonly users: Repository<UserOrmEntity>,
  ) {}

  findById(id: string): Promise<User | null> {
    return this.users.findOneBy({ id });
  }

  findByEmail(email: string): Promise<User | null> {
    return this.users.findOneBy({ email });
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

    if (role) builder.andWhere('account.role = :role', { role });

    SORT_COLUMNS[orderBy].forEach((column, index) => {
      if (index === 0) builder.orderBy(column, direction);
      else builder.addOrderBy(column, direction);
    });
    // Rows with equal sort values keep a fixed order across pages.
    builder.addOrderBy('account.id', direction);

    const [rows, total] = await builder
      .skip(offset)
      .take(limit)
      .getManyAndCount();

    return { items: rows.map(toUserSummary), total, limit, offset };
  }
}

function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, (char) => `\\${char}`);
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
