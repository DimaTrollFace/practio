import { ApiProperty } from '@nestjs/swagger';
import { CALENDAR_DATE_PATTERN } from '@practio/dates';
import { IsCalendarDate } from '../../../../../../shared/is-calendar-date.decorator';

// Both ends are included: from=2026-11-01&to=2026-11-30 is all of November.
export class ListWorkingSlotOverridesQueryDto {
  @ApiProperty({
    description: 'First clinic date, included.',
    pattern: CALENDAR_DATE_PATTERN.source,
    example: '2026-11-01',
  })
  @IsCalendarDate()
  from!: string;

  @ApiProperty({
    description: 'Last clinic date, included; not before from.',
    pattern: CALENDAR_DATE_PATTERN.source,
    example: '2026-11-30',
  })
  @IsCalendarDate()
  to!: string;
}
