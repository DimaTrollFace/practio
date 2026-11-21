import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { SORT_ORDERS, type SortOrder } from '../../../shared/sort-order';
import { PATIENT_SORT_FIELDS, type PatientSortField } from '../patient';

export const DEFAULT_PATIENTS_LIMIT = 20;
export const MAX_PATIENTS_LIMIT = 100;

export class ListPatientsQueryDto {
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

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  genderId?: string;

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

  // Swagger reads `Object` from an unannotated `= 0`, so name the type.
  @ApiPropertyOptional({ type: Number, minimum: 0, default: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  offset = 0;

  @ApiPropertyOptional({
    enum: PATIENT_SORT_FIELDS,
    enumName: 'PatientSortField',
    default: 'name',
  })
  @IsOptional()
  @IsIn(PATIENT_SORT_FIELDS)
  orderBy: PatientSortField = 'name';

  @ApiPropertyOptional({
    enum: SORT_ORDERS,
    enumName: 'SortOrder',
    default: 'asc',
  })
  @IsOptional()
  @IsIn(SORT_ORDERS)
  order: SortOrder = 'asc';
}
