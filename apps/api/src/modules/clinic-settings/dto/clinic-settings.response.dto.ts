import { ApiProperty } from '@nestjs/swagger';
import { CALENDAR_STEP_MINUTES } from '../clinic-settings.orm-entity';

export class ClinicSettingsResponseDto {
  @ApiProperty({
    example: 'Europe/Kyiv',
    description:
      'IANA time zone. Working-slot times are wall-clock times in it.',
  })
  timeZone!: string;

  @ApiProperty({
    example: 'Practio Clinic',
    description: "The web app's page title.",
  })
  title!: string;

  @ApiProperty({
    example: 'Family clinic in Kyiv.',
    description: "The web app's meta description. Empty when not set.",
  })
  description!: string;

  @ApiProperty({
    example: '08:00',
    description: 'When the calendar grid starts, clinic wall-clock time.',
  })
  calendarStartTime!: string;

  @ApiProperty({
    example: '20:00',
    description:
      'When the calendar grid ends, clinic wall-clock time. Exclusive; after calendarStartTime.',
  })
  calendarEndTime!: string;

  @ApiProperty({
    enum: CALENDAR_STEP_MINUTES,
    example: 30,
    description: 'Minutes per calendar row.',
  })
  calendarStepMinutes!: number;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt!: Date;
}
