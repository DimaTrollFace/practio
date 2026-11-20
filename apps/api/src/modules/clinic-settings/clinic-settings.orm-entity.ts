import { Column, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';

// The table holds a single row, whose id is always CLINIC_SETTINGS_ID.
export const CLINIC_SETTINGS_ID = 1;

export const DEFAULT_TIME_ZONE = 'UTC';
export const DEFAULT_TITLE = 'Practio';

export const TITLE_MAX_LENGTH = 100;
export const DESCRIPTION_MAX_LENGTH = 300;

@Entity({ name: 'clinic_settings' })
export class ClinicSettingsOrmEntity {
  @PrimaryColumn({ type: 'smallint' })
  id!: number;

  @Column({
    name: 'time_zone',
    type: 'varchar',
    length: 64,
    default: DEFAULT_TIME_ZONE,
  })
  timeZone!: string;

  @Column({ type: 'varchar', length: TITLE_MAX_LENGTH, default: DEFAULT_TITLE })
  title!: string;

  @Column({ type: 'varchar', length: DESCRIPTION_MAX_LENGTH, default: '' })
  description!: string;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
