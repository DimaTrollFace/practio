import { ApiProperty } from '@nestjs/swagger';
import { formatTime } from '@practio/dates';
import type { WorkingSlotOverride } from '../../../../domain/entities/working-slot-override';

export class WorkingSlotOverrideResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty({ example: '2026-11-21', description: 'Clinic calendar date.' })
  date!: string;

  @ApiProperty({ example: '10:00', description: 'Clinic wall-clock time.' })
  startTime!: string;

  @ApiProperty({ example: '14:00', description: 'Clinic wall-clock time.' })
  endTime!: string;

  static from(override: WorkingSlotOverride): WorkingSlotOverrideResponseDto {
    return {
      id: override.id,
      date: override.date,
      startTime: formatTime(override.start),
      endTime: formatTime(override.end),
    };
  }
}
