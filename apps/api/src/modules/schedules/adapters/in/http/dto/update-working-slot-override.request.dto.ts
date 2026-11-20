import { PartialType } from '@nestjs/swagger';
import { CreateWorkingSlotOverrideRequestDto } from './create-working-slot-override.request.dto';

// Every field may be left out; the ones sent, null included, follow the
// create rules, so null is a 400 rather than reaching the use case.
export class UpdateWorkingSlotOverrideRequestDto extends PartialType(
  CreateWorkingSlotOverrideRequestDto,
  { skipNullProperties: false },
) {}
