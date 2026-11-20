import { ApiProperty } from '@nestjs/swagger';
import { CALENDAR_DATE_PATTERN, TIME_PATTERN } from '@practio/dates';
import { IsString, Matches } from 'class-validator';
import { IsCalendarDate } from '../../../../../../shared/is-calendar-date.decorator';

// A clinic calendar date and wall-clock times in the clinic's time zone.
export class CreateWorkingSlotOverrideRequestDto {
  @ApiProperty({
    description:
      'Clinic calendar date. Its overrides replace the weekly slots of that day.',
    pattern: CALENDAR_DATE_PATTERN.source,
    example: '2026-11-21',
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
    example: '14:00',
  })
  @IsString()
  @Matches(TIME_PATTERN)
  endTime!: string;
}
