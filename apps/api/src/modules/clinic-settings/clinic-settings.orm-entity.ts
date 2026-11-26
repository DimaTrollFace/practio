import { Column, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';

// The table holds a single row, whose id is always CLINIC_SETTINGS_ID.
export const CLINIC_SETTINGS_ID = 1;

export const DEFAULT_TIME_ZONE = 'UTC';
export const DEFAULT_TITLE = 'Practio';

export const TITLE_MAX_LENGTH = 100;
export const DESCRIPTION_MAX_LENGTH = 300;

export const DEFAULT_CALENDAR_START_TIME = '08:00';
export const DEFAULT_CALENDAR_END_TIME = '20:00';
export const DEFAULT_CALENDAR_STEP_MINUTES = 30;

// Postgres stores a time default as `HH:mm:ss`. Written the same way here, the
// entity matches the column, so migration:generate finds no change.
const STORED_CALENDAR_START_TIME = `${DEFAULT_CALENDAR_START_TIME}:00`;
const STORED_CALENDAR_END_TIME = `${DEFAULT_CALENDAR_END_TIME}:00`;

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

  /** Postgres returns `HH:mm:ss`. */
  @Column({
    name: 'calendar_start_time',
    type: 'time',
    default: STORED_CALENDAR_START_TIME,
  })
  calendarStartTime!: string;

  @Column({
    name: 'calendar_end_time',
    type: 'time',
    default: STORED_CALENDAR_END_TIME,
  })
  calendarEndTime!: string;

  @Column({
    name: 'calendar_step_minutes',
    type: 'smallint',
    default: DEFAULT_CALENDAR_STEP_MINUTES,
  })
  calendarStepMinutes!: number;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
