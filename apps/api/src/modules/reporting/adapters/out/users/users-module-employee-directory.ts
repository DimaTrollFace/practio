import { Injectable } from '@nestjs/common';
import { UsersService } from '../../../../users/users.service';
import {
  EmployeeDirectory,
  ReportEmployee,
} from '../../../application/ports/out/employee-directory';

// Employees are users; the list is ordered by name.
@Injectable()
export class UsersModuleEmployeeDirectory implements EmployeeDirectory {
  constructor(private readonly usersService: UsersService) {}

  async listAll(): Promise<ReportEmployee[]> {
    const users = await this.usersService.listAll();

    return users.map(({ id, firstName, lastName }) => ({
      id,
      firstName,
      lastName,
    }));
  }
}
