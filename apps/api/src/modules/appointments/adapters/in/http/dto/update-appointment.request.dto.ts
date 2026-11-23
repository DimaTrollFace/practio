import { PartialType } from '@nestjs/swagger';
import { CreateAppointmentRequestDto } from './create-appointment.request.dto';

// Every field may be left out; the ones sent follow the create rules. Null
// clears an optional detail and is a 400 for a required field.
export class UpdateAppointmentRequestDto extends PartialType(
  CreateAppointmentRequestDto,
  { skipNullProperties: false },
) {}
