import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { GenderOrmEntity } from '../genders/gender.orm-entity';

@Entity({ name: 'patients' })
@Index(['lastName', 'firstName'])
export class PatientOrmEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'first_name', type: 'varchar', length: 100 })
  firstName!: string;

  @Column({ name: 'last_name', type: 'varchar', length: 100 })
  lastName!: string;

  @Column({
    name: 'middle_name',
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  middleName!: string | null;

  /** `YYYY-MM-DD`, a calendar day with no time zone. */
  @Column({ name: 'date_of_birth', type: 'date', nullable: true })
  dateOfBirth!: string | null;

  @Column({ name: 'gender_id', type: 'uuid', nullable: true })
  genderId!: string | null;

  // Only here so the schema gets the foreign key. A gender in use cannot be
  // deleted.
  @ManyToOne(() => GenderOrmEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'gender_id' })
  gender?: GenderOrmEntity | null;

  @Column({ type: 'varchar', length: 32, nullable: true })
  phone!: string | null;

  // Not unique: family members often share one address.
  @Column({ type: 'varchar', length: 255, nullable: true })
  email!: string | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  address!: string | null;

  @Column({ type: 'text', nullable: true })
  notes!: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
