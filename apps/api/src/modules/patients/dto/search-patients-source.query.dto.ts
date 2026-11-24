import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import {
  DEFAULT_PATIENTS_LIMIT,
  MAX_PATIENTS_LIMIT,
} from './list-patients.query.dto';

export class SearchPatientsSourceQueryDto {
  @ApiPropertyOptional({
    description: 'Matches first, last, middle or full name, phone or email.',
    maxLength: 100,
  })
  @IsOptional()
  // Runs of whitespace become one space, as the names are joined for search.
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : value,
  )
  @IsString()
  @MaxLength(100)
  search?: string;

  @ApiPropertyOptional({
    minimum: 1,
    maximum: MAX_PATIENTS_LIMIT,
    default: DEFAULT_PATIENTS_LIMIT,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MAX_PATIENTS_LIMIT)
  limit: number = DEFAULT_PATIENTS_LIMIT;
}
