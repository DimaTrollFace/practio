import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterTypeOrm } from '@nestjs-cls/transactional-adapter-typeorm';
import {
  isForeignKeyViolation,
  isUniqueViolation,
} from '../../shared/database/postgres-errors';
import { CreateGenderInput, Gender, UpdateGenderInput } from './gender';
import { GenderOrmEntity } from './gender.orm-entity';

@Injectable()
export class GendersService {
  constructor(
    private readonly txHost: TransactionHost<TransactionalAdapterTypeOrm>,
  ) {}

  // Joins the caller's transaction when one is active.
  private get genders() {
    return this.txHost.tx.getRepository(GenderOrmEntity);
  }

  // A short lookup list, so it is never paged.
  async list(): Promise<Gender[]> {
    const rows = await this.genders.find({ order: { name: 'ASC', id: 'ASC' } });
    return rows.map(toGender);
  }

  async get(id: string): Promise<Gender> {
    return toGender(await this.findRowOrThrow(id));
  }

  async create(input: CreateGenderInput): Promise<Gender> {
    try {
      const row = await this.genders.save(this.genders.create(input));
      return toGender(row);
    } catch (error) {
      throw toNameConflict(error);
    }
  }

  async update(id: string, input: UpdateGenderInput): Promise<Gender> {
    const row = await this.findRowOrThrow(id);
    if (input.name !== undefined) row.name = input.name;

    try {
      return toGender(await this.genders.save(row));
    } catch (error) {
      throw toNameConflict(error);
    }
  }

  // Patients keep their gender: the foreign key refuses the delete while one
  // still points here.
  async remove(id: string): Promise<void> {
    try {
      const result = await this.genders.delete({ id });
      if (!result.affected) throw new NotFoundException('Gender not found.');
    } catch (error) {
      if (!isForeignKeyViolation(error)) throw error;

      throw new ConflictException('This gender is assigned to patients.');
    }
  }

  private async findRowOrThrow(id: string): Promise<GenderOrmEntity> {
    const row = await this.genders.findOneBy({ id });
    if (!row) throw new NotFoundException('Gender not found.');

    return row;
  }
}

// A taken name becomes 409; anything else is rethrown as it is.
function toNameConflict(error: unknown): unknown {
  return isUniqueViolation(error)
    ? new ConflictException('A gender with this name already exists.')
    : error;
}

function toGender(row: GenderOrmEntity): Gender {
  return { id: row.id, name: row.name };
}
