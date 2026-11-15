export type EmployeeRole = 'doctor' | 'nurse' | 'receptionist' | 'admin';

export type EmployeeStatus = 'active' | 'inactive';

export type Employee = {
  id: string;
  name: string;
  email: string;
  role: EmployeeRole;
  phone: string;
  status: EmployeeStatus;
};
