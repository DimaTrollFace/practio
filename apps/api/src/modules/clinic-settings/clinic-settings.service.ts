import { BadRequestException, Injectable } from '@nestjs/common';
import { formatTime, parseTime } from '@practio/dates';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterTypeOrm } from '@nestjs-cls/transactional-adapter-typeorm';
import type {
  ClinicSettings,
  UpdateClinicSettingsInput,
} from './clinic-settings';
import {
  CLINIC_SETTINGS_ID,
  ClinicSettingsOrmEntity,
} from './clinic-settings.orm-entity';

@Injectable()
export class ClinicSettingsService {
  constructor(
    private readonly txHost: TransactionHost<TransactionalAdapterTypeOrm>,
  ) {}

  // Joins the caller's transaction when one is active.
  private get settings() {
    return this.txHost.tx.getRepository(ClinicSettingsOrmEntity);
  }

  async get(): Promise<ClinicSettings> {
    const row = await this.findOrCreateRow();

    return toClinicSettings(row);
  }

  async update(input: UpdateClinicSettingsInput): Promise<ClinicSettings> {
    const row = await this.findOrCreateRow();
    const {
      timeZone,
      title,
      description,
      calendarStartTime,
      calendarEndTime,
      calendarStepMinutes,
    } = input;

    if (timeZone !== undefined) {
      row.timeZone = timeZone;
    }
    if (title !== undefined) {
      row.title = title;
    }
    if (description !== undefined) {
      row.description = description;
    }
    if (calendarStartTime !== undefined) {
      row.calendarStartTime = calendarStartTime;
    }
    if (calendarEndTime !== undefined) {
      row.calendarEndTime = calendarEndTime;
    }
    if (calendarStepMinutes !== undefined) {
      row.calendarStepMinutes = calendarStepMinutes;
    }
    // Checked on the merged row: a request may send only one of the times.
    const calendarStart = parseTime(row.calendarStartTime);
    const calendarEnd = parseTime(row.calendarEndTime);
    const isCalendarEndAfterStart = calendarEnd > calendarStart;
    if (!isCalendarEndAfterStart) {
      throw new BadRequestException(
        'calendarEndTime must be after calendarStartTime.',
      );
    }
    const saved = await this.settings.save(row);

    return toClinicSettings(saved);
  }

  // The row is created with column defaults the first time it is needed, so
  // a fresh database works without a seed. Every read and write goes through
  // the fixed id, so there is never a second row.
  private async findOrCreateRow(): Promise<ClinicSettingsOrmEntity> {
    const row = await this.settings.findOneBy({ id: CLINIC_SETTINGS_ID });
    if (row) return row;

    // orIgnore: two first requests at once must not fail on the primary key.
    await this.settings
      .createQueryBuilder()
      .insert()
      .values({ id: CLINIC_SETTINGS_ID })
      .orIgnore()
      .execute();

    return this.settings.findOneByOrFail({ id: CLINIC_SETTINGS_ID });
  }
}

function toClinicSettings(row: ClinicSettingsOrmEntity): ClinicSettings {
  const calendarStartTime = toWallClockTime(row.calendarStartTime);
  const calendarEndTime = toWallClockTime(row.calendarEndTime);

  return {
    timeZone: row.timeZone,
    title: row.title,
    description: row.description,
    calendarStartTime,
    calendarEndTime,
    calendarStepMinutes: row.calendarStepMinutes,
    updatedAt: row.updatedAt,
  };
}

// Postgres returns `HH:mm:ss`; the API speaks `HH:mm`.
function toWallClockTime(value: string): string {
  const minutes = parseTime(value);

  return formatTime(minutes);
}
