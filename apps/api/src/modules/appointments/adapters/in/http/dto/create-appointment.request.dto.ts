import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { AppointmentStatus } from '@practio/appointments';
import { CALENDAR_DATE_PATTERN, TIME_PATTERN } from '@practio/dates';
import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import { IsCalendarDate } from '../../../../../../shared/is-calendar-date.decorator';

// A blank optional field is "not given", stored as null.
// Left out is fine, null is not: unlike @IsOptional, which lets null through.
const isGiven = (_: object, value: unknown) => value !== undefined;

const trimToNull = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() || null : value;

// A clinic calendar date and wall-clock times in the clinic's time zone.
export class CreateAppointmentRequestDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  patientId!: string;

  @ApiProperty({
    format: 'uuid',
    description: 'The user who sees the patient.',
  })
  @IsUUID()
  employeeId!: string;

  @ApiProperty({
    description: 'Clinic calendar date.',
    pattern: CALENDAR_DATE_PATTERN.source,
    example: '2026-11-23',
  })
  @IsCalendarDate()
  date!: string;

  @ApiProperty({ pattern: TIME_PATTERN.source, example: '10:00' })
  @IsString()
  @Matches(TIME_PATTERN)
  startTime!: string;

  @ApiProperty({
    description: 'Exclusive; must be after startTime on the same day.',
    pattern: TIME_PATTERN.source,
    example: '10:30',
  })
  @IsString()
  @Matches(TIME_PATTERN)
  endTime!: string;

  @ApiPropertyOptional({
    enum: AppointmentStatus,
    enumName: 'AppointmentStatus',
    description: 'scheduled when left out.',
  })
  @ValidateIf(isGiven)
  @IsEnum(AppointmentStatus)
  status?: AppointmentStatus;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    maxLength: 500,
    description: 'Why the patient is coming.',
  })
  @IsOptional()
  @Transform(trimToNull)
  @IsString()
  @MaxLength(500)
  reason?: string | null;

  @ApiPropertyOptional({ type: String, nullable: true, maxLength: 2000 })
  @IsOptional()
  @Transform(trimToNull)
  @IsString()
  @MaxLength(2000)
  notes?: string | null;

  @ApiPropertyOptional({ type: String, nullable: true, maxLength: 500 })
  @IsOptional()
  @Transform(trimToNull)
  @IsString()
  @MaxLength(500)
  cancellationReason?: string | null;
}
