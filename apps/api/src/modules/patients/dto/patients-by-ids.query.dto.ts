import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsUUID } from 'class-validator';

export const MAX_PATIENT_IDS = 100;

export class PatientsByIdsQueryDto {
  @ApiProperty({
    type: String,
    format: 'uuid',
    isArray: true,
    minItems: 1,
    maxItems: MAX_PATIENT_IDS,
    description: 'Repeat the parameter for each id: `?ids=a&ids=b`.',
  })
  // One `ids=` arrives as a string, several as an array.
  @Transform(({ value }) => (typeof value === 'string' ? [value] : value))
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(MAX_PATIENT_IDS)
  @IsUUID(undefined, { each: true })
  ids!: string[];
}
