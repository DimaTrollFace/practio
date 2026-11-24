import { Injectable } from '@nestjs/common';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterTypeOrm } from '@nestjs-cls/transactional-adapter-typeorm';
import { formatTime, isCalendarDate, parseTime } from '@practio/dates';
import { Between } from 'typeorm';
import {
  NewWorkingSlotOverride,
  WorkingSlotOverrideKey,
  WorkingSlotOverridePeriod,
  WorkingSlotOverrideRepository,
} from '../../../application/ports/out/working-slot-override.repository';
import { WorkingSlotOverride } from '../../../domain/entities/working-slot-override';
import { CalendarPeriod } from '../../../domain/value-objects/calendar-period';
import { WorkingSlotOverrideOrmEntity } from './working-slot-override.orm-entity';

@Injectable()
export class TypeOrmWorkingSlotOverrideRepository
  implements WorkingSlotOverrideRepository
{
  constructor(
    private readonly txHost: TransactionHost<TransactionalAdapterTypeOrm>,
  ) {}

  // Joins the caller's transaction when one is active.
  private get overrides() {
    return this.txHost.tx.getRepository(WorkingSlotOverrideOrmEntity);
  }

  async listByEmployee({
    employeeId,
    from,
    to,
  }: WorkingSlotOverridePeriod): Promise<WorkingSlotOverride[]> {
    const rows = await this.overrides.find({
      where: { employeeId, date: Between(from, to) },
      order: { date: 'ASC', startTime: 'ASC' },
    });

    return rows.map(toWorkingSlotOverride);
  }

  async listInPeriod({
    from,
    to,
  }: CalendarPeriod): Promise<WorkingSlotOverride[]> {
    const rows = await this.overrides.find({
      where: { date: Between(from, to) },
      order: { employeeId: 'ASC', date: 'ASC', startTime: 'ASC' },
    });

    return rows.map(toWorkingSlotOverride);
  }

  async findById({
    employeeId,
    overrideId,
  }: WorkingSlotOverrideKey): Promise<WorkingSlotOverride | null> {
    const row = await this.overrides.findOneBy({ id: overrideId, employeeId });
    if (!row) return null;

    return toWorkingSlotOverride(row);
  }

  async create(override: NewWorkingSlotOverride): Promise<WorkingSlotOverride> {
    const row = await this.overrides.save(
      this.overrides.create({
        employeeId: override.employeeId,
        date: override.date,
        startTime: formatTime(override.start),
        endTime: formatTime(override.end),
      }),
    );

    return toWorkingSlotOverride(row);
  }

  async update(override: WorkingSlotOverride): Promise<WorkingSlotOverride> {
    await this.overrides.update(
      { id: override.id, employeeId: override.employeeId },
      {
        date: override.date,
        startTime: formatTime(override.start),
        endTime: formatTime(override.end),
      },
    );

    return override;
  }

  async delete({
    employeeId,
    overrideId,
  }: WorkingSlotOverrideKey): Promise<boolean> {
    const result = await this.overrides.delete({ id: overrideId, employeeId });

    const affected = result.affected ?? 0;

    return affected > 0;
  }
}

function toWorkingSlotOverride(
  row: WorkingSlotOverrideOrmEntity,
): WorkingSlotOverride {
  if (!isCalendarDate(row.date)) {
    throw new Error(`Working slot override ${row.id} has date ${row.date}`);
  }

  return {
    id: row.id,
    employeeId: row.employeeId,
    date: row.date,
    start: parseTime(row.startTime),
    end: parseTime(row.endTime),
  };
}
