import { PartialType } from '@nestjs/swagger';
import { CreateWorkingSlotRequestDto } from './create-working-slot.request.dto';

// Every field is optional; the ones sent follow the create rules.
export class UpdateWorkingSlotRequestDto extends PartialType(
  CreateWorkingSlotRequestDto,
) {}
