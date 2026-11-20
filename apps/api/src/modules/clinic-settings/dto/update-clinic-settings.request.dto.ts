import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsNotEmpty,
  IsString,
  IsTimeZone,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import {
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
}
