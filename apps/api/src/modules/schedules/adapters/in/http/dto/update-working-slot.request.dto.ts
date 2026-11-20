import { PartialType } from '@nestjs/swagger';
import { CreateWorkingSlotRequestDto } from './create-working-slot.request.dto';

// Every field may be left out; the ones sent, null included, follow the
// create rules, so null is a 400 rather than reaching the use case.
export class UpdateWorkingSlotRequestDto extends PartialType(
  CreateWorkingSlotRequestDto,
  { skipNullProperties: false },
) {}
