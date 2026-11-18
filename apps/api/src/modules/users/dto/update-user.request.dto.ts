import { PartialType } from '@nestjs/swagger';
import { CreateUserRequestDto } from './create-user.request.dto';

// Every field is optional; the ones sent follow the create rules.
export class UpdateUserRequestDto extends PartialType(CreateUserRequestDto) {}
