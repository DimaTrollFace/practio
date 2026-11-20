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

// A clinic calendar date and wall-clock times in the clinic's zone, not UTC,
// like the weekly slots. Instants are worked out when hours are read.
@Entity({ name: 'employee_working_slot_overrides' })
@Index(['employeeId', 'date'])
@Check('"start_time" < "end_time"')
export class WorkingSlotOverrideOrmEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'employee_id', type: 'uuid' })
  employeeId!: string;

  // Deleting the employee deletes their overrides with them.
  @ManyToOne(() => UserOrmEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'employee_id' })
  employee?: UserOrmEntity;

  /** Postgres returns `YYYY-MM-DD`. */
  @Column({ type: 'date' })
  date!: string;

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
