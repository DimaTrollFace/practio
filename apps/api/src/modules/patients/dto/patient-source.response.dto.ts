import { ApiProperty } from '@nestjs/swagger';

// A patient as a select option: enough to show and tell namesakes apart.
export class PatientSourceResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  firstName!: string;

  @ApiProperty()
  lastName!: string;

  @ApiProperty({ type: String, nullable: true })
  middleName!: string | null;

  @ApiProperty({ type: String, format: 'date', nullable: true })
  dateOfBirth!: string | null;

  @ApiProperty({ type: String, nullable: true })
  phone!: string | null;
}
