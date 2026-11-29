import { OmitType, PartialType } from '@nestjs/swagger';
import { CreateUserRequestDto } from './create-user.request.dto';

// Every field is optional; the ones sent follow the create rules. No email:
// it is the login and where reset links go, so it is fixed once created.
// Sending it is a 400.
export class UpdateUserRequestDto extends PartialType(
  OmitType(CreateUserRequestDto, ['email']),
) {}
