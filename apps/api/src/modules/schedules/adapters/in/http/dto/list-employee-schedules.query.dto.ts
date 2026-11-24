import { ApiProperty } from '@nestjs/swagger';
import { CALENDAR_DATE_PATTERN } from '@practio/dates';
import { IsCalendarDate } from '../../../../../../shared/is-calendar-date.decorator';
import { MAX_PERIOD_DAYS } from '../../../../domain/value-objects/calendar-period';

// Both ends are included: from=2026-11-23&to=2026-11-29 is that whole week.
export class ListEmployeeSchedulesQueryDto {
  @ApiProperty({
    description: 'First clinic date, included.',
    pattern: CALENDAR_DATE_PATTERN.source,
    example: '2026-11-23',
  })
  @IsCalendarDate()
  from!: string;

  @ApiProperty({
    description: `Last clinic date, included; not before from, at most ${MAX_PERIOD_DAYS} days in all.`,
    pattern: CALENDAR_DATE_PATTERN.source,
    example: '2026-11-29',
  })
  @IsCalendarDate()
  to!: string;
}
