import { ApiProperty } from '@nestjs/swagger';

export class GenderResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  name!: string;
}
