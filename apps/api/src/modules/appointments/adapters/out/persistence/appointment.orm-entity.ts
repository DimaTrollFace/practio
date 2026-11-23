import { AppointmentStatus } from '@practio/appointments';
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
import { PatientOrmEntity } from '../../../../patients/patient.orm-entity';
import { UserOrmEntity } from '../../../../users/user.orm-entity';

// A clinic calendar date and wall-clock times in the clinic's zone, not UTC,
// like working slots, so the two compare directly.
@Entity({ name: 'appointments' })
@Index(['date', 'startTime'])
@Index(['employeeId', 'date'])
@Index(['patientId', 'date'])
@Check('"start_time" < "end_time"')
export class AppointmentOrmEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'patient_id', type: 'uuid' })
  patientId!: string;

  // A patient with appointments cannot be deleted.
  @ManyToOne(() => PatientOrmEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'patient_id' })
  patient?: PatientOrmEntity;

  @Column({ name: 'employee_id', type: 'uuid' })
  employeeId!: string;

  // An employee with appointments cannot be deleted.
  @ManyToOne(() => UserOrmEntity, { onDelete: 'RESTRICT' })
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

  @Column({
    type: 'enum',
    enum: AppointmentStatus,
    enumName: 'appointment_status',
    default: AppointmentStatus.Scheduled,
  })
  status!: AppointmentStatus;

  @Column({ type: 'varchar', length: 500, nullable: true })
  reason!: string | null;

  @Column({ type: 'text', nullable: true })
  notes!: string | null;

  @Column({
    name: 'cancellation_reason',
    type: 'varchar',
    length: 500,
    nullable: true,
  })
  cancellationReason!: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
