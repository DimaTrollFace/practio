import { Injectable } from '@nestjs/common';
import { UsersService } from '../../../../users/users.service';
import {
  Employee,
  EmployeeLookup,
} from '../../../application/ports/out/employee-lookup';

// Employees are users; any user can have working slots.
@Injectable()
export class UsersModuleEmployeeLookup implements EmployeeLookup {
  constructor(private readonly usersService: UsersService) {}

  async checkIsExisting(employeeId: string): Promise<boolean> {
    const user = await this.usersService.findById(employeeId);

    return user !== null;
  }

  async listAll(): Promise<Employee[]> {
    const users = await this.usersService.listAll();

    return users.map(({ id, firstName, lastName, role }) => ({
      id,
      firstName,
      lastName,
      role,
    }));
  }
}
