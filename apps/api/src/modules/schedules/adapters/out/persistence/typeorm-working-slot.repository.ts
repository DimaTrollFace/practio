import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { formatTime, isDayOfWeek, parseTime } from '@practio/dates';
import { Repository } from 'typeorm';
import {
  NewWorkingSlot,
  WorkingSlotKey,
  WorkingSlotRepository,
} from '../../../application/ports/out/working-slot.repository';
import { WorkingSlot } from '../../../domain/entities/working-slot';
import { WorkingSlotOrmEntity } from './working-slot.orm-entity';

@Injectable()
export class TypeOrmWorkingSlotRepository implements WorkingSlotRepository {
  constructor(
    @InjectRepository(WorkingSlotOrmEntity)
    private readonly slots: Repository<WorkingSlotOrmEntity>,
  ) {}

  async listByEmployee(employeeId: string): Promise<WorkingSlot[]> {
    const rows = await this.slots.find({
      where: { employeeId },
      order: { dayOfWeek: 'ASC', startTime: 'ASC' },
    });

    return rows.map(toWorkingSlot);
  }

  async findById({
    employeeId,
    slotId,
  }: WorkingSlotKey): Promise<WorkingSlot | null> {
    const row = await this.slots.findOneBy({ id: slotId, employeeId });
    if (!row) return null;

    return toWorkingSlot(row);
  }

  async create(slot: NewWorkingSlot): Promise<WorkingSlot> {
    const row = await this.slots.save(
      this.slots.create({
        employeeId: slot.employeeId,
        dayOfWeek: slot.dayOfWeek,
        startTime: formatTime(slot.start),
        endTime: formatTime(slot.end),
      }),
    );

    return toWorkingSlot(row);
  }

  async update(slot: WorkingSlot): Promise<WorkingSlot> {
    await this.slots.update(
      { id: slot.id, employeeId: slot.employeeId },
      {
        dayOfWeek: slot.dayOfWeek,
        startTime: formatTime(slot.start),
        endTime: formatTime(slot.end),
      },
    );

    return slot;
  }

  async delete({ employeeId, slotId }: WorkingSlotKey): Promise<boolean> {
    const result = await this.slots.delete({ id: slotId, employeeId });

    return (result.affected ?? 0) > 0;
  }
}

function toWorkingSlot(row: WorkingSlotOrmEntity): WorkingSlot {
  if (!isDayOfWeek(row.dayOfWeek)) {
    throw new Error(`Working slot ${row.id} has day of week ${row.dayOfWeek}`);
  }

  return {
    id: row.id,
    employeeId: row.employeeId,
    dayOfWeek: row.dayOfWeek,
    start: parseTime(row.startTime),
    end: parseTime(row.endTime),
  };
}
