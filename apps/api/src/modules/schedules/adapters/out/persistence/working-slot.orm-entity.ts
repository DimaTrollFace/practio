import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { UserOrmEntity } from '../../../../users/user.orm-entity';

// Wall-clock times in the clinic's zone, not UTC: 09:00 stays 09:00 across
// DST changes. Instants are worked out per date when hours are read.
@Entity({ name: 'employee_working_slots' })
@Index(['employeeId', 'dayOfWeek'])
@Check('"day_of_week" BETWEEN 1 AND 7')
@Check('"start_time" < "end_time"')
export class WorkingSlotOrmEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'employee_id', type: 'uuid' })
  employeeId!: string;

  // Deleting the employee deletes their slots with them.
  @ManyToOne(() => UserOrmEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'employee_id' })
  employee?: UserOrmEntity;

  /** ISO day of the week, Monday is 1. */
  @Column({ name: 'day_of_week', type: 'smallint' })
  dayOfWeek!: number;

  /** Postgres returns `HH:mm:ss`. */
  @Column({ name: 'start_time', type: 'time' })
  startTime!: string;

  @Column({ name: 'end_time', type: 'time' })
  endTime!: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
