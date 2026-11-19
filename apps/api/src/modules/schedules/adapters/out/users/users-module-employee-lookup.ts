import { Injectable } from '@nestjs/common';
import { UsersService } from '../../../../users/users.service';
import { EmployeeLookup } from '../../../application/ports/out/employee-lookup';

// Employees are users; any user can have working slots.
@Injectable()
export class UsersModuleEmployeeLookup implements EmployeeLookup {
  constructor(private readonly usersService: UsersService) {}

  async exists(employeeId: string): Promise<boolean> {
    return (await this.usersService.findById(employeeId)) !== null;
  }
}
