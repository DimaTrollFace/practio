import { ApiProperty } from '@nestjs/swagger';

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

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt!: Date;
}
