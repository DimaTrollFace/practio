import { ApiProperty } from '@nestjs/swagger';
import { DAYS_OF_WEEK, type DayOfWeek, formatTime } from '@practio/dates';
import type { WorkingSlot } from '../../../../domain/entities/working-slot';

export class WorkingSlotResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty({ enum: DAYS_OF_WEEK, description: '1 is Monday, 7 is Sunday.' })
  dayOfWeek!: DayOfWeek;

  @ApiProperty({ example: '09:00', description: 'Clinic wall-clock time.' })
  startTime!: string;

  @ApiProperty({ example: '18:00', description: 'Clinic wall-clock time.' })
  endTime!: string;

  static from(slot: WorkingSlot): WorkingSlotResponseDto {
    return {
      id: slot.id,
      dayOfWeek: slot.dayOfWeek,
      startTime: formatTime(slot.start),
      endTime: formatTime(slot.end),
    };
  }
}
