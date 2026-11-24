import { Injectable } from '@nestjs/common';
import { UsersService } from '../../../../users/users.service';
import { EmployeeLookup } from '../../../application/ports/out/employee-lookup';

// Employees are users; any user can take appointments.
@Injectable()
export class UsersModuleEmployeeLookup implements EmployeeLookup {
  constructor(private readonly usersService: UsersService) {}

  async checkIsExisting(employeeId: string): Promise<boolean> {
    const user = await this.usersService.findById(employeeId);

    return user !== null;
  }
}
