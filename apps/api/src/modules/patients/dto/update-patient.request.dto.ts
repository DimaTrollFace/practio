import { ApiPropertyOptional, OmitType, PartialType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, MaxLength, ValidateIf } from 'class-validator';
import { CreatePatientRequestDto } from './create-patient.request.dto';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

const isGiven = (_: object, value: unknown) => value !== undefined;

// Every field is optional; the ones sent follow the create rules. Null clears
// an optional field. The names are required on a patient, so null is refused
// for them (`@IsOptional` would let it through).
export class UpdatePatientRequestDto extends PartialType(
  OmitType(CreatePatientRequestDto, ['firstName', 'lastName']),
) {
  @ApiPropertyOptional({ maxLength: 100 })
  @ValidateIf(isGiven)
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  firstName?: string;

  @ApiPropertyOptional({ maxLength: 100 })
  @ValidateIf(isGiven)
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  lastName?: string;
}
