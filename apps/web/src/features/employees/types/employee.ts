export type EmployeeRole = 'doctor' | 'nurse' | 'receptionist' | 'admin';

export type EmployeeStatus = 'active' | 'inactive';

export type EmployeeDepartment =
  | 'cardiology'
  | 'emergency'
  | 'pediatrics'
  | 'neurology'
  | 'radiology'
  | 'general-practice'
  | 'laboratory'
  | 'administration';

export type Employee = {
  id: string;
  staffId: string;
  name: string;
  email: string;
  role: EmployeeRole;
  department: EmployeeDepartment;
  title: string;
  phone: string;
  status: EmployeeStatus;
  location: string;
  /** ISO date, e.g. `2019-10-12`. */
  joinedAt: string;
};
