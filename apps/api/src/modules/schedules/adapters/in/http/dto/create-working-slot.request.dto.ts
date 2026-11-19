import { ApiProperty } from '@nestjs/swagger';
import { DAYS_OF_WEEK, type DayOfWeek, TIME_PATTERN } from '@practio/dates';
import { IsIn, IsString, Matches } from 'class-validator';

// Times are wall-clock times in the clinic's time zone.
export class CreateWorkingSlotRequestDto {
  @ApiProperty({
    description: 'ISO day of the week: 1 is Monday, 7 is Sunday.',
    enum: DAYS_OF_WEEK,
    example: 1,
  })
  @IsIn(DAYS_OF_WEEK)
  dayOfWeek!: DayOfWeek;

  @ApiProperty({ pattern: TIME_PATTERN.source, example: '09:00' })
  @IsString()
  @Matches(TIME_PATTERN)
  startTime!: string;

  @ApiProperty({
    description: 'Exclusive; must be after startTime on the same day.',
    pattern: TIME_PATTERN.source,
    example: '18:00',
  })
  @IsString()
  @Matches(TIME_PATTERN)
  endTime!: string;
}
