import { Injectable } from '@nestjs/common';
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
    const { timeZone, title, description } = input;

    if (timeZone !== undefined) {
      row.timeZone = timeZone;
    }
    if (title !== undefined) {
      row.title = title;
    }
    if (description !== undefined) {
      row.description = description;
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
  return {
    timeZone: row.timeZone,
    title: row.title,
    description: row.description,
    updatedAt: row.updatedAt,
  };
}
