import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, MaxLength, ValidateIf } from 'class-validator';

// Same rules as create, but the title may be left out. Null is refused:
// `@IsOptional` (and so PartialType) would let it through.
export class UpdateGenderRequestDto {
  @ApiPropertyOptional({ maxLength: 50 })
  @ValidateIf((_, value) => value !== undefined)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  title?: string;
}
