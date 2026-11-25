import { ApiPropertyOptional } from '@nestjs/swagger';
import { TIME_PATTERN } from '@practio/dates';
import { Transform } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsString,
  IsTimeZone,
  Matches,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import {
  CALENDAR_STEP_MINUTES,
  DESCRIPTION_MAX_LENGTH,
  TITLE_MAX_LENGTH,
} from '../clinic-settings.orm-entity';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

// Validates a field unless it is left out. Unlike IsOptional, null is still
// validated, and rejected: the columns are not nullable.
const isGiven = (_: object, value: unknown) => value !== undefined;

// Every field is optional; only the ones sent are changed.
export class UpdateClinicSettingsRequestDto {
  @ApiPropertyOptional({
    example: 'Europe/Kyiv',
    description: 'IANA time zone.',
  })
  @ValidateIf(isGiven)
  @Transform(trim)
  @IsTimeZone()
  timeZone?: string;

  @ApiPropertyOptional({
    example: 'Practio Clinic',
    maxLength: TITLE_MAX_LENGTH,
    description: "The web app's page title.",
  })
  @ValidateIf(isGiven)
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(TITLE_MAX_LENGTH)
  title?: string;

  @ApiPropertyOptional({
    example: 'Family clinic in Kyiv.',
    maxLength: DESCRIPTION_MAX_LENGTH,
    description: "The web app's meta description. Send '' to clear it.",
  })
  @ValidateIf(isGiven)
  @Transform(trim)
  @IsString()
  @MaxLength(DESCRIPTION_MAX_LENGTH)
  description?: string;

  @ApiPropertyOptional({
    example: '08:00',
    description:
      'When the calendar grid starts, clinic wall-clock time. Must stay before calendarEndTime.',
  })
  @ValidateIf(isGiven)
  @Transform(trim)
  @IsString()
  @Matches(TIME_PATTERN)
  calendarStartTime?: string;

  @ApiPropertyOptional({
    example: '20:00',
    description:
      'When the calendar grid ends, clinic wall-clock time. Exclusive; must stay after calendarStartTime.',
  })
  @ValidateIf(isGiven)
  @Transform(trim)
  @IsString()
  @Matches(TIME_PATTERN)
  calendarEndTime?: string;

  @ApiPropertyOptional({
    enum: CALENDAR_STEP_MINUTES,
    example: 30,
    description: 'Minutes per calendar row.',
  })
  @ValidateIf(isGiven)
  @IsInt()
  @IsIn(CALENDAR_STEP_MINUTES)
  calendarStepMinutes?: number;
}
